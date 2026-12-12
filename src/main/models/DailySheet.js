import db from '../db'

/**
 * The daily sheet: quick rows of buys and sells, one sheet per day.
 * Every day starts empty; earlier days stay saved and can be opened by date.
 */
export function initDailySheetTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'buy',
      client TEXT DEFAULT '',
      weight REAL DEFAULT 0,
      metal TEXT NOT NULL DEFAULT 'silver',
      karat TEXT DEFAULT '',
      pricePerKg REAL DEFAULT 0,
      currency TEXT DEFAULT 'IQD',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)
  db.exec('CREATE INDEX IF NOT EXISTS idx_daily_entries_day ON daily_entries(day)')
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
const number = (v) => {
  const n = parseFloat(v)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

const clean = (e) => ({
  kind: e.kind === 'sell' ? 'sell' : 'buy',
  client: String(e.client || '').trim(),
  weight: number(e.weight),
  metal: e.metal === 'gold' ? 'gold' : 'silver',
  karat: String(e.karat || '').trim(),
  pricePerKg: number(e.pricePerKg),
  currency: e.currency === 'USD' ? 'USD' : 'IQD'
})

export function getDailyEntries(day) {
  if (!DAY.test(day || '')) throw new Error('بەروار هەڵەیە')
  return db.prepare('SELECT * FROM daily_entries WHERE day = ? ORDER BY id').all(day)
}

/** Days that have rows, newest first (for the "earlier days" list). */
export function getDailyDays() {
  return db
    .prepare('SELECT day, COUNT(*) AS count FROM daily_entries GROUP BY day ORDER BY day DESC LIMIT 60')
    .all()
}

export function addDailyEntry(entry) {
  if (!DAY.test(entry?.day || '')) throw new Error('بەروار هەڵەیە')
  const row = { ...clean(entry), day: entry.day }
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO daily_entries (day, kind, client, weight, metal, karat, pricePerKg, currency)
       VALUES (@day, @kind, @client, @weight, @metal, @karat, @pricePerKg, @currency)`
    )
    .run(row)
  return db.prepare('SELECT * FROM daily_entries WHERE id = ?').get(lastInsertRowid)
}

export function updateDailyEntry(entry) {
  if (!entry?.id) throw new Error('ڕیزەکە نەدۆزرایەوە')
  db.prepare(
    `UPDATE daily_entries SET kind = @kind, client = @client, weight = @weight, metal = @metal,
       karat = @karat, pricePerKg = @pricePerKg, currency = @currency, updatedAt = CURRENT_TIMESTAMP
     WHERE id = @id`
  ).run({ ...clean(entry), id: entry.id })
  return db.prepare('SELECT * FROM daily_entries WHERE id = ?').get(entry.id)
}

export function deleteDailyEntry(id) {
  db.prepare('DELETE FROM daily_entries WHERE id = ?').run(id)
  return { success: true }
}
