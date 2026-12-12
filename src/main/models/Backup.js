import db from '../db'
import fs from 'fs'

// Tables that belong to this app (users are never exported / wiped)
const APP_TABLES = ['purchases', 'sales', 'sellers', 'daily_entries', 'settings']

// 1. Get List of Allowed Tables
export function getAllowedTables() {
  try {
    const existing = db
      .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`)
      .all()
      .map((t) => t.name)
    return APP_TABLES.filter((t) => existing.includes(t))
  } catch (error) {
    console.error('[BackupModel] Error fetching tables:', error)
    return []
  }
}

// 2. Create Backup
export function createBackup(filePath, targetTable = 'all') {
  console.log(`[BackupModel] Creating backup for: ${targetTable}`)
  const allowed = getAllowedTables()
  let tablesToBackup = []

  if (targetTable === 'all') {
    tablesToBackup = allowed
  } else {
    if (!allowed.includes(targetTable)) throw new Error('Table not allowed or does not exist')
    tablesToBackup = [targetTable]
  }

  const backupData = {
    timestamp: new Date().toISOString(),
    type: targetTable === 'all' ? 'full' : 'single',
    tables: {}
  }

  tablesToBackup.forEach(table => {
    const rows = db.prepare(`SELECT * FROM ${table}`).all()
    backupData.tables[table] = rows
  })

  fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2))
  return { success: true, count: tablesToBackup.length }
}

// 3. Restore Backup
export function restoreBackup(filePath, targetTable = 'all') {
  console.log(`[BackupModel] Restoring backup from: ${filePath}`)
  const fileContent = fs.readFileSync(filePath, 'utf-8')
  let data
  try {
    data = JSON.parse(fileContent)
  } catch (e) {
    throw new Error('فایلی باکەپەکە دروست نییە')
  }

  if (!data.tables) throw new Error('پێکهاتەی باکەپەکە دروست نییە')

  const allowed = getAllowedTables()
  
  const restoreTx = db.transaction(() => {
    let tablesToRestore = []

    if (targetTable === 'all') {
      tablesToRestore = Object.keys(data.tables).filter(t => allowed.includes(t))
    } else {
      if (allowed.includes(targetTable) && data.tables[targetTable]) {
        tablesToRestore = [targetTable]
      }
    }

    if (tablesToRestore.length === 0) return 

    // Disable FK constraints
    db.prepare('PRAGMA foreign_keys = OFF').run()

    tablesToRestore.forEach(table => {
      const rows = data.tables[table]
      db.prepare(`DELETE FROM ${table}`).run()
      
      if (rows.length > 0) {
        // Only use columns that exist in the current table
        const columns = db.pragma(`table_info(${table})`).map((c) => c.name)
        const keys = Object.keys(rows[0]).filter((k) => columns.includes(k))
        const placeholders = keys.map(() => '?').join(',')
        const stmt = db.prepare(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${placeholders})`)
        rows.forEach((row) => stmt.run(...keys.map((k) => row[k] ?? null)))
      }
      
      try { db.prepare(`DELETE FROM sqlite_sequence WHERE name = ?`).run(table) } catch (e) {}
    })

    db.prepare('PRAGMA foreign_keys = ON').run()
  })

  try {
    restoreTx()
    return { success: true }
  } catch (error) {
    console.error('[BackupModel] Restore Error:', error)
    try { db.prepare('PRAGMA foreign_keys = ON').run() } catch(e){}
    throw new Error(error.message)
  }
}

// 4. Reset System
export function resetSystem(targetTable = 'all') {
  console.log(`[BackupModel] Reset requested. Scope: ${targetTable}`)
  const allowed = getAllowedTables()
  let tablesToReset = []

  if (targetTable === 'all') {
    tablesToReset = allowed.filter((t) => t !== 'settings')
  } else {
    if (!allowed.includes(targetTable) || targetTable === 'settings') throw new Error('Table protected or invalid')
    tablesToReset = [targetTable]
  }

  if (tablesToReset.length === 0) {
    return { success: true, count: 0, message: 'No tables found to reset' }
  }

  try {
    // Disable Constraints
    db.prepare('PRAGMA foreign_keys = OFF').run()

    const resetTx = db.transaction(() => {
      tablesToReset.forEach(table => {
        console.log(`[BackupModel] Deleting: ${table}`)
        db.prepare(`DELETE FROM ${table}`).run()
        try { db.prepare(`DELETE FROM sqlite_sequence WHERE name = ?`).run(table) } catch(e) {}
      })
    })

    resetTx()
    
    // Re-enable Constraints
    db.prepare('PRAGMA foreign_keys = ON').run()
    
    return { success: true, count: tablesToReset.length }
  } catch (error) {
    console.error("[BackupModel] Critical Reset Failure:", error)
    try { db.prepare('PRAGMA foreign_keys = ON').run() } catch(e){}
    throw new Error(`Database reset failed: ${error.message}`)
  }
}