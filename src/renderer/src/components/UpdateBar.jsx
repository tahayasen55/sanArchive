import { useEffect, useState } from 'react'
import { DownloadCloud } from 'lucide-react'
import { appAlert, appConfirm } from './DialogHost'
import { hasUnsaved } from '../utils/unsaved'

/** "A new update is ready" message. Never restarts the app without a click. */
export default function UpdateBar() {
  const [update, setUpdate] = useState(null)
  const [hidden, setHidden] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    window.api.getUpdate().then(setUpdate).catch(() => {})
    const off = window.api.onUpdate(setUpdate)
    const online = () => window.api.checkUpdate().catch(() => {})
    window.addEventListener('online', online)
    return () => {
      off()
      window.removeEventListener('online', online)
    }
  }, [])

  if (hidden || update?.status !== 'ready') return null

  const install = async () => {
    if (hasUnsaved()) {
      const ok = await appConfirm(
        'کڕینێکی پاشەکەوت نەکراو هەیە و بە نوێکردنەوە لەدەست دەچێت.\nدەتەوێت بەبێ پاشەکەوتکردن نوێی بکەیتەوە؟',
        { okText: 'بەڵێ، نوێی بکەرەوە', cancelText: 'نەخێر، سەرەتا پاشەکەوتی دەکەم', focusCancel: true }
      )
      if (!ok) return
    }
    setBusy(true)
    try {
      if (await window.api.installUpdate()) return
    } catch (e) {
      console.error(e)
    }
    setBusy(false)
    appAlert('نوێکردنەوە دەستی پێنەکرد. دواتر هەوڵ بدەرەوە.', 'error')
  }

  return (
    <div className="bg-green-700 text-white px-4 py-2 flex items-center gap-3 shrink-0" dir="rtl">
      <DownloadCloud size={20} />
      <span className="flex-1 font-bold text-sm">
        نوێکردنەوەیەکی نوێ ئامادەیە (<span dir="ltr">{update.version}</span>). زانیارییەکانت دەستکاری ناکرێن.
      </span>
      <button
        onClick={install}
        disabled={busy}
        className="px-4 py-1.5 bg-white text-green-800 rounded-lg font-bold text-sm disabled:opacity-60"
      >
        {busy ? 'چاوەڕێ بکە...' : 'ئێستا نوێی بکەرەوە'}
      </button>
      <button onClick={() => setHidden(true)} className="px-3 py-1.5 hover:bg-green-800 rounded-lg font-bold text-sm">
        دواتر (لە کاتی داخستن)
      </button>
    </div>
  )
}
