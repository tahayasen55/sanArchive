import { useEffect, useState } from 'react'
import { Settings as SettingsIcon, Users as UsersIcon, Database, LayoutGrid } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'

// Import your existing pages
import Settings from './Settings'
import Users from './Users'
import Backup from './Backup'

export default function SystemSettings({ onSettingsChange }) {
  const { t } = useLanguage()
  const [activeTab, setActiveTab] = useState('general')
  const [version, setVersion] = useState('')

  useEffect(() => {
    window.api.getUpdate().then((u) => setVersion(u.current)).catch(() => {})
  }, [])

  const tabs = [
    {
      id: 'general',
      label: 'زانیاری دوکان و چاپ',
      icon: SettingsIcon,
      component: <Settings onSettingsChange={onSettingsChange} />
    },
    { 
      id: 'users', 
      label: t('users.title') || 'Users', 
      icon: UsersIcon, 
      component: <Users /> 
    },
    { 
      id: 'backup', 
      label: t('backup.title') || 'Backup', 
      icon: Database, 
      component: <Backup /> 
    }
  ]

  return (
    <div className="flex flex-col h-full bg-slate-50/50">
      {/* Top Tab Bar */}
      <div className="bg-white border-b border-gray-200 px-6 pt-4 shrink-0">
        <h1 className="text-2xl font-bold text-slate-800 mb-4 flex items-center gap-2">
          <LayoutGrid className="w-6 h-6 text-blue-600" />
          {t('settings.title') || 'System Settings'}
          {version && <span className="text-xs font-bold text-slate-400">وەشانی <span dir="ltr">{version}</span></span>}
        </h1>
        
        <div className="flex items-center gap-6 overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id
            const Icon = tab.icon
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 pb-3 px-1 border-b-[3px] transition-all whitespace-nowrap
                  ${isActive 
                    ? 'border-blue-600 text-blue-600 font-bold' 
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}
                `}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden relative">
        <div className="absolute inset-0 overflow-y-auto">
           {/* Render the active component */}
           {tabs.find(t => t.id === activeTab)?.component}
        </div>
      </div>
    </div>
  )
}