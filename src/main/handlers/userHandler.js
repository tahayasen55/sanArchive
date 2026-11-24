import { ipcMain } from 'electron'
import { getUsers, addUser, updateUser, deleteUser, validateUser } from '../models/User'

export function setupUserHandlers() {
  
  // --- AUTH ---
  ipcMain.handle('db:login', (_, { userName, password }) => {
    const user = validateUser(userName, password)
    if (user) {
      return { success: true, user }
    }
    return { success: false, message: 'Invalid credentials' }
  })

  // --- NEW: VERIFY PASSWORD (For sensitive actions) ---
  ipcMain.handle('db:verify-password', (_, { userName, password }) => {
    const user = validateUser(userName, password)
    return !!user // Returns true if valid, false otherwise
  })

  // --- CRUD ---
  ipcMain.handle('db:get-users', (_, params) => getUsers(params || {}))
  ipcMain.handle('db:add-user', (_, userData) => addUser(userData))
  ipcMain.handle('db:update-user', (_, userData) => updateUser(userData))
  ipcMain.handle('db:delete-user', (_, id) => deleteUser(id))
}