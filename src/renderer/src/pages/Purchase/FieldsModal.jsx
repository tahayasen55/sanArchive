import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, Lock, CheckCircle, Settings, X } from 'lucide-react'
import { useFields } from '../../context/FieldsContext'
import { appAlert } from '../../components/DialogHost'
import { FIELD_GROUPS } from '../../utils/fields'
import { errMsg } from '../../utils/helpers'

const METALS = ['item.gold', 'item.silver']

/** Popup that shows or hides every field of the purchase / sale form. Each change is saved at once. */
export default function FieldsModal({ onClose }) {
  const { hidden, currency, prices, save } = useFields()
  const [saved, setSaved] = useState(0)
  const [busy, setBusy] = useState(false)
  const boxRef = useRef(null)

  useEffect(() => {
    boxRef.current?.focus()
  }, [])

  const apply = async (changes) => {
    if (busy) return
    if (changes.hidden && METALS.every((k) => changes.hidden.includes(k))) {
      return appAlert('پێویستە لانیکەم یەکێک لە ئاڵتوون یان زیو دیار بێت', 'error')
    }
    setBusy(true)
    try {
      await save(changes)
      const stamp = Date.now()
      setSaved(stamp)
      setTimeout(() => setSaved((s) => (s === stamp ? 0 : s)), 2000)
    } catch (e) {
      appAlert('هەڵە لە پاشەکەوتکردن: ' + errMsg(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  const toggle = (key) => apply({ hidden: hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key] })

  const setGroup = (group, visible) => {
    const keys = group.fields.map((f) => f.key)
    const rest = hidden.filter((k) => !keys.includes(k))
    // "Hide all" leaves the metals as they are, because every piece needs one
    apply({ hidden: visible ? rest : [...rest, ...keys.filter((k) => !METALS.includes(k) || hidden.includes(k))] })
  }

  // The short groups share the last column
  const columns = [['seller'], ['item', 'prices'], ['store', 'purchase']].map((ids) =>
    ids.map((id) => FIELD_GROUPS.find((g) => g.id === id))
  )

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      dir="rtl"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        // Keys pressed here must not reach the form behind
        e.stopPropagation()
        if (e.key === 'Escape') onClose()
      }}
    >
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-label="خانەکان"
        tabIndex={-1}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[95vh] flex flex-col overflow-hidden outline-none"
      >
        <div className="flex items-center justify-between gap-3 p-4 border-b bg-gray-50">
          <div>
            <h2 className="font-black text-lg flex items-center gap-2">
              <Settings className="text-blue-700" size={22} /> نیشاندان و شاردنەوەی خانەکان
            </h2>
            <p className="text-sm font-bold text-gray-600 mt-0.5">شاردنەوە هیچ زانیارییەکی پاشەکەوتکراو ناسڕێتەوە.</p>
          </div>
          <div className="flex items-center gap-3">
            {saved > 0 && (
              <span className="flex items-center gap-1 text-sm font-black text-green-800 bg-green-100 px-3 py-1 rounded-full">
                <CheckCircle size={16} /> پاشەکەوت کرا
              </span>
            )}
            <button type="button" onClick={onClose} title="داخستن" className="p-2 hover:bg-gray-200 rounded-lg">
              <X />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
          {columns.map((groups) => (
            <div key={groups[0].id} className="space-y-5">
              {groups.map((group) => {
                const anyVisible = group.fields.some((f) => !hidden.includes(f.key) && !METALS.includes(f.key))
                // The money fields only matter while prices are on
                const off = group.id === 'prices' && !prices
                return (
                  <section key={group.id}>
                    <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-gray-200">
                      <h3 className="font-black text-gray-900">{group.title}</h3>
                      <button
                        type="button"
                        hidden={off}
                        onClick={() => setGroup(group, !anyVisible)}
                        className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold shrink-0"
                      >
                        {anyVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                        {anyVisible ? 'شاردنەوەی هەموو' : 'نیشاندانی هەموو'}
                      </button>
                    </div>
                    {group.id === 'prices' && (
                      <div className={`mt-2 rounded-xl border-2 ${prices ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-gray-50'}`}>
                        <Switch id="prices" label="نیشاندانی نرخ و پارە لە کڕین و فرۆشتن" on={prices} onClick={() => apply({ prices: !prices })} />
                      </div>
                    )}
                    <div className={`divide-y divide-gray-100 ${off ? 'hidden' : ''}`}>
                      {(group.locked || []).map((label) => (
                        <div key={label} className="flex items-center justify-between px-2 py-2 text-gray-600">
                          <span className="font-bold text-sm">{label}</span>
                          <span className="flex items-center gap-1 text-xs font-bold">
                            <Lock size={13} /> هەمیشە دیارە
                          </span>
                        </div>
                      ))}
                      {group.fields.map((f) => (
                        <Switch
                          key={f.key}
                          id={f.key}
                          label={f.label}
                          on={!hidden.includes(f.key)}
                          onClick={() => toggle(f.key)}
                        />
                      ))}
                      {group.id === 'prices' && (
                        <label className="flex items-center justify-between px-2 py-2 gap-3">
                          <span className="font-bold text-sm text-gray-900">دراوی پسوولەی نوێ</span>
                          <select
                            value={currency}
                            onChange={(e) => apply({ currency: e.target.value })}
                            className="p-2 border border-gray-300 rounded-lg text-sm font-bold bg-white outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="IQD">دیناری عێراقی (IQD)</option>
                            <option value="USD">دۆلاری ئەمریکی (USD)</option>
                          </select>
                        </label>
                      )}
                    </div>
                  </section>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Switch({ id, label, on, onClick }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      data-field={id}
      onClick={onClick}
      className="w-full flex items-center justify-between px-2 py-1.5 hover:bg-gray-50 text-right"
    >
      <span className={`font-bold text-sm ${on ? 'text-slate-800' : 'text-slate-500 line-through'}`}>{label}</span>
      <span dir="ltr" className={`w-12 h-7 rounded-full p-1 shrink-0 transition-colors ${on ? 'bg-green-600' : 'bg-gray-300'}`}>
        <span className={`block w-5 h-5 bg-white rounded-full shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
}
