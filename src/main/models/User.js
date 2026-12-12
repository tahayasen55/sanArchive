import db from '../db'

// These IDs match src/renderer/src/config/pages.jsx
const ALL_ROUTES = ['dashboard', 'new-purchase', 'sales', 'new-sale', 'daily-sheet', 'system-settings']

// 1. Initialize Table
export function initUserTable() {
  // Create the table if it doesn't exist
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userName TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      allowedRoutes TEXT,
      note TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // Only a brand new database gets the default account. Existing accounts are never
  // changed or re-created when the app starts or updates.
  const { c } = db.prepare('SELECT COUNT(*) AS c FROM users').get()
  if (c === 0) {
    db.prepare(
      `INSERT INTO users (userName, password, allowedRoutes, note)
       VALUES ('admin', '123', @allowedRoutes, 'Administrator Account')`
    ).run({ allowedRoutes: JSON.stringify(ALL_ROUTES) })
  }
}

// 2. Advanced CRUD Operations

export function getUsers({ page = 1, pageSize = 10, search = '' }) {
  const offset = (page - 1) * pageSize
  const searchTerm = `%${search}%`

  // Get Data
  const dataStmt = db.prepare(`
    SELECT id, userName, allowedRoutes, note, createdAt 
    FROM users 
    WHERE userName LIKE ? OR note LIKE ?
    ORDER BY createdAt DESC
    LIMIT ? OFFSET ?
  `)
  const users = dataStmt.all(searchTerm, searchTerm, pageSize, offset)

  // Get Total Count (for pagination)
  const countStmt = db.prepare(`
    SELECT COUNT(*) as total 
    FROM users 
    WHERE userName LIKE ? OR note LIKE ?
  `)
  const total = countStmt.get(searchTerm, searchTerm).total

  return {
    users: users.map(user => ({
      ...user,
      allowedRoutes: user.allowedRoutes ? JSON.parse(user.allowedRoutes) : []
    })),
    total,
    page,
    totalPages: Math.ceil(total / pageSize)
  }
}

export function addUser({ userName, password, allowedRoutes, note }) {
  const stmt = db.prepare(`
    INSERT INTO users (userName, password, allowedRoutes, note) 
    VALUES (@userName, @password, @allowedRoutes, @note)
  `)
  return stmt.run({
    userName,
    password, // Remember to hash this in production!
    allowedRoutes: JSON.stringify(allowedRoutes || []),
    note: note || ''
  })
}

export function updateUser({ id, userName, password, allowedRoutes, note }) {
  // Dynamic query: only update password if a new one is provided
  let sql = 'UPDATE users SET userName = @userName, allowedRoutes = @allowedRoutes, note = @note'
  if (password) {
    sql += ', password = @password'
  }
  sql += ' WHERE id = @id'

  const stmt = db.prepare(sql)
  return stmt.run({
    id,
    userName,
    allowedRoutes: JSON.stringify(allowedRoutes || []),
    note: note || '',
    ...(password ? { password } : {})
  })
}

export function deleteUser(id) {
  const stmt = db.prepare('DELETE FROM users WHERE id = ?')
  return stmt.run(id)
}

export function validateUser(userName, inputPassword) {
  const stmt = db.prepare('SELECT * FROM users WHERE userName = ?')
  const user = stmt.get(userName)

  if (!user) return null

  // Simple comparison (In production, use bcrypt.compare)
  if (user.password === inputPassword) {
    // Return user without password
    const { password: _unused, ...safeUser } = user
    return {
      ...safeUser,
      // The admin sees every page (also pages added by an update) without writing to the database
      allowedRoutes:
        user.userName === 'admin' ? ALL_ROUTES : user.allowedRoutes ? JSON.parse(user.allowedRoutes) : []
    }
  }
  return null
}