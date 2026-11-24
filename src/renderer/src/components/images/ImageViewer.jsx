import { useEffect, useState } from 'react'
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCw } from 'lucide-react'
import { imgSrc } from '../../utils/helpers'

/** Full-screen picture viewer. images: array of file names / data URLs. */
export default function ImageViewer({ images, startIndex = 0, onClose }) {
  const [index, setIndex] = useState(startIndex)
  const [zoom, setZoom] = useState(1)
  const [rotate, setRotate] = useState(0)
  const list = (images || []).filter(Boolean)

  useEffect(() => {
    setIndex(startIndex)
  }, [startIndex])

  useEffect(() => {
    setZoom(1)
    setRotate(0)
  }, [index])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') setIndex((i) => Math.min(list.length - 1, i + 1))
      if (e.key === 'ArrowRight') setIndex((i) => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [list.length, onClose])

  if (list.length === 0) return null

  return (
    <div className="fixed inset-0 z-[10001] bg-black/90 flex flex-col" onClick={onClose} dir="rtl">
      <div className="flex items-center justify-between p-3 text-white" onClick={(e) => e.stopPropagation()}>
        <span className="font-bold">
          {index + 1} / {list.length}
        </span>
        <div className="flex items-center gap-2">
          <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} className="p-2 hover:bg-white/20 rounded-lg">
            <ZoomOut />
          </button>
          <button onClick={() => setZoom((z) => Math.min(4, z + 0.25))} className="p-2 hover:bg-white/20 rounded-lg">
            <ZoomIn />
          </button>
          <button onClick={() => setRotate((r) => (r + 90) % 360)} className="p-2 hover:bg-white/20 rounded-lg">
            <RotateCw />
          </button>
          <button onClick={onClose} className="p-2 hover:bg-red-600 rounded-lg">
            <X />
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center overflow-auto relative">
        {list.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              setIndex((i) => Math.max(0, i - 1))
            }}
            disabled={index === 0}
            className="absolute right-4 p-3 bg-white/20 hover:bg-white/40 rounded-full text-white disabled:opacity-20 z-10"
          >
            <ChevronRight size={32} />
          </button>
        )}
        <img
          src={imgSrc(list[index])}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[85vh] max-w-[90vw] object-contain transition-transform"
          style={{ transform: `scale(${zoom}) rotate(${rotate}deg)` }}
        />
        {list.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              setIndex((i) => Math.min(list.length - 1, i + 1))
            }}
            disabled={index === list.length - 1}
            className="absolute left-4 p-3 bg-white/20 hover:bg-white/40 rounded-full text-white disabled:opacity-20 z-10"
          >
            <ChevronLeft size={32} />
          </button>
        )}
      </div>
    </div>
  )
}
