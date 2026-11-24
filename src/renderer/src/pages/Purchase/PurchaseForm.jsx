import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import {
  Save, User, FileText, Printer, ChevronRight, ChevronLeft, RotateCcw, Plus,
  AlertTriangle, X, CheckCircle, Store, Gem, Copy, Trash2, Fingerprint,
  IdCard, Camera, UserCheck, UserPlus, Scale, Hash
} from 'lucide-react'
import ImageField from '../../components/images/ImageField'
import ImageGallery from '../../components/images/ImageGallery'
import { setUnsaved } from '../../utils/unsaved'
import PhoneList from '../../components/PhoneList'
import { appAlert, appConfirm } from '../../components/DialogHost'
import PurchasePrintModal from './PurchasePrint'
import {
  imgSrc, errMsg, num, round, toGrams, fmtWeight, getLocalDatetime, newId,
  KARATS, ITEM_TYPES
} from '../../utils/helpers'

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
  purchaseCount: 0
})

const emptyStore = () => ({ name: '', phone: '', address: '', receiptNumber: '', image: null })

const newItem = (metal = 'gold', code = '') => ({
  id: newId(),
  metal,
  type: '',
  karat: metal === 'gold' ? '21' : '925',
  code,
  weight: '',
  unit: 'g',
  price: '',
  total: '',
  totalManual: false,
  note: '',
  images: []
})

const getInitialForm = () => ({
  invoiceNumber: null,
  date: getLocalDatetime(),
  currency: 'IQD',
  note: '',
  seller: emptySeller(),
  previousStore: emptyStore(),
  items: [newItem('gold')]
})

/** Converts a saved purchase (from the database) into form state. */
const toForm = (p) => ({
  invoiceNumber: p.invoiceNumber,
  date: (p.date || getLocalDatetime()).slice(0, 16),
  currency: p.currency || 'IQD',
  note: p.note || '',
  creatorName: p.creatorName || '',
  createdAt: p.createdAt,
  seller: {
    ...emptySeller(),
    ...(p.seller || {}),
    id: p.sellerId || p.seller?.id || null,
    phones: p.seller?.phones?.length ? p.seller.phones : ['']
  },
  previousStore: { ...emptyStore(), ...(p.previousStore || {}) },
  items: (p.items || []).length
    ? p.items.map((it) => ({
        ...newItem(it.metal),
        ...it,
        weight: it.weight ? String(it.weight) : '',
        price: it.price ? String(it.price) : '',
        total: it.total ? String(it.total) : '',
        images: it.images || [],
        totalManual: round(num(it.weight) * num(it.price), 2) !== round(it.total, 2)
      }))
    : [newItem('gold')]
})

// Item ids are random, so they must not count as a change
const snapshotOf = (form) =>
  JSON.stringify({ ...form, date: undefined, items: form.items.map((it) => ({ ...it, id: undefined })) })

