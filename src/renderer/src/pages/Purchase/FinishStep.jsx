import { Store, FileText, User, ClipboardCheck, Pencil } from 'lucide-react'
import ImageField from '../../components/images/ImageField'
import { Label, TextInput } from '../../components/form/inputs'
import { useFields } from '../../context/FieldsContext'
import { groupKeys } from '../../utils/fields'
import { imgSrc, num, toLatin } from '../../utils/helpers'
import { ItemLine } from './ItemsStep'
import { kindOf } from '../../utils/kinds'

/** Step 3: the earlier store (purchases only), notes, and a last look before saving. */
export default function FinishStep({ kind, form, autoCode, onStore, onNote, goTo }) {
  const { show } = useFields()
  const k = kindOf(kind)
  const store = form.previousStore
  const s = form.seller
  const showStore = k.id === 'buy' && groupKeys('store').some(show)
  const textFields = ['name', 'phone', 'address', 'receiptNumber'].some((k) => show(`store.${k}`))

  const hasForm = showStore || show('purchase.note')

  return (
    <div className={`flex-1 grid gap-3 ${hasForm ? 'lg:grid-cols-2' : ''}`}>
      {hasForm && (
        <div className="flex flex-col gap-3">
          {showStore && (
            <section className="flex-1 bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col gap-3">
              <h2 className="text-xl font-black text-blue-800 flex items-center gap-2">
                <Store size={24} className="shrink-0" /> ئەو دوکانەی پێشتر لێی کڕیوە
                <span className="text-sm text-gray-500 font-bold">(ئەگەر هەبێت)</span>
              </h2>
              {textFields && (
                <div className="grid md:grid-cols-2 gap-3 [@media(min-height:850px)]:gap-6 [@media(min-height:850px)]:[&_input]:py-4">
                  {show('store.name') && (
                    <TextInput label="ناوی دوکان" value={store.name} onChange={(v) => onStore('name', v)} list="pf-stores" data-first="1" />
                  )}
                  {show('store.phone') && (
                    <TextInput label="مۆبایلی دوکان" value={store.phone} onChange={(v) => onStore('phone', toLatin(v))} dir="ltr" />
                  )}
                  {show('store.address') && (
                    <TextInput label="ناونیشانی دوکان" value={store.address} onChange={(v) => onStore('address', v)} />
                  )}
                  {show('store.receiptNumber') && (
                    <TextInput label="ژمارەی پسوولەی کۆن" value={store.receiptNumber} onChange={(v) => onStore('receiptNumber', toLatin(v))} dir="ltr" />
                  )}
                </div>
              )}
              {show('store.image') && (
                <div className="flex-1 grid">
                  <ImageField
                    label="وێنەی پسوولەی کۆن"
                    icon={FileText}
                    height="flex-1 min-h-24"
                    value={store.image}
                    onChange={(v) => onStore('image', v)}
                  />
                </div>
              )}
            </section>
          )}

          {show('purchase.note') && (
            <section className={`bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex ${showStore ? '' : 'flex-1'}`}>
              <label className="flex-1 flex flex-col">
                <Label>تێبینییەکان</Label>
                <textarea
                  value={form.note}
                  onChange={(e) => onNote(e.target.value)}
                  rows={2}
                  className="flex-1 w-full p-3 bg-yellow-50 border border-yellow-300 rounded-lg outline-none focus:ring-2 focus:ring-yellow-500 resize-none text-base text-gray-900 font-bold"
                  placeholder="تێبینی زیاتر لێرە بنووسە..."
                />
              </label>
            </section>
          )}
        </div>
      )}

      {/* Beside the form a long list scrolls by itself, it never stretches the page */}
      <section
        className={`bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3 ${
          hasForm ? 'lg:h-0 lg:min-h-full lg:overflow-y-auto' : ''
        }`}
      >
        <h2 className="text-xl font-black text-gray-800 flex items-center gap-2">
          <ClipboardCheck size={24} /> پێداچوونەوە
        </h2>
        <button
          type="button"
          onClick={() => goTo(0)}
          className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:bg-gray-50 text-right"
        >
          <span className="w-12 h-12 rounded-full bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
            {show('seller.personPhoto') && s.personPhoto ? (
              <img src={imgSrc(s.personPhoto)} className="w-full h-full object-cover" />
            ) : (
              <User className="text-gray-500" />
            )}
          </span>
          <span className="flex-1 min-w-0">
            <span className={`block font-black text-lg truncate ${s.fullName ? '' : 'text-red-600'}`}>
              {s.fullName || `ناوی ${k.person} نەنووسراوە`}
            </span>
            {show('seller.phones') && (
              <span className="block text-sm text-gray-600 font-mono text-right" dir="ltr">
                {s.phones.filter(Boolean).join(' , ')}
              </span>
            )}
          </span>
          <Pencil size={18} className="text-blue-700" />
        </button>
        {form.items.map((item, i) => (
          <ItemLine
            key={item.id}
            item={item}
            index={i}
            currency={form.currency}
            autoCode={num(item.weight) ? autoCode(item) : ''}
          />
        ))}
      </section>
    </div>
  )
}
