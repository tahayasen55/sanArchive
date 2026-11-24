// Talks to a ZKTeco USB fingerprint reader (ZK9500, ZK4500, SLK20R, Live20R ...) through
// libzkfp.dll, which is installed by ZKTeco's "ZKFinger SDK". Runs in its own process, so a
// problem inside the driver can never close the app or touch the data.
import koffi from 'koffi'
import { closeSync, existsSync, openSync, readSync } from 'fs'
import { join } from 'path'

const DLL = 'libzkfp.dll'
const SYSTEM = process.env.SystemRoot || 'C:\\Windows'
// A copy of the 64-bit file in <app data>/fingerprint is used first, when there is one
const PLACES = [process.argv[2], join(SYSTEM, 'System32'), join(SYSTEM, 'SysWOW64')].filter(Boolean)

const CAPTURE_NONE = -8 // no finger on the reader yet
const EXTRACT_FAILED = -9 // the finger moved or is dirty
const BUSY = -12
const NO_DEVICE = -3
const PARAM_WIDTH = 1
const PARAM_HEIGHT = 2
const TEMPLATE_SIZE = 2048

const send = (message) => process.parentPort.postMessage(message)

let lastStatus = ''
const status = (name, detail = '') => {
  if (lastStatus === name + detail) return
  lastStatus = name + detail
  send({ type: 'status', status: name, detail })
}

/** True for a 64-bit DLL (this app is 64-bit and cannot load a 32-bit one). */
function is64Bit(path) {
  const fd = openSync(path, 'r')
  try {
    const head = Buffer.alloc(4096)
    const n = readSync(fd, head, 0, head.length, 0)
    const pe = head.readUInt32LE(0x3c)
    return pe + 6 <= n && head.readUInt16LE(pe + 4) === 0x8664
  } finally {
    closeSync(fd)
  }
}

let api = null
function loadDriver() {
  if (api) return true
  const found = PLACES.map((dir) => join(dir, DLL)).filter(existsSync)
  const path = found.find(is64Bit)
  if (!path) {
    status(found.length ? 'wrongDriver' : 'noDriver')
    return false
  }
  const lib = koffi.load(path)
  api = {
    init: lib.func('int __stdcall ZKFPM_Init()'),
    terminate: lib.func('int __stdcall ZKFPM_Terminate()'),
    count: lib.func('int __stdcall ZKFPM_GetDeviceCount()'),
    open: lib.func('void *__stdcall ZKFPM_OpenDevice(int index)'),
    close: lib.func('int __stdcall ZKFPM_CloseDevice(void *handle)'),
    get: lib.func('int __stdcall ZKFPM_GetParameters(void *handle, int code, _Out_ uint8_t *value, _Inout_ uint32_t *size)'),
    acquire: lib.func(
      'int __stdcall ZKFPM_AcquireFingerprint(void *handle, _Out_ uint8_t *image, uint32_t imageSize, _Out_ uint8_t *tpl, _Inout_ uint32_t *tplSize)'
    )
  }
  return true
}

let device = null

function readNumber(handle, code) {
  const value = Buffer.alloc(4)
  const rc = api.get(handle, code, value, [4])
  return rc === 0 ? value.readInt32LE(0) : 0
}

function connect() {
  const rc = api.init()
  // 1 = was already initialised
  if (rc !== 0 && rc !== 1) {
    status(rc === NO_DEVICE ? 'noDevice' : 'error', rc === NO_DEVICE ? '' : `init ${rc}`)
    return false
  }
  if (api.count() <= 0) {
    api.terminate()
    status('noDevice')
    return false
  }
  const handle = api.open(0)
  if (!handle) {
    api.terminate()
    status('busy')
    return false
  }
  const width = readNumber(handle, PARAM_WIDTH)
  const height = readNumber(handle, PARAM_HEIGHT)
  if (width < 50 || height < 50 || width > 3000 || height > 3000) {
    api.close(handle)
    api.terminate()
    status('error', `size ${width}x${height}`)
    return false
  }
  device = {
    handle,
    width,
    height,
    image: Buffer.alloc(width * height),
    template: Buffer.alloc(TEMPLATE_SIZE),
    errors: 0,
    unclear: 0,
    checked: Date.now()
  }
  status('ready')
  return true
}

function disconnect() {
  if (!device) return
  try {
    api.close(device.handle)
    api.terminate()
  } catch {
    /* it is gone already */
  }
  device = null
}

/** One look at the reader. Returns the milliseconds until the next look, or null to stop. */
function look() {
  if (!loadDriver()) return 5000
  if (!device && !connect()) return 1500

  // Noticing that the cable was pulled out
  if (Date.now() - device.checked > 2000) {
    device.checked = Date.now()
    if (api.count() <= 0) {
      disconnect()
      status('noDevice')
      return 1000
    }
  }

  const rc = api.acquire(device.handle, device.image, device.image.length, device.template, [TEMPLATE_SIZE])
  if (rc === 0) {
    wanted = false
    send({ type: 'image', width: device.width, height: device.height, data: Buffer.from(device.image) })
    device.template.fill(0) // only the picture is used
    return null
  }
  if (rc === CAPTURE_NONE || rc === BUSY) {
    device.errors = 0
    // Leave "try again" on the screen long enough to be read
    if (Date.now() - device.unclear > 1500) status('ready')
    return 50
  }
  if (rc === EXTRACT_FAILED) {
    device.unclear = Date.now()
    status('again')
    return 120
  }
  if (++device.errors > 5) {
    disconnect()
    status('error', `capture ${rc}`)
    return 1500
  }
  return 200
}

let wanted = false
let timer = null

function run() {
  timer = null
  if (!wanted) return
  let wait
  try {
    wait = look()
  } catch (e) {
    disconnect()
    status('error', e.message)
    wait = 3000
  }
  if (wait !== null && wanted) timer = setTimeout(run, wait)
}

process.parentPort.on('message', ({ data }) => {
  if (data === 'start') {
    wanted = true
    lastStatus = '' // tell the newly opened screen the current state
    if (!timer) run()
  } else if (data === 'stop') {
    wanted = false
    clearTimeout(timer)
    timer = null
  }
})
