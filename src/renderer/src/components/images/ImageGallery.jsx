import { useRef, useState } from 'react'
import { Upload, Camera, X } from 'lucide-react'
import { imgSrc, compressImage, errMsg } from '../../utils/helpers'
import CameraModal from './CameraModal'
import { appAlert, appConfirm } from '../DialogHost'
import ImageViewer from './ImageViewer'

/** Many pictures for one gold / silver item. */
export default function ImageGallery({ images = [], onChange, max = 12, compact }) {
  const inputRef = useRef(null)
  const [showCamera, setShowCamera] = useState(false)
  const [viewIndex, setViewIndex] = useState(null)
  const [dragging, setDragging] = useState(false)
  const list = images.filter(Boolean)
  const size = compact ? 'w-13 h-13' : 'w-20 h-20'

  const addFiles = async (files) => {
    const arr = [...(files || [])].filter((f) => f.type?.startsWith('image/'))
    if (arr.length === 0) return
    const room = max - list.length
    if (room <= 0) return appAlert(`زۆرترین ژمارە ${max} وێنەیە بۆ هەر پارچەیەک`)
    try {
      const added = []
      for (const f of arr.slice(0, room)) added.push(await compressImage(f))
      onChange([...list, ...added])
    } catch (e) {
      appAlert(errMsg(e), 'error')
    }
  }

  const remove = async (i) => {
    if (!(await appConfirm('ئەم وێنەیە بسڕدرێتەوە؟'))) return
    onChange(list.filter((_, idx) => idx !== i))
  }

  return (
    <div
      tabIndex={0}
      onPaste={(e) => {
        const files = [...(e.clipboardData?.items || [])]
          .filter((i) => i.type.startsWith('image/'))
          .map((i) => i.getAsFile())
        if (files.length) {
          e.preventDefault()
          addFiles(files)
        }
      }}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        addFiles(e.dataTransfer.files)
      }}
      className={`rounded-xl outline-none focus:ring-2 focus:ring-amber-400 ${compact && !dragging ? '' : 'border-2 border-dashed p-2'} ${dragging ? 'border-amber-500 bg-amber-50' : compact ? '' : 'border-gray-200 bg-white'}`}
    >
      <div className="flex flex-wrap gap-2 items-center">
        {list.map((img, i) => (
          <div key={`${i}-${String(img).slice(-12)}`} className={`relative ${size} rounded-lg overflow-hidden border bg-gray-50`}>
            <img src={imgSrc(img)} className="w-full h-full object-cover cursor-zoom-in" onClick={() => setViewIndex(i)} />
            <button
              type="button"
              onClick={() => remove(i)}
              className="absolute top-0.5 left-0.5 p-1 bg-red-600 text-white rounded"
              title="سڕینەوەی وێنە"
            >
              <X size={14} />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`${size} rounded-lg border-2 border-dashed border-blue-400 text-blue-700 hover:bg-blue-50 flex flex-col items-center justify-center text-xs font-bold gap-1`}
          title="وێنە لە فایل"
        >
          <Upload size={18} /> {!compact && 'وێنە'}
        </button>
        <button
          type="button"
          onClick={() => (list.length >= max ? appAlert(`زۆرترین ژمارە ${max} وێنەیە بۆ هەر پارچەیەک`) : setShowCamera(true))}
          className={`${size} rounded-lg bg-gray-800 text-white hover:bg-black flex flex-col items-center justify-center text-xs font-bold gap-1`}
          title="کامێرا"
        >
          <Camera size={18} /> {!compact && 'کامێرا'}
        </button>
        {list.length === 0 && !compact && (
          <span className="text-xs text-gray-400 font-bold">وێنەکان ڕابکێشە ئێرە یان بیانلکێنە (Ctrl+V)</span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <CameraModal
        isOpen={showCamera}
        title="وێنەی پارچە"
        multi
        max={max - list.length}
        onClose={() => setShowCamera(false)}
        onCapture={(img) => onChange([...list, img])}
      />
      {viewIndex !== null && <ImageViewer images={list} startIndex={viewIndex} onClose={() => setViewIndex(null)} />}
    </div>
  )
}
