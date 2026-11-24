import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  // Updates
  getUpdate: () => ipcRenderer.invoke('update:get'),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdate: (callback) => {
    const listener = (_, state) => callback(state)
    ipcRenderer.on('update:state', listener)
    return () => ipcRenderer.removeListener('update:state', listener)
  },

  // Fingerprint reader
  startFingerprint: () => ipcRenderer.invoke('fingerprint:start'),
  stopFingerprint: () => ipcRenderer.invoke('fingerprint:stop'),
  onFingerprint: ({ state, image }) => {
    const onState = (_, s) => state(s)
    const onImage = (_, img) => image(img)
    ipcRenderer.on('fingerprint:state', onState)
    ipcRenderer.on('fingerprint:image', onImage)
    return () => {
      ipcRenderer.removeListener('fingerprint:state', onState)
      ipcRenderer.removeListener('fingerprint:image', onImage)
    }
  },

  // Auth
  login: (credentials) => ipcRenderer.invoke('db:login', credentials),
  verifyPassword: (creds) => ipcRenderer.invoke('db:verify-password', creds),

  // User Management
  getUsers: (params) => ipcRenderer.invoke('db:get-users', params),
  addUser: (data) => ipcRenderer.invoke('db:add-user', data),
  updateUser: (data) => ipcRenderer.invoke('db:update-user', data),
  deleteUser: (id) => ipcRenderer.invoke('db:delete-user', id),

  // Settings
  getSettings: () => ipcRenderer.invoke('db:get-settings'),
  updateSettings: (data) => ipcRenderer.invoke('db:update-settings', data),
  updateFormSettings: (data) => ipcRenderer.invoke('db:update-form-settings', data),
  getSystemPrinters: () => ipcRenderer.invoke('system:get-printers'),
  openDataFolder: () => ipcRenderer.invoke('system:open-data-folder'),

  // Backup
  getBackupTables: () => ipcRenderer.invoke('backup:get-tables'),
  createBackup: (table) => ipcRenderer.invoke('backup:create', table),
  restoreBackup: (table) => ipcRenderer.invoke('backup:restore', table),
  resetSystem: (table) => ipcRenderer.invoke('backup:reset', table),

  // Gold / Silver purchases
  getPurchases: (params) => ipcRenderer.invoke('db:get-purchases', params),
  getPurchase: (id) => ipcRenderer.invoke('db:get-purchase', id),
  checkPurchaseSeller: (data) => ipcRenderer.invoke('db:check-purchase-seller', data),
  addPurchase: (data) => ipcRenderer.invoke('db:add-purchase', data),
  updatePurchase: (data) => ipcRenderer.invoke('db:update-purchase', data),
  deletePurchase: (id) => ipcRenderer.invoke('db:delete-purchase', id),
  getPrevPurchase: (id) => ipcRenderer.invoke('db:get-prev-purchase', id),
  getNextPurchase: (id) => ipcRenderer.invoke('db:get-next-purchase', id),
  getNextPurchaseId: () => ipcRenderer.invoke('db:get-next-purchase-id'),
  getItemSuggestions: () => ipcRenderer.invoke('db:get-item-suggestions'),

  // Sellers
  getSellers: (params) => ipcRenderer.invoke('db:get-sellers', params),
  getSeller: (id) => ipcRenderer.invoke('db:get-seller', id),
  searchSellers: (q) => ipcRenderer.invoke('db:search-sellers', q),
  addSeller: (data) => ipcRenderer.invoke('db:add-seller', data),
  updateSeller: (data) => ipcRenderer.invoke('db:update-seller', data),
  deleteSeller: (id) => ipcRenderer.invoke('db:delete-seller', id)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}
