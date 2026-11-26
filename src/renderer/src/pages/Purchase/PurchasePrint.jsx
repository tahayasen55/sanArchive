import { useState, useRef, useEffect } from 'react'
import { useReactToPrint } from 'react-to-print'
import { Printer, ZoomIn, ZoomOut, PanelLeftClose, PanelLeftOpen, Languages, Palette, Image as ImageIcon } from 'lucide-react'
import ContractHeader, { headerThemes } from '../../components/print/ContractHeader'
import { useFields } from '../../context/FieldsContext'
import { SELLER_PHOTOS } from '../../utils/fields'
import { imgSrc, num, fmtWeight, toGrams } from '../../utils/helpers'

const STORAGE_KEY = 'purchase_print_settings_v2'
const DEFAULT_CONFIG = {
  margin: 15,
  headerTheme: 'amber',
  lang: 'ckb',
  showSellerPhotos: true,
  showItemThumbs: true,
  showImagesPage: false
}

const TRANSLATIONS = {
  ar: {
    title: 'سند شراء ذهب وفضة',
    invoiceNumber: 'رقم السند :',
    date: 'التاريخ :',
    time: 'الوقت :',
    sellerTitle: 'معلومات البائع',
    fullName: 'الاسم الكامل',
    phones: 'الهاتف',
    idNumber: 'رقم الهوية',
    address: 'العنوان',
    job: 'المهنة',
    personPhoto: 'صورة البائع',
    idFront: 'الهوية - أمامي',
    idBack: 'الهوية - خلفي',
    fingerprint: 'البصمة',
    storeTitle: 'المحل الذي تم الشراء منه سابقاً',
    storeName: 'اسم المحل',
    storePhone: 'الهاتف',
    storeAddress: 'العنوان',
    receiptNumber: 'رقم الفاتورة',
    itemsTitle: 'تفاصيل القطع المشتراة',
    image: 'الصورة',
    type: 'النوع',
    metal: 'المعدن',
    gold: 'ذهب',
    silver: 'فضة',
    karat: 'العيار',
    code: 'الكود',
    weight: 'الوزن',
    price: 'السعر',
    total: 'المبلغ',
    totalGold: 'مجموع وزن الذهب',
    totalSilver: 'مجموع وزن الفضة',
    totalAmount: 'المبلغ الكلي المدفوع',
    g: 'غم',
    kg: 'كغم',
    dinar: 'دينار',
    dollar: 'دولار',
    noteLabel: 'ملاحظة:',
    declaration: 'إقرار البائع',
    sellerSign: 'توقيع البائع',
    sellerThumb: 'بصمة البائع',
    employee: 'منظم السند',
    stamp: 'ختم المحل',
    itemsImages: 'صور القطع',
    item: 'قطعة'
  },
  ckb: {
    title: 'پسوولەی کڕینی ئاڵتوون و زیو',
    invoiceNumber: 'ژمارەی پسوولە :',
    date: 'بەروار :',
    time: 'کات :',
    sellerTitle: 'زانیاری فرۆشیار',
    fullName: 'ناوی تەواو',
    phones: 'مۆبایل',
    idNumber: 'ژمارەی ناسنامە',
    address: 'ناونیشان',
    job: 'پیشە',
    personPhoto: 'وێنەی فرۆشیار',
    idFront: 'ناسنامە - پێشەوە',
    idBack: 'ناسنامە - دواوە',
    fingerprint: 'پەنجەمۆر',
    storeTitle: 'ئەو دوکانەی پێشتر لێی کڕیوە',
    storeName: 'ناوی دوکان',
    storePhone: 'مۆبایل',
    storeAddress: 'ناونیشان',
    receiptNumber: 'ژمارەی پسوولە',
    itemsTitle: 'وردەکاری پارچە کڕدراوەکان',
    image: 'وێنە',
    type: 'جۆر',
    metal: 'کانزا',
    gold: 'ئاڵتوون',
    silver: 'زیو',
    karat: 'عەیار',
    code: 'کۆد',
    weight: 'کێش',
    price: 'نرخ',
    total: 'بڕی پارە',
    totalGold: 'کۆی کێشی ئاڵتوون',
    totalSilver: 'کۆی کێشی زیو',
    totalAmount: 'کۆی گشتی پارەی دراو',
    g: 'گم',
    kg: 'کگم',
    dinar: 'دینار',
    dollar: 'دۆلار',
    noteLabel: 'تێبینی:',
    declaration: 'دانپێدانانی فرۆشیار',
    sellerSign: 'واژووی فرۆشیار',
    sellerThumb: 'پەنجەمۆری فرۆشیار',
    employee: 'ڕێکخەری پسوولە',
    stamp: 'مۆری دوکان',
    itemsImages: 'وێنەی پارچەکان',
    item: 'پارچە'
  }
}

