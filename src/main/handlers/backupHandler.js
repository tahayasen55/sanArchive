import { ipcMain, dialog, BrowserWindow, shell } from 'electron'
import { join, dirname, basename, extname } from 'path'
import { existsSync, mkdirSync, readdirSync, copyFileSync, unlinkSync, statSync } from 'fs'
import db from '../db'
import { DATA_DIR } from '../paths'
import { IMAGES_DIR } from '../imageHandler'
import { getAllowedTables, createBackup, restoreBackup, resetSystem } from '../models/Backup'

// Pictures are saved in a folder next to the backup file: "<backup name>_images"
const imagesFolderFor = (filePath) =>
  join(dirname(filePath), `${basename(filePath, extname(filePath))}_images`)

function copyAllFiles(from, to) {
  if (!existsSync(from)) return 0
  if (!existsSync(to)) mkdirSync(to, { recursive: true })
  let count = 0
  readdirSync(from).forEach((name) => {
    const src = join(from, name)
    const dest = join(to, name)
    try {
      if (statSync(src).isFile() && !existsSync(dest)) {
        copyFileSync(src, dest)
        count++
      }
    } catch (e) {
      console.error('Copy failed:', name, e)
    }
  })
  return count
}

/**
 * Keeps one automatic copy of the database per day (last 14 days)
 * in "<app data>/auto-backups". Runs in the background on start-up.
 */
export async function runAutoBackup() {
  try {
    const dir = join(DATA_DIR, 'auto-backups')
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
    const now = new Date()
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
    const today = now.toISOString().slice(0, 10)
    const target = join(dir, `auto-${today}.db`)
    if (!existsSync(target)) {
      await db.backup(target)
      console.log('Auto backup saved:', target)
    }
    const files = readdirSync(dir)
      .filter((f) => f.startsWith('auto-') && f.endsWith('.db'))
      .sort()
    files.slice(0, Math.max(0, files.length - 14)).forEach((f) => {
      try {
        unlinkSync(join(dir, f))
      } catch {
        /* ignore */
      }
    })
  } catch (error) {
    console.error('Auto backup failed:', error)
  }
}

export function setupBackupHandlers() {
  ipcMain.handle('backup:get-tables', () => getAllowedTables())

  ipcMain.handle('backup:create', async (_, targetTable) => {
    const win = BrowserWindow.getFocusedWindow()
    const { filePath } = await dialog.showSaveDialog(win, {
      title: 'پاشەکەوتکردنی باکەپ',
      defaultPath: `backup-${targetTable}-${new Date().toISOString().split('T')[0]}.json`,
      filters: [{ name: 'باکەپ (JSON)', extensions: ['json'] }]
    })

    if (!filePath) return { success: false, cancelled: true }
    try {
      const result = createBackup(filePath, targetTable)
      // Full backups (or backups that contain purchases/sellers) also copy the pictures
      let images = 0
      if (['all', 'purchases', 'sales', 'sellers'].includes(targetTable)) {
        images = copyAllFiles(IMAGES_DIR, imagesFolderFor(filePath))
      }
      return { ...result, images }
    } catch (error) {
      console.error(error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('backup:restore', async (_, targetTable) => {
    const win = BrowserWindow.getFocusedWindow()
    const { filePaths } = await dialog.showOpenDialog(win, {
      title: 'فایلی باکەپ هەڵبژێرە',
      filters: [{ name: 'باکەپ (JSON)', extensions: ['json'] }],
      properties: ['openFile']
    })

    if (!filePaths || filePaths.length === 0) return { success: false, cancelled: true }
    try {
      const result = restoreBackup(filePaths[0], targetTable)
      const images = copyAllFiles(imagesFolderFor(filePaths[0]), IMAGES_DIR)
      return { ...result, images }
    } catch (error) {
      console.error(error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('backup:reset', (_, targetTable) => {
    try {
      return resetSystem(targetTable)
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  // Opens the folder that holds the pictures / automatic backups
  ipcMain.handle('system:open-data-folder', () => shell.openPath(DATA_DIR))
}
