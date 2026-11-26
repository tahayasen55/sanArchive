import db from '../db'
import { saveImage, saveImageList } from '../imageHandler'
import { cleanupImages } from './imageRefs'
import {
  normalizePhones,
  findMatchingSeller,
  checkSellerConflict,
  getSellerById,
  saveSellerImages
} from './Seller'

// Purchases and sales are kept in two tables with the same columns, so each has its own numbers.
// CREATE TABLE IF NOT EXISTS never touches a table that already has data.
const createDocTable = (table) => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ${table} (
      invoiceNumber INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT,
      currency TEXT DEFAULT 'IQD',
      sellerId INTEGER,
      sellerName TEXT DEFAULT '',
      sellerPhones TEXT DEFAULT '',
      sellerIdNumber TEXT DEFAULT '',
      seller TEXT,
      previousStore TEXT,
      items TEXT DEFAULT '[]',
      itemCodes TEXT DEFAULT '',
      itemCount INTEGER DEFAULT 0,
      totalGoldWeight REAL DEFAULT 0,
      totalSilverWeight REAL DEFAULT 0,
      totalAmount REAL DEFAULT 0,
      note TEXT DEFAULT '',
      creatorName TEXT DEFAULT '',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)
  db.exec(`CREATE INDEX IF NOT EXISTS idx_${table}_date ON ${table}(date)`)
  db.exec(`CREATE INDEX IF NOT EXISTS idx_${table}_seller ON ${table}(sellerId)`)
}

export function initPurchaseTable() {
  createDocTable('purchases')
  createDocTable('sales')
}

// ---------- helpers ----------

const num = (v) => {
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : 0
}

/** Current local date-time as "YYYY-MM-DDTHH:mm" */
const localNow = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

const round = (v, digits = 3) => {
  const f = Math.pow(10, digits)
  return Math.round(num(v) * f) / f
}

const safeJSON = (text, fallback) => {
  if (!text) return fallback
  try {
    const v = JSON.parse(text)
    return v ?? fallback
  } catch {
    return fallback
  }
}

/** Weight of an item converted to grams. */
export const toGrams = (item) => (item.unit === 'kg' ? num(item.weight) * 1000 : num(item.weight))

function parsePurchase(row) {
  if (!row) return null
  return {
    ...row,
    seller: safeJSON(row.seller, {}),
    previousStore: safeJSON(row.previousStore, {}),
    items: safeJSON(row.items, [])
  }
}

/** Gives a code ("<purchase number>-<n>") to new items that were left without one. */
function fillCodes(items, sourceItems, invoiceNumber) {
  const wanted = new Set((sourceItems || []).filter((it) => it.autoCode).map((it) => it.id))
  const used = new Set(items.map((it) => it.code).filter(Boolean))
  items.forEach((it, index) => {
    if (it.code || !wanted.has(it.id)) return
    let n = index + 1
    while (used.has(`${invoiceNumber}-${n}`)) n++
    it.code = `${invoiceNumber}-${n}`
    used.add(it.code)
  })
  return items
}

function cleanItems(items) {
  if (!Array.isArray(items)) return []
  return items
    .map((it, index) => {
      const metal = it.metal === 'silver' ? 'silver' : 'gold'
      const weight = round(it.weight)
      const price = round(it.price, 2)
      let total = round(it.total, 2)
      if (!total && weight && price) total = round(weight * price, 2)
      return {
        id: it.id || `${Date.now()}-${index}`,
        metal,
        type: String(it.type || '').trim(),
        karat: String(it.karat || '').trim(),
        code: String(it.code || '').trim(),
        weight,
        unit: it.unit === 'kg' ? 'kg' : 'g',
        price,
        total,
        note: String(it.note || '').trim(),
        images: saveImageList(it.images)
      }
    })
    .filter((it) => it.weight > 0 || it.type || it.code || it.images.length > 0)
}

function cleanStore(store) {
  const s = store || {}
  return {
    name: String(s.name || '').trim(),
    phone: String(s.phone || '').trim(),
    address: String(s.address || '').trim(),
    receiptNumber: String(s.receiptNumber || '').trim(),
    image: saveImage(s.image) || null
  }
}

function collectImages(p) {
  if (!p) return []
  const s = p.seller || {}
  const list = [s.personPhoto, s.idFront, s.idBack, s.fingerprint, p.previousStore?.image]
  ;(p.items || []).forEach((it) => (it.images || []).forEach((img) => list.push(img)))
  return list.filter(Boolean)
}

