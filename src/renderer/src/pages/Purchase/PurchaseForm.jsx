import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Save, User, FileText, Printer, ChevronRight, ChevronLeft, Plus, AlertTriangle, X, CheckCircle,
  Gem, Scale, ClipboardCheck, Settings
} from 'lucide-react'
import { setUnsaved } from '../../utils/unsaved'
import { appAlert, appConfirm } from '../../components/DialogHost'
import { useFields } from '../../context/FieldsContext'
import { SELLER_PHOTOS } from '../../utils/fields'
import PurchasePrintModal from './PurchasePrint'
import FieldsModal from './FieldsModal'
import SellerStep from './SellerStep'
import ItemsStep from './ItemsStep'
import FinishStep from './FinishStep'
import {
  errMsg, num, round, toGrams, toLatin, fmtWeight, getLocalDatetime, newId
} from '../../utils/helpers'

const STEPS = [
  { label: 'فرۆشیار', icon: User },
  { label: 'پارچەکان', icon: Gem },
  { label: 'تەواوکردن', icon: ClipboardCheck }
]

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

const newItem = (metal = 'gold') => ({
  id: newId(),
  metal,
  type: '',
  karat: metal === 'gold' ? '21' : '925',
  karatAuto: true, // nobody chose it yet
  code: '',
  autoCode: true, // an empty code is filled when saving
  weight: '',
  unit: 'g',
  price: '',
  priceAuto: false, // copied from the piece before
  total: '',
  totalManual: false,
  note: '',
  images: []
})

