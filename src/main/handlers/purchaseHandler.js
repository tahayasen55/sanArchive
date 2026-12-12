import { ipcMain } from 'electron'
import { DOCS } from '../models/Purchase'
import {
  getSellers,
  getSellerById,
  searchSellers,
  addSeller,
  updateSeller,
  deleteSeller
} from '../models/Seller'
import {
  getDailyEntries,
  getDailyDays,
  addDailyEntry,
  updateDailyEntry,
  deleteDailyEntry
} from '../models/DailySheet'

/**
 * Wraps a handler so errors reach the renderer as a clean message
 * instead of a long Electron stack trace.
 */
const safe = (fn) => async (_, arg) => {
  try {
    return await fn(arg)
  } catch (error) {
    console.error(error)
    throw new Error(error?.message || 'هەڵەیەکی نەزانراو')
  }
}

export function setupPurchaseHandlers() {
  // --- PURCHASES (buy) AND SALES (sell): the same actions on two tables ---
  const actions = {
    'get-purchases': (d) => (p) => d.getPurchases(p || {}),
    'get-purchase': (d) => (id) => d.getPurchaseById(id),
    'check-purchase-seller': (d) => (x) => d.checkPurchaseSeller(x),
    'add-purchase': (d) => (x) => d.addPurchase(x),
    'update-purchase': (d) => (x) => d.updatePurchase(x),
    'delete-purchase': (d) => (id) => d.deletePurchase(id),
    'get-prev-purchase': (d) => (id) => d.getPrevPurchase(id),
    'get-next-purchase': (d) => (id) => d.getNextPurchase(id),
    'get-next-purchase-id': (d) => () => d.getNextPurchaseId(),
    'get-item-suggestions': (d) => () => d.getItemSuggestions()
  }
  Object.entries(actions).forEach(([action, make]) => {
    // The old names stay for purchases
    ipcMain.handle(`db:${action}`, safe(make(DOCS.buy)))
    ipcMain.handle(`db:sell:${action}`, safe(make(DOCS.sell)))
  })

  // --- SELLERS ---
  ipcMain.handle('db:get-sellers', safe((p) => getSellers(p || {})))
  ipcMain.handle('db:get-seller', safe((id) => getSellerById(id)))
  ipcMain.handle('db:search-sellers', safe((q) => searchSellers(q)))
  ipcMain.handle('db:add-seller', safe((d) => addSeller(d)))
  ipcMain.handle('db:update-seller', safe((d) => updateSeller(d)))
  ipcMain.handle('db:delete-seller', safe((id) => deleteSeller(id)))

  // --- DAILY SHEET ---
  ipcMain.handle('db:daily:get', safe((day) => getDailyEntries(day)))
  ipcMain.handle('db:daily:days', safe(() => getDailyDays()))
  ipcMain.handle('db:daily:add', safe((e) => addDailyEntry(e)))
  ipcMain.handle('db:daily:update', safe((e) => updateDailyEntry(e)))
  ipcMain.handle('db:daily:delete', safe((id) => deleteDailyEntry(id)))
}
