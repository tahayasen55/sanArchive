// Every field the shop can show or hide (gear button in the purchase / sale form).
// Only the names of hidden fields are saved, so a field added by an update is visible
// at first. Hiding never deletes anything that was already saved.
export const FIELD_GROUPS = [
  {
    id: 'seller',
    title: 'زانیاری فرۆشیار / کڕیار',
    locked: ['ناوی تەواو'],
    fields: [
      { key: 'seller.phones', label: 'ژمارەکانی مۆبایل' },
      { key: 'seller.idNumber', label: 'ژمارەی ناسنامە / کارت' },
      { key: 'seller.address', label: 'ناونیشان' },
      { key: 'seller.job', label: 'پیشە' },
      { key: 'seller.personPhoto', label: 'وێنەی فرۆشیار' },
      { key: 'seller.idFront', label: 'ناسنامە (ڕووی پێشەوە)' },
      { key: 'seller.idBack', label: 'ناسنامە (ڕووی دواوە)' },
      { key: 'seller.fingerprint', label: 'پەنجەمۆر' }
    ]
  },
  {
    id: 'item',
    title: 'پارچەکان',
    locked: ['کێش'],
    fields: [
      { key: 'item.gold', label: 'ئاڵتوون' },
      { key: 'item.silver', label: 'زیو' },
      { key: 'item.karat', label: 'عەیار (9999 / 999)' },
      { key: 'item.code', label: 'کۆد' },
      { key: 'item.images', label: 'وێنەکانی پارچە' }
    ]
  },
  {
    // Only used while "show prices" is on (FieldsContext)
    id: 'prices',
    title: 'نرخ و پارە',
    fields: [
      { key: 'item.price', label: 'نرخی هەر گرام' },
      { key: 'item.total', label: 'بڕی پارە و کۆی پارە' },
      { key: 'purchase.currency', label: 'هەڵبژاردنی دراو' }
    ]
  },
  {
    id: 'store',
    title: 'ئەو دوکانەی پێشتر لێی کڕیوە (تەنها کڕین)',
    fields: [
      { key: 'store.name', label: 'ناوی دوکان' },
      { key: 'store.phone', label: 'مۆبایلی دوکان' },
      { key: 'store.address', label: 'ناونیشانی دوکان' },
      { key: 'store.receiptNumber', label: 'ژمارەی پسوولەی کۆن' },
      { key: 'store.image', label: 'وێنەی پسوولەی کۆن' }
    ]
  },
  {
    id: 'purchase',
    title: 'کڕین و فرۆشتن',
    fields: [
      { key: 'purchase.date', label: 'بەروار' },
      { key: 'purchase.note', label: 'تێبینییەکان' }
    ]
  }
]

export const SELLER_PHOTOS = [
  { key: 'personPhoto', label: 'وێنەی فرۆشیار' },
  { key: 'idFront', label: 'ناسنامە (ڕووی پێشەوە)' },
  { key: 'idBack', label: 'ناسنامە (ڕووی دواوە)' },
  { key: 'fingerprint', label: 'پەنجەمۆر' }
]

// Money fields: hidden while the shop has not turned prices on
export const PRICE_KEYS = ['item.price', 'item.total', 'purchase.currency']

// Fields that were removed from the form. Old records keep their values, they are just not shown.
export const RETIRED_KEYS = ['item.type', 'item.note', 'item.kg', 'seller.note']

export const groupKeys = (id) => FIELD_GROUPS.find((g) => g.id === id).fields.map((f) => f.key)
