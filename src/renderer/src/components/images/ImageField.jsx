import { useRef, useState } from 'react'
import { Upload, Camera, Trash2, Maximize2, ImagePlus } from 'lucide-react'
import { imgSrc, compressImage, errMsg } from '../../utils/helpers'
import CameraModal from './CameraModal'
import { appAlert, appConfirm } from '../DialogHost'
import ImageViewer from './ImageViewer'

/**
 * One picture slot (person photo, ID front, ID back, fingerprint...).
 * Supports: choose file, camera, drag & drop, and Ctrl+V paste.
 */
export default function ImageField({ label, value, onChange, icon: Icon = ImagePlus, height = 'h-36', compact }) {
  const inputRef = useRef(null)
  const [showCamera, setShowCamera] = useState(false)
  const [showViewer, setShowViewer] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleFile = async (file) => {
    if (!file) return
    setBusy(true)
    try {
      onChange(await compressImage(file))
    } catch (e) {
      appAlert(errMsg(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  const onPaste = (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'))
    if (item) {
      e.preventDefault()
      handleFile(item.getAsFile())
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-black text-gray-800 flex items-center gap-1">
        <Icon size={15} className="text-gray-500" /> {label}
      </label>

      <div
        tabIndex={0}
        onPaste={onPaste}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFile(e.dataTransfer.files?.[0])
        }}
        className={`relative ${height} rounded-xl border-2 border-dashed overflow-hidden flex items-center justify-center bg-gray-50 outline-none focus:ring-2 focus:ring-blue-400 transition-colors group
          ${dragging ? 'border-blue-500 bg-blue-50' : value ? 'border-green-400' : 'border-gray-300'}`}
      >
        {value ? (
          <>
            <img
              src={imgSrc(value)}
              alt={label}
              className="w-full h-full object-contain bg-white cursor-zoom-in"
              onClick={() => setShowViewer(true)}
            />
            <div className="absolute top-1 left-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => setShowViewer(true)}
                className="p-1.5 bg-white/90 rounded-lg shadow text-gray-700 hover:bg-white"
                title="گەورەکردن"
              >
                <Maximize2 size={14} />
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (await appConfirm('ئەم وێنەیە بسڕدرێتەوە؟')) onChange(null)
                }}
                className="p-1.5 bg-white/90 rounded-lg shadow text-red-600 hover:bg-red-600 hover:text-white"
                title="سڕینەوە"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </>
        ) : (
          <div className="text-center text-gray-400 text-xs font-bold px-2 pointer-events-none">
            {busy ? 'چاوەڕێ بکە...' : compact ? <Icon size={28} className="mx-auto opacity-40" /> : 'وێنەکە ڕابکێشە ئێرە یان بیلکێنە (Ctrl+V)'}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center justify-center gap-1 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold"
        >
          <Upload size={14} /> فایل
        </button>
        <button
          type="button"
          onClick={() => setShowCamera(true)}
          className="flex items-center justify-center gap-1 py-1.5 bg-gray-800 text-white hover:bg-black rounded-lg text-xs font-bold"
        >
          <Camera size={14} /> کامێرا
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      <CameraModal isOpen={showCamera} title={label} onClose={() => setShowCamera(false)} onCapture={onChange} />
      {showViewer && <ImageViewer images={[value]} onClose={() => setShowViewer(false)} />}
    </div>
  )
}
