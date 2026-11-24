import './paths'
import { app, shell, BrowserWindow, protocol, dialog } from 'electron'
import { join, extname } from 'path'
import { existsSync } from 'fs'
import { readFile } from 'fs/promises'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

import { backupBeforeNewVersion } from './db'
import { setupUpdater, isInstallingUpdate } from './updater'
import { initUserTable } from './models/User'
import { setupUserHandlers } from './handlers/userHandler'
import { initSettingsTable } from './models/Settings'
import { setupSettingsHandlers } from './handlers/settingsHandler'
import { initExpenseTable } from './models/Expense'
import { setupMiscHandlers } from './handlers/miscHandler'
import { setupBackupHandlers, runAutoBackup } from './handlers/backupHandler'
import { initSellerTable } from './models/Seller'
import { initPurchaseTable } from './models/Purchase'
import { setupPurchaseHandlers } from './handlers/purchaseHandler'

import { IMAGES_DIR, cleanFileName } from './imageHandler'

protocol.registerSchemesAsPrivileged([
  { 
    scheme: 'app-image', 
    privileges: { 
      secure: true, 
      standard: true, 
      supportFetchAPI: true, 
      bypassCSP: true 
    } 
  }
])

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1800, 
    height: 1000,
    show: false,
    autoHideMenuBar: true,
    icon: icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })
  
  mainWindow.setMenu(null)

  // F5 reloads only this window (not a system-wide shortcut)
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F5') {
      event.preventDefault()
      mainWindow.webContents.reloadIgnoringCache()
    }
  })
  
  mainWindow.on('ready-to-show', () => {
    mainWindow.maximize()
    mainWindow.show()
  })

  // --- START: CLOSE CONFIRMATION LOGIC ---
  let isQuitting = false

  mainWindow.on('close', (e) => {
    // If user already clicked "Yes", allow the close
    if (isQuitting || isInstallingUpdate()) {
      return
    }
 
    // Prevent the window from closing immediately
    e.preventDefault()

    // Show native confirmation dialog
    dialog.showMessageBox(mainWindow, {
      type: 'question',
      buttons: ['بەڵێ دایخە', 'نەخێر'], // Yes, No
      defaultId: 1, // 'No' is selected by default
      title: 'پشتڕاستکردنەوەی دەرچوون',
      message: 'ئایا دڵنیای لە داخستنی ئەپلیکەیشن؟',
      noLink: true,
      normalizeAccessKeys: true
    }).then(({ response }) => {
      // response === 0 means the first button ('Yes') was clicked
      if (response === 0) {
        isQuitting = true
        mainWindow.close() // Trigger close again, this time isQuitting is true
      }
    }).catch(err => {
      console.error('Dialog error:', err)
      // Safety fallback: if dialog fails, force quit
      isQuitting = true
      app.quit()
    })
  })
  // --- END: CLOSE CONFIRMATION LOGIC ---

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// Only one copy of the installed app may run (two copies would disturb an update)
const firstInstance = !app.isPackaged || app.requestSingleInstanceLock()
if (!firstInstance) app.quit()

app.on('second-instance', () => {
  const win = BrowserWindow.getAllWindows()[0]
  if (!win) return
  if (win.isMinimized()) win.restore()
  win.focus()
})

app.whenReady().then(() => {
  if (!firstInstance) return
  electronApp.setAppUserModelId('com.goldarchive.app')


  // Serves stored pictures: app-image://img/<file name>
  protocol.handle('app-image', async (request) => {
    try {
      const filename = cleanFileName(request.url)
      if (!filename) return new Response('Image not found', { status: 404 })
      const filePath = join(IMAGES_DIR, filename)

      if (!existsSync(filePath)) {
        console.warn(`Missing file: ${filePath}`)
        return new Response('Image not found', { status: 404 })
      }

      const data = await readFile(filePath)
      const ext = extname(filePath).toLowerCase()
      let mimeType = 'image/jpeg'
      if (ext === '.png') mimeType = 'image/png'
      if (ext === '.webp') mimeType = 'image/webp'
      if (ext === '.gif') mimeType = 'image/gif'
      if (ext === '.bmp') mimeType = 'image/bmp'

      return new Response(data, { headers: { 'content-type': mimeType } })
    } catch (error) {
      console.error('Failed to read image:', error)
      return new Response('Error loading image', { status: 500 })
    }
  })
  // ----------------------------------------------

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Keep a copy of the data before a new version touches anything
  backupBeforeNewVersion()

  initUserTable()
  setupUserHandlers()
  initSettingsTable()
  setupSettingsHandlers()
  initExpenseTable()
  setupMiscHandlers()
  initSellerTable()
  initPurchaseTable()
  setupPurchaseHandlers()
  setupBackupHandlers()

  // Daily safety copy of the database (kept in the app data folder)
  runAutoBackup()

  createWindow()
  setupUpdater()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})