import { createContext, useState, useContext, useEffect } from 'react'
import { translations } from '../utils/translations'

const LanguageContext = createContext()

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState('ckb')
  const [direction, setDirection] = useState('rtl')
  const [loading, setLoading] = useState(true)

  // Load language from DB on startup
  useEffect(() => {
    const loadLanguage = async () => {
      try {
        const settings = await window.api.getSettings()
        if (settings && settings.defaultLanguage) {
          changeLanguage(settings.defaultLanguage)
        }
      } catch (error) {
        console.error('Failed to load language:', error)
      } finally {
        setLoading(false)
      }
    }
    loadLanguage()
  }, [])

  const changeLanguage = (langCode) => {
    setLanguage(langCode)
    setDirection(langCode === 'en' ? 'ltr' : 'rtl')
    // Update HTML dir attribute for global CSS support
    document.documentElement.dir = langCode === 'en' ? 'ltr' : 'rtl'
    document.documentElement.lang = langCode
  }

  // Translation function
  const t = (key) => {
    const translation = translations[language][key]
    return translation || key // Fallback to key if missing
  }

  return (
    <LanguageContext.Provider value={{ language, direction, changeLanguage, t, loading }}>
      {!loading && children}
    </LanguageContext.Provider>
  )
}

// Custom hook for using the context
export const useLanguage = () => useContext(LanguageContext)