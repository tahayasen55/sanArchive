import db from '../db'

// Define the default settings from your backup
const defaultSettings = {
  id: 1,
  companyName: 'دوکانی زێر و زیو',
  address: '',
  headlineOne: 'بۆ کڕین و فرۆشتنی زێر و زیو',
  headlineTwo: '',
  note: '',
  phone1: '',
  phone2: '',
  logo: '',
  socialMedia: '{}',
  defaultCurrency: 'IQD',
  currencyExchangeRate: 1500,
  defaultLanguage: 'ckb',
  printers: '[]',
  policyText1:
    'من وەک فرۆشیاری ناوبراو لە سەرەوە دان بەوەدا دەنێم کە ئەو زێڕ و زیوانەی لەم پسوولەیەدا هاتوون موڵکی تایبەتی خۆمن و دوورن لە هەر گومان و ناکۆکییەک',
  policyText2:
    'هەموو بەرپرسیارێتییەکی یاسایی لە ئەستۆ دەگرم ئەگەر دەرکەوت کە پارچەکان دزراون یان موڵکی کەسێکی ترن',
  policyText3:
    'هەموو ئەو بڕە پارەیەی لە سەرەوە هاتووە وەرمگرتووە و دوای واژووکردن مافی داواکردنی هیچ بڕە پارەیەکی زیادەم نییە',
  policyText4: ''
}

// 1. Initialize Table
export function initSettingsTable() {
  // Create table if it doesn't exist
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      companyName TEXT,
      address TEXT,
      headlineOne TEXT, 
      headlineTwo TEXT, 
      note TEXT,
      phone1 TEXT,
      phone2 TEXT,
      logo TEXT,
      socialMedia TEXT,
      defaultCurrency TEXT DEFAULT 'IQD',
      currencyExchangeRate REAL DEFAULT 1500,
      defaultLanguage TEXT DEFAULT 'ckb',
      printers TEXT DEFAULT '[]',
      policyText1 TEXT DEFAULT '',
      policyText2 TEXT DEFAULT '',
      policyText3 TEXT DEFAULT '',
      policyText4 TEXT DEFAULT '',
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // --- Robust Migrations ---
  const columns = db.pragma('table_info(settings)').map((c) => c.name)

  if (!columns.includes('defaultCurrency'))
    db.exec("ALTER TABLE settings ADD COLUMN defaultCurrency TEXT DEFAULT 'IQD'")
  if (!columns.includes('currencyExchangeRate'))
    db.exec('ALTER TABLE settings ADD COLUMN currencyExchangeRate REAL DEFAULT 1500')
  if (!columns.includes('defaultLanguage'))
    db.exec("ALTER TABLE settings ADD COLUMN defaultLanguage TEXT DEFAULT 'ckb'")
  if (!columns.includes('printers'))
    db.exec("ALTER TABLE settings ADD COLUMN printers TEXT DEFAULT '[]'")
  if (!columns.includes('headlineOne'))
    db.exec("ALTER TABLE settings ADD COLUMN headlineOne TEXT DEFAULT ''")
  if (!columns.includes('headlineTwo'))
    db.exec("ALTER TABLE settings ADD COLUMN headlineTwo TEXT DEFAULT ''")

  // Names of the form fields the shop does not use (see renderer utils/fields.js)
  // Prices start hidden; the shop turns them on in the fields popup
  if (!columns.includes('showPrices'))
    db.exec('ALTER TABLE settings ADD COLUMN showPrices INTEGER DEFAULT 0')
  if (!columns.includes('hiddenFields'))
    db.exec("ALTER TABLE settings ADD COLUMN hiddenFields TEXT DEFAULT '[]'")

  if (!columns.includes('policyText1'))
    db.exec("ALTER TABLE settings ADD COLUMN policyText1 TEXT DEFAULT ''")
  if (!columns.includes('policyText2'))
    db.exec("ALTER TABLE settings ADD COLUMN policyText2 TEXT DEFAULT ''")
  if (!columns.includes('policyText3'))
    db.exec("ALTER TABLE settings ADD COLUMN policyText3 TEXT DEFAULT ''")
  if (!columns.includes('policyText4'))
    db.exec("ALTER TABLE settings ADD COLUMN policyText4 TEXT DEFAULT ''")

  // --- CHECK & SEED DATA ---
  // Check if row 1 exists
  const existingRow = db.prepare('SELECT * FROM settings WHERE id = 1').get()

  if (!existingRow) {
    // Only a brand new database gets default settings
    insertDefaultSettings()
  }

  switchToKurdishOnce()
}

