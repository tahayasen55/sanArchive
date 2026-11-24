import { ipcMain } from 'electron'
import * as ExpenseModel from '../models/Expense'

export function setupMiscHandlers() {
  // --- EXPENSES ---
  ipcMain.handle('db:get-expenses', (_, params) => ExpenseModel.getExpenses(params))
  ipcMain.handle('db:add-expense', (_, data) => ExpenseModel.addExpense(data))
  ipcMain.handle('db:update-expense', (_, data) => ExpenseModel.updateExpense(data))
  ipcMain.handle('db:delete-expense', (_, id) => ExpenseModel.deleteExpense(id))


}