const getInitialForm = ({ currency = 'IQD', metal = 'gold' } = {}) => ({
  invoiceNumber: null,
  date: getLocalDatetime(),
  currency,
  note: '',
  seller: emptySeller(),
  previousStore: emptyStore(),
  items: [newItem(metal)]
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
        karatAuto: false,
        autoCode: false,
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
  JSON.stringify({ ...form, date: form.dateManual ? form.date : undefined, items: form.items.map((it) => ({ ...it, id: undefined })) })

export default function PurchaseForm({ initialData, onSaveSuccess, isActive, canEditFields }) {
  const { show, currency: defaultCurrency } = useFields()
  const defaultMetal = show('item.gold') ? 'gold' : 'silver'
  const blankForm = () => getInitialForm({ currency: defaultCurrency, metal: defaultMetal })

  const [formData, setFormData] = useState(blankForm)
  const [savedSnap, setSavedSnap] = useState(() => snapshotOf(blankForm()))
  const [step, setStep] = useState(0)
  const [openId, setOpenId] = useState(() => formData.items[0].id)
  const [invalid, setInvalid] = useState(null) // { field } or { itemId }
  const [formKey, setFormKey] = useState(0)
  const mainRef = useRef(null)
  const [nextId, setNextId] = useState('')
  const [searchId, setSearchId] = useState('')
  const [settings, setSettings] = useState(null)
  const [suggestions, setSuggestions] = useState({ types: [], stores: [], lastPrices: {} })

  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  const [printData, setPrintData] = useState(null)
  const [showPrintModal, setShowPrintModal] = useState(false)
  const [showFields, setShowFields] = useState(false)
  const [newAfterPrint, setNewAfterPrint] = useState(false)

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

  const showForm = (form, toStep = 0) => {
    setFormData(form)
    setOpenId(form.invoiceNumber && form.items.length > 1 ? null : form.items[0].id)
    setStep(toStep)
    setInvalid(null)
    setError(null)
    setFormKey((k) => k + 1)
  }

  const loadForm = (form, toStep = 0) => {
    showForm(form, toStep)
    setSavedSnap(snapshotOf(form))
  }

  // An untouched new form follows the field settings
  useEffect(() => {
    if (!isDirty && !formData.invoiceNumber) loadForm(blankForm())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultCurrency, defaultMetal])

  // Put the cursor in the first empty important field
  useEffect(() => {
    if (!isActive) return
    const t = setTimeout(() => {
      mainRef.current?.scrollTo({ top: 0 })
      const el = [...(mainRef.current?.querySelectorAll('[data-first]') || [])].find((x) => !x.value)
      el?.focus()
    }, 60)
    return () => clearTimeout(t)
  }, [step, formKey, isActive])

  // ...also in a piece that was just opened
  useEffect(() => {
    if (!isActive || !openId) return
    const t = setTimeout(() => {
      const el = mainRef.current?.querySelector('[data-first]')
      if (step === 1 && el && !el.value) {
        el.focus({ preventScroll: true })
        el.closest('section')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      }
    }, 80)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId])

  // Load record sent from the dashboard / sellers page
  const handledData = useRef(null)

  const openInitialData = async () => {
    if (isDirty && !(await appConfirm('گۆڕانکاری پاشەکەوت نەکراو هەیە. دەتەوێت بەبێ پاشەکەوتکردن بەردەوام بیت؟'))) return
    if (initialData?.invoiceNumber) {
      loadForm(toForm(initialData))
    } else if (initialData?.seller) {
      // "New purchase for this seller"
      const f = blankForm()
      f.seller = { ...emptySeller(), ...initialData.seller, phones: initialData.seller.phones?.length ? initialData.seller.phones : [''] }
      showForm(f, 1)
      setSavedSnap(snapshotOf(blankForm()))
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
  const clearProblem = () => {
    if (!invalid) return
    setInvalid(null)
    setError(null)
  }
  const setField = (field, value) => setFormData((p) => ({ ...p, [field]: value }))
  const setSeller = (field, value) => {
    clearProblem()
    setFormData((p) => ({ ...p, seller: { ...p.seller, [field]: value } }))
  }
  const setStore = (field, value) =>
    setFormData((p) => ({ ...p, previousStore: { ...p.previousStore, [field]: value } }))

  const priceOfKind = (items, item) =>
    items.findLast(
      (o) => o.id !== item.id && o.metal === item.metal && o.karat === item.karat && o.unit === item.unit && num(o.price) > 0
    )?.price || ''

  const setItem = (id, field, value) => {
    clearProblem()
    setFormData((p) => ({
      ...p,
      items: p.items.map((it) => {
        if (it.id !== id) return it
        const next = { ...it, [field]: value }
        if (field === 'metal') {
          next.karat = value === 'gold' ? '21' : '925'
          next.karatAuto = true
        }
        if (field === 'karat') next.karatAuto = false
        if (field === 'price') next.priceAuto = false
        // A copied price belongs to its karat: another karat takes its own price, or none
        const otherKind = ['metal', 'karat', 'unit'].includes(field) && it.priceAuto
        if (otherKind) next.price = priceOfKind(p.items, next)
        if (field === 'total') next.totalManual = value !== ''
        if ((field === 'weight' || field === 'price' || otherKind) && !next.totalManual) {
          const w = num(next.weight)
          const pr = num(next.price)
          next.total = w && pr ? String(round(w * pr, 2)) : ''
        }
        return next
      })
    }))
  }

  // A price alone is not data: it is copied from the piece before
  const isEmptyItem = (it) =>
    !num(it.weight) && !it.code && !it.type && !it.images.length && !num(it.total) && !it.note

  // The codes that saving will give to pieces without a code (same rule as models/Purchase.js)
  const autoCodes = useMemo(() => {
    const number = formData.invoiceNumber || nextId
    const result = {}
    if (!number) return result
    const list = formData.items.filter((it) => !isEmptyItem(it) || it.id === openId)
    const used = new Set(list.map((it) => it.code).filter(Boolean))
    list.forEach((it, index) => {
      if (it.code || !it.autoCode) return
      let n = index + 1
      while (used.has(`${number}-${n}`)) n++
      result[it.id] = `${number}-${n}`
      used.add(result[it.id])
    })
    return result
  }, [formData.items, formData.invoiceNumber, nextId, openId])
  const autoCode = (item) => autoCodes[item.id] || ''

  const addItem = (metal) => {
    const last = [...formData.items].reverse().find((it) => it.metal === metal)
    const item = newItem(metal)
    // The next piece usually has the same karat, unit and price
    if (last) {
      Object.assign(item, { karat: last.karat, karatAuto: last.karatAuto, unit: last.unit, price: last.price })
      item.priceAuto = num(last.price) > 0
    }
    setFormData((p) => ({ ...p, items: [...p.items, item] }))
    setOpenId(item.id)
  }

  const duplicateItem = (id) => {
    const src = formData.items.find((i) => i.id === id)
    if (!src) return
    const copy = { ...src, id: newId(), code: '', autoCode: true, images: [] }
    setFormData((p) => {
      const idx = p.items.findIndex((i) => i.id === id)
      const items = [...p.items]
      items.splice(idx + 1, 0, copy)
      return { ...p, items }
    })
    setOpenId(copy.id)
  }

  const removeItem = async (id) => {
    const item = formData.items.find((i) => i.id === id)
    if (item && !isEmptyItem(item) && !(await appConfirm('دەتەوێت ئەم پارچەیە بسڕیتەوە؟'))) return
    const left = formData.items.filter((i) => i.id !== id)
    const items = left.length ? left : [newItem(defaultMetal)]
    setFormData((p) => ({ ...p, items }))
    if (!left.length) setOpenId(items[0].id)
    else if (openId === id) setOpenId(null)
  }

  const selectSeller = (s) => {
    clearProblem()
    setFormData((p) => ({
      ...p,
      seller: {
        ...emptySeller(),
        ...s,
        phones: s.phones?.length ? s.phones : ['']
      }
    }))
    // Nothing is missing: go straight to the pieces
    const complete =
      (!show('seller.phones') || s.phones?.length > 0) &&
      SELLER_PHOTOS.every((ph) => !show(`seller.${ph.key}`) || s[ph.key])
    if (complete) goTo(1)
  }

  const clearSeller = () => setFormData((p) => ({ ...p, seller: emptySeller() }))

  // ---------- save / print ----------
  const buildPayload = () => ({
    ...formData,
    date: formData.invoiceNumber || formData.dateManual ? formData.date : getLocalDatetime(),
    creatorName: formData.creatorName || localStorage.getItem('userName') || '',
    seller: { ...formData.seller, phones: formData.seller.phones.filter((p) => p.trim()) },
    items: formData.items.map(({ totalManual: _t, karatAuto, ...it }) => ({
      ...it,
      // A hidden field must not save a value that nobody chose
      karat: karatAuto && !show('item.karat') ? '' : it.karat,
      autoCode: it.autoCode && show('item.code')
    }))
  })

  const sellerProblem = () => {
    if (!formData.seller.fullName.trim()) return { step: 0, field: 'fullName', message: 'تکایە ناوی فرۆشیار بنووسە' }
    if (show('seller.phones') && !formData.seller.phones.some((p) => p.trim())) {
      return { step: 0, field: 'phones', message: 'تکایە لانیکەم یەک ژمارەی مۆبایلی فرۆشیار بنووسە' }
    }
    return null
  }

  const itemsProblem = () => {
    const noWeight = formData.items.find((it) => !num(it.weight) && !isEmptyItem(it))
    if (noWeight) {
      return { step: 1, itemId: noWeight.id, message: 'پارچەیەک کێشی نییە. کێشەکەی بنووسە یان پارچەکە بسڕەوە.' }
    }
    if (!formData.items.some((it) => num(it.weight) > 0)) {
      return { step: 1, itemId: formData.items[0].id, message: 'تکایە کێشی پارچەکە بنووسە' }
    }
    return null
  }

  // Opens the place of the problem and marks it in red
  const showProblem = (problem) => {
    setError(problem.message)
    setInvalid({ field: problem.field, itemId: problem.itemId })
    if (problem.itemId) setOpenId(problem.itemId)
    setStep(problem.step)
    setTimeout(() => {
      const first = [...(mainRef.current?.querySelectorAll('[data-first]') || [])].find((x) => !x.value)
      const bad = problem.field === 'phones' ? mainRef.current?.querySelector('[data-phone]') : first
      bad?.focus()
    }, 100)
  }

  const goTo = (n) => {
    setError(null)
    // Pieces that were opened and left empty disappear
    if (step === 1 && n !== 1) {
      const items = formData.items.filter((it) => !isEmptyItem(it))
      if (items.length && items.length !== formData.items.length) setFormData((p) => ({ ...p, items }))
    }
    if (n === 1 && formData.items.length === 1) setOpenId(formData.items[0].id)
    setStep(n)
  }

  const goNext = () => {
    const problem = step === 0 ? sellerProblem() : itemsProblem()
    if (problem) return showProblem(problem)
    goTo(step + 1)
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
    const problem = sellerProblem() || itemsProblem()
    if (problem) {
      showProblem(problem)
      return null
    }
    setError(null)
    setIsLoading(true)
    try {
      const payload = buildPayload()
      const confirmed = await confirmSeller(payload)
      if (confirmed === false) {
        setError('پاشەکەوت نەکرا. تکایە زانیاری فرۆشیارەکە ڕاست بکەرەوە.')
        setStep(0)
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
    loadForm(blankForm())
    fetchNextId()
  }

  const handlePrint = async () => {
    if (isLoading) return
    const isNew = !formData.invoiceNumber
    const saved = await saveToDb()
    if (!saved) return
    loadForm(toForm(saved), 2)
    setNewAfterPrint(isNew)
    fetchNextId()
    flash('پاشەکەوت کرا - چاپ دەکرێتەوە')
    setPrintData(saved)
    setShowPrintModal(true)
  }

  // After printing a new purchase the form is ready for the next customer
  const closePrint = () => {
    setShowPrintModal(false)
    if (newAfterPrint) {
      setNewAfterPrint(false)
      loadForm(blankForm())
      fetchNextId()
    }
  }

  const handleClear = async () => {
    if (isDirty && !(await appConfirm('گۆڕانکاری پاشەکەوت نەکراو هەیە. دەتەوێت فۆرمەکە بەتاڵ بکەیتەوە؟'))) return
    loadForm(blankForm())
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
          loadForm(blankForm())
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
    const main = mainRef.current
    if (!main?.contains(e.target)) return
    e.preventDefault()
    const item = step === 1 && formData.items.find((it) => it.id === openId)
    if (item && e.target.dataset.weight) {
      // Enter on an empty new piece = no more pieces
      if (isEmptyItem(item) && formData.items.some((it) => num(it.weight) > 0)) return goNext()
      // The price is already there, so the weight alone finishes the piece
      if (num(item.weight) > 0 && item.priceAuto && num(item.price) > 0) return addItem(item.metal)
    }
    const els = [...main.querySelectorAll('input[type="text"]:not([disabled]):not([data-skip])')]
    const next = els.find((el) => e.target.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
    if (next) {
      next.focus()
      next.select?.()
    } else if (step === 0) goNext()
    else if (item && num(item.weight) > 0) addItem(item.metal)
  }

  const money = formData.currency === 'USD' ? '$' : 'دینار'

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

      <datalist id="pf-stores">
        {(suggestions.stores || []).map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>

      <div className="flex-1 flex overflow-hidden">
        {/* ================= MAIN ================= */}
        <div className="flex-1 min-w-0 h-full flex flex-col">
          {/* The steps, and one clear next action */}
          <nav className="bg-white border-b border-gray-200 px-3 py-2 flex items-stretch gap-2 shrink-0">
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              disabled={step === 0}
              title="گەڕانەوە"
              aria-label="گەڕانەوە"
              className="px-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl disabled:opacity-40 disabled:hover:bg-gray-100"
            >
              <ChevronRight size={24} />
            </button>
            {STEPS.map((st, i) => {
              const Icon = st.icon
              const done = i === 0 ? !sellerProblem() : i === 1 ? !itemsProblem() : false
              return (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={step === i ? 'step' : undefined}
                  className={`flex-1 min-w-0 flex items-center justify-center gap-2 py-2.5 rounded-xl font-black text-lg border-2 ${
                    step === i
                      ? 'bg-blue-50 border-blue-700 text-blue-800'
                      : done
                        ? 'bg-green-50 border-green-300 text-green-800 hover:bg-green-100'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {done && step !== i ? <CheckCircle size={22} /> : <Icon size={22} />}
                  <span>
                    {i + 1}. {st.label}
                  </span>
                  {i === 1 && totals.count > 0 && (
                    <span className={`px-2 rounded-full text-sm bg-white border`}>
                      {totals.count}
                    </span>
                  )}
                </button>
              )
            })}
            {step < 2 ? (
              <button
                type="button"
                onClick={goNext}
                className="w-48 shrink-0 flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl font-black text-lg"
              >
                دواتر <ChevronLeft size={24} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePrint}
                disabled={isLoading}
                className="w-48 shrink-0 flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 text-white rounded-xl font-black text-lg disabled:opacity-60"
              >
                <Printer size={22} /> پاشەکەوت و چاپ
              </button>
            )}
          </nav>

          <div ref={mainRef} className="flex-1 overflow-y-auto p-3">
            <div className="min-h-full flex flex-col">
              {step === 0 && (
                <SellerStep
                  seller={formData.seller}
                  onField={setSeller}
                  onSelect={selectSeller}
                  onClear={clearSeller}
                  invalid={invalid?.field}
                  isActive={isActive && !showFields}
                />
              )}
              {step === 1 && (
                <ItemsStep
                  items={formData.items}
                  openId={openId}
                  setOpenId={setOpenId}
                  currency={formData.currency}
                  suggestions={suggestions}
                  autoCode={autoCode}
                  invalid={invalid?.itemId}
                  onItem={setItem}
                  onAdd={addItem}
                  onDuplicate={duplicateItem}
                  onRemove={removeItem}
                />
              )}
              {step === 2 && (
                <FinishStep
                  form={formData}
                  autoCode={autoCode}
                  onStore={setStore}
                  onNote={(v) => setField('note', v)}
                  goTo={goTo}
                />
              )}
            </div>
          </div>
        </div>

        {/* ================= SIDEBAR ================= */}
        <aside className="w-72 shrink-0 h-full overflow-y-auto bg-white border-r border-gray-200 p-4 flex flex-col gap-4 font-bold">
          <div className="space-y-3">
            <h3 className="font-black text-gray-900 flex items-center gap-2 flex-wrap">
              <FileText className="text-blue-700" size={18} />
              {formData.invoiceNumber ? `دەستکاری کڕینی ${formData.invoiceNumber}` : 'کڕینی نوێ'}
              {isDirty && <span className="text-xs text-orange-700 font-bold">(پاشەکەوت نەکراوە)</span>}
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleClear}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-black"
              >
                <Plus size={18} /> کڕینی نوێ
              </button>
              {canEditFields && (
                <button
                  type="button"
                  onClick={() => setShowFields(true)}
                  title="نیشاندان و شاردنەوەی خانەکان"
                  aria-label="نیشاندان و شاردنەوەی خانەکان"
                  className="px-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg"
                >
                  <Settings size={20} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={isLoading}
              title="Ctrl + S"
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-black disabled:opacity-60"
            >
              <Save size={18} /> {isLoading ? 'پاشەکەوت دەکرێت...' : 'پاشەکەوتکردن'}
            </button>
          </div>

          {/* Totals */}
          <div className="border-t pt-4 space-y-2">
            <h3 className="font-black text-gray-900 flex items-center gap-2">
              <Scale size={18} className="text-amber-700" /> پوختە
            </h3>
            <SummaryRow label="ژمارەی پارچەکان" value={totals.count} />
            {(show('item.gold') || totals.gold > 0) && (
              <SummaryRow label="کێشی ئاڵتوون" value={fmtWeight(totals.gold)} color="text-amber-900 bg-amber-50 border-amber-200" />
            )}
            {(show('item.silver') || totals.silver > 0) && (
              <SummaryRow label="کێشی زیو" value={fmtWeight(totals.silver)} color="text-slate-800 bg-slate-50 border-slate-200" />
            )}
            {show('item.total') && (
              <div className="p-3 rounded-xl bg-green-50 border-2 border-green-200 text-center">
                <div className="text-sm text-green-800 font-black mb-1">کۆی پارەی دراو بە فرۆشیار</div>
                <div className="text-2xl font-black text-green-900">
                  <span className="font-mono">{totals.amount.toLocaleString('en-US')}</span> {money}
                </div>
              </div>
            )}
          </div>

          <div className="border-t pt-4 space-y-3">
            <div>
              <span className="block font-black text-gray-900 mb-1">ژمارەی کڕین</span>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => handleNavigate('prev')} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700" title="پێشوو">
                  <ChevronRight size={20} />
                </button>
                <input
                  value={searchId}
                  data-noenter="1"
                  aria-label="ژمارەی کڕین"
                  onChange={(e) => setSearchId(toLatin(e.target.value).replace(/\D/g, ''))}
                  onKeyDown={handleManualSearch}
                  onFocus={(e) => e.target.select()}
                  placeholder={String(nextId)}
                  className="w-full min-w-0 p-2 bg-gray-100 border rounded-lg text-center font-mono font-bold text-blue-800 text-lg focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleNavigate('next')}
                  disabled={!formData.invoiceNumber}
                  className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 disabled:opacity-50"
                  title="دواتر"
                >
                  <ChevronLeft size={20} />
                </button>
              </div>
            </div>

            {show('purchase.date') && (
              <label className="block">
                <span className="block font-black text-gray-900 mb-1">بەروار</span>
                <input
                  type="date"
                  value={formData.date?.slice(0, 10) || ''}
                  onChange={(e) => {
                    const val = e.target.value
                    if (!val) return
                    const time = formData.date?.includes('T') ? formData.date.split('T')[1].slice(0, 5) : getLocalDatetime().slice(11, 16)
                    setFormData((p) => ({ ...p, date: `${val}T${time}`, dateManual: true }))
                  }}
                  className="w-full p-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </label>
            )}

            {show('purchase.currency') && (
              <div>
                <span className="block font-black text-gray-900 mb-1">دراو</span>
                <div className="flex bg-gray-100 rounded-lg p-1">
                  {[
                    ['IQD', 'دینار'],
                    ['USD', 'دۆلار']
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={formData.currency === id}
                      onClick={() => setField('currency', id)}
                      className={`flex-1 py-2 rounded-md font-black ${formData.currency === id ? 'bg-blue-700 text-white' : 'text-gray-700 hover:bg-gray-200'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {showFields && isActive && <FieldsModal onClose={() => setShowFields(false)} />}
      <PurchasePrintModal isOpen={showPrintModal} onClose={closePrint} data={printData} settings={settings} />
    </div>
  )
}

function SummaryRow({ label, value, color = 'text-gray-800 bg-gray-50 border-gray-200' }) {
  return (
    <div className={`flex items-center justify-between px-3 py-2 rounded-lg border ${color}`}>
      <span className="text-sm font-bold">{label}</span>
      <span className="font-black">{value}</span>
    </div>
  )
}
