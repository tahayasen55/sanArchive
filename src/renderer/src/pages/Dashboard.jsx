import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Search, Filter, Trash2, Edit, Printer, ChevronLeft, ChevronRight, RefreshCw, User,
  Phone, Hash, Calendar, Settings, X, RotateCcw, LayoutTemplate, Sliders, Gem, Scale,
  Banknote, ShoppingBag
} from 'lucide-react'
import PurchasePrintModal from './Purchase/PurchasePrint'
import { appAlert, appConfirm } from '../components/DialogHost'
import { useFields } from '../context/FieldsContext'
import { imgSrc, toLatin, fmtWeight, fmtMoney, fmtDate, getLocalDateString, errMsg } from '../utils/helpers'
import { kindOf, docApi } from '../utils/kinds'

const columnsOf = (k) => [
  { key: 'invoiceNumber', label: '#', default: true },
  { key: 'date', label: 'بەروار', format: (v) => fmtDate(v), default: true },
  {
    key: 'photo', field: 'seller.personPhoto',
    label: 'وێنە',
    noPrint: true,
    format: (v, r) => (
      <div className="w-9 h-9 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center">
        {r.seller?.personPhoto ? <img src={imgSrc(r.seller.personPhoto)} className="w-full h-full object-cover" /> : <User size={16} className="text-gray-400" />}
      </div>
    ),
    default: true
  },
  { key: 'sellerName', label: k.person, default: true },
  { key: 'sellerPhones', field: 'seller.phones', label: 'مۆبایل', format: (v) => <span dir="ltr" className="font-mono">{v || '-'}</span>, default: true },
  { key: 'sellerIdNumber', field: 'seller.idNumber', label: 'ژمارەی ناسنامە', default: false },
  { key: 'itemCount', label: 'ژمارەی پارچەکان', default: true },
  { key: 'itemCodes', field: 'item.code', label: 'کۆدەکان', format: (v) => <span dir="ltr" className="font-mono text-xs">{v || '-'}</span>, default: false },
  { key: 'totalGoldWeight', field: 'item.gold', label: 'کێشی ئاڵتوون', format: (v) => <span className="text-amber-700">{fmtWeight(v)}</span>, default: true },
  { key: 'totalSilverWeight', field: 'item.silver', label: 'کێشی زیو', format: (v) => <span className="text-slate-600">{fmtWeight(v)}</span>, default: true },
  { key: 'totalAmount', field: 'item.total', label: 'بڕی پارە', format: (v, r) => <span className="text-green-700">{fmtMoney(v, r.currency)}</span>, default: true },
  ...(k.id === 'buy'
    ? [{ key: 'store', field: 'store.name', label: 'دوکانی پێشوو', format: (v, r) => r.previousStore?.name || '-', default: false }]
    : []),
  { key: 'creatorName', label: 'ڕێکخەر', default: false },
  { key: 'note', field: 'purchase.note', label: 'تێبینی', default: false }
]

const COLS_KEY = 'dashboard_columns'

const cell = (col, row) => (col.format ? col.format(row[col.key], row) : (row[col.key] ?? '-'))