// A sale receipt: the shop sells, the person buys
const SALE_WORDS = {
  ar: {
    title: 'سند بيع ذهب وفضة',
    sellerTitle: 'معلومات المشتري',
    personPhoto: 'صورة المشتري',
    itemsTitle: 'تفاصيل القطع المباعة',
    totalAmount: 'المبلغ الكلي المستلم',
    sellerSign: 'توقيع المشتري',
    sellerThumb: 'بصمة المشتري'
  },
  ckb: {
    title: 'پسوولەی فرۆشتنی ئاڵتوون و زیو',
    sellerTitle: 'زانیاری کڕیار',
    personPhoto: 'وێنەی کڕیار',
    itemsTitle: 'وردەکاری پارچە فرۆشراوەکان',
    totalAmount: 'کۆی گشتی پارەی وەرگیراو',
    sellerSign: 'واژووی کڕیار',
    sellerThumb: 'پەنجەمۆری کڕیار'
  }
}

const parseDateTime = (data) => {
  let dateStr = '---'
  let timeStr = '---'
  if (data?.date) {
    const parts = data.date.split('T')[0].split(' ')[0].split('-')
    if (parts.length === 3) dateStr = `${parts[2]}/${parts[1]}/${parts[0]}`
    const tp = data.date.includes('T') ? data.date.split('T')[1] : null
    if (tp) {
      const [hh, mm] = tp.split(':')
      let h = parseInt(hh, 10)
      if (!Number.isNaN(h) && mm) {
        const ampm = h >= 12 ? 'PM' : 'AM'
        h = h % 12 || 12
        timeStr = `${h}:${mm.slice(0, 2)} ${ampm}`
      }
    }
  }
  return { dateStr, timeStr }
}

const PhotoBox = ({ src, label, className = 'h-28' }) => (
  <div className="flex flex-col border border-gray-400 rounded overflow-hidden bg-white">
    <div className="text-[10px] font-black text-center bg-gray-100 border-b border-gray-300 py-0.5">{label}</div>
    <div className={`${className} flex items-center justify-center bg-white`}>
      {src ? (
        <img src={imgSrc(src)} className="max-w-full max-h-full object-contain" />
      ) : (
        <span className="text-gray-300 text-[10px]">---</span>
      )}
    </div>
  </div>
)

const InfoLine = ({ label, value, ltr }) => (
  <div className="flex items-center gap-2 border-b border-dashed border-gray-300 pb-1">
    <span className="font-bold text-gray-700 w-24 whitespace-nowrap text-[12px]">{label}:</span>
    <span className={`font-black flex-1 text-[13px] ${ltr ? 'font-mono' : ''}`} dir={ltr ? 'ltr' : undefined} style={ltr ? { textAlign: 'right' } : undefined}>
      {value || '---'}
    </span>
  </div>
)

