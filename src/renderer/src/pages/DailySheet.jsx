import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import {
  ChevronRight, ChevronLeft, Plus, Trash2, CalendarDays, ArrowDownCircle, ArrowUpCircle, Printer, X, LayoutTemplate, Sliders
} from 'lucide-react'
import { appAlert, appConfirm } from '../components/DialogHost'
import { useFields } from '../context/FieldsContext'
import { cleanNumber, num, round, fmtWeight, getLocalDateString, errMsg, DAILY_KARATS } from '../utils/helpers'

const KINDS = {
  buy: { label: 'کڕین', on: 'bg-emerald-600 border-emerald-600 text-white', row: 'bg-emerald-50/40' },
  sell: { label: 'فرۆشتن', on: 'bg-rose-600 border-rose-600 text-white', row: 'bg-rose-50/40' }
}
const METAL_TABS = {
  silver: { label: 'زیو', on: 'bg-slate-600 border-slate-600 text-white' },
  gold: { label: 'زێر', on: 'bg-amber-500 border-amber-500 text-white' }
}

const today = () => getLocalDateString(new Date())
const shiftDay = (day, by) => {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + by)
  return getLocalDateString(d)
}
const totalOf = (r) => round((num(r.weight) / 1000) * num(r.pricePerKg), 2)
const money = (n, currency) => {
  const text = round(n, 2).toLocaleString('en-US', { maximumFractionDigits: 2 })
  return currency === 'USD' ? `$${text}` : `${text} دینار`
}
const withCommas = (v) => {
  const [int, dec] = String(v ?? '').split('.')
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (dec !== undefined ? `.${dec}` : '')
}

