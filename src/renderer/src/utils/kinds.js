// A purchase ("buy": the shop buys from a seller) and a sale ("sell": the shop sells to a buyer)
// use the same form, list and receipt. Only these words and the database table differ.
export const KINDS = {
  buy: {
    id: 'buy',
    formPage: 'new-purchase',
    listPage: 'dashboard',
    person: 'فرۆشیار',
    doc: 'کڕین',
    docs: 'کڕینەکان',
    amountLabel: 'کۆی پارەی دراو بە فرۆشیار'
  },
  sell: {
    id: 'sell',
    formPage: 'new-sale',
    listPage: 'sales',
    person: 'کڕیار',
    doc: 'فرۆشتن',
    docs: 'فرۆشتنەکان',
    amountLabel: 'کۆی پارەی وەرگیراو لە کڕیار'
  }
}

export const kindOf = (kind) => KINDS[kind] || KINDS.buy

/** The database actions of this kind (same names for both). */
export const docApi = (kind) => window.api.docs[kindOf(kind).id]
