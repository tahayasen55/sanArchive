import { useEffect, useRef, useState } from 'react'
import { Fingerprint, RotateCcw } from 'lucide-react'
import ImageField from './ImageField'

const SEEN_KEY = 'fingerprint_reader_seen'

const MESSAGES = {
  noDevice: 'ئامێری پەنجەمۆر نەبەستراوە',
  noDriver: 'پڕۆگرامی ئامێری پەنجەمۆر (ZKTeco) دانەمەزراوە',
  wrongDriver: 'پڕۆگرامی ئامێرەکە ٣٢ بیتە، وەشانی ٦٤ بیت دابمەزرێنە',
  busy: 'ئامێرەکە لەلایەن پڕۆگرامێکی ترەوە بەکاردێت',
  error: 'کێشە لە ئامێری پەنجەمۆر'
}

/**
 * Fingerprint picture straight from the reader: while the field is empty and `active`,
 * touching the reader is enough, nothing has to be clicked. Without a reader it works
 * like every other picture (file, camera, paste).
 */
export default function FingerprintField({ value, onChange, active, onReady, ...props }) {
  const [state, setState] = useState({ status: '', detail: '' })
  const [retake, setRetake] = useState(false)
  const listening = active && (retake || !value)
  const save = useRef(onChange)
  const ready = state.status === 'ready' || state.status === 'again'

  useEffect(() => {
    save.current = onChange
  })

  useEffect(() => {
    if (!listening) return
    const off = window.api.onFingerprint({
      state: setState,
      image: (img) => {
        setRetake(false)
        save.current(img)
      }
    })
    window.api.startFingerprint()
    return () => {
      off()
      window.api.stopFingerprint()
    }
  }, [listening])

  useEffect(() => {
    if (ready) localStorage.setItem(SEEN_KEY, '1')
    onReady?.(ready)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  const waiting = listening && ready

  return (
    <ImageField
      {...props}
      icon={Fingerprint}
      value={waiting ? null : value}
      onChange={(v) => {
        setRetake(false)
        onChange(v)
      }}
      noClick={waiting}
      hideButtons={ready}
      empty={
        waiting ? (
          <div className="text-green-800">
            <Fingerprint size={52} className="mx-auto mb-1 animate-pulse" />
            <div className="text-sm font-black">
              {state.status === 'again' ? 'ڕوون نەبوو، دووبارە پەنجە دابنێ' : 'پەنجە لەسەر ئامێرەکە دابنێ'}
            </div>
          </div>
        ) : null
      }
      footer={
        <>
          {waiting && retake && value && (
            <button
              type="button"
              onClick={() => setRetake(false)}
              className="py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold"
            >
              هێشتنەوەی پەنجەمۆری پێشوو
            </button>
          )}
          {value && !retake && localStorage.getItem(SEEN_KEY) && (
            <button
              type="button"
              onClick={() => setRetake(true)}
              className="flex items-center justify-center gap-1 py-1.5 bg-green-700 hover:bg-green-800 text-white rounded-lg text-xs font-bold"
            >
              <RotateCcw size={14} /> دووبارە وەرگرتن بە ئامێر
            </button>
          )}
          {listening && MESSAGES[state.status] && (
            <span className="text-xs font-bold text-gray-600" title={state.detail}>
              {MESSAGES[state.status]}
            </span>
          )}
        </>
      }
    />
  )
}