/** A small toggle group used inside the table cells. */
function Toggle({ options, value, onChange, small }) {
  return (
    <div className="flex gap-1 flex-wrap">
      {options.map(([key, label, on]) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={`${small ? 'px-2 py-1 text-xs' : 'px-2.5 py-1.5 text-sm'} rounded-md border font-black whitespace-nowrap ${
            value === key ? on : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

/** A number cell: Kurdish digits are accepted, thousands show with commas. */
function NumberCell({ value, onChange, money: isMoney, onEnter, placeholder }) {
  const [focused, setFocused] = useState(false)
  const text = value === null || value === undefined || value === 0 ? '' : String(value)
  return (
    <input
      type="text"
      inputMode="decimal"
      dir="ltr"
      placeholder={placeholder}
      value={focused ? text : withCommas(text)}
      onChange={(e) => onChange(cleanNumber(e.target.value, isMoney))}
      onFocus={(e) => {
        setFocused(true)
        const el = e.target
        requestAnimationFrame(() => el.select())
      }}
      onBlur={() => setFocused(false)}
      onKeyDown={(e) => e.key === 'Enter' && onEnter?.()}
      className="w-full min-w-24 px-2 py-1.5 border border-gray-300 rounded-md font-mono font-black text-base focus:outline-none focus:ring-2 focus:ring-blue-400"
    />
  )
}

/** Money and weight totals of one kind (buy or sell). */
const totalsOf = (rows, kind) => {
  const list = rows.filter((r) => r.kind === kind)
  const sumBy = (pick) => list.reduce((s, r) => s + pick(r), 0)
  return {
    count: list.length,
    iqd: sumBy((r) => (r.currency === 'USD' ? 0 : totalOf(r))),
    usd: sumBy((r) => (r.currency === 'USD' ? totalOf(r) : 0)),
    silver: sumBy((r) => (r.metal === 'silver' ? num(r.weight) : 0)),
    gold: sumBy((r) => (r.metal === 'gold' ? num(r.weight) : 0))
  }
}
const moneyText = ({ iqd, usd }) =>
  [iqd ? money(iqd, 'IQD') : '', usd ? money(usd, 'USD') : ''].filter(Boolean).join(' + ') || '0'

function SummaryCard({ kind, rows }) {
  const k = KINDS[kind]
  const { count, iqd, usd, silver, gold } = totalsOf(rows, kind)
  const Icon = kind === 'sell' ? ArrowUpCircle : ArrowDownCircle
  const tone = kind === 'sell' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'

  return (
    <div className={`flex-1 min-w-64 rounded-xl border-2 p-4 ${tone}`}>
      <div className="flex items-center gap-2 font-black text-lg">
        <Icon size={22} />
        کۆی {k.label}
        <span className="text-sm font-bold opacity-70">({count} ڕیز)</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <div className="text-xs font-bold opacity-70">پارە</div>
          <div className="font-mono font-black text-2xl text-gray-900" dir="ltr">
            {!iqd && !usd ? '0' : null}
            {iqd ? <div>{money(iqd, 'IQD')}</div> : null}
            {usd ? <div>{money(usd, 'USD')}</div> : null}
          </div>
        </div>
        <div>
          <div className="text-xs font-bold opacity-70">کێش</div>
          <div className="font-black text-lg text-gray-900">
            <div>زیو: <span dir="ltr" className="font-mono">{silver ? fmtWeight(silver) : '0'}</span></div>
            <div>زێر: <span dir="ltr" className="font-mono">{gold ? fmtWeight(gold) : '0'}</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * The daily sheet: a quick spreadsheet of buys and sells. Each day starts empty,
 * and earlier days stay saved and open again by date. Every change saves itself.
 */
export default function DailySheet({ isActive }) {
  const { currency: defaultCurrency } = useFields()
  const [day, setDay] = useState(today)
  const [rows, setRows] = useState([])
  const [days, setDays] = useState([])
  const [loading, setLoading] = useState(false)
  const [printing, setPrinting] = useState(false)
  const timers = useRef({})
  const latest = useRef({})
  const openedOn = useRef(today())

  const loadDays = useCallback(() => {
    window.api.daily.days().then(setDays).catch(() => {})
  }, [])

  const load = useCallback(
    async (d) => {
      setLoading(true)
      try {
        setRows(await window.api.daily.get(d))
      } catch (e) {
        appAlert(errMsg(e), 'error')
      } finally {
        setLoading(false)
      }
      loadDays()
    },
    [loadDays]
  )

  useEffect(() => {
    load(day)
  }, [day, load])

  // Coming back to the tab on a new day opens the new (empty) day
  useEffect(() => {
    if (!isActive) return
    const now = today()
    if (now !== openedOn.current) {
      if (day === openedOn.current) setDay(now)
      openedOn.current = now
    }
  }, [isActive, day])

  // Save the waiting changes before the page closes or the day changes
  const flush = useCallback(() => {
    Object.entries(timers.current).forEach(([id, t]) => {
      clearTimeout(t)
      window.api.daily.update(latest.current[id]).catch(() => {})
    })
    timers.current = {}
  }, [])
  useEffect(() => flush, [flush])
  useEffect(() => {
    window.addEventListener('beforeunload', flush)
    return () => window.removeEventListener('beforeunload', flush)
  }, [flush])

  const changeDay = (d) => {
    if (!d) return
    flush()
    setDay(d)
  }

  const setRow = (id, patch) => {
    setRows((list) =>
      list.map((r) => {
        if (r.id !== id) return r
        const next = { ...r, ...patch }
        // A new metal has its own types
        if (patch.metal && !DAILY_KARATS[patch.metal].includes(next.karat)) next.karat = DAILY_KARATS[patch.metal][0]
        latest.current[id] = next
        clearTimeout(timers.current[id])
        timers.current[id] = setTimeout(() => {
          delete timers.current[id]
          window.api.daily.update(next).catch((e) => appAlert(errMsg(e), 'error'))
        }, 400)
        return next
      })
    )
  }

  const addRow = async () => {
    // A new row starts like the last one, so a run of the same kind is quick to type
    const last = rows[rows.length - 1]
    try {
      const row = await window.api.daily.add({
        day,
        kind: last?.kind || 'buy',
        metal: last?.metal || 'silver',
        karat: last?.karat || DAILY_KARATS.silver[0],
        currency: last?.currency || defaultCurrency || 'IQD'
      })
      setRows((list) => [...list, row])
      loadDays()
      requestAnimationFrame(() => document.querySelector(`[data-client="${row.id}"]`)?.focus())
    } catch (e) {
      appAlert(errMsg(e), 'error')
    }
  }

  const removeRow = async (row) => {
    const label = row.client ? `ڕیزی «${row.client}»` : 'ئەم ڕیزە'
    if (!(await appConfirm(`${label} بسڕدرێتەوە؟`))) return
    clearTimeout(timers.current[row.id])
    delete timers.current[row.id]
    try {
      await window.api.daily.delete(row.id)
      setRows((list) => list.filter((r) => r.id !== row.id))
      loadDays()
    } catch (e) {
      appAlert(errMsg(e), 'error')
    }
  }

  const isToday = day === today()
  const dayOptions = useMemo(() => {
    const list = days.some((d) => d.day === day) ? days : [{ day, count: rows.length }, ...days]
    return list.sort((a, b) => (a.day < b.day ? 1 : -1))
  }, [days, day, rows.length])

  return (
    <div className="p-4 space-y-4 [@media(min-height:850px)]:p-6" dir="rtl">
      {/* Day picker */}
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-black text-gray-900 ml-4">پەڕەی ڕۆژانە</h1>
        <button onClick={() => changeDay(shiftDay(day, -1))} className="p-2 rounded-lg border bg-white hover:bg-gray-100" title="ڕۆژی پێشوو">
          <ChevronRight size={20} />
        </button>
        <input
          type="date"
          value={day}
          max={today()}
          onChange={(e) => changeDay(e.target.value)}
          className="px-3 py-2 border rounded-lg font-mono font-bold bg-white"
        />
        <button
          onClick={() => changeDay(shiftDay(day, 1))}
          disabled={isToday}
          className="p-2 rounded-lg border bg-white hover:bg-gray-100 disabled:opacity-40"
          title="ڕۆژی دواتر"
        >
          <ChevronLeft size={20} />
        </button>
        {!isToday && (
          <button onClick={() => changeDay(today())} className="px-3 py-2 rounded-lg bg-blue-600 text-white font-black hover:bg-blue-700">
            ئەمڕۆ
          </button>
        )}
        <label className="flex items-center gap-2 mr-auto text-sm font-bold text-gray-600">
          <CalendarDays size={18} />
          ڕۆژانی پێشوو
          <select value={day} onChange={(e) => changeDay(e.target.value)} className="px-2 py-2 border rounded-lg bg-white font-mono">
            {dayOptions.map((d) => (
              <option key={d.day} value={d.day}>
                {d.day} ({d.count})
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={() => {
            flush()
            setPrinting(true)
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 text-white font-black hover:bg-purple-700"
        >
          <Printer size={18} />
          چاپکردن
        </button>
      </div>

      {/* Totals */}
      <div className="flex flex-wrap gap-4">
        <SummaryCard kind="sell" rows={rows} />
        <SummaryCard kind="buy" rows={rows} />
      </div>

      {/* Sheet */}
      <div className="bg-white rounded-xl border shadow-sm overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead className="bg-gray-100 text-gray-700 text-sm">
            <tr>
              <th className="p-2 border-b w-10">#</th>
              <th className="p-2 border-b">جۆر</th>
              <th className="p-2 border-b min-w-48">کڕیار</th>
              <th className="p-2 border-b">کێش (گم)</th>
              <th className="p-2 border-b">زیو / زێر</th>
              <th className="p-2 border-b">جۆری کانزا</th>
              <th className="p-2 border-b">نرخی کیلۆیەک</th>
              <th className="p-2 border-b">کۆی نرخ</th>
              <th className="p-2 border-b w-10"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className={`border-b align-middle ${KINDS[r.kind].row}`}>
                <td className="p-2 font-mono text-gray-500">{i + 1}</td>
                <td className="p-2">
                  <Toggle
                    options={Object.entries(KINDS).map(([key, v]) => [key, v.label, v.on])}
                    value={r.kind}
                    onChange={(kind) => setRow(r.id, { kind })}
                  />
                </td>
                <td className="p-2">
                  <input
                    type="text"
                    data-client={r.id}
                    value={r.client || ''}
                    onChange={(e) => setRow(r.id, { client: e.target.value })}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded-md font-bold focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </td>
                <td className="p-2">
                  <NumberCell value={r.weight} onChange={(weight) => setRow(r.id, { weight })} placeholder="0" />
                </td>
                <td className="p-2">
                  <Toggle
                    options={Object.entries(METAL_TABS).map(([key, v]) => [key, v.label, v.on])}
                    value={r.metal}
                    onChange={(metal) => setRow(r.id, { metal })}
                  />
                </td>
                <td className="p-2">
                  <Toggle
                    small
                    options={DAILY_KARATS[r.metal].map((k) => [k, k, METAL_TABS[r.metal].on])}
                    value={r.karat}
                    onChange={(karat) => setRow(r.id, { karat })}
                  />
                </td>
                <td className="p-2">
                  <div className="flex gap-1 items-center">
                    <NumberCell
                      money
                      value={r.pricePerKg}
                      onChange={(pricePerKg) => setRow(r.id, { pricePerKg })}
                      onEnter={i === rows.length - 1 ? addRow : undefined}
                      placeholder="0"
                    />
                    <button
                      type="button"
                      onClick={() => setRow(r.id, { currency: r.currency === 'USD' ? 'IQD' : 'USD' })}
                      className="px-2 py-1.5 rounded-md border bg-white text-xs font-black hover:bg-gray-100 whitespace-nowrap"
                      title="گۆڕینی دراو"
                    >
                      {r.currency === 'USD' ? '$' : 'دینار'}
                    </button>
                  </div>
                </td>
                <td className="p-2 font-mono font-black text-green-700 whitespace-nowrap" dir="ltr">
                  {totalOf(r) ? money(totalOf(r), r.currency) : '-'}
                </td>
                <td className="p-2">
                  <button onClick={() => removeRow(r)} className="p-2 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50" title="سڕینەوەی ڕیز">
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && !loading && (
              <tr>
                <td colSpan={9} className="p-8 text-center text-gray-400 font-bold">
                  {isToday ? 'ئەمڕۆ هێشتا هیچ ڕیزێک نییە' : 'لەم ڕۆژەدا هیچ ڕیزێک نییە'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="p-3 border-t">
          <button onClick={addRow} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-black hover:bg-blue-700">
            <Plus size={18} />
            ڕیزی نوێ
          </button>
        </div>
      </div>

      {printing && <PrintPreview day={day} rows={rows} onClose={() => setPrinting(false)} />}
    </div>
  )
}

/** The paper version of one day: shop name, the two totals and every row. */
function PrintableDay({ day, rows, settings }) {
  const box = (kind) => {
    const t = totalsOf(rows, kind)
    return (
      <div className="flex-1 border-2 border-gray-800 rounded-lg p-2">
        <div className="font-black text-sm mb-1">
          کۆی {KINDS[kind].label} ({t.count} ڕیز)
        </div>
        <div className="text-xs font-bold">
          پارە: <span dir="ltr" className="font-mono">{moneyText(t)}</span>
        </div>
        <div className="text-xs font-bold">
          زیو: <span dir="ltr" className="font-mono">{t.silver ? fmtWeight(t.silver) : '0'}</span>
          {' | '}زێر: <span dir="ltr" className="font-mono">{t.gold ? fmtWeight(t.gold) : '0'}</span>
        </div>
      </div>
    )
  }
  const cellCls = 'py-1.5 px-2 text-[11px] font-bold text-gray-900 border border-gray-400'

  return (
    <div className="w-full" dir="rtl">
      <div className="text-center mb-3 border-b-2 border-gray-800 pb-2">
        <h1 className="text-2xl font-black text-gray-900">
          {settings?.companyName ? `${settings.companyName} — ` : ''}پەڕەی ڕۆژانە
        </h1>
        <p className="text-gray-700 font-bold text-sm">
          ڕۆژی <span dir="ltr" className="font-mono">{day}</span>
          {' | '}بەرواری چاپ: <span dir="ltr" className="font-mono">{new Date().toLocaleString('en-GB')}</span>
        </p>
      </div>
      <div className="flex gap-3 mb-3">
        {box('sell')}
        {box('buy')}
      </div>
      <table className="w-full text-right border-collapse">
        <thead>
          <tr className="bg-gray-100">
            {['#', 'جۆر', 'کڕیار', 'کێش', 'زیو / زێر', 'جۆری کانزا', 'نرخی کیلۆیەک', 'کۆی نرخ'].map((h) => (
              <th key={h} className={`${cellCls} font-black`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <td className={`${cellCls} font-mono`}>{i + 1}</td>
              <td className={cellCls}>{KINDS[r.kind].label}</td>
              <td className={cellCls}>{r.client || '-'}</td>
              <td className={`${cellCls} font-mono`} dir="ltr">{num(r.weight) ? fmtWeight(r.weight) : '-'}</td>
              <td className={cellCls}>{METAL_TABS[r.metal].label}</td>
              <td className={cellCls}>{r.karat || '-'}</td>
              <td className={`${cellCls} font-mono`} dir="ltr">{num(r.pricePerKg) ? money(r.pricePerKg, r.currency) : '-'}</td>
              <td className={`${cellCls} font-mono`} dir="ltr">{totalOf(r) ? money(totalOf(r), r.currency) : '-'}</td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={8} className={`${cellCls} text-center text-gray-500`}>
                هیچ ڕیزێک نییە
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

/** Full-screen preview with paper direction and margin, then the system print dialog. */
function PrintPreview({ day, rows, onClose }) {
  const [settings, setSettings] = useState(null)
  const [config, setConfig] = useState({ orientation: 'portrait', margin: 8 })
  useEffect(() => {
    window.api.getSettings().then(setSettings).catch(() => {})
  }, [])
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const landscape = config.orientation === 'landscape'

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gray-100" dir="rtl">
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between no-print shadow-sm">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-black text-gray-800 flex items-center gap-2">
            <Printer className="text-purple-600" /> پێشبینینی چاپی پەڕەی ڕۆژانە
          </h2>
          <div className="flex bg-gray-100 rounded-lg p-1">
            {[
              ['portrait', 'ستوونی'],
              ['landscape', 'ئاسۆیی']
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setConfig((p) => ({ ...p, orientation: id }))}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold ${config.orientation === id ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}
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
              value={config.margin}
              onChange={(e) => setConfig((p) => ({ ...p, margin: parseInt(e.target.value) || 0 }))}
              className="w-12 bg-transparent text-center font-bold text-sm outline-none border-b border-gray-300"
            />
            <span className="text-xs text-gray-400">mm</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => window.print()} className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700 flex items-center gap-2">
            <Printer size={18} /> ئێستا چاپ بکە
          </button>
          <button onClick={onClose} className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 hover:text-red-600" title="داخستن">
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-8 bg-gray-500/50 flex justify-center">
        <style>{`
          @page { size: ${config.orientation}; margin: ${config.margin}mm; }
          @media print {
            body * { visibility: hidden; }
            .printable-content, .printable-content * { visibility: visible; }
            .printable-content { position: absolute; left: 0; top: 0; width: 100% !important; min-height: 0 !important; padding: 0 !important; background: white; box-shadow: none !important; }
            .no-print { display: none !important; }
          }
        `}</style>
        <div
          className="printable-content bg-white shadow-2xl self-start"
          style={{
            width: landscape ? '297mm' : '210mm',
            minHeight: landscape ? '210mm' : '297mm',
            padding: `${config.margin}mm`
          }}
        >
          <PrintableDay day={day} rows={rows} settings={settings} />
        </div>
      </div>
    </div>
  )
}
