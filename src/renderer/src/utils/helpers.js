// Shared helpers for the gold / silver purchase app

/** Returns a src usable in <img> for a stored file name or a fresh data URL. */
export const imgSrc = (value) => {
  if (!value) return ''
  if (value.startsWith('data:') || value.startsWith('blob:')) return value
  if (value.startsWith('app-image://')) return value
  return `app-image://img/${encodeURIComponent(value)}`
}

/** Clean error text (removes the long "Error invoking remote method" prefix). */
export const errMsg = (err) => {
  const text = String(err?.message || err || 'هەڵەیەکی نەزانراو')
  const parts = text.split('Error: ')
  return parts[parts.length - 1]
}

/**
 * Resizes and compresses a picture so the disk does not fill up.
 * Accepts a File/Blob or a data URL, returns a JPEG data URL.
 */
export const compressImage = (input, maxSize = 1600, quality = 0.85) =>
  new Promise((resolve, reject) => {
    const load = (src) => {
      const img = new Image()
      img.onload = () => {
        let { width, height } = img
        const scale = Math.min(1, maxSize / Math.max(width, height))
        width = Math.round(width * scale)
        height = Math.round(height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.onerror = () => reject(new Error('نەتوانرا وێنەکە بخوێندرێتەوە'))
      img.src = src
    }

    if (typeof input === 'string') return load(input)
    if (!input || !input.type?.startsWith('image/')) return reject(new Error('فایلەکە وێنە نییە'))
    const reader = new FileReader()
    reader.onload = () => load(reader.result)
    reader.onerror = () => reject(new Error('نەتوانرا فایلەکە بخوێندرێتەوە'))
    reader.readAsDataURL(input)
  })

/** Kurdish / Arabic digits become 0-9. */
export const toLatin = (v) =>
  String(v ?? '')
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))

/** Keeps only a valid number while typing. In money a comma separates thousands, elsewhere it is the decimal point. */
export const cleanNumber = (v, money = false) => {
  let t = toLatin(v).replace(/٬/g, '').replace(/٫/g, '.')
  t = money ? t.replace(/[,،]/g, '') : t.replace(/[,،]/g, '.')
  t = t.replace(/[^\d.]/g, '')
  const dot = t.indexOf('.')
  if (dot > -1) t = t.slice(0, dot + 1) + t.slice(dot + 1).replace(/\./g, '')
  return t.startsWith('.') ? `0${t}` : t
}

export const num = (v) => {
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : 0
}

export const round = (v, digits = 3) => {
  const f = Math.pow(10, digits)
  return Math.round(num(v) * f) / f
}

/** Weight in grams of one item. */
export const toGrams = (item) => (item?.unit === 'kg' ? num(item.weight) * 1000 : num(item?.weight))

/** "1,250.5 غم" or "2.5 كغم" when the weight is large. */
export const fmtWeight = (grams, lang = 'ckb') => {
  const g = num(grams)
  if (!g) return '-'
  const gLabel = lang === 'ckb' ? 'گم' : 'غم'
  const kgLabel = lang === 'ckb' ? 'کگم' : 'كغم'
  if (g >= 1000) return `${round(g / 1000, 3).toLocaleString('en-US')} ${kgLabel}`
  return `${round(g, 3).toLocaleString('en-US')} ${gLabel}`
}

export const fmtMoney = (val, currency = 'IQD') => {
  const n = num(val)
  if (!n) return '-'
  const text = n.toLocaleString('en-US', { maximumFractionDigits: 2 })
  return currency === 'USD' ? `$${text}` : `${text} دینار`
}

export const fmtDate = (val) => (val ? String(val).slice(0, 10) : '-')

export const getLocalDatetime = () => {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
}

export const getLocalDateString = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

export const METALS = {
  gold: { label: 'زێر', labelCkb: 'زێر', color: 'amber' },
  silver: { label: 'زیو', labelCkb: 'زیو', color: 'slate' }
}

// Purities in the buy / sell form: gold 9999 / 925, silver also has its own types (پاڵم، مەڕمەڕە، نادیر)
export const KARATS = ['9999', '999']
export const KARATS_BY_METAL = {
  gold: ['9999', '925'],
  silver: ['9999', 'پاڵم', 'مەڕمەڕە', 'نادیر', '999']
}
export const karatsFor = (metal) => KARATS_BY_METAL[metal] || KARATS
// Types on the daily sheet
export const DAILY_KARATS = {
  silver: ['9999', 'پاڵم', 'مەڕمەڕە', 'نادیر'],
  gold: ['925', '999', 'لیرە']
}
export const DEFAULT_KARAT = { gold: '9999', silver: '9999' }
