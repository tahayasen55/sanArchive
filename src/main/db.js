import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'fs'
import { DATA_DIR } from './paths'

const DB_NAME = 'my-database.db'

// Installed app: the client's data folder. Development: a private "dev-data" folder
// in the project, which is never committed and never packed into the installer.
function resolveDbPath() {
  if (app.isPackaged) return join(DATA_DIR, DB_NAME)

  const dir = join(app.getAppPath(), 'dev-data')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  const target = join(dir, DB_NAME)

  // Older versions kept the development database in the project root: copy it once
  const oldDb = join(app.getAppPath(), DB_NAME)
  if (!existsSync(target) && existsSync(oldDb)) {
    const source = new Database(oldDb)
    source.prepare('VACUUM INTO ?').run(target)
    source.close()
  }
  return target
}

const db = new Database(resolveDbPath())

// Enable Write-Ahead Logging for better concurrency/performance
db.pragma('journal_mode = WAL')

/**
 * The first time a new version runs, keep a full copy of the database BEFORE that
 * version does anything with it. Must be called before any table is initialised.
 */
export function backupBeforeNewVersion() {
  const marker = join(DATA_DIR, 'last-version.txt')
  const version = app.getVersion()
  try {
    const last = existsSync(marker) ? readFileSync(marker, 'utf-8').trim() : ''
    if (last === version) return

    const hasData = db.prepare("SELECT COUNT(*) AS c FROM sqlite_master WHERE type = 'table'").get().c > 0
    if (hasData) {
      const dir = join(DATA_DIR, 'auto-backups')
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
      const target = join(dir, `before-v${version}-${Date.now()}.db`)
      db.prepare('VACUUM INTO ?').run(target)
      console.log('Backup before new version:', target)

      // Keep the newest 10
      const stamp = (f) => Number(f.match(/-(\d+)\.db$/)?.[1] || 0)
      readdirSync(dir)
        .filter((f) => f.startsWith('before-v') && f.endsWith('.db'))
        .sort((a, b) => stamp(b) - stamp(a))
        .slice(10)
        .forEach((f) => unlinkSync(join(dir, f)))
    }
    writeFileSync(marker, version)
  } catch (error) {
    console.error('Backup before new version failed:', error)
  }
}

export default db
