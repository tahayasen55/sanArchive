import { Phone, Plus, X } from 'lucide-react'

/** Editable list of phone numbers (one or more). */
export default function PhoneList({ phones, onChange }) {
  const list = Array.isArray(phones) && phones.length > 0 ? phones : ['']

  const update = (i, value) => {
    const next = [...list]
    next[i] = value.replace(/[^\d+\s-]/g, '')
    onChange(next)
  }

  const add = () => onChange([...list, ''])
  const remove = (i) => {
    const next = list.filter((_, idx) => idx !== i)
    onChange(next.length ? next : [''])
  }

  return (
    <div>
      <label className="block text-base font-black text-gray-900 mb-1 flex items-center gap-1">
        <Phone size={15} className="text-gray-500" /> ژمارەکانی مۆبایل
      </label>
      <div className="flex flex-col gap-2">
        {list.map((p, i) => (
          <div key={i} className="flex items-center gap-1">
            <span className="w-6 text-center text-xs font-black text-gray-400">{i + 1}</span>
            <input
              type="text"
              dir="ltr"
              value={p}
              onChange={(e) => update(i, e.target.value)}
              placeholder="07xx xxx xxxx"
              className="flex-1 p-2 border border-gray-300 rounded-lg text-sm font-mono font-bold focus:ring-2 focus:ring-blue-500 outline-none text-right"
            />
            {list.length > 1 && (
              <button
                type="button"
                onClick={() => remove(i)}
                className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                title="سڕینەوەی ژمارە"
              >
                <X size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={add}
        className="mt-2 w-full flex items-center justify-center gap-1 py-1.5 border-2 border-dashed border-blue-300 text-blue-700 hover:bg-blue-50 rounded-lg text-sm font-bold"
      >
        <Plus size={16} /> زیادکردنی ژمارەیەکی تر
      </button>
    </div>
  )
}
