import db from '../db'

export function initExpenseTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT,
      name TEXT,
      date TEXT,
      amount REAL,
      note TEXT,
      createdBy TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)
}

export function getExpenses({ page = 1, pageSize = 10, search = '' }) {
  const offset = (page - 1) * pageSize
  const searchTerm = `%${search}%`

  const dataStmt = db.prepare(`
    SELECT * FROM expenses 
    WHERE name LIKE ? OR type LIKE ? 
    ORDER BY date DESC, createdAt DESC
    LIMIT ? OFFSET ?
  `)
  
  const totalStmt = db.prepare(`
    SELECT COUNT(*) as total FROM expenses 
    WHERE name LIKE ? OR type LIKE ?
  `)

  const expenses = dataStmt.all(searchTerm, searchTerm, pageSize, offset)
  const total = totalStmt.get(searchTerm, searchTerm).total

  // NEW: Get all distinct types for autocomplete
  const typesStmt = db.prepare('SELECT DISTINCT type FROM expenses ORDER BY type ASC')
  const types = typesStmt.all().map(t => t.type)

  return { expenses, total, page, totalPages: Math.ceil(total / pageSize), types }
}

export function addExpense(data) {
  const stmt = db.prepare(`
    INSERT INTO expenses (type, name, date, amount, note, createdBy)
    VALUES (@type, @name, @date, @amount, @note, @createdBy)
  `)
  return stmt.run(data)
}

// --- NEW FUNCTION ---
export function updateExpense(data) {
  const stmt = db.prepare(`
    UPDATE expenses 
    SET type=@type, name=@name, date=@date, amount=@amount, note=@note
    WHERE id = @id
  `)
  return stmt.run(data)
}

export function deleteExpense(id) {
  return db.prepare('DELETE FROM expenses WHERE id = ?').run(id)
}