import { useState, useEffect } from 'react'
import { Database, Download, Upload, RefreshCw, AlertTriangle, CheckCircle, Loader2, KeyRound, Ban, User } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { useFields } from '../../context/FieldsContext'
import { appAlert, appConfirm } from '../../components/DialogHost'

const TABLE_LABELS = {
  purchases: 'کڕینەکان',
  sales: 'فرۆشتنەکان',
  sellers: 'فرۆشیاران',
  settings: 'ڕێکخستنەکان'
}

export default function Backup() {
  const { t } = useLanguage()
  const fields = useFields()
  const [tables, setTables] = useState([])
  const [scope, setScope] = useState('all')
  
  // UI State
  const [loading, setLoading] = useState(false)
  const [loadingText, setLoadingText] = useState('')
  const [message, setMessage] = useState(null)
  
  // AUTH STATE
  const [activeCard, setActiveCard] = useState(null) 
  const [password, setPassword] = useState('')
  const [userName, setUserName] = useState('admin') 
  const [isVerified, setIsVerified] = useState(false)

  useEffect(() => {
    // Load tables on mount
    window.api.getBackupTables()
      .then(setTables)
      .catch(err => console.error("Failed to load tables:", err))
  }, [])

  const showMsg = (type, text) => {
    setMessage({ type, text })
    // Auto-hide message after 5 seconds
    setTimeout(() => setMessage(null), 5000)
  }

  // --- 1. CARD SWITCHING LOGIC ---
  const activateCard = (cardName) => {
    if (activeCard === cardName) {
      setActiveCard(null)
    } else {
      // Reset inputs when opening a new card
      setPassword('')
      setUserName('admin')
      setIsVerified(false)
      setActiveCard(cardName)
    }
  }

  // --- 2. VERIFY CREDENTIALS ---
  const handleVerify = async () => {
    if (!userName) return appAlert(t('login.username') + ' ?')
    if (!password) return appAlert(t('login.password') + ' ?')
    
    setLoadingText(t('backup.verify') || 'Verifying...')
    setLoading(true)
    try {
      // Direct API call with typed credentials
      const isValid = await window.api.verifyPassword({ userName, password })
      
      if (isValid) {
        setIsVerified(true)
      } else {
        appAlert(t('login.error') || 'Incorrect Username or Password')
        setIsVerified(false)
      }
    } catch (e) {
      appAlert('هەڵە لە سەلماندن: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  // --- 3. ACTIONS ---
  const handleDownload = async () => {
    setLoadingText(t('app.loading'))
    setLoading(true)
    try {
      const res = await window.api.createBackup(scope)
      if (res.success) showMsg('success', `${t('backup.success')}${res.images ? ` — ${res.images} وێنە` : ''}`)
      else if (!res.cancelled) showMsg('error', res.error || 'سەرکەوتوو نەبوو')
    } catch (e) { showMsg('error', e.message) }
    setLoading(false)
  }

  const handleRestore = async () => {
    setLoadingText(t('app.loading'))
    setLoading(true)
    try {
      const res = await window.api.restoreBackup(scope)
      if (res.success) {
        fields.reload()
        showMsg('success', t('backup.success'))
        setActiveCard(null) 
      }
      else if (!res.cancelled) showMsg('error', res.error || 'سەرکەوتوو نەبوو')
    } catch (e) { showMsg('error', e.message) }
    setLoading(false)
  }

  const handleReset = async () => {
    if(!await appConfirm(t('backup.warning') || 'ARE YOU SURE? THIS WILL WIPE ALL DATA.')) return

    setLoadingText(t('app.loading'))
    setLoading(true)
    try {
      const res = await window.api.resetSystem(scope)
      if (res.success) {
        showMsg('success', `${t('backup.success')} (${res.count || 0} خشتە سفر کرایەوە)`)
        setActiveCard(null) 
      }
      else showMsg('error', res.error || 'سەرکەوتوو نەبوو')
    } catch (e) { showMsg('error', e.message) }
    setLoading(false)
  }

  return (
    <div className="p-8 h-full flex flex-col relative pb-20 overflow-y-auto animate-in fade-in">
      
      {/* LOADING OVERLAY (Fixed Z-Index) */}
      {loading && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm cursor-wait">
          <Loader2 size={50} className="text-blue-600 animate-spin mb-4"/>
          <h2 className="text-xl font-bold text-gray-800">{loadingText || t('app.loading')}</h2>
        </div>
      )}

      {/* HEADER */}
      <div className="flex items-center gap-3 border-b pb-6 mb-8">
        <div className="p-3 bg-indigo-100 rounded-xl"><Database className="text-indigo-600" size={28}/></div>
        <div>
          <h1 className="text-3xl font-bold text-gray-800">{t('backup.title')}</h1>
        </div>
      </div>

      {/* SCOPE SELECTOR */}
      <div className="bg-white p-6 rounded-xl shadow-sm border mb-8 flex flex-wrap items-center gap-4">
        <label className="font-bold text-gray-700">{t('backup.tables') || 'Scope'}:</label>
        <select 
          value={scope} 
          onChange={(e) => setScope(e.target.value)} 
          className="border-2 border-gray-200 rounded-lg px-4 py-2 font-medium focus:border-indigo-500 outline-none min-w-[200px]"
        >
          <option value="all">هەموو سیستەم (لەگەڵ وێنەکان)</option>
          <optgroup label="یەک خشتە">
            {tables.map((tb) => <option key={tb} value={tb}>{TABLE_LABELS[tb] || tb}</option>)}
          </optgroup>
        </select>
        <button
          type="button"
          onClick={() => window.api.openDataFolder()}
          className="mr-auto px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-bold text-gray-700"
          title="فۆڵدەری وێنەکان و باکەپە خۆکارەکان"
        >
          کردنەوەی فۆڵدەری داتا
        </button>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-8 text-sm font-bold text-amber-900 leading-relaxed">
        • لە کاتی باکەپی تەواودا وێنەکانیش لە فۆڵدەرێک لە تەنیشت فایلەکە بە ناوی (ناوی فایل_images) پاشەکەوت دەکرێن. فایلەکە و فۆڵدەرەکە پێکەوە بگوازەرەوە.
        <br />• بەرنامەکە ڕۆژانە خۆکارانە کۆپییەکی داتابەیس لە فۆڵدەری داتادا هەڵدەگرێت (دوایین 14 ڕۆژ).
      </div>

      {/* STATUS MESSAGE */}
      {message && (
        <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.type === 'success' ? <CheckCircle/> : <AlertTriangle/>}
          <span className="font-bold">{message.text}</span>
        </div>
      )}

      {/* --- ACTION CARDS --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* 1. BACKUP (Safe) */}
        <div className="bg-white border rounded-xl p-6 shadow-sm flex flex-col items-center text-center hover:shadow-md transition">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mb-4">
            <Download size={32}/>
          </div>
          <h3 className="text-xl font-bold mb-2">{t('backup.backup_now')}</h3>
          <p className="text-gray-500 mb-6 text-sm">هەڵگرتنەوەی فایلی باک ئاپ</p>
          <button 
            type="button"
            onClick={handleDownload}
            className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 active:scale-95 transition-transform"
          >
            {t('action.download') || 'Download Backup'}
          </button>
        </div>

        {/* 2. RESTORE (Protected) */}
        <div className={`bg-white border rounded-xl p-6 shadow-sm transition-all duration-300 ${activeCard === 'restore' ? 'ring-2 ring-orange-500' : 'hover:shadow-md'}`}>
          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 mb-4">
              <Upload size={32}/>
            </div>
            <h3 className="text-xl font-bold mb-2">{t('backup.restore')}</h3>
            <p className="text-gray-500 mb-6 text-sm">گەڕاندنەوەی فایلی باک ئاپ</p>
            
            {activeCard !== 'restore' ? (
              <button 
                type="button"
                onClick={() => activateCard('restore')}
                className="w-full py-2.5 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700"
              >
                {t('backup.restore')}...
              </button>
            ) : (
              <div className="w-full">
                 {/* AUTH FIELDS */}
                 {!isVerified ? (
                   <div className="bg-orange-50 p-4 rounded-lg border border-orange-100 text-start">
                     
                     <label className="block text-xs font-bold text-orange-800 mb-1">{t('login.username')}:</label>
                     <div className="flex items-center border bg-white rounded mb-2 overflow-hidden focus-within:ring-2 ring-orange-200">
                       <div className="px-2 text-gray-400"><User size={16}/></div>
                       <input 
                         autoFocus
                         type="text"
                         className="flex-1 p-2 outline-none text-sm"
                         placeholder="admin"
                         value={userName}
                         onChange={(e) => setUserName(e.target.value)}
                       />
                     </div>

                     <label className="block text-xs font-bold text-orange-800 mb-1">{t('login.password')}:</label>
                     <div className="flex gap-2">
                       <div className="flex-1 flex items-center border bg-white rounded overflow-hidden focus-within:ring-2 ring-orange-200">
                         <div className="px-2 text-gray-400"><KeyRound size={16}/></div>
                         <input 
                           type="password" 
                           className="flex-1 p-2 outline-none text-sm"
                           placeholder="******"
                           value={password}
                           onChange={(e) => setPassword(e.target.value)}
                           onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                         />
                       </div>
                       <button 
                         type="button"
                         onClick={handleVerify} 
                         className="bg-orange-600 text-white px-3 rounded hover:bg-orange-700 text-sm font-bold"
                       >
                         OK
                       </button>
                     </div>
                     
                     <button 
                        type="button"
                        onClick={() => setActiveCard(null)} 
                        className="text-xs text-gray-500 mt-2 underline w-full text-center hover:text-gray-800"
                     >
                       {t('action.cancel')}
                     </button>
                   </div>
                 ) : (
                   /* READY TO ACTION */
                   <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                      <p className="text-green-700 font-bold mb-3 text-sm flex items-center justify-center gap-1"><CheckCircle size={16}/> {t('backup.verify')}</p>
                      <button 
                        type="button"
                        onClick={handleRestore} 
                        className="w-full py-3 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 shadow-lg active:scale-95 transition-transform"
                      >
                        {t('backup.restore')}
                      </button>
                   </div>
                 )}
              </div>
            )}
          </div>
        </div>

        {/* 3. RESET (Protected) */}
        <div className={`bg-white border rounded-xl p-6 shadow-sm transition-all duration-300 ${activeCard === 'reset' ? 'ring-2 ring-red-500 scale-[1.02]' : 'hover:shadow-md'}`}>
          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-red-600 mb-4">
              <RefreshCw size={32}/>
            </div>
            <h3 className="text-xl font-bold mb-2 text-red-700">{t('backup.reset')}</h3>
            <p className="text-gray-500 mb-6 text-sm">سفرکردنی داتابەیس</p>
            
            {activeCard !== 'reset' ? (
              <button 
                type="button"
                onClick={() => activateCard('reset')}
                className="w-full py-2.5 bg-red-100 text-red-700 rounded-lg font-bold hover:bg-red-200"
              >
                {t('backup.reset')}...
              </button>
            ) : (
              <div className="w-full">
                 {/* AUTH FIELDS */}
                 {!isVerified ? (
                   <div className="bg-red-50 p-4 rounded-lg border border-red-100 text-start">
                     
                     <label className="block text-xs font-bold text-red-800 mb-1">{t('login.username')}:</label>
                     <div className="flex items-center border bg-white rounded mb-2 overflow-hidden focus-within:ring-2 ring-red-200">
                       <div className="px-2 text-gray-400"><User size={16}/></div>
                       <input 
                         autoFocus
                         type="text"
                         className="flex-1 p-2 outline-none text-sm"
                         placeholder="admin"
                         value={userName}
                         onChange={(e) => setUserName(e.target.value)}
                       />
                     </div>

                     <label className="block text-xs font-bold text-red-800 mb-1">{t('login.password')}:</label>
                     <div className="flex gap-2">
                       <div className="flex-1 flex items-center border bg-white rounded overflow-hidden focus-within:ring-2 ring-red-200">
                         <div className="px-2 text-gray-400"><KeyRound size={16}/></div>
                         <input 
                           type="password" 
                           className="flex-1 p-2 outline-none text-sm"
                           placeholder="******"
                           value={password}
                           onChange={(e) => setPassword(e.target.value)}
                           onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                         />
                       </div>
                       <button 
                         type="button"
                         onClick={handleVerify} 
                         className="bg-red-600 text-white px-3 rounded hover:bg-red-700 text-sm font-bold"
                       >
                         OK
                       </button>
                     </div>

                     <button 
                        type="button"
                        onClick={() => setActiveCard(null)} 
                        className="text-xs text-gray-500 mt-2 underline w-full text-center hover:text-gray-800"
                     >
                       {t('action.cancel')}
                     </button>
                   </div>
                 ) : (
                   /* READY TO ACTION */
                   <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                      <p className="text-red-700 font-bold mb-3 text-sm flex items-center justify-center gap-1"><Ban size={16}/> Ready to Wipe</p>
                      <button 
                        type="button"
                        onClick={handleReset} 
                        className="w-full py-3 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 shadow-lg active:scale-95 transition-transform"
                      >
                        {t('backup.reset')}
                      </button>
                   </div>
                 )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}