export function PurchasePrintTemplate({ kind = 'buy', data, settings, printConfig }) {
  const { show } = useFields()
  if (!data) return null
  const lang = printConfig.lang || 'ckb'
  const sale = kind === 'sell'
  const t = { ...(TRANSLATIONS[lang] || TRANSLATIONS.ckb), ...(sale ? SALE_WORDS[lang] || SALE_WORDS.ckb : {}) }
  const seller = data.seller || {}
  const store = data.previousStore || {}
  const items = data.items || []
  const currencyLabel = data.currency === 'USD' ? t.dollar : t.dinar
  const { dateStr, timeStr } = parseDateTime(data)
  const policies = sale ? [] : [settings?.policyText1, settings?.policyText2, settings?.policyText3, settings?.policyText4].filter(
    (p) => p && p.trim()
  )
  // Fields hidden in Settings are not printed
  const storeLines = [
    { key: 'name', label: t.storeName },
    { key: 'phone', label: t.storePhone, ltr: true },
    { key: 'address', label: t.storeAddress },
    { key: 'receiptNumber', label: t.receiptNumber, ltr: true }
  ].filter((l) => show(`store.${l.key}`))
  const hasStore = !sale && storeLines.some((l) => store[l.key])
  const showPerson = printConfig.showSellerPhotos && show('seller.personPhoto')
  const otherPhotos = printConfig.showSellerPhotos
    ? SELLER_PHOTOS.filter((p) => p.key !== 'personPhoto' && show(`seller.${p.key}`)).map((p) => p.key)
    : []
  const showThumbs = printConfig.showItemThumbs && show('item.images')
  const totalGold = data.totalGoldWeight ?? items.filter((i) => i.metal !== 'silver').reduce((a, i) => a + toGrams(i), 0)
  const totalSilver = data.totalSilverWeight ?? items.filter((i) => i.metal === 'silver').reduce((a, i) => a + toGrams(i), 0)
  const showGold = show('item.gold') || totalGold > 0
  const showSilver = show('item.silver') || totalSilver > 0
  const showTotal = show('item.total')
  const totalBoxes = [showGold, showSilver, showTotal].filter(Boolean).length
  const itemsWithImages = items.filter((it) => (it.images || []).length > 0)
  const fmtW = (it) => `${num(it.weight).toLocaleString('en-US')} ${it.unit === 'kg' ? t.kg : t.g}`

  return (
    <div
      className="bg-white text-black w-[210mm] min-h-[297mm] box-border relative"
      dir="rtl"
      style={{ padding: `${printConfig.margin}px`, fontFamily: '"Rabar", "NRT-Reg", serif' }}
    >
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 0; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .avoid-break { break-inside: avoid; page-break-inside: avoid; }
          .page-break { break-before: page; page-break-before: always; }
        }
      `}</style>

      <div className="w-full flex flex-col border-[3px] border-double border-gray-800 p-2 min-h-[calc(297mm-40px)]">
        <ContractHeader themeId={printConfig.headerTheme} settings={settings} title={t.title} />

        {/* Number / date bar */}
        <div className="flex items-stretch justify-between border-2 border-black rounded-lg overflow-hidden mb-2">
          <div className="flex items-center gap-2 px-4 py-1 bg-gray-50 border-l-2 border-black">
            <span className="text-[12px] font-bold text-gray-700">{t.invoiceNumber}</span>
            <span className="font-mono text-xl font-black text-red-700">{data.invoiceNumber || '---'}</span>
          </div>
          <div className="flex-1" />
          <div className="flex items-center gap-2 px-4 py-1 bg-gray-50 border-r-2 border-black">
            <span className="text-[12px] font-bold text-gray-700">{t.time}</span>
            <span className="font-mono text-sm font-bold" dir="ltr">{timeStr}</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-1 bg-gray-50 border-r-2 border-black">
            <span className="text-[12px] font-bold text-gray-700">{t.date}</span>
            <span className="font-mono text-sm font-bold">{dateStr}</span>
          </div>
        </div>

        {/* Seller */}
        <div className="border-2 border-black rounded-lg overflow-hidden mb-2 avoid-break">
          <div className="bg-gray-200 border-b-2 border-black text-center py-1 font-black text-sm">{t.sellerTitle}</div>
          <div className="p-2 flex gap-3">
            <div className="flex-1 flex flex-col gap-1.5 justify-center">
              <InfoLine label={t.fullName} value={seller.fullName} />
              {show('seller.phones') && <InfoLine label={t.phones} value={(seller.phones || []).join('  ,  ')} ltr />}
              {show('seller.idNumber') && <InfoLine label={t.idNumber} value={seller.idNumber} ltr />}
              {show('seller.address') && <InfoLine label={t.address} value={seller.address} />}
              {show('seller.job') && seller.job && <InfoLine label={t.job} value={seller.job} />}
            </div>
            {showPerson && (
              <div className="w-32 shrink-0">
                <PhotoBox src={seller.personPhoto} label={t.personPhoto} className="h-36" />
              </div>
            )}
          </div>
          {otherPhotos.length > 0 && (
            <div
              className="grid gap-2 px-2 pb-2"
              style={{ gridTemplateColumns: otherPhotos.map((k) => (k === 'fingerprint' ? '120px' : '1fr')).join(' ') }}
            >
              {otherPhotos.map((k) => (
                <PhotoBox key={k} src={seller[k]} label={t[k]} />
              ))}
            </div>
          )}
        </div>

        {/* Previous store */}
        {hasStore && (
          <div className="w-full mb-2 border-2 border-black rounded-sm flex items-stretch bg-white avoid-break">
            <div className="bg-gray-200 w-36 flex items-center justify-center border-l-2 border-black font-black text-[11px] p-1 text-center leading-tight">
              {t.storeTitle}
            </div>
            <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-1 px-3 py-1 text-[12px]">
              {storeLines.map((l) => (
                <div key={l.key}>
                  <span className="font-bold text-gray-700">{l.label}: </span>
                  <span className={`font-black ${l.ltr ? 'font-mono' : ''}`} dir={l.ltr ? 'ltr' : undefined}>
                    {store[l.key] || '---'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Items */}
        <div className="mb-2">
          <div className="text-center font-black text-sm bg-gray-800 text-white py-1 rounded-t">{t.itemsTitle}</div>
          <table className="w-full border-2 border-black text-center text-[12px] font-bold">
            <thead className="bg-gray-200 border-b-2 border-black">
              <tr>
                <th className="p-1 border-l border-black w-8">#</th>
                {showThumbs && <th className="p-1 border-l border-black w-16">{t.image}</th>}
                {show('item.type') && <th className="p-1 border-l border-black">{t.type}</th>}
                <th className="p-1 border-l border-black">{t.metal}</th>
                {show('item.karat') && <th className="p-1 border-l border-black">{t.karat}</th>}
                {show('item.code') && <th className="p-1 border-l border-black">{t.code}</th>}
                <th className="p-1 border-l border-black">{t.weight}</th>
                {show('item.price') && <th className="p-1 border-l border-black">{t.price}</th>}
                {showTotal && <th className="p-1">{t.total}</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={it.id || i} className="border-b border-gray-400 avoid-break">
                  <td className="p-1 border-l border-black font-mono">{i + 1}</td>
                  {showThumbs && (
                    <td className="p-0.5 border-l border-black">
                      {it.images?.[0] ? (
                        <img src={imgSrc(it.images[0])} className="w-14 h-14 object-cover mx-auto rounded" />
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                  )}
                  {show('item.type') && (
                    <td className="p-1 border-l border-black font-black">
                      {it.type || '-'}
                      {show('item.note') && it.note && <div className="text-[10px] font-normal text-gray-600">{it.note}</div>}
                    </td>
                  )}
                  <td className={`p-1 border-l border-black font-black ${it.metal === 'silver' ? 'text-slate-600' : 'text-amber-700'}`}>
                    {it.metal === 'silver' ? t.silver : t.gold}
                    {!show('item.type') && show('item.note') && it.note && (
                      <div className="text-[10px] font-normal text-gray-600">{it.note}</div>
                    )}
                  </td>
                  {show('item.karat') && <td className="p-1 border-l border-black font-mono">{it.karat || '-'}</td>}
                  {show('item.code') && <td className="p-1 border-l border-black font-mono" dir="ltr">{it.code || '-'}</td>}
                  <td className="p-1 border-l border-black font-mono font-black" dir="ltr">{fmtW(it)}</td>
                  {show('item.price') && <td className="p-1 border-l border-black font-mono" dir="ltr">{num(it.price) ? num(it.price).toLocaleString('en-US') : '-'}</td>}
                  {showTotal && <td className="p-1 font-mono font-black" dir="ltr">{num(it.total).toLocaleString('en-US')}</td>}
                </tr>
              ))}
            </tbody>
          </table>

          <div className="grid gap-2 mt-2 avoid-break" style={{ gridTemplateColumns: `repeat(${totalBoxes}, 1fr)` }}>
            {showGold && <div className="border-2 border-amber-600 rounded p-1.5 text-center bg-amber-50">
              <div className="text-[11px] font-bold text-amber-800">{t.totalGold}</div>
              <div className="font-black font-mono text-lg" dir="ltr">{fmtWeight(totalGold, lang)}</div>
            </div>}
            {showSilver && <div className="border-2 border-slate-500 rounded p-1.5 text-center bg-slate-50">
              <div className="text-[11px] font-bold text-slate-700">{t.totalSilver}</div>
              <div className="font-black font-mono text-lg" dir="ltr">{fmtWeight(totalSilver, lang)}</div>
            </div>}
            {showTotal && <div className="border-2 border-green-700 rounded p-1.5 text-center bg-green-50">
              <div className="text-[11px] font-bold text-green-800">{t.totalAmount}</div>
              <div className="font-black font-mono text-lg">
                <span dir="ltr">{num(data.totalAmount ?? items.reduce((a, i) => a + num(i.total), 0)).toLocaleString('en-US')}</span> {currencyLabel}
              </div>
            </div>}
          </div>
        </div>

        {show('purchase.note') && data.note && (
          <div className="flex items-start gap-2 bg-gray-50 border border-gray-300 rounded p-2 mb-2 avoid-break">
            <span className="font-black text-red-600 text-sm whitespace-nowrap">{t.noteLabel}</span>
            <span className="font-bold text-xs flex-1 whitespace-pre-wrap leading-relaxed">{data.note}</span>
          </div>
        )}

        {policies.length > 0 && (
          <div className="mb-2 avoid-break">
            <div className="font-black text-sm underline underline-offset-4 mb-1">{t.declaration}:</div>
            <div className="text-[13px] font-bold leading-snug space-y-1 text-justify">
              {policies.map((p, i) => (
                <div className="flex gap-1 items-start" key={i}>
                  <span className="min-w-[14px] font-mono">-{i + 1}</span>
                  <p>{p}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex-1" />

        {/* Signatures */}
        <div className="grid grid-cols-4 gap-3 mt-2 avoid-break">
          <SignBox title={t.sellerSign} name={seller.fullName} color="bg-[#e6b8af]" />
          <SignBox title={t.sellerThumb} color="bg-[#f3e2c3]" box />
          <SignBox title={t.employee} name={data.creatorName || localStorage.getItem('userName')} color="bg-[#b4c6e7]" />
          <SignBox title={t.stamp} color="bg-gray-100" box />
        </div>

        <div className="w-full mt-2 bg-gray-800 text-white rounded-lg px-3 py-1.5 text-[11px] flex items-center justify-between">
          <span>{settings?.address || ''}</span>
          <span dir="ltr" className="font-mono font-bold text-yellow-300 tracking-wider">
            {[settings?.phone1, settings?.phone2].filter(Boolean).join('  |  ')}
          </span>
        </div>
      </div>

      {/* Optional page with all item pictures */}
      {printConfig.showImagesPage && show('item.images') && itemsWithImages.length > 0 && (
        <div className="page-break pt-4">
          <div className="text-center font-black text-lg border-b-2 border-black pb-2 mb-3">
            {t.itemsImages} — {t.invoiceNumber} {data.invoiceNumber}
          </div>
          <div className="space-y-3">
            {itemsWithImages.map((it) => (
              <div key={it.id} className="border border-gray-400 rounded p-2 avoid-break">
                <div className="font-black text-sm mb-1">
                  {t.item} {items.indexOf(it) + 1}: {show('item.type') && it.type ? `${it.type} — ` : ''}
                  {it.metal === 'silver' ? t.silver : t.gold} {show('item.karat') ? it.karat : ''} —{' '}
                  {show('item.code') && it.code ? <><span dir="ltr" className="font-mono">{it.code}</span> — </> : null}
                  <span dir="ltr" className="font-mono">{fmtW(it)}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {it.images.map((img, k) => (
                    <img key={k} src={imgSrc(img)} className="w-full h-44 object-contain border rounded bg-white" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

const SignBox = ({ title, name, color, box }) => (
  <div className="flex flex-col">
    <div className={`text-center ${color} border border-black/10 py-1 font-black text-xs`}>{title}</div>
    {box ? (
      <div className="h-24 border-2 border-dashed border-gray-300 rounded mt-1" />
    ) : (
      <div className="h-24 flex flex-col justify-end px-1">
        <div className="border-b border-gray-400 mb-1" />
        <div className="text-[12px] font-bold text-center">{name || ''}</div>
      </div>
    )}
  </div>
)

export default function PurchasePrintModal({ kind = 'buy', isOpen, onClose, data, settings }) {
  const printRef = useRef(null)
  const [showSettings, setShowSettings] = useState(false)
  const [printConfig, setPrintConfig] = useState(DEFAULT_CONFIG)
  const [scale, setScale] = useState(0.75)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      setPrintConfig({ ...DEFAULT_CONFIG, ...saved })
    } catch {
      setPrintConfig(DEFAULT_CONFIG)
    }
    setLoaded(true)
  }, [isOpen])

  useEffect(() => {
    if (isOpen && loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(printConfig))
  }, [printConfig, isOpen, loaded])

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Purchase_${data?.invoiceNumber || 'New'}`
  })

  if (!isOpen || !data) return null

  const set = (k, v) => setPrintConfig((p) => ({ ...p, [k]: v }))

  return (
    <div className="fixed inset-0 bg-black/80 z-[9999] flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-xl shadow-2xl w-full h-full max-w-[1100px] flex flex-col overflow-hidden">
        <div className="flex justify-between items-center p-3 border-b bg-gray-50">
          <div className="flex items-center gap-3">
            <button onClick={() => setShowSettings(!showSettings)} className="p-2 rounded-lg hover:bg-gray-200" title="ڕێکخستنی چاپ">
              {showSettings ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
            </button>
            <h2 className="font-bold text-lg flex items-center gap-2">
              <Printer size={20} /> چاپکردنی پسوولەی {kind === 'sell' ? 'فرۆشتنی' : 'کڕینی'} #{data.invoiceNumber}
            </h2>
          </div>
          <div className="flex items-center gap-2 bg-gray-200 rounded p-1" dir="ltr">
            <button onClick={() => setScale((s) => Math.max(0.3, s - 0.1))} className="p-1 hover:bg-white rounded">
              <ZoomOut size={16} />
            </button>
            <span className="text-xs font-mono w-10 text-center">{Math.round(scale * 100)}%</span>
            <button onClick={() => setScale((s) => Math.min(1.5, s + 0.1))} className="p-1 hover:bg-white rounded">
              <ZoomIn size={16} />
            </button>
          </div>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg text-sm font-bold">
              داخستن
            </button>
            <button
              onClick={() => handlePrint()}
              className="px-6 py-2 bg-black text-white font-bold rounded-lg hover:bg-gray-800 flex items-center gap-2 text-sm"
            >
              <Printer size={18} /> چاپکردن
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden relative">
          {showSettings && (
            <div className="bg-white border-l w-72 flex flex-col overflow-y-auto shrink-0 z-10">
              <div className="p-4 border-b">
                <label className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-1">
                  <Languages size={14} /> زمانی چاپ
                </label>
                <div className="flex bg-gray-100 p-1 rounded-lg">
                  {[
                    ['ckb', 'کوردی'],
                    ['ar', 'عەرەبی']
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => set('lang', id)}
                      className={`flex-1 text-sm py-1.5 rounded-md ${printConfig.lang === id ? 'bg-white shadow-sm font-bold' : 'text-gray-600'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 border-b">
                <label className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-1">
                  <Palette size={14} /> ڕەنگی سەردێڕ
                </label>
                <div className="flex flex-wrap gap-2">
                  {headerThemes.map((theme) => (
                    <button
                      key={theme.id}
                      onClick={() => set('headerTheme', theme.id)}
                      className={`w-7 h-7 rounded-full border-2 ${printConfig.headerTheme === theme.id ? 'border-black scale-110 ring-2 ring-gray-300' : 'border-white'}`}
                      style={{ backgroundColor: theme.hex }}
                      title={theme.name}
                    />
                  ))}
                </div>
              </div>

              <div className="p-4 border-b space-y-3">
                <label className="text-sm font-bold text-gray-800 flex items-center gap-1">
                  <ImageIcon size={14} /> وێنەکان
                </label>
                <Toggle label="وێنەی فرۆشیار و ناسنامە و پەنجەمۆر" checked={printConfig.showSellerPhotos} onChange={(v) => set('showSellerPhotos', v)} />
                <Toggle label="وێنەیەکی بچووک بۆ هەر پارچەیەک" checked={printConfig.showItemThumbs} onChange={(v) => set('showItemThumbs', v)} />
                <Toggle label="پەڕەیەکی زیادە بۆ هەموو وێنەکانی پارچەکان" checked={printConfig.showImagesPage} onChange={(v) => set('showImagesPage', v)} />
              </div>

              <div className="p-4">
                <label className="text-sm font-bold text-gray-800 block mb-1">پەراوێز (px)</label>
                <input
                  type="range"
                  min="0"
                  max="50"
                  value={printConfig.margin}
                  onChange={(e) => set('margin', parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="text-left text-xs mt-1">{printConfig.margin}px</div>
              </div>
            </div>
          )}

          <div className="flex-1 bg-gray-200/60 p-8 overflow-auto">
            <div style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }} className="shadow-2xl bg-white w-fit mx-auto">
              <PurchasePrintTemplate kind={kind} data={data} settings={settings} printConfig={printConfig} />
            </div>
          </div>
        </div>

        <div style={{ display: 'none' }}>
          <div ref={printRef}>
            <PurchasePrintTemplate kind={kind} data={data} settings={settings} printConfig={printConfig} />
          </div>
        </div>
      </div>
    </div>
  )
}

const Toggle = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2 cursor-pointer select-none">
    <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4" />
    <span className="text-sm text-gray-700 font-bold">{label}</span>
  </label>
)
