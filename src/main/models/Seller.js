import db from '../db'
import { saveImage } from '../imageHandler'
import { cleanupImages } from './imageRefs'

const IMAGE_FIELDS = ['personPhoto', 'idFront', 'idBack', 'fingerprint']

export function initSellerTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sellers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fullName TEXT NOT NULL,
      phones TEXT DEFAULT '[]',
      address TEXT DEFAULT '',
      job TEXT DEFAULT '',
      idNumber TEXT DEFAULT '',
      personPhoto TEXT,
      idFront TEXT,
      idBack TEXT,
      fingerprint TEXT,
      note TEXT DEFAULT '',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)
  db.exec('CREATE INDEX IF NOT EXISTS idx_sellers_name ON sellers(fullName)')
}

// ---------- helpers ----------

export function normalizePhones(phones) {
  if (!Array.isArray(phones)) {
    if (typeof phones === 'string' && phones.trim()) phones = [phones]
    else return []
  }
  const seen = new Set()
  return phones
    .map((p) => String(p || '').trim())
    .filter((p) => {
      if (!p || seen.has(p)) return false
      seen.add(p)
      return true
    })
}

export function parseSeller(row) {
  if (!row) return null
  let phones = []
  try {
    phones = row.phones ? JSON.parse(row.phones) : []
  } catch {
    phones = []
  }
  return { ...row, phones: Array.isArray(phones) ? phones : [] }
}

function cleanSellerInput(data) {
  return {
    fullName: String(data.fullName || '').trim(),
    phones: normalizePhones(data.phones),
    address: String(data.address || '').trim(),
    job: String(data.job || '').trim(),
    idNumber: String(data.idNumber || '').trim(),
    note: String(data.note || '').trim()
  }
}

/** Saves the picture fields of a seller and returns their file names. */
export function saveSellerImages(data) {
  const out = {}
  IMAGE_FIELDS.forEach((f) => {
    out[f] = saveImage(data[f]) || null
  })
  return out
}

// ---------- queries ----------

export function getSellers({ page = 1, pageSize = 10, search = '' } = {}) {
  const offset = (page - 1) * pageSize
  const params = { search: `%${search || ''}%`, limit: pageSize, offset }

  const where = `WHERE s.fullName LIKE @search OR s.phones LIKE @search OR s.idNumber LIKE @search OR s.address LIKE @search`

  const rows = db
    .prepare(
      `SELECT s.*,
        (SELECT COUNT(*) FROM purchases p WHERE p.sellerId = s.id) AS purchaseCount,
        (SELECT MAX(p.date) FROM purchases p WHERE p.sellerId = s.id) AS lastPurchase
       FROM sellers s
       ${where}
       ORDER BY s.updatedAt DESC, s.id DESC
       LIMIT @limit OFFSET @offset`
    )
    .all(params)

  const total = db.prepare(`SELECT COUNT(*) AS c FROM sellers s ${where}`).get(params).c

  return {
    sellers: rows.map(parseSeller),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize))
  }
}

export function getSellerById(id) {
  if (!id) return null
  return parseSeller(db.prepare('SELECT * FROM sellers WHERE id = ?').get(id))
}

/** Quick list used by the autocomplete in the purchase form. */
export function searchSellers(term) {
  const q = String(term || '').trim()
  if (!q) return []
  const like = `%${q}%`
  const rows = db
    .prepare(
      `SELECT s.*,
        (SELECT COUNT(*) FROM purchases p WHERE p.sellerId = s.id) AS purchaseCount,
        (SELECT COUNT(*) FROM sales p WHERE p.sellerId = s.id) AS saleCount
       FROM sellers s
       WHERE s.fullName LIKE @like OR s.phones LIKE @like OR s.idNumber LIKE @like
       ORDER BY s.updatedAt DESC
       LIMIT 15`
    )
    .all({ like })
  return rows.map(parseSeller)
}

// "A 12", "a12" and Arabic digits are the same ID number
const idKey = (v) =>
  String(v || '')
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[\s\-/]/g, '')
    .toLowerCase()

