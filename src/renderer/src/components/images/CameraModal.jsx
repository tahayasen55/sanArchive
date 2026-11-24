import { useEffect, useRef, useState } from 'react'
import { Camera, X, RefreshCw, AlertTriangle } from 'lucide-react'
import { compressImage } from '../../utils/helpers'

const DEVICE_KEY = 'camera_device_id'

/** Takes a picture from a webcam / document camera connected to the computer. */
export default function CameraModal({ isOpen, title, onClose, onCapture }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [devices, setDevices] = useState([])
  const [deviceId, setDeviceId] = useState(localStorage.getItem(DEVICE_KEY) || '')
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)

  const stop = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setReady(false)
  }

  const start = async (id) => {
    stop()
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: id
          ? { deviceId: { exact: id }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          : { width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
      setReady(true)
      const all = await navigator.mediaDevices.enumerateDevices()
      setDevices(all.filter((d) => d.kind === 'videoinput'))
    } catch (e) {
      console.error(e)
      if (id) {
        // Saved camera not found any more, try the default one
        localStorage.removeItem(DEVICE_KEY)
        setDeviceId('')
        return start('')
      }
      setError('هیچ کامێرایەک نەدۆزرایەوە. دڵنیابە کامێراکە بەستراوە و دووبارە هەوڵ بدەرەوە.')
    }
  }

  useEffect(() => {
    if (isOpen) start(deviceId)
    return stop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  const changeDevice = (id) => {
    setDeviceId(id)
    localStorage.setItem(DEVICE_KEY, id)
    start(id)
  }

  const capture = async () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    const data = await compressImage(canvas.toDataURL('image/jpeg', 0.95))
    stop()
    onCapture(data)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[10000] bg-black/80 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
          <h2 className="font-black text-lg flex items-center gap-2">
            <Camera className="text-blue-600" /> {title || 'گرتنی وێنە'}
          </h2>
          <button
            onClick={() => {
              stop()
              onClose()
            }}
            className="p-2 rounded-lg hover:bg-gray-200"
          >
            <X />
          </button>
        </div>

        <div className="bg-black aspect-video flex items-center justify-center relative">
          <video ref={videoRef} className="w-full h-full object-contain" muted playsInline />
          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-3 p-6 text-center">
              <AlertTriangle size={40} className="text-yellow-400" />
              <p className="font-bold">{error}</p>
              <button
                onClick={() => start('')}
                className="px-4 py-2 bg-white/20 rounded-lg flex items-center gap-2"
              >
                <RefreshCw size={16} /> هەوڵدانەوە
              </button>
            </div>
          )}
        </div>

        <div className="p-4 flex flex-wrap items-center gap-3 justify-between">
          {devices.length > 1 ? (
            <select
              value={deviceId}
              onChange={(e) => changeDevice(e.target.value)}
              className="p-2 border rounded-lg text-sm font-bold"
            >
              <option value="">کامێرای بنەڕەتی</option>
              {devices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `کامێرا ${i + 1}`}
                </option>
              ))}
            </select>
          ) : (
            <span />
          )}
          <button
            onClick={capture}
            disabled={!ready}
            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black text-lg flex items-center gap-2 disabled:opacity-50"
          >
            <Camera /> بیگرە
          </button>
        </div>
      </div>
    </div>
  )
}