export default function PurchaseForm({ initialData, onSaveSuccess, isActive }) {
  const [formData, setFormData] = useState(getInitialForm)
  const [savedSnap, setSavedSnap] = useState(() => snapshotOf(getInitialForm()))
  const [nextId, setNextId] = useState('')
  const [searchId, setSearchId] = useState('')
  const [settings, setSettings] = useState(null)
  const [suggestions, setSuggestions] = useState({ types: [], stores: [] })

  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  const [printData, setPrintData] = useState(null)
  const [showPrintModal, setShowPrintModal] = useState(false)

  const isDirty = snapshotOf(formData) !== savedSnap

  useEffect(() => {
    setUnsaved(isDirty)
    return () => setUnsaved(false)
  }, [isDirty])

  const flash = (msg, ms = 2500) => {
    setSuccess(msg)
    setTimeout(() => setSuccess(null), ms)
  }

  const fetchNextId = async () => {
    try {
      setNextId(await window.api.getNextPurchaseId())
    } catch (e) {
      console.error(e)
    }
  }

  const fetchSuggestions = async () => {
    try {
      setSuggestions(await window.api.getItemSuggestions())
    } catch (e) {
      console.error(e)
    }
  }

  const loadForm = (form) => {
    setFormData(form)
    setSavedSnap(snapshotOf(form))
    setError(null)
  }

  // Load record sent from the dashboard / sellers page
  const handledData = useRef(null)

  const openInitialData = async () => {
    if (isDirty && !(await appConfirm('گۆڕانکاری پاشەکەوت نەکراو هەیە. دەتەوێت بەبێ پاشەکەوتکردن بەردەوام بیت؟'))) return
    if (initialData?.invoiceNumber) {
      loadForm(toForm(initialData))
    } else if (initialData?.seller) {
      // "New purchase for this seller"
      const f = getInitialForm()
      f.seller = { ...emptySeller(), ...initialData.seller, phones: initialData.seller.phones?.length ? initialData.seller.phones : [''] }
      setFormData(f)
      setSavedSnap(snapshotOf(getInitialForm()))
      fetchNextId()
    }
  }

  useEffect(() => {
    if (!initialData) {
      handledData.current = null
      return
    }
    if (handledData.current === initialData) return
    handledData.current = initialData
    openInitialData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialData])

  useEffect(() => {
    window.api.getSettings().then(setSettings).catch(console.error)
    fetchNextId()
    fetchSuggestions()
  }, [])

  // Refresh numbers when the user comes back to this tab
  useEffect(() => {
    if (isActive) {
      fetchNextId()
      window.api.getSettings().then(setSettings).catch(console.error)
    }
  }, [isActive])

  useEffect(() => {
    setSearchId(String(formData.invoiceNumber || nextId || ''))
  }, [formData.invoiceNumber, nextId])

  // ---------- totals ----------
  const totals = useMemo(() => {
    let gold = 0
    let silver = 0
    let amount = 0
    let count = 0
    formData.items.forEach((it) => {
      if (num(it.weight) > 0) count++
      if (it.metal === 'silver') silver += toGrams(it)
      else gold += toGrams(it)
      amount += num(it.total)
    })
    return { gold: round(gold), silver: round(silver), amount: round(amount, 2), count }
  }, [formData.items])

  // ---------- changes ----------
  const setField = (field, value) => setFormData((p) => ({ ...p, [field]: value }))
  const setSeller = (field, value) => setFormData((p) => ({ ...p, seller: { ...p.seller, [field]: value } }))
  const setStore = (field, value) =>
    setFormData((p) => ({ ...p, previousStore: { ...p.previousStore, [field]: value } }))

  const setItem = (id, field, value) =>
    setFormData((p) => ({
      ...p,
      items: p.items.map((it) => {
        if (it.id !== id) return it
        const next = { ...it, [field]: value }
        if (field === 'metal') {
          next.karat = value === 'gold' ? '21' : '925'
        }
        if (field === 'total') next.totalManual = value !== ''
        if ((field === 'weight' || field === 'price') && !next.totalManual) {
          const w = num(next.weight)
          const pr = num(next.price)
          next.total = w && pr ? String(round(w * pr, 2)) : ''
        }
        return next
      })
    }))

  const nextCode = (items) => `${formData.invoiceNumber || nextId || ''}-${items.length + 1}`

  const addItem = (metal) =>
    setFormData((p) => ({ ...p, items: [...p.items, newItem(metal, nextCode(p.items))] }))

  const duplicateItem = (id) =>
    setFormData((p) => {
      const src = p.items.find((i) => i.id === id)
      if (!src) return p
      const copy = { ...src, id: newId(), code: nextCode(p.items), images: [] }
      const idx = p.items.findIndex((i) => i.id === id)
      const items = [...p.items]
      items.splice(idx + 1, 0, copy)
      return { ...p, items }
    })

  const removeItem = async (id) => {
    const item = formData.items.find((i) => i.id === id)
    const hasData = item && (item.weight || item.code || item.type || item.images.length)
    if (hasData && !(await appConfirm('دەتەوێت ئەم پارچەیە بسڕیتەوە؟'))) return
    setFormData((p) => {
      const items = p.items.filter((i) => i.id !== id)
      return { ...p, items: items.length ? items : [newItem('gold')] }
    })
  }

  const selectSeller = (s) => {
    setFormData((p) => ({
      ...p,
      seller: {
        ...emptySeller(),
        ...s,
        phones: s.phones?.length ? s.phones : ['']
      }
    }))
  }

  const clearSeller = () => setFormData((p) => ({ ...p, seller: emptySeller() }))

  // ---------- save / print ----------
  const buildPayload = () => ({
    ...formData,
    date: formData.invoiceNumber ? formData.date : getLocalDatetime(),
    creatorName: formData.creatorName || localStorage.getItem('userName') || '',
    seller: { ...formData.seller, phones: formData.seller.phones.filter((p) => p.trim()) },
    items: formData.items.map(({ totalManual: _t, ...it }) => it)
  })

  const validate = () => {
    if (!formData.seller.fullName.trim()) return 'تکایە ناوی فرۆشیار بنووسە'
    if (!formData.seller.phones.some((p) => p.trim())) return 'تکایە لانیکەم یەک ژمارەی مۆبایلی فرۆشیار بنووسە'
    if (!formData.items.some((it) => num(it.weight) > 0)) return 'تکایە لانیکەم یەک پارچە لەگەڵ کێشەکەی زیاد بکە'
    const noWeight = formData.items.find((it) => !num(it.weight) && (it.code || it.type || it.images.length))
    if (noWeight) return 'پارچەیەک کێشی نییە. کێشەکەی بنووسە یان پارچەکە بسڕەوە.'
    return null
  }

  // Asks before a purchase is joined to, or changes, another saved seller.
  // Returns false to stop saving, otherwise the confirmed key (or null).
  const confirmSeller = async (payload) => {
    const conflict = await window.api.checkPurchaseSeller({
      invoiceNumber: payload.invoiceNumber,
      seller: payload.seller
    })
    if (!conflict) return null
    const { saved } = conflict
    const typed = payload.seller
    const savedInfo = [saved.fullName, saved.idNumber, (saved.phones || []).join(' , ')].filter(Boolean).join('\n')

    if (conflict.type === 'blocked') {
      await appAlert(`ئەم ژمارەی ناسنامەیە هی فرۆشیارێکی ترە:\n\n${savedInfo}\n\nتکایە ژمارەی ناسنامەکە ڕاست بکەرەوە.`, 'error')
      return false
    }

    const message =
      conflict.type === 'idTaken'
        ? `ئەم ژمارەی ناسنامەیە پێشتر بە ناوێکی تر تۆمارکراوە:\n\n${savedInfo}\n\nتۆ نووسیوتە: ${typed.fullName}\n\nئایا هەمان کەسە؟`
        : `زانیاری فرۆشیارە تۆمارکراوەکەت گۆڕیوە:\n\n${savedInfo}\n\nتۆ نووسیوتە: ${[typed.fullName, typed.idNumber].filter(Boolean).join(' - ')}\n\nئایا هەمان کەسە؟ ئەگەر کەسێکی ترە، دوگمەی «فرۆشیاری نوێ» بەکاربهێنە.`

    const same = await appConfirm(message, {
      okText: 'بەڵێ، هەمان کەسە',
      cancelText: 'نەخێر، ڕاستی دەکەمەوە',
      focusCancel: true
    })
    return same ? conflict.key : false
  }

  const saveToDb = async () => {
    const problem = validate()
    if (problem) {
      setError(problem)
      return null
    }
    setError(null)
    setIsLoading(true)
    try {
      const payload = buildPayload()
      const confirmed = await confirmSeller(payload)
      if (confirmed === false) {
        setError('پاشەکەوت نەکرا. تکایە زانیاری فرۆشیارەکە ڕاست بکەرەوە.')
        return null
      }
      payload.sellerConfirmed = confirmed
      const saved = payload.invoiceNumber
        ? await window.api.updatePurchase(payload)
        : await window.api.addPurchase(payload)
      fetchSuggestions()
      if (onSaveSuccess) onSaveSuccess()
      return saved
    } catch (err) {
      console.error(err)
      setError('هەڵەیەک ڕوویدا لە کاتی پاشەکەوتکردن: ' + errMsg(err))
      return null
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async (e) => {
    if (e) e.preventDefault()
    if (isLoading) return
    const saved = await saveToDb()
    if (!saved) return
    flash(`کڕینی ژمارە ${saved.invoiceNumber} بە سەرکەوتوویی پاشەکەوت کرا`, 3500)
    loadForm(getInitialForm())
    fetchNextId()
  }

  const handlePrint = async () => {
    if (isLoading) return
    const saved = await saveToDb()
    if (!saved) return
    loadForm(toForm(saved))
    fetchNextId()
    flash('پاشەکەوت کرا - چاپ دەکرێتەوە')
    setPrintData(saved)
    setShowPrintModal(true)
  }

  const handleClear = async () => {
    if (isDirty && !(await appConfirm('گۆڕانکاری پاشەکەوت نەکراو هەیە. دەتەوێت فۆرمەکە بەتاڵ بکەیتەوە؟'))) return
    loadForm(getInitialForm())
    fetchNextId()
    flash('فۆرمەکە بەتاڵ کرایەوە', 1500)
  }

  const openRecord = async (record) => {
    if (!record) return false
    if (isDirty && !(await appConfirm('گۆڕانکاری پاشەکەوت نەکراو هەیە. دەتەوێت بەبێ پاشەکەوتکردن بەردەوام بیت؟'))) return true
    loadForm(toForm(record))
    return true
  }

  const handleNavigate = async (direction) => {
    if (!formData.invoiceNumber && direction === 'next') return
    try {
      const currentId = formData.invoiceNumber || nextId
      const result =
        direction === 'prev'
          ? await window.api.getPrevPurchase(currentId)
          : await window.api.getNextPurchase(currentId)
      if (!(await openRecord(result))) {
        if (direction === 'next' && formData.invoiceNumber) {
          // After the last record go back to a new form
          if (isDirty && !(await appConfirm('گۆڕانکاری پاشەکەوت نەکراو هەیە. دەتەوێت بەبێ پاشەکەوتکردن بەردەوام بیت؟'))) return
          loadForm(getInitialForm())
          fetchNextId()
        } else flash('لەم لایە هیچ کڕینێک نییە', 1800)
      }
    } catch (err) {
      setError('هەڵە لە گواستنەوە: ' + errMsg(err))
    }
  }

  const handleManualSearch = async (e) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    e.stopPropagation()
    const target = parseInt(searchId)
    if (!target) return
    if (target === Number(nextId) && !formData.invoiceNumber) return
    try {
      const result = await window.api.getPurchase(target)
      if (result) await openRecord(result)
      else setError(`کڕینی ژمارە ${target} نەدۆزرایەوە`)
    } catch (err) {
      setError('هەڵە لە گەڕان: ' + errMsg(err))
    }
  }

  // Enter moves to the next field, Ctrl+S saves
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      handleSave()
      return
    }
    if (e.key !== 'Enter') return
    if (['BUTTON', 'TEXTAREA'].includes(e.target.tagName)) return
    if (e.target.dataset?.noenter) return
    e.preventDefault()
    const selector = 'input[type="text"]:not([disabled]), input[type="number"]:not([disabled]), input:not([type]):not([disabled]), select:not([disabled])'
    const els = Array.from(e.currentTarget.querySelectorAll(selector))
    const index = els.indexOf(e.target)
    if (index > -1 && index < els.length - 1) {
      els[index + 1].focus()
      els[index + 1].select?.()
    }
  }

  const s = formData.seller
  const store = formData.previousStore

  return (
    <div className="h-full flex flex-col bg-gray-50 overflow-hidden" dir="rtl" onKeyDown={handleKeyDown}>
      {error && (
        <div className="bg-red-100 border-b border-red-200 text-red-700 p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} />
            <span className="font-bold text-sm">{error}</span>
          </div>
          <button onClick={() => setError(null)}>
            <X size={18} />
          </button>
        </div>
      )}
      {success && (
        <div className="bg-green-100 border-b border-green-200 text-green-700 p-3 flex items-center gap-2">
          <CheckCircle size={18} />
          <span className="font-bold text-sm">{success}</span>
        </div>
      )}

      <datalist id="pf-item-types">
        {[...new Set([...ITEM_TYPES, ...(suggestions.types || [])])].map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <datalist id="pf-stores">
        {(suggestions.stores || []).map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>

      <div className="flex-1 flex overflow-hidden">
        {/* ================= MAIN ================= */}
        <div className="w-[75%] h-full overflow-y-auto p-6 space-y-6">
          {/* ---------- SELLER ---------- */}
          <section className="space-y-3">
            <h2 className="text-xl font-black text-blue-800 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <User size={24} /> زانیاری فرۆشیار
              </span>
              {s.id ? (
                <span className="flex items-center gap-2">
                  <span className="text-sm font-bold bg-green-100 text-green-800 px-3 py-1 rounded-full flex items-center gap-1">
                    <UserCheck size={16} /> فرۆشیاری تۆمارکراو
                    {s.purchaseCount ? ` — ${s.purchaseCount} کڕینی پێشوو` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={clearSeller}
                    className="text-sm font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-full flex items-center gap-1"
                  >
                    <UserPlus size={16} /> فرۆشیاری نوێ
                  </button>
                </span>
              ) : null}
            </h2>

            <div className="bg-white p-4 rounded-xl border shadow-sm border-r-blue-600 border-r-4 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
                  <SellerNameInput value={s.fullName} onChange={(v) => setSeller('fullName', v)} onSelect={selectSeller} />
                  <Input label="ژمارەی ناسنامە / کارت" val={s.idNumber} fn={(v) => setSeller('idNumber', v)} dir="ltr" />
                  <Input label="ناونیشان" val={s.address} fn={(v) => setSeller('address', v)} />
                  <Input label="پیشە" val={s.job} fn={(v) => setSeller('job', v)} />
                </div>
                <PhoneList phones={s.phones} onChange={(v) => setSeller('phones', v)} />
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-dashed">
                <ImageField label="وێنەی فرۆشیار" icon={Camera} value={s.personPhoto} onChange={(v) => setSeller('personPhoto', v)} />
                <ImageField label="ناسنامە (ڕووی پێشەوە)" icon={IdCard} value={s.idFront} onChange={(v) => setSeller('idFront', v)} />
                <ImageField label="ناسنامە (ڕووی دواوە)" icon={IdCard} value={s.idBack} onChange={(v) => setSeller('idBack', v)} />
                <ImageField label="پەنجەمۆر" icon={Fingerprint} value={s.fingerprint} onChange={(v) => setSeller('fingerprint', v)} />
              </div>
            </div>
          </section>

          {/* ---------- PREVIOUS STORE ---------- */}
          <section className="space-y-3">
            <h2 className="text-xl font-black text-purple-800 flex items-center gap-2">
              <Store size={24} /> ئەو دوکانەی فرۆشیار پێشتر لێی کڕیوە
            </h2>
            <div className="bg-purple-50 p-4 rounded-xl border shadow-sm border-r-purple-600 border-r-4">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
                  <Input label="ناوی دوکان" val={store.name} fn={(v) => setStore('name', v)} list="pf-stores" />
                  <Input label="مۆبایلی دوکان" val={store.phone} fn={(v) => setStore('phone', v)} dir="ltr" />
                  <Input label="ناونیشانی دوکان" val={store.address} fn={(v) => setStore('address', v)} />
                  <Input label="ژمارەی پسوولەی کۆن" val={store.receiptNumber} fn={(v) => setStore('receiptNumber', v)} dir="ltr" />
                </div>
                <ImageField label="وێنەی پسوولەی کۆن" icon={FileText} value={store.image} onChange={(v) => setStore('image', v)} height="h-28" />
              </div>
            </div>
          </section>

          {/* ---------- ITEMS ---------- */}
          <section className="space-y-3 pb-10">
            <h2 className="text-xl font-black text-amber-700 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Gem size={24} /> پارچەکان ({formData.items.length})
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() => addItem('gold')}
                  className="flex items-center gap-1 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-black shadow-sm"
                >
                  <Plus size={16} /> پارچەی ئاڵتوون
                </button>
                <button
                  type="button"
                  onClick={() => addItem('silver')}
                  className="flex items-center gap-1 px-4 py-2 bg-slate-500 hover:bg-slate-600 text-white rounded-lg text-sm font-black shadow-sm"
                >
                  <Plus size={16} /> پارچەی زیو
                </button>
              </span>
            </h2>

            {formData.items.map((item, index) => (
              <ItemCard
                key={item.id}
                item={item}
                index={index}
                currency={formData.currency}
                onChange={(f, v) => setItem(item.id, f, v)}
                onDuplicate={() => duplicateItem(item.id)}
                onRemove={() => removeItem(item.id)}
              />
            ))}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => addItem('gold')}
                className="flex-1 flex items-center justify-center gap-2 py-3 border-2 border-dashed border-amber-400 text-amber-700 hover:bg-amber-50 rounded-xl font-black"
              >
                <Plus size={18} /> زیادکردنی پارچەی ئاڵتوون
              </button>
              <button
                type="button"
                onClick={() => addItem('silver')}
                className="flex-1 flex items-center justify-center gap-2 py-3 border-2 border-dashed border-slate-400 text-slate-700 hover:bg-slate-50 rounded-xl font-black"
              >
                <Plus size={18} /> زیادکردنی پارچەی زیو
              </button>
            </div>
          </section>
        </div>

        {/* ================= SIDEBAR ================= */}
        <div className="w-[25%] h-full overflow-y-auto bg-white border-r border-gray-200 p-4 shadow-sm flex flex-col gap-5 font-bold">
          <div className="pb-4 border-b border-gray-200">
            <h3 className="font-black text-gray-800 text-sm flex items-center gap-2 mb-3">
              <FileText className="text-blue-600" size={16} />
              {formData.invoiceNumber ? `دەستکاری کڕینی #${formData.invoiceNumber}` : 'کڕینی نوێ'}
              {isDirty && <span className="text-xs text-orange-600 font-bold">(پاشەکەوت نەکراوە)</span>}
            </h3>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClear}
                className="p-2.5 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
                title="نوێ / بەتاڵکردنەوە"
              >
                <RotateCcw size={20} />
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={isLoading}
                className="p-2.5 bg-gray-800 hover:bg-black text-white rounded-lg disabled:opacity-60"
                title="پاشەکەوت و چاپکردن"
              >
                <Printer size={20} />
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isLoading}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-sm disabled:opacity-60"
              >
                <Save size={18} /> {isLoading ? 'پاشەکەوت دەکرێت...' : 'پاشەکەوتکردن'}
              </button>
            </div>
            <p className="text-[11px] text-gray-400 mt-2">کورتەڕێی پاشەکەوتکردن: Ctrl + S</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-base font-black text-gray-800 mb-1">ژمارەی کڕین</label>
              <div className="flex items-center gap-1">
                <button onClick={() => handleNavigate('prev')} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700" title="پێشوو">
                  <ChevronRight size={20} />
                </button>
                <input
                  value={searchId}
                  data-noenter="1"
                  onChange={(e) => setSearchId(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={handleManualSearch}
                  onFocus={(e) => e.target.select()}
                  placeholder={String(nextId)}
                  className="w-full p-2 bg-gray-100 border rounded text-center font-mono font-bold text-blue-800 text-lg focus:bg-white focus:ring-2 focus:ring-blue-400 outline-none"
                />
                <button
                  onClick={() => handleNavigate('next')}
                  disabled={!formData.invoiceNumber}
                  className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 disabled:opacity-50"
                  title="دواتر"
                >
                  <ChevronLeft size={20} />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-base font-black text-gray-800 mb-1">بەروار</label>
              <input
                type="date"
                value={formData.date?.slice(0, 10) || ''}
                onChange={(e) => {
                  const val = e.target.value
                  if (!val) return
                  const time = formData.date?.includes('T') ? formData.date.split('T')[1].slice(0, 5) : getLocalDatetime().slice(11, 16)
                  setField('date', `${val}T${time}`)
                }}
                className="w-full p-2 border border-gray-300 rounded text-sm outline-none focus:ring-1 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-base font-black text-gray-800 mb-1">دراو</label>
              <select
                value={formData.currency}
                onChange={(e) => setField('currency', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded text-sm outline-none focus:ring-1 focus:ring-blue-500 font-bold"
              >
                <option value="IQD">دیناری عێراقی (IQD)</option>
                <option value="USD">دۆلاری ئەمریکی (USD)</option>
              </select>
            </div>
          </div>

          {/* Totals */}
          <div className="border-t pt-4 space-y-2">
            <h3 className="font-black text-gray-800 flex items-center gap-2">
              <Scale size={18} className="text-amber-600" /> پوختە
            </h3>
            <SummaryRow label="ژمارەی پارچەکان" value={totals.count} />
            <SummaryRow label="کێشی ئاڵتوون" value={fmtWeight(totals.gold)} color="text-amber-700 bg-amber-50 border-amber-200" />
            <SummaryRow label="کێشی زیو" value={fmtWeight(totals.silver)} color="text-slate-700 bg-slate-50 border-slate-200" />
            <div className="mt-2 p-3 rounded-xl bg-green-50 border-2 border-green-200 text-center">
              <div className="text-xs text-green-700 font-black mb-1">کۆی پارەی دراو بە فرۆشیار</div>
              <div className="text-2xl font-black text-green-800 font-mono" dir="ltr">
                {totals.amount.toLocaleString('en-US')} {formData.currency === 'USD' ? '$' : 'IQD'}
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <label className="block text-base font-black text-gray-800 mb-2 flex items-center gap-2">
              <FileText size={16} className="text-gray-600" /> تێبینییەکان
            </label>
            <textarea
              value={formData.note}
              onChange={(e) => setField('note', e.target.value)}
              rows={4}
              className="w-full p-3 bg-yellow-50 border border-yellow-200 rounded-lg outline-none focus:ring-2 focus:ring-yellow-400 resize-none text-sm text-gray-800 font-medium"
              placeholder="تێبینی زیاتر لێرە بنووسە..."
            />
          </div>
        </div>
      </div>

      <PurchasePrintModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        data={printData}
        settings={settings}
      />
    </div>
  )
}

// =====================================================
// Seller name with search in saved sellers
// =====================================================
function SellerNameInput({ value, onChange, onSelect }) {
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const timer = useRef(null)
  const lastQuery = useRef('')

  const search = useCallback((q) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      lastQuery.current = q
      if (!q || q.trim().length < 1) return setResults([])
      try {
        const r = await window.api.searchSellers(q)
        if (lastQuery.current === q) setResults(r || [])
      } catch (e) {
        console.error(e)
      }
    }, 250)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <div className="relative">
      <label className="block text-base font-black text-gray-900 mb-1">
        ناوی تەواو <span className="text-red-500">*</span>
      </label>
      <input
        type="text"
        value={value || ''}
        onChange={(e) => {
          onChange(e.target.value)
          search(e.target.value)
          setOpen(true)
        }}
        onFocus={() => {
          setOpen(true)
          if (value) search(value)
        }}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
        autoComplete="off"
        placeholder="ناو یان ژمارەی مۆبایل بنووسە بۆ گەڕان..."
        className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 font-bold"
      />
      {open && results.length > 0 && (
        <ul className="absolute z-50 top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-xl mt-1 max-h-72 overflow-y-auto">
          {results.map((c) => (
            <li
              key={c.id}
              onMouseDown={(e) => {
                e.preventDefault()
                onSelect(c)
                setOpen(false)
              }}
              className="p-2 hover:bg-blue-50 cursor-pointer border-b border-gray-50 flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
                {c.personPhoto ? (
                  <img src={imgSrc(c.personPhoto)} className="w-full h-full object-cover" />
                ) : (
                  <User size={18} className="text-gray-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-gray-800 text-sm truncate">{c.fullName}</div>
                <div className="text-xs text-gray-500 font-mono truncate" dir="ltr">
                  {(c.phones || []).join(' , ')}
                </div>
              </div>
              {c.purchaseCount > 0 && (
                <span className="text-[11px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold shrink-0">
                  {c.purchaseCount} کڕین
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// =====================================================
// One gold / silver piece
// =====================================================
function ItemCard({ item, index, currency, onChange, onDuplicate, onRemove }) {
  const isGold = item.metal === 'gold'
  const border = isGold ? 'border-r-amber-500 bg-amber-50/40' : 'border-r-slate-500 bg-slate-50'
  const unitLabel = item.unit === 'kg' ? 'کیلۆ' : 'گرام'

  return (
    <div className={`p-4 rounded-xl border shadow-sm border-r-4 ${border}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <span className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-black ${isGold ? 'bg-amber-500' : 'bg-slate-500'}`}>
            {index + 1}
          </span>
          <div className="flex bg-white rounded-lg p-1 border">
            <button
              type="button"
              onClick={() => onChange('metal', 'gold')}
              className={`px-4 py-1 rounded-md text-sm font-black ${isGold ? 'bg-amber-500 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
            >
              ئاڵتوون
            </button>
            <button
              type="button"
              onClick={() => onChange('metal', 'silver')}
              className={`px-4 py-1 rounded-md text-sm font-black ${!isGold ? 'bg-slate-500 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
            >
              زیو
            </button>
          </div>
        </div>
        <div className="flex gap-1">
          <button type="button" onClick={onDuplicate} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg" title="کۆپیکردنی پارچە">
            <Copy size={18} />
          </button>
          <button type="button" onClick={onRemove} className="p-2 text-red-600 hover:bg-red-100 rounded-lg" title="سڕینەوەی پارچە">
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 mb-3">
        <Input label="جۆری پارچە" val={item.type} fn={(v) => onChange('type', v)} list="pf-item-types" />
        <div>
          <label className="block text-base font-black text-gray-900 mb-1">{isGold ? 'عەیار' : 'پاکی'}</label>
          <input
            type="text"
            list={`pf-karat-${item.metal}`}
            value={item.karat || ''}
            onChange={(e) => onChange('karat', e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none font-bold bg-white"
            dir="ltr"
          />
          <datalist id={`pf-karat-${item.metal}`}>
            {KARATS[item.metal].map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="block text-base font-black text-gray-900 mb-1 flex items-center gap-1">
            <Hash size={14} /> کۆد
          </label>
          <input
            type="text"
            value={item.code || ''}
            onChange={(e) => onChange('code', e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none font-mono font-bold bg-white"
            dir="ltr"
          />
        </div>
        <div>
          <label className="block text-base font-black text-gray-900 mb-1">
            کێش <span className="text-red-500">*</span>
          </label>
          <div className="flex">
            <input
              type="number"
              min="0"
              step="0.001"
              value={item.weight}
              onChange={(e) => onChange('weight', e.target.value)}
              onFocus={(e) => e.target.select()}
              className="w-full min-w-0 p-2 border border-gray-300 rounded-r-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none font-mono font-black bg-white"
              dir="ltr"
            />
            <select
              value={item.unit}
              onChange={(e) => onChange('unit', e.target.value)}
              className="p-2 border border-r-0 border-gray-300 rounded-l-lg text-xs font-bold bg-gray-100 outline-none"
            >
              <option value="g">گرام</option>
              <option value="kg">کیلۆ</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-base font-black text-gray-900 mb-1">نرخی هەر {unitLabel}</label>
          <input
            type="number"
            min="0"
            value={item.price}
            onChange={(e) => onChange('price', e.target.value)}
            onFocus={(e) => e.target.select()}
            className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-600 outline-none font-mono font-bold bg-white"
            dir="ltr"
          />
        </div>
        <div>
          <label className="block text-base font-black text-gray-900 mb-1">بڕی پارە ({currency === 'USD' ? '$' : 'IQD'})</label>
          <input
            type="number"
            min="0"
            value={item.total}
            onChange={(e) => onChange('total', e.target.value)}
            onFocus={(e) => e.target.select()}
            className="w-full p-2 border-2 border-green-300 rounded-lg text-sm focus:ring-2 focus:ring-green-600 outline-none font-mono font-black bg-green-50"
            dir="ltr"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
        <div className="lg:col-span-3">
          <label className="block text-sm font-black text-gray-800 mb-1">وێنەکانی پارچە</label>
          <ImageGallery images={item.images} onChange={(imgs) => onChange('images', imgs)} />
        </div>
        <div>
          <label className="block text-sm font-black text-gray-800 mb-1">تێبینی پارچە</label>
          <textarea
            value={item.note || ''}
            onChange={(e) => onChange('note', e.target.value)}
            rows={3}
            className="w-full p-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none bg-white"
            placeholder="نموونە: شکاوە، بەردی تێدایە..."
          />
        </div>
      </div>
    </div>
  )
}

function SummaryRow({ label, value, color = 'text-gray-800 bg-gray-50 border-gray-200' }) {
  return (
    <div className={`flex items-center justify-between px-3 py-2 rounded-lg border ${color}`}>
      <span className="text-sm font-bold">{label}</span>
      <span className="font-black font-mono" dir="ltr">
        {value}
      </span>
    </div>
  )
}

function Input({ label, val, fn, ...props }) {
  return (
    <div>
      <label className="block text-base font-black text-gray-900 mb-1">{label}</label>
      <input
        type="text"
        value={val || ''}
        onChange={(e) => fn(e.target.value)}
        className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 font-medium bg-white"
        {...props}
      />
    </div>
  )
}
