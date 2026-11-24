import { useState, useEffect } from 'react'
import { 
  Save, Building2, Phone, MapPin, FileText, Globe, 
  Facebook, Instagram, Image as ImageIcon, Upload, 
  Settings as SettingsIcon, Coins, Languages, Printer, Plus, Trash2,
  MessageCircle, ShieldAlert
} from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { appAlert } from '../../components/DialogHost'

// --- HELPER COMPONENT (Keep this OUTSIDE to prevent focus loss) ---
const PolicyInput = ({ number, textKey, value, onChange, t }) => (
  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
    <h3 className="text-sm font-bold text-slate-700 mb-2 uppercase tracking-wider">
      {t('settings.policy') || 'Policy'} {number}
    </h3>
    <div>
      <label className="block text-xs font-medium text-slate-500 mb-1">{t('settings.policy_text') || 'Content'}</label>
      <textarea
        rows="3"
        value={value || ''}
        onChange={(e) => onChange(textKey, e.target.value)}
        className="w-full px-3 py-2 text-sm border rounded bg-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
        placeholder={t('settings.policy_text_ph') || 'Enter policy text here...'}
      />
    </div>
  </div>
)

export default function Settings({ onSettingsChange }) {
  const { t, changeLanguage } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [systemPrinters, setSystemPrinters] = useState([]) 
  
  const [formData, setFormData] = useState({
    companyName: '',
    address: '',
    headlineOne: '', 
    headlineTwo: '', 
    note: '',
    phone1: '',
    phone2: '',
    logo: '',
    socialMedia: { 
      facebook: '', 
      instagram: '', 
      website: '', 
      whatsapp: '',    
      whatsappMode: 'web' 
    },
    defaultCurrency: 'IQD',
    currencyExchangeRate: 1500,
    defaultLanguage: 'ckb',
    printers: [],
    policyText1: '',
    policyText2: '',
    policyText3: '',
    policyText4: '',
  })

  useEffect(() => {
    loadSettings()
    fetchSystemPrinters()
  }, [])

  const loadSettings = async () => {
    try {
      const data = await window.api.getSettings()
      setFormData({
        companyName: data.companyName || '',
        address: data.address || '',
        headlineOne: data.headlineOne || '',
        headlineTwo: data.headlineTwo || '', 
        note: data.note || '',
        phone1: data.phone1 || '',
        phone2: data.phone2 || '',
        logo: data.logo || '',
        socialMedia: {
          facebook: data.socialMedia?.facebook || '',
          instagram: data.socialMedia?.instagram || '',
          website: data.socialMedia?.website || '',
          whatsapp: data.socialMedia?.whatsapp || '', 
          whatsappMode: data.socialMedia?.whatsappMode || 'web' 
        },
        defaultCurrency: data.defaultCurrency || 'IQD',
        currencyExchangeRate: data.currencyExchangeRate || 1500,
        defaultLanguage: data.defaultLanguage || 'ckb',
        printers: data.printers || [],
        policyText1: data.policyText1 || '',
        policyText2: data.policyText2 || '',
        policyText3: data.policyText3 || '',
        policyText4: data.policyText4 || '',
      })
    } catch (error) {
      console.error('Failed to load settings:', error)
    }
  }

  const fetchSystemPrinters = async () => {
    try {
      const printers = await window.api.getSystemPrinters()
      setSystemPrinters(printers)
    } catch (error) {
      console.error('Error fetching printers:', error)
    }
  }

  // --- FIX 1: Generic Handler using 'prev' state to prevent typing lag ---
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        appAlert(t('settings.error_size') || 'File size too large. Please choose an image under 2MB.')
        return
      }
      const reader = new FileReader()
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, logo: reader.result }))
      }
      reader.readAsDataURL(file)
    }
  }

  const removeLogo = () => {
    setFormData(prev => ({ ...prev, logo: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await window.api.updateSettings(formData)
      changeLanguage(formData.defaultLanguage)
      appAlert(t('settings.success'))
      if (onSettingsChange) {
        onSettingsChange()
      }
    } catch (error) {
      console.error(error)
      appAlert(t('settings.error_save') || 'Error saving settings')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto animate-in fade-in duration-500 pb-20">
      
    

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* 1. System Settings */}
        <div className="bg-blue-50/50 p-6 rounded-xl shadow-sm border border-blue-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Coins className="w-5 h-5 text-orange-500" />
            {t('settings.system') || 'System'}
          </h2>
          <div className="grid grid-cols-1 gap-6"> 
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
                <Languages className="w-4 h-4" /> {t('settings.language')}
              </label>
              <select
                value={formData.defaultLanguage}
                onChange={e => handleInputChange('defaultLanguage', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              >
                <option value="ckb">کوردی (Kurdish)</option>
                <option value="ar">عربی (Arabic)</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
        </div>

        {/* 2. Logo Upload */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
           <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-purple-600" />
            {t('settings.logo') || 'Company Logo'}
          </h2>
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-full bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative">
              {formData.logo ? (
                <img src={formData.logo} alt="Company Logo" className="w-full h-full object-cover" />
              ) : (
                <Building2 className="w-8 h-8 text-slate-300" />
              )}
            </div>
            
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors font-medium text-sm">
                <Upload className="w-4 h-4" />
                {t('settings.logo.upload') || 'Upload Logo'}
                <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
              </label>
              {formData.logo && (
                <button 
                  type="button" 
                  onClick={removeLogo}
                  className="block text-red-500 text-sm hover:underline"
                >
                  {t('settings.logo.remove') || 'Remove Logo'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 3. Company Info */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            {t('settings.info') || 'Company Information'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t('settings.company_name') || 'Company Name'}</label>
              <input
                type="text"
                value={formData.companyName}
                // FIX 1: Use safe handler
                onChange={e => handleInputChange('companyName', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t('settings.address') || 'Address'}</label>
              <div className="relative">
                {/* FIX 2: Added pointer-events-none so clicking the icon focuses the input */}
                <MapPin className="absolute top-2.5 right-3 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={formData.address}
                  onChange={e => handleInputChange('address', e.target.value)}
                  className="w-full pr-10 pl-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{t('settings.headlineOne') || 'Headline'}</label>
              <input
                type="text"
                value={formData.headlineOne}
                onChange={e => handleInputChange('headlineOne', e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* 4. Policy Notes (Print) */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-600" />
            {t('settings.policies') || 'Policy Notes (Print)'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <PolicyInput number="1" textKey="policyText1" value={formData.policyText1} onChange={handleInputChange} t={t} />
            <PolicyInput number="2" textKey="policyText2" value={formData.policyText2} onChange={handleInputChange} t={t} />
            <PolicyInput number="3" textKey="policyText3" value={formData.policyText3} onChange={handleInputChange} t={t} />
            <PolicyInput number="4" textKey="policyText4" value={formData.policyText4} onChange={handleInputChange} t={t} />
          </div>
        </div>

        {/* 5. Contact */}
        <div className="grid grid-cols-1 gap-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Phone className="w-5 h-5 text-green-600" />
              {t('settings.contact') || 'Contact Info'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4"> 
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('settings.phone1') || 'Phone 1'}</label>
                <input
                  type="text" dir="ltr"
                  value={formData.phone1}
                  onChange={e => handleInputChange('phone1', e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-right"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t('settings.phone2') || 'Phone 2'}</label>
                <input
                  type="text" dir="ltr"
                  value={formData.phone2}
                  onChange={e => handleInputChange('phone2', e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-right"
                />
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2"
        >
          <Save className="w-5 h-5" />
          {loading ? t('app.loading') || 'Loading...' : t('app.save') || 'Save Changes'}
        </button>
      </form>
    </div>
  )
}