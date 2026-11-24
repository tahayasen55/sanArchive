import { useState } from 'react'
import { cleanNumber } from '../../utils/helpers'

const BOX =
  'w-full px-3 py-2.5 border rounded-lg text-base outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 font-bold bg-white'
// The cursor stays in the field, so Enter after a click never presses the button again
export const keepFocus = (e) => e.preventDefault()

const border = (invalid) => (invalid ? 'border-red-500 ring-2 ring-red-300' : 'border-gray-300')

export function Label({ children, required }) {
  return (
    <span className="block text-base font-black text-gray-900 mb-1">
      {children} {required && <span className="text-red-600">*</span>}
    </span>
  )
}

export function TextInput({ label, value, onChange, required, invalid, className = '', ...props }) {
  return (
    <label className="block">
      <Label required={required}>{label}</Label>
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className={`${BOX} ${border(invalid)} ${className}`}
        {...props}
      />
    </label>
  )
}

const withCommas = (v) => {
  const [int, dec] = String(v).split('.')
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (dec !== undefined ? `.${dec}` : '')
}

/**
 * Number field: accepts Kurdish / Arabic digits and shows thousands separators.
 * `money` ignores commas, otherwise a comma is the decimal point (12,5 = 12.5).
 */
export function NumberInput({
  label, value, onChange, required, invalid, money, thousands, className = '', children, ...props
}) {
  const [focused, setFocused] = useState(false)
  const text = value === null || value === undefined ? '' : String(value)
  return (
    <div>
      <Label required={required}>{label}</Label>
      <div className="flex gap-1">
        <input
          type="text"
          inputMode="decimal"
          dir="ltr"
          aria-label={typeof label === 'string' ? label : undefined}
          value={focused ? text : withCommas(text)}
          onChange={(e) => onChange(cleanNumber(e.target.value, money))}
          onFocus={(e) => {
            setFocused(true)
            const el = e.target
            requestAnimationFrame(() => el.select())
          }}
          onBlur={() => setFocused(false)}
          className={`${BOX} min-w-0 font-mono font-black text-lg ${border(invalid)} ${className}`}
          {...props}
        />
        {thousands && (
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={keepFocus}
            disabled={!text || text.includes('.')}
            onClick={() => onChange(text + '000')}
            className="px-2 border border-gray-300 rounded-lg bg-gray-100 hover:bg-gray-200 text-sm font-black font-mono text-gray-700 disabled:opacity-40 shrink-0"
            title="زیادکردنی سێ سفر"
          >
            000
          </button>
        )}
        {children}
      </div>
    </div>
  )
}

/** One tap to choose, with a small box for anything that is not in the list. */
export function Choices({ label, value, options, onChange, active = 'bg-blue-600 border-blue-600', ltr }) {
  const isOther = value && !options.includes(value)
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={value === o}
            onMouseDown={keepFocus}
            onClick={() => onChange(value === o ? '' : o)}
            className={`px-3.5 py-2 rounded-lg border text-sm font-black ${ltr ? 'font-mono' : ''} ${
              value === o ? `${active} text-white` : 'bg-white border-gray-300 text-gray-800 hover:bg-gray-100'
            }`}
          >
            {o}
          </button>
        ))}
        <input
          type="text"
          data-skip="1"
          aria-label={`${label} - هیتر`}
          value={isOther ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="هیتر..."
          dir={ltr && isOther ? 'ltr' : undefined}
          className={`w-28 px-3 py-2 rounded-lg border text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500 ${
            isOther ? 'border-blue-600 bg-blue-50' : 'border-gray-300 bg-white'
          }`}
        />
      </div>
    </div>
  )
}
