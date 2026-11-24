import { ipcMain, BrowserWindow } from 'electron'
import { getSettings, updateSettings, updateFormSettings } from '../models/Settings'

export function setupSettingsHandlers() {
  ipcMain.handle('db:get-settings', () => getSettings())
  ipcMain.handle('db:update-settings', (_, data) => updateSettings(data))
  ipcMain.handle('db:update-form-settings', (_, data) => updateFormSettings(data || {}))

  // New: Get System Printers
  ipcMain.handle('system:get-printers', async () => {
    // We need a BrowserWindow instance to access getPrintersAsync
    const wins = BrowserWindow.getAllWindows()
    if (wins.length > 0) {
      try {
        const printers = await wins[0].webContents.getPrintersAsync()
        return printers
      } catch (error) {
        console.error('Failed to get printers:', error)
        return []
      }
    }
    return []
  })
}