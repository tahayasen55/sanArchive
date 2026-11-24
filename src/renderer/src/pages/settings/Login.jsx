import { useState, useEffect } from 'react'
import { Lock, User, ChevronRight, Youtube, Facebook, Phone } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import logo from '../../assets/logo.png' // Make sure you have this file in your assets folder

// Configure your company links here
const SOCIAL_LINKS = {
  youtube: 'https://www.youtube.com/@Chwargosha', // Replace with your actual channel URL
  facebook: 'https://www.facebook.com/chwargosha0',
  whatsapp: 'https://wa.me/9647711799137' // Replace with your actual WhatsApp number
}

export default function Login({ onLogin }) {
  const { t, direction } = useLanguage()
  const [formData, setFormData] = useState({ userName: '', password: '' })
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [shop, setShop] = useState(null)

  useEffect(() => {
    window.api?.getSettings?.().then(setShop).catch(() => {})
  }, [])

  // Fetch users on mount
  useEffect(() => {
    const loadUsers = async () => {
      try {
        if (window.api && window.api.getUsers) {
          // Fetch a large page size to ensure we get all users for the dropdown
          const result = await window.api.getUsers({ page: 1, pageSize: 1000 })
          if (result && result.users) {
            setUsers(result.users)
            // Default to the first user if available
            if (result.users.length > 0) {
              setFormData(prev => ({ ...prev, userName: result.users[0].userName }))
            }
          }
        }
      } catch (err) {
        console.error('Failed to load users:', err)
      }
    }
    loadUsers()
  }, [])

 const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const result = await window.api.login(formData)
      if (result.success) {
        // --- ADD THESE LINES TO SAVE TO LOCAL STORAGE ---
        // Save just the username for easy access
        localStorage.setItem('userName', result.user?.userName || formData.userName)
        // Save the whole user object just in case you need ID or role later
        localStorage.setItem('user', JSON.stringify(result.user || formData))
        // ------------------------------------------------

        onLogin(result.user)
      } else {
        setError(t('login.error'))
      }
    } catch (err) {
      setError('هەڵەی سیستم')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  // Helper to open links in default browser
  const handleOpenLink = (url) => {
    if (window.api && window.api.openExternal) {
      // Use Electron shell via preload
      window.api.openExternal(url)
    } else {
      // Fallback for web development
      window.open(url, '_blank')
    }
  }

  return (
    <div 
      className="min-h-screen w-full flex items-center justify-center bg-slate-50 font-sans relative overflow-hidden" 
      dir={direction}
    >
      {/* Decorative colored shapes */}
  

      {/* Main Card */}
      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        
        {/* Header Section */}
        <div className="bg-slate-50 p-8 pb-0 text-center">
            {/* Logo Container */}
            <div className="w-40 h-40 mx-auto mb-4 flex items-center justify-center">
                <img 
                  src={shop?.logo || logo} 
                  alt="Company Logo" 
                  className="max-w-full max-h-full object-contain drop-shadow-sm" 
                />
            </div>
            
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
              {shop?.companyName || t('login.title')}
            </h1>
            <p className="text-sm text-slate-500 font-bold mt-1">سیستەمی ئەرشیفی کڕینی ئاڵتوون و زیو</p>
        </div>

        <div className="p-8 pt-6">
            {error && (
            <div className="mb-6 p-3 bg-red-50 border-l-4 border-red-500 text-red-600 rounded-md text-sm font-medium">
                {error}
            </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
            <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 ml-1">
                    {t('login.username')}
                </label>
                <div className="relative group">
                  {/* Left Icon */}
                  <div className={`absolute top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-600 transition-colors pointer-events-none z-10 ${direction === 'rtl' ? 'right-4' : 'left-4'}`}>
                      <User className="w-5 h-5" />
                  </div>
                  
                  {/* Dropdown Select */}
                  <select
                      required
                      className={`w-full py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-orange-100 focus:border-orange-500 outline-none transition-all appearance-none cursor-pointer ${direction === 'rtl' ? 'pr-12 pl-4' : 'pl-12 pr-10'}`}
                      value={formData.userName}
                      onChange={(e) => setFormData({ ...formData, userName: e.target.value })}
                  >
                      {users.length === 0 && <option value="" disabled>چاوەڕێ بکە...</option>}
                      {users.map((user) => (
                        <option key={user.id} value={user.userName}>
                          {user.userName}
                        </option>
                      ))}
                  </select>

                  {/* Custom Arrow Icon */}
                  <div className={`absolute top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none ${direction === 'rtl' ? 'left-4' : 'right-4'}`}>
                    <ChevronRight className="w-5 h-5 rotate-90" />
                  </div>
                </div>
            </div>

            <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 ml-1">
                    {t('login.password')}
                </label>
                <div className="relative group">
                <div className={`absolute top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-600 transition-colors ${direction === 'rtl' ? 'right-4' : 'left-4'}`}>
                    <Lock className="w-5 h-5" />
                </div>
                <input
                    type="password"
                    required
                    className={`w-full py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-orange-100 focus:border-orange-500 outline-none transition-all ${direction === 'rtl' ? 'pr-12 pl-4' : 'pl-12 pr-4'}`}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                </div>
            </div>

            <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl transition-all shadow-lg hover:shadow-xl mt-4 flex items-center justify-center gap-2 group"
            >
                {isLoading ? t('login.loading') : t('login.btn')}
                {!isLoading && <ChevronRight className={`w-4 h-4 text-slate-400 group-hover:text-white transition-colors ${direction === 'rtl' ? 'rotate-180' : ''}`} />}
            </button>
            </form>
        </div>

        {/* Footer / Social Media Section */}
        {/* <div className="bg-slate-50 p-6 border-t border-slate-100 flex flex-col items-center">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">
                Powered by Chwrgosha
            </p>
            <div className="flex items-center gap-6">
            
                <button 
                  onClick={() => handleOpenLink(SOCIAL_LINKS.youtube)}
                  className="p-2 bg-white rounded-full shadow-sm text-red-600 hover:scale-110 hover:shadow-md transition-all cursor-pointer"
                  title="YouTube"
                >
                    <Youtube className="w-5 h-5" />
                </button>
               
                <button 
                  onClick={() => handleOpenLink(SOCIAL_LINKS.facebook)}
                  className="p-2 bg-white rounded-full shadow-sm text-orange-600 hover:scale-110 hover:shadow-md transition-all cursor-pointer"
                  title="Facebook"
                >
                    <Facebook className="w-5 h-5" />
                </button>
               
                <button 
                  onClick={() => handleOpenLink(SOCIAL_LINKS.whatsapp)}
                  className="p-2 bg-white rounded-full shadow-sm text-green-500 hover:scale-110 hover:shadow-md transition-all cursor-pointer"
                  title="WhatsApp"
                >
                    <Phone className="w-5 h-5" />
                </button>
               
            </div>
            <p className='text-gray-600 text-sm mt-3'>07711799137</p>
        </div> */}
      </div>
      
      {/* Copyright Footer */}
      <div className="absolute bottom-4 text-slate-400 text-xs text-center w-full">
        &copy; {new Date().getFullYear()} Chwrgosha Solutions. All rights reserved.
      </div>

    </div>
  )
}