import { useEffect, useRef, useState } from 'react'
import { Camera, X, RefreshCw, AlertTriangle, CheckCircle, SkipForward } from 'lucide-react'
import { compressImage } from '../../utils/helpers'

const DEVICE_KEY = 'camera_device_id'

/**
 * Takes pictures from a webcam / document camera connected to the computer.
 *  - queue: [{ key, label }] asks for several pictures one after the other, onCapture(data, key)
 *  - multi: stays open so many pictures can be taken, `max` more are allowed
 */
export default function CameraModal({ isOpen, title, onClose, onCapture, queue, multi, max = 1 }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [devices, setDevices] = useState([])
  const [deviceId, setDeviceId] = useState(localStorage.getItem(DEVICE_KEY) || '')
  const [error, setError] = useState(null)
  const [ready, setReady] = useState(false)
  const [count, setCount] = useState(0)
  const [flash, setFlash] = useState(false)
  const captureRef = useRef(null)
  const busyRef = useRef(false)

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
    if (isOpen) {
      setCount(0)
      start(deviceId)
    }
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
    // A second click while the first picture is still being prepared is ignored
    if (!video || !video.videoWidth || busyRef.current) return
    busyRef.current = true
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    let data
    try {
      data = await compressImage(canvas.toDataURL('image/jpeg', 0.95))
    } finally {
      busyRef.current = false
    }
    if (!streamRef.current) return // closed meanwhile
    onCapture(data, queue?.[count]?.key)
    const taken = count + 1
    if (queue ? taken < queue.length : multi && max > 1) {
      setCount(taken)
      setFlash(true)
      setTimeout(() => setFlash(false), 180)
      return
    }
    close()
  }

  const close = () => {
    stop()
    onClose()
  }

  const skip = () => (count + 1 < queue.length ? setCount(count + 1) : close())

  // Space or Enter takes the picture
  useEffect(() => {
    if (ready) captureRef.current?.focus()
  }, [ready])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[10000] bg-black/80 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
          <h2 className="font-black text-lg flex items-center gap-2">
            <Camera className="text-blue-600" /> {queue?.[count]?.label || title || 'گرتنی وێنە'}
            {queue && (
              <span className="text-sm text-gray-500 font-bold" dir="ltr">
                {count + 1} / {queue.length}
              </span>
            )}
          </h2>
          <button
            onClick={close}
            title="داخستن"
            className="p-2 rounded-lg hover:bg-gray-200"
          >
            <X />
          </button>
        </div>

        <div className="bg-black aspect-video flex items-center justify-center relative">
          {flash && <div className="absolute inset-0 bg-white/70 z-10" />}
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
          <div className="flex items-center gap-2">
            {queue && (
              <button
                type="button"
                onClick={skip}
                className="px-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-black flex items-center gap-2"
              >
                <SkipForward size={18} /> تێپەڕاندن
              </button>
            )}
            {multi && count > 0 && (
              <button
                type="button"
                onClick={close}
                className="px-5 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-black flex items-center gap-2"
              >
                <CheckCircle size={18} /> تەواو ({count})
              </button>
            )}
            <button
              ref={captureRef}
              type="button"
              onClick={capture}
              disabled={!ready}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black text-lg flex items-center gap-2 disabled:opacity-50"
            >
              <Camera /> بیگرە
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
