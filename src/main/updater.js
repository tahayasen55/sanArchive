import { app, BrowserWindow, ipcMain } from 'electron'
import electronUpdater from 'electron-updater'

const { autoUpdater } = electronUpdater
const ONE_HOUR = 60 * 60 * 1000

let state = { status: 'idle', version: null, percent: 0 }
let installing = false
let checking = false

/** True while the app closes itself to install an update (skips the exit question). */
export const isInstallingUpdate = () => installing

function setState(next) {
  state = { ...state, ...next }
  BrowserWindow.getAllWindows().forEach((w) => w.webContents.send('update:state', state))
}

async function check() {
  if (!app.isPackaged || checking || installing || state.status === 'ready') return
  checking = true
  try {
    await autoUpdater.checkForUpdates()
  } catch (error) {
    // No internet or GitHub not reachable: the app keeps working and tries again later
    console.log('Update check skipped:', error?.message)
  } finally {
    checking = false
  }
}

export function setupUpdater() {
  ipcMain.handle('update:get', () => ({ ...state, current: app.getVersion() }))
  ipcMain.handle('update:check', () => check())
  ipcMain.handle('update:install', () => {
    if (state.status !== 'ready') return false
    installing = true
    setImmediate(() => {
      try {
        // Shows a small progress window, then opens the new version
        autoUpdater.quitAndInstall(false, true)
      } catch (error) {
        console.error('Update install failed:', error)
        installing = false
      }
    })
    return true
  })

  if (!app.isPackaged) return

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.allowDowngrade = false
  autoUpdater.on('update-available', (i) => setState({ status: 'downloading', version: i.version, percent: 0 }))
  autoUpdater.on('download-progress', (p) => setState({ percent: Math.round(p.percent) }))
  autoUpdater.on('update-not-available', () => setState({ status: 'idle' }))
  autoUpdater.on('update-downloaded', (i) => setState({ status: 'ready', version: i.version, percent: 100 }))
  autoUpdater.on('error', (error) => {
    console.log('Updater:', error?.message)
    installing = false
    if (state.status !== 'ready') setState({ status: 'idle' })
  })

  setTimeout(check, 10 * 1000)
  setInterval(check, ONE_HOUR)
}
