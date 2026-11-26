import { useState, useEffect, useRef, useCallback } from 'react'
import { User, UserCheck, UserPlus, IdCard, Camera, Fingerprint } from 'lucide-react'
import ImageField from '../../components/images/ImageField'
import FingerprintField from '../../components/images/FingerprintField'
import CameraModal from '../../components/images/CameraModal'
import PhoneList from '../../components/PhoneList'
import { TextInput, Label } from '../../components/form/inputs'
import { useFields } from '../../context/FieldsContext'
import { SELLER_PHOTOS } from '../../utils/fields'
import { imgSrc, toLatin } from '../../utils/helpers'
import { kindOf } from '../../utils/kinds'

const PHOTO_ICONS = { personPhoto: Camera, idFront: IdCard, idBack: IdCard, fingerprint: Fingerprint }

// The pictures share all the height that is left
const PHOTO_HEIGHT = 'flex-1 min-h-32'

// "2 کڕین · 1 فرۆشتن": how often this person came before
const visits = (c) =>
  [c.purchaseCount > 0 && `${c.purchaseCount} کڕین`, c.saleCount > 0 && `${c.saleCount} فرۆشتن`].filter(Boolean).join(' · ')

/** Step 1: who is selling (purchase) or buying (sale). */
export default function SellerStep({ kind, seller, onField, onSelect, onClear, invalid, isActive }) {
  const { show } = useFields()
  const k = kindOf(kind)
  const [queue, setQueue] = useState(null)

  const photos = SELLER_PHOTOS.filter((p) => show(`seller.${p.key}`)).map((p) =>
    p.key === 'personPhoto' ? { ...p, label: `وێنەی ${k.person}` } : p
  )
  const missing = photos.filter((p) => !seller[p.key])
  // The reader takes the fingerprint by itself, the camera is only for the others
  const [readerReady, setReaderReady] = useState(false)
  const forCamera = missing.filter((p) => p.key !== 'fingerprint' || !readerReady)

  return (
    <div className={`flex-1 grid gap-3 ${photos.length ? 'lg:grid-cols-2' : ''}`}>
      <section className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-3 [@media(min-height:850px)]:space-y-6 [@media(min-height:850px)]:[&_input]:py-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-xl font-black text-blue-800 flex items-center gap-2">
            <User size={24} /> زانیاری {k.person}
          </h2>
          {seller.id ? (
            <span className="flex items-center gap-2">
              <span className="text-sm font-bold bg-green-100 text-green-800 px-3 py-1.5 rounded-full flex items-center gap-1">
                <UserCheck size={16} /> {k.person}ی تۆمارکراو
                {visits(seller) ? ` — ${visits(seller)}` : ''}
              </span>
              <button
                type="button"
                onClick={onClear}
                className="text-sm font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-full flex items-center gap-1"
              >
                <UserPlus size={16} /> {k.person}ی نوێ
              </button>
            </span>
          ) : null}
        </div>

        <SellerNameInput
          value={seller.fullName}
          onChange={(v) => onField('fullName', v)}
          onSelect={onSelect}
          invalid={invalid === 'fullName'}
        />

        <div
          className={`grid gap-3 [@media(min-height:850px)]:gap-6 items-start ${
            photos.length ? '' : 'md:grid-cols-2'
          }`}
        >
          {show('seller.phones') && (
            <PhoneList
              phones={seller.phones}
              onChange={(v) => onField('phones', v)}
              invalid={invalid === 'phones'}
              required
            />
          )}
          {show('seller.idNumber') && (
            <TextInput
              label="ژمارەی ناسنامە / کارت"
              value={seller.idNumber}
              onChange={(v) => onField('idNumber', toLatin(v))}
              dir="ltr"
            />
          )}
          {show('seller.address') && (
            <TextInput label="ناونیشان" value={seller.address} onChange={(v) => onField('address', v)} />
          )}
          {show('seller.job') && <TextInput label="پیشە" value={seller.job} onChange={(v) => onField('job', v)} />}
        </div>
      </section>

      {photos.length > 0 && (
        <section className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-xl font-black text-blue-800 flex items-center gap-2">
              <Camera size={24} /> وێنەکان
              <span className="text-sm text-gray-500 font-bold" dir="ltr">
                {photos.length - missing.length}/{photos.length}
              </span>
            </h2>
            {forCamera.length > 1 && (
              <button
                type="button"
                onClick={() => setQueue(forCamera)}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-black"
              >
                <Camera size={18} /> گرتنی هەموو وێنەکان بە دوای یەکدا
              </button>
            )}
          </div>
          <div className={`flex-1 grid auto-rows-fr gap-3 ${photos.length > 1 ? 'grid-cols-2' : ''}`}>
            {photos.map((p) => p.key === 'fingerprint' ? (
              <FingerprintField
                key={p.key}
                label={p.label}
                value={seller.fingerprint}
                onChange={(v) => onField('fingerprint', v)}
                height={PHOTO_HEIGHT}
                active={!!isActive}
                onReady={setReaderReady}
              />
            ) : (
              <ImageField
                key={p.key}
                label={p.label}
                icon={PHOTO_ICONS[p.key]}
                height={PHOTO_HEIGHT}
                value={seller[p.key]}
                onChange={(v) => onField(p.key, v)}
              />
            ))}
          </div>
        </section>
      )}

      <CameraModal
        isOpen={!!queue}
        queue={queue || undefined}
        onClose={() => setQueue(null)}
        onCapture={(data, key) => onField(key, data)}
      />
    </div>
  )
}

