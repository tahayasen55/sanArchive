// src/renderer/src/components/print/ContractHeader.jsx
import { Gem } from 'lucide-react'
import cubes from '../../assets/cubes.png'

export const headerThemes = [
  { id: 'amber', name: 'Gold', bg: 'from-amber-800 via-amber-600 to-amber-800 print:bg-amber-700 border-amber-900', textMuted: 'text-amber-100', badge: 'bg-amber-900/40 text-amber-50 border-amber-500/30', hex: '#d97706' },
  { id: 'yellow', name: 'Yellow', bg: 'from-yellow-800 via-yellow-600 to-yellow-800 print:bg-yellow-700 border-yellow-900', textMuted: 'text-yellow-100', badge: 'bg-yellow-900/40 text-yellow-50 border-yellow-500/30', hex: '#ca8a04' },
  { id: 'stone', name: 'Stone', bg: 'from-stone-800 via-stone-600 to-stone-800 print:bg-stone-700 border-stone-900', textMuted: 'text-stone-100', badge: 'bg-stone-900/40 text-stone-50 border-stone-500/30', hex: '#57534e' },
  { id: 'slate', name: 'Silver', bg: 'from-slate-800 via-slate-500 to-slate-800 print:bg-slate-700 border-slate-900', textMuted: 'text-slate-100', badge: 'bg-slate-900/40 text-slate-50 border-slate-500/30', hex: '#64748b' },
  { id: 'gray', name: 'Gray', bg: 'from-gray-800 via-gray-600 to-gray-800 print:bg-gray-700 border-gray-900', textMuted: 'text-gray-100', badge: 'bg-gray-900/40 text-gray-50 border-gray-500/30', hex: '#4b5563' },
  { id: 'red', name: 'Red', bg: 'from-red-900 via-red-700 to-red-900 print:bg-red-800 border-red-950', textMuted: 'text-red-100', badge: 'bg-red-950/40 text-red-50 border-red-500/30', hex: '#b91c1c' },
  { id: 'emerald', name: 'Emerald', bg: 'from-emerald-800 via-emerald-600 to-emerald-800 print:bg-emerald-700 border-emerald-900', textMuted: 'text-emerald-100', badge: 'bg-emerald-900/40 text-emerald-50 border-emerald-500/30', hex: '#059669' },
  { id: 'blue', name: 'Blue', bg: 'from-blue-900 via-blue-700 to-blue-900 print:bg-blue-800 border-blue-950', textMuted: 'text-blue-100', badge: 'bg-blue-950/40 text-blue-50 border-blue-500/30', hex: '#1d4ed8' },
  { id: 'purple', name: 'Purple', bg: 'from-purple-800 via-purple-600 to-purple-800 print:bg-purple-700 border-purple-900', textMuted: 'text-purple-100', badge: 'bg-purple-900/40 text-purple-50 border-purple-500/30', hex: '#9333ea' }
]

/** Print header built from the shop information in Settings. */
const ContractHeader = ({ themeId = 'amber', settings, title }) => {
  const theme = headerThemes.find((t) => t.id === themeId) || headerThemes[0]
  const s = settings || {}
  const phones = [s.phone1, s.phone2].filter(Boolean)

  return (
    <div className="w-full mb-2 font-sans print:mb-2">
      <div className={`w-full bg-gradient-to-r text-white rounded-xl overflow-hidden border ${theme.bg}`}>
        <div className="relative p-3">
          <div
            className="absolute inset-0 opacity-10 pointer-events-none"
            style={{ backgroundImage: `url(${cubes})` }}
          ></div>

          <div className="relative z-10 flex items-center justify-between gap-4" dir="rtl">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-20 h-20 shrink-0 rounded-xl bg-white/95 flex items-center justify-center overflow-hidden">
                {s.logo ? (
                  <img src={s.logo} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <Gem size={44} className="text-amber-600" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="text-3xl font-black leading-tight">{s.companyName || 'دوکانی ئاڵتوون و زیو'}</h1>
                {s.headlineOne && <p className={`text-sm font-bold ${theme.textMuted}`}>{s.headlineOne}</p>}
                {s.address && (
                  <div className={`mt-1 inline-block px-2 py-0.5 rounded text-[13px] border ${theme.badge}`}>
                    {s.address}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col items-end gap-1 shrink-0">
              {title && (
                <div className="bg-white text-gray-900 px-5 py-1.5 rounded-lg font-black text-lg">{title}</div>
              )}
              {phones.map((p) => (
                <span key={p} dir="ltr" className="font-mono font-bold text-base tracking-wider">
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="h-1 w-full bg-gradient-to-r from-yellow-300 via-white to-yellow-300 opacity-80"></div>
      </div>
    </div>
  )
}

export default ContractHeader