// The first version of this app was seeded in Arabic. Runs one time only, and only
// replaces text the shop never changed, so anything typed in Settings is kept.
const ARABIC_SEED = {
  companyName: 'محل الذهب والفضة',
  headlineOne: 'لشراء وبيع الذهب والفضة',
  policyText1:
    'أقر أنا البائع المذكور أعلاه بأن المصوغات المذكورة في هذا السند ملكي الخاص وخالية من أي شبهة أو نزاع',
  policyText2: 'أتحمل كامل المسؤولية القانونية في حال ثبوت أن المصوغات مسروقة أو مملوكة لشخص آخر',
  policyText3: 'استلمت كامل المبلغ المذكور أعلاه ولا يحق لي المطالبة بأي مبلغ إضافي بعد التوقيع',
  defaultLanguage: 'ar'
}

function switchToKurdishOnce() {
  if (db.pragma('user_version', { simple: true }) >= 1) return
  db.transaction(() => {
    Object.entries(ARABIC_SEED).forEach(([column, arabic]) => {
      db.prepare(`UPDATE settings SET ${column} = ? WHERE id = 1 AND ${column} = ?`).run(
        defaultSettings[column],
        arabic
      )
    })
    db.pragma('user_version = 1')
  })()
}

function insertDefaultSettings() {
  const stmt = db.prepare(`
    INSERT INTO settings (
      id, companyName, address, headlineOne, headlineTwo, note, phone1, phone2, logo, 
      socialMedia, defaultCurrency, currencyExchangeRate, defaultLanguage, printers, 
      policyText1, policyText2, policyText3, policyText4
    ) VALUES (
      @id, @companyName, @address, @headlineOne, @headlineTwo, @note, @phone1, @phone2, @logo,
      @socialMedia, @defaultCurrency, @currencyExchangeRate, @defaultLanguage, @printers,
      @policyText1, @policyText2, @policyText3, @policyText4
    )
  `)
  stmt.run(defaultSettings)
  console.log('Settings inserted from backup.')
}

const parseList = (text) => {
  try {
    const list = JSON.parse(text || '[]')
    return Array.isArray(list) ? list.filter((v) => typeof v === 'string') : []
  } catch {
    return []
  }
}

/** Which fields are hidden and the currency of a new purchase. Saved apart from the shop information. */
export function updateFormSettings({ hiddenFields, defaultCurrency, showPrices }) {
  db.prepare(
    'UPDATE settings SET hiddenFields = ?, defaultCurrency = ?, showPrices = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = 1'
  ).run(
    JSON.stringify(Array.isArray(hiddenFields) ? [...new Set(hiddenFields.map(String))] : []),
    defaultCurrency === 'USD' ? 'USD' : 'IQD',
    showPrices ? 1 : 0
  )
  return getSettings()
}

// 2. Operations
export function getSettings() {
  const stmt = db.prepare('SELECT * FROM settings WHERE id = 1')
  const result = stmt.get()

  if (result) {
    return {
      ...result,
      hiddenFields: parseList(result.hiddenFields),
      showPrices: !!result.showPrices,
      headlineOne: result.headlineOne || '',
      headlineTwo: result.headlineTwo || '',
      socialMedia: result.socialMedia ? JSON.parse(result.socialMedia) : {},
      printers: result.printers ? JSON.parse(result.printers) : [],
      policyText1: result.policyText1 || '',
      policyText2: result.policyText2 || '',
      policyText3: result.policyText3 || '',
      policyText4: result.policyText4 || ''
    }
  }
  return {}
}

export function updateSettings(data) {
  const {
    companyName,
    address,
    headlineOne,
    headlineTwo,
    note,
    phone1,
    phone2,
    logo,
    socialMedia,
    currencyExchangeRate,
    defaultLanguage,
    printers,
    policyText1,
    policyText2,
    policyText3,
    policyText4
  } = data

  const stmt = db.prepare(`
    UPDATE settings 
    SET companyName = @companyName,
        address = @address,
        headlineOne = @headlineOne,
        headlineTwo = @headlineTwo,
        note = @note,
        phone1 = @phone1,
        phone2 = @phone2,
        logo = @logo,
        socialMedia = @socialMedia,
        currencyExchangeRate = @currencyExchangeRate,
        defaultLanguage = @defaultLanguage,
        printers = @printers,
        policyText1 = @policyText1,
        policyText2 = @policyText2,
        policyText3 = @policyText3,
        policyText4 = @policyText4,
        updatedAt = CURRENT_TIMESTAMP
    WHERE id = 1
  `)

  return stmt.run({
    companyName: companyName || '',
    address: address || '',
    headlineOne: headlineOne || '',
    headlineTwo: headlineTwo || '',
    note: note || '',
    phone1: phone1 || '',
    phone2: phone2 || '',
    logo: logo || '',
    socialMedia: JSON.stringify(socialMedia || {}),
    currencyExchangeRate: currencyExchangeRate || 1500,
    defaultLanguage: defaultLanguage || 'ckb',
    printers: JSON.stringify(printers || []),
    policyText1: policyText1 || '',
    policyText2: policyText2 || '',
    policyText3: policyText3 || '',
    policyText4: policyText4 || ''
  })
}
