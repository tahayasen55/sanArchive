import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Info, CheckCircle } from 'lucide-react'

/*
 * In-app replacement for window.alert / window.confirm.
 * (Native dialogs in Electron on Windows can leave text inputs unable to receive focus.)
 *
 *   await appAlert('...')
 *   if (await appConfirm('...')) { ... }
 */

let pushDialog = null
const queue = []

const open = (dialog) =>
  new Promise((resolve) => {
    const item = { ...dialog, resolve }
    if (pushDialog) pushDialog(item)
    else queue.push(item)
  })

export const appAlert = (message, type = 'info') => open({ kind: 'alert', message, type })
export const appConfirm = (message, { danger = true, okText = 'بەڵێ', cancelText = 'نەخێر', focusCancel = false } = {}) =>
  open({ kind: 'confirm', message, danger, okText, cancelText, focusCancel })

export default function DialogHost() {
  const [items, setItems] = useState([])
  const okRef = useRef(null)
  const cancelRef = useRef(null)

  useEffect(() => {
    pushDialog = (item) => setItems((list) => [...list, item])
    if (queue.length) setItems((list) => [...list, ...queue.splice(0)])
    return () => {
      pushDialog = null
    }
  }, [])

  const current = items[0]

  useEffect(() => {
    if (current) setTimeout(() => (current.focusCancel ? cancelRef : okRef).current?.focus(), 30)
  }, [current])

  if (!current) return null

  const close = (value) => {
    current.resolve(value)
    setItems((list) => list.slice(1))
  }

  const isConfirm = current.kind === 'confirm'
  const Icon = isConfirm ? AlertTriangle : current.type === 'success' ? CheckCircle : current.type === 'error' ? AlertTriangle : Info
  const color = isConfirm
    ? current.danger
      ? 'text-red-600 bg-red-50'
      : 'text-blue-600 bg-blue-50'
    : current.type === 'success'
      ? 'text-green-600 bg-green-50'
      : current.type === 'error'
        ? 'text-red-600 bg-red-50'
        : 'text-blue-600 bg-blue-50'

  return (
    <div
      className="fixed inset-0 z-[20000] bg-black/50 flex items-center justify-center p-4"
      dir="rtl"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close(isConfirm ? false : true)
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in zoom-in-95 duration-150">
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-full shrink-0 ${color}`}>
            <Icon size={28} />
          </div>
          <p className="text-lg font-bold text-gray-800 whitespace-pre-line leading-relaxed pt-1">{current.message}</p>
        </div>
        <div className="flex gap-2 mt-6 justify-end">
          {isConfirm && (
            <button
              ref={cancelRef}
              onClick={() => close(false)}
              className="px-6 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 font-bold text-gray-700"
            >
              {current.cancelText}
            </button>
          )}
          <button
            ref={okRef}
            onClick={() => close(true)}
            className={`px-8 py-2.5 rounded-xl font-bold text-white ${isConfirm && current.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'}`}
          >
            {isConfirm ? current.okText : 'باشە'}
          </button>
        </div>
      </div>
    </div>
  )
}
