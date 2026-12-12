import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const docActions = (pre) => {
  const call = (action) => (arg) => ipcRenderer.invoke(pre + action, arg)
  return {
    getPurchases: call('get-purchases'),
    getPurchase: call('get-purchase'),
    checkPurchaseSeller: call('check-purchase-seller'),
    addPurchase: call('add-purchase'),
    updatePurchase: call('update-purchase'),
    deletePurchase: call('delete-purchase'),
    getPrevPurchase: call('get-prev-purchase'),
    getNextPurchase: call('get-next-purchase'),
    getNextPurchaseId: call('get-next-purchase-id'),
    getItemSuggestions: call('get-item-suggestions')
  }
}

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

  // Gold / Silver purchases and sales: api.docs.buy.addPurchase(...), api.docs.sell.addPurchase(...)
  docs: { buy: docActions('db:'), sell: docActions('db:sell:') },

  // Sellers
  getSellers: (params) => ipcRenderer.invoke('db:get-sellers', params),
  getSeller: (id) => ipcRenderer.invoke('db:get-seller', id),
  searchSellers: (q) => ipcRenderer.invoke('db:search-sellers', q),
  addSeller: (data) => ipcRenderer.invoke('db:add-seller', data),
  updateSeller: (data) => ipcRenderer.invoke('db:update-seller', data),
  deleteSeller: (id) => ipcRenderer.invoke('db:delete-seller', id),

  // Daily sheet (one sheet of buy / sell rows per day)
  daily: {
    get: (day) => ipcRenderer.invoke('db:daily:get', day),
    days: () => ipcRenderer.invoke('db:daily:days'),
    add: (entry) => ipcRenderer.invoke('db:daily:add', entry),
    update: (entry) => ipcRenderer.invoke('db:daily:update', entry),
    delete: (id) => ipcRenderer.invoke('db:daily:delete', id)
  }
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