/** Everything a purchase or a sale can do. The two only differ in their table and their words. */
function makeDocs({ table: T, name, person }) {
  function validate(data) {
    const name = String(data?.seller?.fullName || '').trim()
    if (!name) throw new Error(`تکایە ناوی ${person} بنووسە`)
    const items = Array.isArray(data.items) ? data.items : []
    const valid = items.filter((it) => num(it.weight) > 0)
    if (valid.length === 0) throw new Error('تکایە لانیکەم یەک پارچە لەگەڵ کێشەکەی زیاد بکە')
  }

  /** What the user must confirm about the seller before this purchase can be saved. */
  function checkPurchaseSeller(data) {
    const old = data?.invoiceNumber ? getPurchaseById(data.invoiceNumber) : null
    const previous = old ? { ...old.seller, id: old.sellerId || old.seller?.id } : null
    return checkSellerConflict(data?.seller || {}, previous)
  }

  // Never trust the screen alone: without the user's answer to exactly this
  // conflict, nothing is saved.
  function assertSellerConfirmed(data) {
    const conflict = checkPurchaseSeller(data)
    if (!conflict) return
    if (conflict.type === 'blocked') {
      throw new Error(`ژمارەی ناسنامەکە هی "${conflict.saved.fullName}" ـە. تکایە ژمارەکە ڕاست بکەرەوە.`)
    }
    if (data.sellerConfirmed !== conflict.key) {
      throw new Error(`تکایە دڵنیابەرەوە لە ${person}ەکە: "${conflict.saved.fullName}"`)
    }
  }

  /**
   * Creates or updates the seller record and returns the seller snapshot that
   * will be stored inside the purchase.
   */
  function resolveSeller(sellerInput, { updateMaster }) {
    const images = saveSellerImages(sellerInput)
    const snapshot = {
      fullName: String(sellerInput.fullName || '').trim(),
      phones: normalizePhones(sellerInput.phones),
      address: String(sellerInput.address || '').trim(),
      job: String(sellerInput.job || '').trim(),
      idNumber: String(sellerInput.idNumber || '').trim(),
      ...images
    }

    let sellerId = sellerInput.id ? Number(sellerInput.id) : null
    let existing = sellerId ? getSellerById(sellerId) : null
    if (!existing) {
      existing = findMatchingSeller(snapshot)
      sellerId = existing ? existing.id : null
    }

    if (!existing) {
      const r = db
        .prepare(
          `INSERT INTO sellers (fullName, phones, address, job, idNumber, personPhoto, idFront, idBack, fingerprint, note)
           VALUES (@fullName, @phones, @address, @job, @idNumber, @personPhoto, @idFront, @idBack, @fingerprint, '')`
        )
        .run({ ...snapshot, phones: JSON.stringify(snapshot.phones) })
      sellerId = Number(r.lastInsertRowid)
    } else if (updateMaster) {
      // Keep the newest information on the seller card. Never erase a picture
      // or phone that already exists there.
      const merged = {
        id: existing.id,
        // Found by ID number: keep the saved name, it is only changed on purpose
        fullName: sellerInput.id ? snapshot.fullName || existing.fullName : existing.fullName,
        phones: normalizePhones([...snapshot.phones, ...existing.phones]),
        address: snapshot.address || existing.address,
        job: snapshot.job || existing.job,
        idNumber: snapshot.idNumber || existing.idNumber,
        personPhoto: snapshot.personPhoto || existing.personPhoto,
        idFront: snapshot.idFront || existing.idFront,
        idBack: snapshot.idBack || existing.idBack,
        fingerprint: snapshot.fingerprint || existing.fingerprint
      }
      db.prepare(
        `UPDATE sellers SET fullName=@fullName, phones=@phones, address=@address, job=@job,
          idNumber=@idNumber, personPhoto=@personPhoto, idFront=@idFront, idBack=@idBack,
          fingerprint=@fingerprint, updatedAt=CURRENT_TIMESTAMP WHERE id=@id`
      ).run({ ...merged, phones: JSON.stringify(merged.phones) })
    }

    return { ...snapshot, id: sellerId }
  }

  function buildRow(data, seller, invoiceNumber) {
    const items = fillCodes(cleanItems(data.items), data.items, invoiceNumber)
    const previousStore = cleanStore(data.previousStore)

    let gold = 0
    let silver = 0
    let amount = 0
    items.forEach((it) => {
      if (it.metal === 'silver') silver += toGrams(it)
      else gold += toGrams(it)
      amount += num(it.total)
    })

    return {
      date: data.date || localNow(),
      currency: data.currency === 'USD' ? 'USD' : 'IQD',
      sellerId: seller.id,
      sellerName: seller.fullName,
      sellerPhones: seller.phones.join(' , '),
      sellerIdNumber: seller.idNumber || '',
      seller: JSON.stringify(seller),
      previousStore: JSON.stringify(previousStore),
      items: JSON.stringify(items),
      itemCodes: items.map((i) => i.code).filter(Boolean).join(' , '),
      itemCount: items.length,
      totalGoldWeight: round(gold),
      totalSilverWeight: round(silver),
      totalAmount: round(amount, 2),
      note: String(data.note || '').trim(),
      creatorName: String(data.creatorName || '').trim()
    }
  }

  // ---------- queries ----------

  function buildWhere(params) {
    const {
      search = '',
      invoiceId,
      sellerName,
      phoneNumber,
      itemCode,
      metal,
      dateStart,
      dateEnd,
      sellerId
    } = params || {}

    let where = 'WHERE 1=1'
    const sql = {}

    if (search) {
      where += ` AND (CAST(invoiceNumber AS TEXT) LIKE @search OR sellerName LIKE @search OR sellerPhones LIKE @search
        OR sellerIdNumber LIKE @search OR itemCodes LIKE @search OR note LIKE @search OR previousStore LIKE @search
        OR items LIKE @search)`
      sql.search = `%${search}%`
    }
    if (invoiceId) {
      where += ' AND invoiceNumber = @invoiceId'
      sql.invoiceId = Number(invoiceId) || 0
    }
    if (sellerId) {
      where += ' AND sellerId = @sellerId'
      sql.sellerId = Number(sellerId) || 0
    }
    if (sellerName) {
      where += ' AND sellerName LIKE @sellerName'
      sql.sellerName = `%${sellerName}%`
    }
    if (phoneNumber) {
      where += ' AND sellerPhones LIKE @phoneNumber'
      sql.phoneNumber = `%${phoneNumber}%`
    }
    if (itemCode) {
      where += ' AND itemCodes LIKE @itemCode'
      sql.itemCode = `%${itemCode}%`
    }
    if (metal === 'gold') where += ' AND totalGoldWeight > 0'
    if (metal === 'silver') where += ' AND totalSilverWeight > 0'
    if (dateStart) {
      where += ' AND date >= @dateStart'
      sql.dateStart = dateStart
    }
    if (dateEnd) {
      where += ' AND date <= @dateEnd'
      sql.dateEnd = `${dateEnd}T23:59:59`
    }
    return { where, sql }
  }

  function getPurchases(params = {}) {
    const page = Number(params.page) || 1
    const pageSize = Number(params.pageSize) || 10
    const offset = (page - 1) * pageSize
    const { where, sql } = buildWhere(params)

    const rows = db
      .prepare(
        `SELECT * FROM ${T} ${where} ORDER BY invoiceNumber DESC LIMIT @limit OFFSET @offset`
      )
      .all({ ...sql, limit: pageSize, offset })

    const summary = db
      .prepare(
        `SELECT COUNT(*) AS count,
          COALESCE(SUM(totalGoldWeight), 0) AS gold,
          COALESCE(SUM(totalSilverWeight), 0) AS silver,
          COALESCE(SUM(CASE WHEN currency = 'USD' THEN totalAmount ELSE 0 END), 0) AS usd,
          COALESCE(SUM(CASE WHEN currency = 'IQD' THEN totalAmount ELSE 0 END), 0) AS iqd
         FROM ${T} ${where}`
      )
      .get(sql)

    return {
      data: rows.map(parsePurchase),
      total: summary.count,
      summary,
      page,
      totalPages: Math.max(1, Math.ceil(summary.count / pageSize))
    }
  }

  function getPurchaseById(id) {
    return parsePurchase(db.prepare(`SELECT * FROM ${T} WHERE invoiceNumber = ?`).get(id))
  }

  function getPrevPurchase(currentId) {
    return parsePurchase(
      db
        .prepare(`SELECT * FROM ${T} WHERE invoiceNumber < ? ORDER BY invoiceNumber DESC LIMIT 1`)
        .get(currentId)
    )
  }

  function getNextPurchase(currentId) {
    return parsePurchase(
      db
        .prepare(`SELECT * FROM ${T} WHERE invoiceNumber > ? ORDER BY invoiceNumber ASC LIMIT 1`)
        .get(currentId)
    )
  }

  function getNextPurchaseId() {
    const r = db.prepare(`SELECT MAX(invoiceNumber) AS maxId FROM ${T}`).get()
    return (r.maxId || 0) + 1
  }

  const addPurchase = (data) => {
    validate(data)
    assertSellerConfirmed(data)
    const tx = db.transaction(() => {
      const seller = resolveSeller(data.seller || {}, { updateMaster: true })
      const invoiceNumber = getNextPurchaseId()
      const row = buildRow(data, seller, invoiceNumber)
      db.prepare(
        `INSERT INTO ${T} (invoiceNumber, date, currency, sellerId, sellerName, sellerPhones, sellerIdNumber,
          seller, previousStore, items, itemCodes, itemCount, totalGoldWeight, totalSilverWeight, totalAmount,
          note, creatorName)
         VALUES (@invoiceNumber, @date, @currency, @sellerId, @sellerName, @sellerPhones, @sellerIdNumber,
          @seller, @previousStore, @items, @itemCodes, @itemCount, @totalGoldWeight, @totalSilverWeight, @totalAmount,
          @note, @creatorName)`
      ).run({ ...row, invoiceNumber })
      return invoiceNumber
    })
    const id = tx()
    return getPurchaseById(id)
  }

  const updatePurchase = (data) => {
    validate(data)
    const old = getPurchaseById(data.invoiceNumber)
    if (!old) throw new Error(`${name}ەکە نەدۆزرایەوە`)
    assertSellerConfirmed(data)

    const tx = db.transaction(() => {
      const seller = resolveSeller(data.seller || {}, { updateMaster: false })
      const row = buildRow({ ...data, creatorName: data.creatorName || old.creatorName }, seller, old.invoiceNumber)
      db.prepare(
        `UPDATE ${T} SET date=@date, currency=@currency, sellerId=@sellerId, sellerName=@sellerName,
          sellerPhones=@sellerPhones, sellerIdNumber=@sellerIdNumber, seller=@seller, previousStore=@previousStore,
          items=@items, itemCodes=@itemCodes, itemCount=@itemCount, totalGoldWeight=@totalGoldWeight,
          totalSilverWeight=@totalSilverWeight, totalAmount=@totalAmount, note=@note, creatorName=@creatorName,
          updatedAt=CURRENT_TIMESTAMP
         WHERE invoiceNumber=@invoiceNumber`
      ).run({ ...row, invoiceNumber: old.invoiceNumber })
    })
    tx()

    const updated = getPurchaseById(old.invoiceNumber)
    const stillUsed = new Set(collectImages(updated))
    cleanupImages(collectImages(old).filter((img) => !stillUsed.has(img)))
    return updated
  }

  function deletePurchase(id) {
    const old = getPurchaseById(id)
    if (!old) return { success: false, error: `${name}ەکە نەدۆزرایەوە` }
    db.prepare(`DELETE FROM ${T} WHERE invoiceNumber = ?`).run(id)
    cleanupImages(collectImages(old))
    return { success: true }
  }

  /** Item types, stores and the last price of every karat already used, for suggestions in the form. */
  function getItemSuggestions() {
    const types = new Set()
    const stores = new Set()
    const lastPrices = {}
    const rows = db.prepare(`SELECT items, previousStore, currency FROM ${T} ORDER BY invoiceNumber DESC LIMIT 500`).all()
    rows.forEach((r) => {
      safeJSON(r.items, []).forEach((it) => {
        if (it.type) types.add(it.type)
        const key = [it.metal, it.karat, it.unit, r.currency].join('|')
        if (num(it.price) > 0 && !lastPrices[key]) lastPrices[key] = it.price
      })
      const s = safeJSON(r.previousStore, {})
      if (s.name) stores.add(s.name)
    })
    return { types: [...types], stores: [...stores], lastPrices }
  }

  return { checkPurchaseSeller, getPurchases, getPurchaseById, getPrevPurchase, getNextPurchase, getNextPurchaseId, addPurchase, updatePurchase, deletePurchase, getItemSuggestions }
}

export const DOCS = {
  buy: makeDocs({ table: 'purchases', name: 'کڕین', person: 'فرۆشیار' }),
  sell: makeDocs({ table: 'sales', name: 'فرۆشتن', person: 'کڕیار' })
}