// Seller name with search in saved sellers (arrow keys + Enter, or mouse)
function SellerNameInput({ value, onChange, onSelect, invalid }) {
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [marked, setMarked] = useState(-1)
  const timer = useRef(null)
  const lastQuery = useRef('')

  const search = useCallback((q) => {
    clearTimeout(timer.current)
    lastQuery.current = q
    setMarked(-1)
    if (!q || !q.trim()) return setResults([])
    timer.current = setTimeout(async () => {
      try {
        const r = await window.api.searchSellers(toLatin(q))
        if (lastQuery.current === q) setResults(r || [])
      } catch (e) {
        console.error(e)
      }
    }, 200)
  }, [])

  useEffect(
    () => () => {
      clearTimeout(timer.current)
      lastQuery.current = null
    },
    []
  )

  const choose = (c) => {
    // A search that is still running must not open the list again
    clearTimeout(timer.current)
    lastQuery.current = null
    onSelect(c)
    setOpen(false)
    setResults([])
  }

  const listOpen = open && results.length > 0

  const onKeyDown = (e) => {
    if (!listOpen) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setMarked((m) => {
        const next = e.key === 'ArrowDown' ? m + 1 : m - 1
        return Math.max(-1, Math.min(results.length - 1, next))
      })
    } else if (e.key === 'Enter' && marked >= 0) {
      e.preventDefault()
      e.stopPropagation()
      choose(results[marked])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="relative">
      <label className="block">
        <Label required>ناوی تەواو</Label>
        <input
          type="text"
          data-first="1"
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
          onKeyDown={onKeyDown}
          autoComplete="off"
          placeholder="ناو بنووسە، یان بە ناو یان ژمارەی مۆبایل بگەڕێ..."
          className={`w-full px-4 py-3 border rounded-lg text-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 font-black ${
            invalid ? 'border-red-500 ring-2 ring-red-300' : 'border-gray-300'
          }`}
        />
      </label>
      {listOpen && (
        <ul className="absolute z-50 top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-xl mt-1 max-h-72 overflow-y-auto">
          {results.map((c, i) => (
            <li
              key={c.id}
              onMouseDown={(e) => {
                e.preventDefault()
                choose(c)
              }}
              className={`p-2.5 cursor-pointer border-b border-gray-100 flex items-center gap-3 ${
                i === marked ? 'bg-blue-100' : 'hover:bg-blue-50'
              }`}
            >
              <div className="w-11 h-11 rounded-full bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
                {c.personPhoto ? (
                  <img src={imgSrc(c.personPhoto)} className="w-full h-full object-cover" />
                ) : (
                  <User size={18} className="text-gray-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-black text-gray-900 truncate">{c.fullName}</div>
                <div className="text-sm text-gray-600 font-mono truncate text-right" dir="ltr">
                  {(c.phones || []).join(' , ')}
                </div>
              </div>
              {visits(c) && (
                <span className="text-xs bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full font-bold shrink-0">
                  {visits(c)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
