import { app, ipcMain, nativeImage, utilityProcess } from 'electron'
import { join } from 'path'
import { DATA_DIR } from './paths'

// The reader is used only while a screen that needs a fingerprint is open.
let worker = null
let target = null // the window that is waiting for a finger
let crashes = []

const tell = (channel, data) => {
  if (target && !target.isDestroyed()) target.send(channel, data)
}

// 8-bit gray picture from the reader -> PNG
function toDataUrl({ width, height, data }) {
  const gray = Buffer.from(data)
  const bgra = Buffer.alloc(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    bgra.fill(gray[i], i * 4, i * 4 + 3)
    bgra[i * 4 + 3] = 255
  }
  const png = nativeImage.createFromBitmap(bgra, { width, height }).toPNG()
  return `data:image/png;base64,${png.toString('base64')}`
}

function startWorker() {
  const child = utilityProcess.fork(join(__dirname, 'fingerprintWorker.js'), [join(DATA_DIR, 'fingerprint')], {
    serviceName: 'fingerprint',
    stdio: 'ignore'
  })
  child.on('message', (m) => {
    if (m.type === 'status') tell('fingerprint:state', { status: m.status, detail: m.detail })
    if (m.type === 'image') {
      tell('fingerprint:image', toDataUrl(m))
      target = null
    }
  })
  child.on('exit', () => {
    if (worker !== child) return
    worker = null
    if (!target) return
    // The driver stopped: try again, but not forever
    crashes = [...crashes.filter((t) => Date.now() - t < 60000), Date.now()]
    if (crashes.length > 3) return tell('fingerprint:state', { status: 'error', detail: 'driver' })
    setTimeout(() => target && start(), 1000)
  })
  return child
}

function start() {
  if (!worker) worker = startWorker()
  worker.postMessage('start')
}

export function setupFingerprint() {
  ipcMain.handle('fingerprint:start', (event) => {
    target = event.sender
    start()
  })
  ipcMain.handle('fingerprint:stop', () => {
    target = null
    worker?.postMessage('stop')
  })
  app.on('will-quit', () => {
    const child = worker
    worker = null
    child?.kill()
  })
}
