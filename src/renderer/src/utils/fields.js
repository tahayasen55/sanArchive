// Every field the shop can show or hide (gear button in the purchase form).
// Only the names of hidden fields are saved, so a field added by an update is visible
// at first. Hiding never deletes anything that was already saved.
export const FIELD_GROUPS = [
  {
    id: 'seller',
    title: 'زانیاری فرۆشیار',
    locked: ['ناوی تەواو'],
    fields: [
      { key: 'seller.phones', label: 'ژمارەکانی مۆبایل' },
      { key: 'seller.idNumber', label: 'ژمارەی ناسنامە / کارت' },
      { key: 'seller.address', label: 'ناونیشان' },
      { key: 'seller.job', label: 'پیشە' },
      { key: 'seller.personPhoto', label: 'وێنەی فرۆشیار' },
      { key: 'seller.idFront', label: 'ناسنامە (ڕووی پێشەوە)' },
      { key: 'seller.idBack', label: 'ناسنامە (ڕووی دواوە)' },
      { key: 'seller.fingerprint', label: 'پەنجەمۆر' },
      { key: 'seller.note', label: 'تێبینی فرۆشیار (پەڕەی فرۆشیاران)' }
    ]
  },
  {
    id: 'item',
    title: 'پارچەکان',
    locked: ['کێش'],
    fields: [
      { key: 'item.gold', label: 'ئاڵتوون' },
      { key: 'item.silver', label: 'زیو' },
      { key: 'item.type', label: 'جۆری پارچە' },
      { key: 'item.karat', label: 'عەیار / پاکی' },
      { key: 'item.code', label: 'کۆد' },
      { key: 'item.kg', label: 'یەکەی کیلۆ' },
      { key: 'item.price', label: 'نرخی هەر گرام / کیلۆ' },
      { key: 'item.total', label: 'بڕی پارە و کۆی پارە' },
      { key: 'item.images', label: 'وێنەکانی پارچە' },
      { key: 'item.note', label: 'تێبینی پارچە' }
    ]
  },
  {
    id: 'store',
    title: 'ئەو دوکانەی پێشتر لێی کڕیوە',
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
    title: 'کڕین',
    fields: [
      { key: 'purchase.date', label: 'بەروار' },
      { key: 'purchase.currency', label: 'هەڵبژاردنی دراو' },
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

export const groupKeys = (id) => FIELD_GROUPS.find((g) => g.id === id).fields.map((f) => f.key)
