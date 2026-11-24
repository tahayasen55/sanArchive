import { useState, useEffect, useCallback } from 'react'
import {
  Users, Search, Plus, Edit, Trash2, ChevronLeft, ChevronRight, X, Save, User,
  ShoppingBag, Camera, IdCard, History, RefreshCw
} from 'lucide-react'
import ImageField from '../components/images/ImageField'
import FingerprintField from '../components/images/FingerprintField'
import ImageViewer from '../components/images/ImageViewer'
import PhoneList from '../components/PhoneList'
import { appAlert, appConfirm } from '../components/DialogHost'
import { useFields } from '../context/FieldsContext'
import { SELLER_PHOTOS } from '../utils/fields'
import { imgSrc, toLatin, errMsg, fmtDate, fmtWeight, fmtMoney } from '../utils/helpers'

const emptySeller = () => ({
  id: null,
  fullName: '',
  phones: [''],
  address: '',
  job: '',
  idNumber: '',
  personPhoto: null,
  idFront: null,
  idBack: null,
  fingerprint: null,
  note: ''
})

export default function Sellers({ onEdit, isActive }) {
  const { show } = useFields()
  const photoKeys = SELLER_PHOTOS.map((p) => p.key).filter((k) => show(`seller.${k}`))
  const [sellers, setSellers] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 })
  const [editing, setEditing] = useState(null)
  const [history, setHistory] = useState(null)
  const [viewer, setViewer] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 350)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    setPagination((p) => ({ ...p, page: 1 }))
  }, [debounced])

  const fetchSellers = useCallback(async () => {
    setLoading(true)
    try {
      const r = await window.api.getSellers({ page: pagination.page, pageSize: 12, search: toLatin(debounced) })
      setSellers(r.sellers || [])
      setPagination((p) => ({ ...p, total: r.total, totalPages: r.totalPages }))
    } catch (e) {
      appAlert(errMsg(e), 'error')
    } finally {
      setLoading(false)
    }
  }, [pagination.page, debounced])

  useEffect(() => {
    fetchSellers()
  }, [fetchSellers])

  useEffect(() => {
    if (isActive) fetchSellers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  const handleDelete = async (s) => {
    if (!(await appConfirm(`دەتەوێت فرۆشیار "${s.fullName}" بسڕیتەوە؟`))) return
    try {
      const r = await window.api.deleteSeller(s.id)
      if (r?.success === false) return appAlert(r.error, 'error')
      fetchSellers()
    } catch (e) {
      appAlert(errMsg(e), 'error')
    }
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 p-4 gap-4" dir="rtl">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-black text-gray-800 flex items-center gap-2 ml-4">
          <Users className="text-blue-600" /> فرۆشیاران
          <span className="text-sm text-gray-400 font-bold">({pagination.total})</span>
        </h1>
        <div className="flex-1 min-w-[250px] relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="گەڕان بە ناو یان مۆبایل یان ژمارەی ناسنامە..."
            className="w-full pr-10 pl-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium"
          />
        </div>
        <button onClick={fetchSellers} className="p-2.5 bg-blue-50 border border-blue-100 rounded-lg text-blue-600 hover:bg-blue-100" title="نوێکردنەوە">
          <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
        </button>
        <button
          onClick={() => setEditing(emptySeller())}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
        >
          <Plus size={18} /> فرۆشیاری نوێ
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {sellers.length === 0 ? (
          <div className="text-center py-20 text-gray-400 font-bold">{loading ? 'چاوەڕێ بکە...' : 'هیچ فرۆشیارێک نییە'}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {sellers.map((s) => (
              <div key={s.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => show('seller.personPhoto') && s.personPhoto && setViewer(photoKeys.map((k) => s[k]).filter(Boolean))}
                    className="w-16 h-16 rounded-full bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center border"
                  >
                    {show('seller.personPhoto') && s.personPhoto ? <img src={imgSrc(s.personPhoto)} className="w-full h-full object-cover" /> : <User className="text-gray-300" size={28} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="font-black text-gray-900 text-lg truncate">{s.fullName}</div>
                    {show('seller.phones') && (
                      <div className="text-sm text-gray-600 font-mono truncate" dir="ltr" style={{ textAlign: 'right' }}>
                        {(s.phones || []).join(' , ') || '-'}
                      </div>
                    )}
                    {show('seller.idNumber') && s.idNumber && <div className="text-xs text-gray-500 font-bold">ناسنامە: <span className="font-mono">{s.idNumber}</span></div>}
                    {show('seller.address') && s.address && <div className="text-xs text-gray-500 truncate">{s.address}</div>}
                  </div>
                  <span className={`text-xs font-black px-2 py-1 rounded-full shrink-0 ${s.purchaseCount ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-500'}`}>
                    {s.purchaseCount || 0} کڕین
                  </span>
                </div>

                <div className="flex gap-1">
                  {[
                    ['idFront', 'ناسنامە پێشەوە'],
                    ['idBack', 'ناسنامە دواوە'],
                    ['fingerprint', 'پەنجەمۆر']
                  ].filter(([k]) => photoKeys.includes(k)).map(([k, label]) => (
                    <button
                      key={k}
                      onClick={() => s[k] && setViewer([s[k]])}
                      className={`flex-1 h-12 rounded-lg border overflow-hidden flex items-center justify-center text-[10px] font-bold ${s[k] ? 'border-green-300' : 'border-dashed border-gray-300 text-gray-400'}`}
                    >
                      {s[k] ? <img src={imgSrc(s[k])} className="w-full h-full object-cover" /> : label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-2 border-t">
                  <button
                    onClick={() => onEdit && onEdit('new-purchase', { seller: s })}
                    className="flex-1 flex items-center justify-center gap-1 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-bold"
                  >
                    <ShoppingBag size={16} /> کڕینی نوێ
                  </button>
                  <button onClick={() => setHistory(s)} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg" title="مێژووی کڕینەکان">
                    <History size={18} />
                  </button>
                  <button onClick={() => setEditing({ ...emptySeller(), ...s, phones: s.phones?.length ? s.phones : [''] })} className="p-2 bg-blue-100 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg" title="دەستکاری">
                    <Edit size={18} />
                  </button>
                  <button onClick={() => handleDelete(s)} className="p-2 bg-red-100 text-red-600 hover:bg-red-600 hover:text-white rounded-lg" title="سڕینەوە">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border rounded-xl p-3 flex items-center justify-center gap-2">
        <button disabled={pagination.page <= 1} onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))} className="p-2 border rounded-lg disabled:opacity-50">
          <ChevronRight size={16} />
        </button>
        <span className="text-sm font-black px-2">
          {pagination.page} / {pagination.totalPages}
        </span>
        <button disabled={pagination.page >= pagination.totalPages} onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))} className="p-2 border rounded-lg disabled:opacity-50">
          <ChevronLeft size={16} />
        </button>
      </div>

      {editing && (
        <SellerModal
          seller={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            fetchSellers()
          }}
        />
      )}
      {history && <HistoryModal seller={history} onClose={() => setHistory(null)} onOpen={(p) => { setHistory(null); onEdit && onEdit('new-purchase', p) }} />}
      {viewer && <ImageViewer images={viewer} onClose={() => setViewer(null)} />}
    </div>
  )
}

function SellerModal({ seller, onClose, onSaved }) {
  const { show } = useFields()
  const [form, setForm] = useState(seller)
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!form.fullName.trim()) return appAlert('تکایە ناوی فرۆشیار بنووسە', 'error')
    setSaving(true)
    try {
      const payload = { ...form, phones: form.phones.filter((p) => p.trim()) }
      if (form.id) await window.api.updateSeller(payload)
      else await window.api.addSeller(payload)
      onSaved()
    } catch (e) {
      appAlert('هەڵە لە پاشەکەوتکردن: ' + errMsg(e), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[95vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
          <h2 className="font-black text-lg flex items-center gap-2">
            <User className="text-blue-600" /> {form.id ? 'دەستکاری فرۆشیار' : 'فرۆشیاری نوێ'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg">
            <X />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
              <Field label="ناوی تەواو *" value={form.fullName} onChange={(v) => set('fullName', v)} />
              {show('seller.idNumber') && <Field label="ژمارەی ناسنامە / کارت" value={form.idNumber} onChange={(v) => set('idNumber', toLatin(v))} dir="ltr" />}
              {show('seller.address') && <Field label="ناونیشان" value={form.address} onChange={(v) => set('address', v)} />}
              {show('seller.job') && <Field label="پیشە" value={form.job} onChange={(v) => set('job', v)} />}
              {show('seller.note') && <div className="md:col-span-2">
                <label className="block text-base font-black text-gray-900 mb-1">تێبینی</label>
                <textarea value={form.note || ''} onChange={(e) => set('note', e.target.value)} rows={2} className="w-full p-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>}
            </div>
            {show('seller.phones') && <PhoneList phones={form.phones} onChange={(v) => set('phones', v)} />}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-dashed">
            {show('seller.personPhoto') && <ImageField label="وێنەی فرۆشیار" icon={Camera} value={form.personPhoto} onChange={(v) => set('personPhoto', v)} />}
            {show('seller.idFront') && <ImageField label="ناسنامە (پێشەوە)" icon={IdCard} value={form.idFront} onChange={(v) => set('idFront', v)} />}
            {show('seller.idBack') && <ImageField label="ناسنامە (دواوە)" icon={IdCard} value={form.idBack} onChange={(v) => set('idBack', v)} />}
            {show('seller.fingerprint') && <FingerprintField active label="پەنجەمۆر" value={form.fingerprint} onChange={(v) => set('fingerprint', v)} />}
          </div>
        </div>
        <div className="p-4 border-t bg-gray-50 flex justify-end gap-2">
          <button onClick={onClose} className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg font-bold">
            پەشیمانبوونەوە
          </button>
          <button onClick={save} disabled={saving} className="px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center gap-2 disabled:opacity-60">
            <Save size={18} /> {saving ? 'پاشەکەوت دەکرێت...' : 'پاشەکەوتکردن'}
          </button>
        </div>
      </div>
    </div>
  )
}

function HistoryModal({ seller, onClose, onOpen }) {
  const { show } = useFields()
  const [rows, setRows] = useState(null)

  useEffect(() => {
    window.api
      .getPurchases({ sellerId: seller.id, pageSize: 500 })
      .then((r) => setRows(r.data || []))
      .catch((e) => {
        setRows([])
        appAlert(errMsg(e), 'error')
      })
  }, [seller.id])

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" dir="rtl" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
          <h2 className="font-black text-lg flex items-center gap-2">
            <History className="text-amber-600" /> مێژووی کڕینەکانی: {seller.fullName}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg">
            <X />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {rows === null ? (
            <div className="p-10 text-center text-gray-400">چاوەڕێ بکە...</div>
          ) : rows.length === 0 ? (
            <div className="p-10 text-center text-gray-400 font-bold">ئەم فرۆشیارە هیچ کڕینێکی نییە</div>
          ) : (
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 sticky top-0">
                <tr className="text-xs text-gray-500">
                  <th className="p-3">#</th>
                  <th className="p-3">بەروار</th>
                  <th className="p-3">پارچەکان</th>
                  <th className="p-3">ئاڵتوون</th>
                  <th className="p-3">زیو</th>
                  {show('item.total') && <th className="p-3">بڕی پارە</th>}
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((r) => (
                  <tr key={r.invoiceNumber} className="hover:bg-amber-50 font-bold">
                    <td className="p-3 font-mono">{r.invoiceNumber}</td>
                    <td className="p-3">{fmtDate(r.date)}</td>
                    <td className="p-3">{r.itemCount}</td>
                    <td className="p-3 text-amber-700">{fmtWeight(r.totalGoldWeight)}</td>
                    <td className="p-3 text-slate-600">{fmtWeight(r.totalSilverWeight)}</td>
                    {show('item.total') && <td className="p-3 text-green-700">{fmtMoney(r.totalAmount, r.currency)}</td>}
                    <td className="p-3">
                      <button onClick={() => onOpen(r)} className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-xs hover:bg-blue-600 hover:text-white">
                        کردنەوە
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

function Field({ label, value, onChange, ...props }) {
  return (
    <div>
      <label className="block text-base font-black text-gray-900 mb-1">{label}</label>
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium"
        {...props}
      />
    </div>
  )
}