// Extra spaces and Arabic/Kurdish keyboard variants do not make a different name
const nameKey = (v) =>
  String(v || '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

function findByIdNumber(idNumber, exceptId = null) {
  const key = idKey(idNumber)
  if (!key) return null
  const row = db
    .prepare("SELECT * FROM sellers WHERE idNumber <> '' ORDER BY id")
    .all()
    .find((s) => s.id !== exceptId && idKey(s.idNumber) === key)
  return parseSeller(row)
}

function assertIdNumberFree(idNumber, exceptId = null) {
  const other = findByIdNumber(idNumber, exceptId)
  if (other) {
    throw new Error(
      `ژمارەی ناسنامەی ${idNumber} پێشتر بە ناوی "${other.fullName}" تۆمارکراوە. تکایە ژمارەکە ڕاست بکەرەوە.`
    )
  }
}

/**
 * Tells whether saving this seller would change or take over another saved person.
 * Returns null when it is safe, otherwise what the user has to decide:
 *  - idTaken: the ID number is already saved under a different name
 *  - changed: a saved seller was chosen, then the name or ID number was changed
 *  - blocked: a saved seller was chosen with the ID number of somebody else
 * `previous` is the seller already stored in the purchase being edited.
 */
export function checkSellerConflict(input, previous = null) {
  const clean = cleanSellerInput(input || {})
  const chosen = input?.id ? getSellerById(Number(input.id)) : null
  const brief = (type, s) => ({
    type,
    key: [type, s.id, nameKey(clean.fullName), idKey(clean.idNumber)].join('|'),
    saved: { id: s.id, fullName: s.fullName, idNumber: s.idNumber, phones: s.phones }
  })

  if (
    previous &&
    Number(previous.id || 0) === Number(input?.id || 0) &&
    nameKey(previous.fullName) === nameKey(clean.fullName) &&
    idKey(previous.idNumber) === idKey(clean.idNumber)
  ) {
    return null
  }

  if (!chosen) {
    const owner = findByIdNumber(clean.idNumber)
    return owner && nameKey(owner.fullName) !== nameKey(clean.fullName) ? brief('idTaken', owner) : null
  }

  const owner = findByIdNumber(clean.idNumber, chosen.id)
  if (owner) return brief('blocked', owner)
  const newName = nameKey(chosen.fullName) !== nameKey(clean.fullName)
  const newId = clean.idNumber && chosen.idNumber && idKey(chosen.idNumber) !== idKey(clean.idNumber)
  return newName || newId ? brief('changed', chosen) : null
}

/**
 * Finds an existing seller that matches the given data
 * (same ID number, or same name with a shared phone number).
 */
export function findMatchingSeller(data) {
  const clean = cleanSellerInput(data)
  const byId = findByIdNumber(clean.idNumber)
  if (byId) return byId
  if (!clean.fullName) return null
  const sameName = db
    .prepare('SELECT * FROM sellers WHERE lower(trim(fullName)) = lower(?)')
    .all(clean.fullName)
    .map(parseSeller)
    // A different ID number means a different person, even with the same name and phone
    .filter((s) => !clean.idNumber || !s.idNumber || idKey(s.idNumber) === idKey(clean.idNumber))
  if (sameName.length === 0) return null
  if (clean.phones.length === 0) return sameName.length === 1 ? sameName[0] : null
  return sameName.find((s) => s.phones.some((p) => clean.phones.includes(p))) || null
}

export function addSeller(data) {
  const clean = cleanSellerInput(data)
  if (!clean.fullName) throw new Error('ناوی فرۆشیار پێویستە')
  assertIdNumberFree(clean.idNumber)
  const images = saveSellerImages(data)

  const result = db
    .prepare(
      `INSERT INTO sellers (fullName, phones, address, job, idNumber, personPhoto, idFront, idBack, fingerprint, note)
       VALUES (@fullName, @phones, @address, @job, @idNumber, @personPhoto, @idFront, @idBack, @fingerprint, @note)`
    )
    .run({ ...clean, ...images, phones: JSON.stringify(clean.phones) })

  return getSellerById(result.lastInsertRowid)
}

export function updateSeller(data) {
  const old = getSellerById(data.id)
  if (!old) throw new Error('فرۆشیارەکە نەدۆزرایەوە')
  const clean = cleanSellerInput(data)
  if (!clean.fullName) throw new Error('ناوی فرۆشیار پێویستە')
  // Old records that already share an ID number can still be edited
  if (idKey(clean.idNumber) !== idKey(old.idNumber)) assertIdNumberFree(clean.idNumber, old.id)
  const images = saveSellerImages(data)

  db.prepare(
    `UPDATE sellers SET
      fullName = @fullName, phones = @phones, address = @address, job = @job,
      idNumber = @idNumber, personPhoto = @personPhoto, idFront = @idFront,
      idBack = @idBack, fingerprint = @fingerprint, note = @note,
      updatedAt = CURRENT_TIMESTAMP
     WHERE id = @id`
  ).run({ ...clean, ...images, id: old.id, phones: JSON.stringify(clean.phones) })

  // Remove pictures that were replaced (only if no purchase still uses them)
  const replaced = IMAGE_FIELDS.map((f) => old[f]).filter(
    (img) => img && !IMAGE_FIELDS.some((f) => images[f] === img)
  )
  cleanupImages(replaced)

  return getSellerById(old.id)
}

export function deleteSeller(id) {
  const old = getSellerById(id)
  if (!old) return { success: false, error: 'فرۆشیارەکە نەدۆزرایەوە' }

  const count =
    db.prepare('SELECT COUNT(*) AS c FROM purchases WHERE sellerId = ?').get(id).c +
    db.prepare('SELECT COUNT(*) AS c FROM sales WHERE sellerId = ?').get(id).c
  if (count > 0) {
    return {
      success: false,
      error: `ناتوانرێت ئەم فرۆشیارە بسڕدرێتەوە چونکە ${count} کڕین یان فرۆشتنی تۆمارکراوی هەیە. سەرەتا ئەوانە بسڕەوە.`
    }
  }

  db.prepare('DELETE FROM sellers WHERE id = ?').run(id)
  cleanupImages(IMAGE_FIELDS.map((f) => old[f]))
  return { success: true }
}
