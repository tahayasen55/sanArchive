import { ipcMain } from 'electron'
import {
  getPurchases,
  getPurchaseById,
  addPurchase,
  checkPurchaseSeller,
  updatePurchase,
  deletePurchase,
  getPrevPurchase,
  getNextPurchase,
  getNextPurchaseId,
  getItemSuggestions
} from '../models/Purchase'
import {
  getSellers,
  getSellerById,
  searchSellers,
  addSeller,
  updateSeller,
  deleteSeller
} from '../models/Seller'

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
  // --- PURCHASES ---
  ipcMain.handle('db:get-purchases', safe((p) => getPurchases(p || {})))
  ipcMain.handle('db:get-purchase', safe((id) => getPurchaseById(id)))
  ipcMain.handle('db:check-purchase-seller', safe((d) => checkPurchaseSeller(d)))
  ipcMain.handle('db:add-purchase', safe((d) => addPurchase(d)))
  ipcMain.handle('db:update-purchase', safe((d) => updatePurchase(d)))
  ipcMain.handle('db:delete-purchase', safe((id) => deletePurchase(id)))
  ipcMain.handle('db:get-prev-purchase', safe((id) => getPrevPurchase(id)))
  ipcMain.handle('db:get-next-purchase', safe((id) => getNextPurchase(id)))
  ipcMain.handle('db:get-next-purchase-id', safe(() => getNextPurchaseId()))
  ipcMain.handle('db:get-item-suggestions', safe(() => getItemSuggestions()))

  // --- SELLERS ---
  ipcMain.handle('db:get-sellers', safe((p) => getSellers(p || {})))
  ipcMain.handle('db:get-seller', safe((id) => getSellerById(id)))
  ipcMain.handle('db:search-sellers', safe((q) => searchSellers(q)))
  ipcMain.handle('db:add-seller', safe((d) => addSeller(d)))
  ipcMain.handle('db:update-seller', safe((d) => updateSeller(d)))
  ipcMain.handle('db:delete-seller', safe((id) => deleteSeller(id)))
}