/** The list of purchases (kind "buy", the first tab) or of sales (kind "sell"). */
export default function Dashboard({ kind = 'buy', onEdit, isActive }) {
  const { show } = useFields()
  const k = kindOf(kind)
  const api = docApi(kind)
  const COLUMNS = useMemo(() => columnsOf(k), [k])
  const columns = useMemo(() => COLUMNS.filter((c) => !c.field || show(c.field)), [COLUMNS, show])
  const [data, setData] = useState([])
  const [summary, setSummary] = useState({ count: 0, gold: 0, silver: 0, usd: 0, iqd: 0 })
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 })
  const [showFilters, setShowFilters] = useState(false)
  const [showColumnModal, setShowColumnModal] = useState(false)
  const [activeColumns, setActiveColumns] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(COLS_KEY) || 'null')
      if (Array.isArray(saved) && saved.length) return saved
    } catch {
      /* ignore */
    }
    return COLUMNS.filter((c) => c.default).map((c) => c.key)
  })

  const [settings, setSettings] = useState(null)
  const [printData, setPrintData] = useState(null)
  const [showPreview, setShowPreview] = useState(false)
  const [printableData, setPrintableData] = useState([])
  const [printConfig, setPrintConfig] = useState({ orientation: 'landscape', margin: 5 })

  const today = new Date()
  const initialFilters = {
    search: '',
    sellerName: '',
    phoneNumber: '',
    itemCode: '',
    invoiceId: '',
    metal: '',
    dateStart: getLocalDateString(new Date(today.getFullYear(), today.getMonth(), 1)),
    dateEnd: getLocalDateString(new Date(today.getFullYear(), today.getMonth() + 1, 0))
  }
  const [filters, setFilters] = useState(initialFilters)
  const [debounced, setDebounced] = useState(initialFilters)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(filters), 400)
    return () => clearTimeout(timer)
  }, [filters])

  useEffect(() => {
    setPagination((p) => ({ ...p, page: 1 }))
  }, [debounced])

  useEffect(() => {
    localStorage.setItem(COLS_KEY, JSON.stringify(activeColumns))
  }, [activeColumns])

  const visibleCols = useMemo(() => columns.filter((c) => activeColumns.includes(c.key)), [columns, activeColumns])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const result = await api.getPurchases({ page: pagination.page, pageSize: 15, ...debounced })
      setData(result.data || [])
      setSummary(result.summary || {})
      setPagination((p) => ({ ...p, total: result.total || 0, totalPages: result.totalPages || 1 }))
    } catch (error) {
      console.error(error)
      appAlert('هەڵە لە هێنانی زانیارییەکان: ' + errMsg(error), 'error')
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination.page, debounced])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Refresh every time the user opens this tab
  useEffect(() => {
    if (isActive) {
      fetchData()
      window.api.getSettings().then(setSettings).catch(console.error)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  const handleDelete = async (row) => {
    const ok = await appConfirm(
      `دڵنیایت لە سڕینەوەی ${k.doc}ی ژمارە ${row.invoiceNumber} (${row.sellerName})؟\nئەم کردارە ناگەڕێتەوە.`,
      { okText: 'بەڵێ، بیسڕەوە' }
    )
    if (!ok) return
    try {
      const res = await api.deletePurchase(row.invoiceNumber)
      if (res?.success === false) return appAlert(res.error, 'error')
      fetchData()
    } catch (error) {
      appAlert('هەڵەیەک ڕوویدا لە کاتی سڕینەوە: ' + errMsg(error), 'error')
    }
  }

  const setFilter = (key, value) => setFilters((p) => ({ ...p, [key]: value }))
  const resetFilters = () => {
    setFilters(initialFilters)
    setDebounced(initialFilters)
  }
  const clearDates = () => setFilters((p) => ({ ...p, dateStart: '', dateEnd: '' }))
  const toggleColumn = (key) =>
    setActiveColumns((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))

  const handleOpenPreview = async () => {
    setLoading(true)
    try {
      const result = await api.getPurchases({ page: 1, pageSize: 100000, ...debounced })
      setPrintableData(result.data || [])
      setShowPreview(true)
    } catch (err) {
      appAlert(errMsg(err), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 p-4 gap-4" dir="rtl">
      {/* SUMMARY */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card label={`ژمارەی ${k.docs}`} value={summary.count || 0} icon={ShoppingBag} color="blue" />
        {(show('item.gold') || summary.gold > 0) && <Card label="کۆی کێشی ئاڵتوون" value={fmtWeight(summary.gold)} icon={Gem} color="amber" />}
        {(show('item.silver') || summary.silver > 0) && <Card label="کۆی کێشی زیو" value={fmtWeight(summary.silver)} icon={Scale} color="slate" />}
        {show('item.total') && <Card
          label={k.id === 'sell' ? 'پارەی وەرگیراو' : 'پارەی دراو'}
          value={
            <div className="flex flex-col text-base leading-tight">
              {summary.iqd ? <span>{fmtMoney(summary.iqd, 'IQD')}</span> : null}
              {summary.usd ? <span>{fmtMoney(summary.usd, 'USD')}</span> : null}
              {!summary.iqd && !summary.usd ? '-' : null}
            </div>
          }
          icon={Banknote}
          color="green"
        />}
      </div>

      {/* FILTERS */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-[2] min-w-[200px] relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
            <input
              type="text"
              placeholder="گەڕانی گشتی (ناو، مۆبایل، کۆد، ژمارە...)"
              value={filters.search}
              onChange={(e) => setFilter('search', toLatin(e.target.value))}
              className="w-full pl-4 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-medium"
            />
          </div>

          {show('item.gold') && show('item.silver') && <div className="flex bg-gray-100 rounded-lg p-1">
            {[
              ['', 'هەموو'],
              ['gold', 'ئاڵتوون'],
              ['silver', 'زیو']
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setFilter('metal', id)}
                className={`px-4 py-1.5 rounded-md text-sm font-bold ${filters.metal === id ? 'bg-white shadow-sm text-blue-700' : 'text-gray-500'}`}
              >
                {label}
              </button>
            ))}
          </div>}

          <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg px-2">
            <Calendar size={14} className="text-gray-400" />
            <input type="date" value={filters.dateStart} onChange={(e) => setFilter('dateStart', e.target.value)} className="bg-transparent text-xs font-bold outline-none py-2" />
            <span className="text-gray-400">/</span>
            <input type="date" value={filters.dateEnd} onChange={(e) => setFilter('dateEnd', e.target.value)} className="bg-transparent text-xs font-bold outline-none py-2" />
            <button onClick={clearDates} className="text-xs text-blue-600 font-bold px-1 hover:underline" title="هەموو بەروارەکان">
              هەموو
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border font-bold text-sm ${showFilters ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-gray-50 border-gray-200 text-gray-600'}`}
            >
              <Filter size={16} /> فلتەری زیاتر
            </button>
            <IconBtn onClick={() => setShowColumnModal(true)} title="هەڵبژاردنی ستوونەکان" icon={Settings} color="gray" />
            <IconBtn onClick={resetFilters} title="سڕینەوەی فلتەرەکان" icon={RotateCcw} color="red" />
            <IconBtn onClick={handleOpenPreview} title="چاپکردنی ڕاپۆرت" icon={Printer} color="purple" />
            <IconBtn onClick={fetchData} title="نوێکردنەوە" icon={RefreshCw} color="blue" spin={loading} />
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 mt-3 border-t border-gray-100">
            <FilterInput icon={Hash} placeholder={`ژمارەی ${k.doc}`} value={filters.invoiceId} onChange={(v) => setFilter('invoiceId', toLatin(v))} />
            <FilterInput icon={User} placeholder={`ناوی ${k.person}`} value={filters.sellerName} onChange={(v) => setFilter('sellerName', v)} />
            {show('seller.phones') && <FilterInput icon={Phone} placeholder="ژمارەی مۆبایل" value={filters.phoneNumber} onChange={(v) => setFilter('phoneNumber', toLatin(v))} />}
            {show('item.code') && <FilterInput icon={Hash} placeholder="کۆدی پارچە" value={filters.itemCode} onChange={(v) => setFilter('itemCode', v)} />}
          </div>
        )}
      </div>

      {/* TABLE */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col min-h-0">
        <div className="overflow-auto flex-1">
          <table className="w-full text-right">
            <thead className="bg-gray-50 border-b border-gray-100 sticky top-0 z-10">
              <tr>
                {visibleCols.map((col) => (
                  <th key={col.key} className="px-4 py-3 text-xs font-black text-gray-500 whitespace-nowrap">
                    {col.label}
                  </th>
                ))}
                <th className="px-4 py-3 text-xs font-black text-gray-500 text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading && data.length === 0 ? (
                <tr>
                  <td colSpan={visibleCols.length + 1} className="text-center py-20 text-gray-400">
                    <RefreshCw className="animate-spin inline-block mb-2" />
                    <br />
                    چاوەڕێ بکە...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={visibleCols.length + 1} className="text-center py-20 text-gray-400 font-bold">
                    هیچ {k.doc}ێک نەدۆزرایەوە
                  </td>
                </tr>
              ) : (
                data.map((row) => (
                  <tr
                    key={row.invoiceNumber}
                    className="hover:bg-amber-50/50 transition-colors group cursor-pointer"
                    onDoubleClick={() => onEdit && onEdit(k.formPage, row)}
                  >
                    {visibleCols.map((col) => (
                      <td key={col.key} className="px-4 py-3 whitespace-nowrap text-sm font-bold text-gray-700">
                        {cell(col, row)}
                      </td>
                    ))}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex justify-center gap-2">
                        <ActionButton icon={Edit} color="blue" title="کردنەوە / دەستکاری" onClick={() => onEdit && onEdit(k.formPage, row)} />
                        <ActionButton icon={Printer} color="gray" title="چاپکردن" onClick={() => setPrintData(row)} />
                        <ActionButton icon={Trash2} color="red" title="سڕینەوە" onClick={() => handleDelete(row)} />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-100 p-3 bg-gray-50 flex items-center justify-between">
          <div className="text-xs font-bold text-gray-500">ژمارە: {pagination.total}</div>
          <div className="flex items-center gap-2">
            <PageBtn icon={ChevronRight} disabled={pagination.page <= 1} onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))} />
            <span className="text-sm font-black text-gray-700 px-2">
              {pagination.page} / {pagination.totalPages}
            </span>
            <PageBtn icon={ChevronLeft} disabled={pagination.page >= pagination.totalPages} onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))} />
          </div>
        </div>
      </div>

      <PurchasePrintModal kind={kind} isOpen={!!printData} onClose={() => setPrintData(null)} data={printData} settings={settings} />

      {/* REPORT PRINT PREVIEW */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex flex-col bg-gray-100">
          <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between no-print shadow-sm">
            <div className="flex items-center gap-4">
              <h2 className="text-lg font-black text-gray-800 flex items-center gap-2">
                <Printer className="text-purple-600" /> پێشبینینی چاپی ڕاپۆرت
              </h2>
              <div className="flex bg-gray-100 rounded-lg p-1">
                {[
                  ['portrait', 'ستوونی'],
                  ['landscape', 'ئاسۆیی']
                ].map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setPrintConfig((p) => ({ ...p, orientation: id }))}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold ${printConfig.orientation === id ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}
                  >
                    <LayoutTemplate size={14} className={id === 'landscape' ? 'rotate-90' : ''} /> {label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 bg-gray-100 rounded-lg px-3 py-1.5 border border-gray-200">
                <Sliders size={14} className="text-gray-500" />
                <span className="text-xs font-bold text-gray-500">پەراوێز:</span>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={printConfig.margin}
                  onChange={(e) => setPrintConfig((p) => ({ ...p, margin: parseInt(e.target.value) || 0 }))}
                  className="w-12 bg-transparent text-center font-bold text-sm outline-none border-b border-gray-300"
                />
                <span className="text-xs text-gray-400">mm</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => window.print()} className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700 flex items-center gap-2">
                <Printer size={18} /> ئێستا چاپ بکە
              </button>
              <button onClick={() => setShowPreview(false)} className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 hover:text-red-600">
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-8 bg-gray-500/50 flex justify-center">
            <style>{`
              @page { size: ${printConfig.orientation}; margin: ${printConfig.margin}mm; }
              @media print {
                body * { visibility: hidden; }
                .printable-content, .printable-content * { visibility: visible; }
                .printable-content { position: absolute; left: 0; top: 0; width: 100%; background: white; box-shadow: none !important; }
                .no-print { display: none !important; }
              }
            `}</style>
            <div
              className="printable-content bg-white shadow-2xl"
              style={{
                width: printConfig.orientation === 'landscape' ? '297mm' : '210mm',
                minHeight: printConfig.orientation === 'landscape' ? '210mm' : '297mm',
                padding: `${printConfig.margin}mm`
              }}
            >
              <PrintableReport k={k} data={printableData} visibleCols={visibleCols.filter((c) => !c.noPrint)} filters={debounced} settings={settings} />
            </div>
          </div>
        </div>
      )}

      {showColumnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20" onClick={() => setShowColumnModal(false)}>
          <div className="bg-white rounded-xl shadow-xl border p-4 w-96" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Settings size={18} className="text-blue-600" /> هەڵبژاردنی ستوونەکان
              </h3>
              <button onClick={() => setShowColumnModal(false)} className="text-gray-400 hover:text-red-500">
                <X size={18} />
              </button>
            </div>
            <div className="flex flex-col gap-1 max-h-[60vh] overflow-y-auto">
              {columns.map((col) => (
                <label key={col.key} className="flex items-center gap-3 p-2.5 hover:bg-gray-50 rounded-lg cursor-pointer select-none">
                  <input type="checkbox" checked={activeColumns.includes(col.key)} onChange={() => toggleColumn(col.key)} className="w-4 h-4" />
                  <span className="text-sm font-bold text-gray-700">{col.label}</span>
                </label>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t flex justify-end">
              <button onClick={() => setShowColumnModal(false)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold">
                تەواو
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function PrintableReport({ k, data, visibleCols, filters, settings }) {
  const { show } = useFields()
  const stats = useMemo(
    () =>
      data.reduce(
        (a, r) => ({
          gold: a.gold + (r.totalGoldWeight || 0),
          silver: a.silver + (r.totalSilverWeight || 0),
          iqd: a.iqd + (r.currency === 'IQD' ? r.totalAmount || 0 : 0),
          usd: a.usd + (r.currency === 'USD' ? r.totalAmount || 0 : 0)
        }),
        { gold: 0, silver: 0, iqd: 0, usd: 0 }
      ),
    [data]
  )

  return (
    <div className="w-full" dir="rtl">
      <div className="text-center mb-4 border-b-2 border-gray-800 pb-3">
        <h1 className="text-2xl font-black text-gray-900 mb-1">{settings?.companyName || ''} — ڕاپۆرتی {k.docs}ی ئاڵتوون و زیو</h1>
        <p className="text-gray-600 font-medium text-sm">
          {filters.dateStart || filters.dateEnd ? `لە ${filters.dateStart || '...'} بۆ ${filters.dateEnd || '...'}` : 'هەموو بەروارەکان'}
          {' | '}بەرواری چاپ: {new Date().toLocaleDateString('en-GB')}
        </p>
      </div>
      <div className="grid grid-flow-col auto-cols-fr gap-3 mb-4">
        <ReportBox label="کۆی ژمارە" value={data.length} />
        {(show('item.gold') || stats.gold > 0) && <ReportBox label="کێشی ئاڵتوون" value={fmtWeight(stats.gold)} />}
        {(show('item.silver') || stats.silver > 0) && <ReportBox label="کێشی زیو" value={fmtWeight(stats.silver)} />}
        {show('item.total') && <ReportBox label="بڕی پارە" value={[stats.iqd ? fmtMoney(stats.iqd, 'IQD') : '', stats.usd ? fmtMoney(stats.usd, 'USD') : ''].filter(Boolean).join(' + ') || '-'} />}
      </div>
      <table className="w-full text-right border-collapse border border-gray-300">
        <thead>
          <tr className="bg-gray-100">
            {visibleCols.map((col) => (
              <th key={col.key} className="py-2 px-2 text-[10px] font-black border border-gray-300">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.invoiceNumber}>
              {visibleCols.map((col) => (
                <td key={col.key} className="py-1.5 px-2 text-[10px] font-medium text-gray-800 border border-gray-300">
                  {cell(col, row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const COLORS = {
  blue: 'bg-blue-50 text-blue-600',
  amber: 'bg-amber-50 text-amber-600',
  slate: 'bg-slate-100 text-slate-600',
  green: 'bg-green-50 text-green-600',
  gray: 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50',
  red: 'bg-red-50 border-red-100 text-red-600 hover:bg-red-100',
  purple: 'bg-purple-50 border-purple-100 text-purple-600 hover:bg-purple-100'
}

function Card({ label, value, icon: Icon, color }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
      <div>
        <p className="text-gray-500 text-xs font-bold mb-1">{label}</p>
        <div className="text-xl font-black text-gray-800">{value}</div>
      </div>
      <div className={`p-3 rounded-full ${COLORS[color]}`}>
        <Icon size={24} />
      </div>
    </div>
  )
}

function ReportBox({ label, value }) {
  return (
    <div className="border border-gray-300 p-2 rounded-xl text-center bg-gray-50">
      <div className="text-gray-600 text-xs font-bold mb-1">{label}</div>
      <div className="font-black text-base text-gray-900">{value}</div>
    </div>
  )
}

function IconBtn({ onClick, title, icon: Icon, color, spin }) {
  const c = {
    gray: 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50',
    red: 'bg-red-50 border-red-100 text-red-600 hover:bg-red-100',
    purple: 'bg-purple-50 border-purple-100 text-purple-600 hover:bg-purple-100',
    blue: 'bg-blue-50 border-blue-100 text-blue-600 hover:bg-blue-100'
  }
  return (
    <button onClick={onClick} title={title} className={`p-2.5 border rounded-lg transition-colors ${c[color]}`}>
      <Icon size={20} className={spin ? 'animate-spin' : ''} />
    </button>
  )
}

function FilterInput({ icon: Icon, placeholder, value, onChange }) {
  return (
    <div className="relative">
      <Icon className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-2 pr-9 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none text-sm font-medium"
      />
    </div>
  )
}

function ActionButton({ icon: Icon, color, onClick, title }) {
  const colors = {
    blue: 'text-blue-600 bg-blue-100 hover:bg-blue-600',
    gray: 'text-gray-600 bg-gray-100 hover:bg-gray-800',
    red: 'text-red-600 bg-red-100 hover:bg-red-600'
  }
  return (
    <button
      title={title}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={`p-2 rounded-lg hover:text-white transition-all ${colors[color]}`}
    >
      <Icon size={16} />
    </button>
  )
}

function PageBtn({ icon: Icon, disabled, onClick }) {
  return (
    <button disabled={disabled} onClick={onClick} className="p-2 bg-white border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-100">
      <Icon size={16} />
    </button>
  )
}
