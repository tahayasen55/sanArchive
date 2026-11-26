import { useState, useEffect, cloneElement } from 'react'
import { Layout as LayoutIcon, LogOut } from 'lucide-react'
import DialogHost from './components/DialogHost'
import { appConfirm } from './components/DialogHost'
import UpdateBar from './components/UpdateBar'
import TabBar from './components/layout/TabBar'
import { PAGES as PAGE_CONFIG } from './config/pages'
import Login from './pages/settings/Login'
import { useLanguage } from './context/LanguageContext'

function App() {
  // --- AUTH STATE ---
  const [currentUser, setCurrentUser] = useState(null)
  const { t, direction } = useLanguage()
  
  // --- APP STATE ---
  const [openTabs, setOpenTabs] = useState([]) 
  const [activeTabId, setActiveTabId] = useState(PAGE_CONFIG[0].id)
  
  // State to hold the contract currently being edited
  const [editContext, setEditContext] = useState(null) // { pageId: string, data: object }

  // --- SETTINGS STATE ---
  const [appSettings, setAppSettings] = useState(null)

  useEffect(() => {
    fetchSettings()
  }, [])

  useEffect(() => {
    if (currentUser) {
      const allowedPages = PAGE_CONFIG.filter(page => 
        currentUser.allowedRoutes && currentUser.allowedRoutes.includes(page.id)
      )
      setOpenTabs(allowedPages)
      if (!allowedPages.find(p => p.id === activeTabId)) {
        setActiveTabId(allowedPages[0]?.id)
      }
    }
  }, [currentUser])

  const fetchSettings = async () => {
    try {
      const settings = await window.api.getSettings()
      setAppSettings(settings)
    } catch (error) {
      console.error('Failed to load settings', error)
    }
  }

  // --- HANDLERS ---
  
  const handleLogout = async () => {
    if (!(await appConfirm('دەتەوێت بچیتە دەرەوە؟', { danger: false }))) return

    localStorage.removeItem('userName');
    localStorage.removeItem('user');
    setCurrentUser(null)
    setOpenTabs([])
    setActiveTabId(PAGE_CONFIG[0].id)
    setEditContext(null)
  }

  // Called when "Edit" is clicked in Contracts.jsx
  const handleEditContract = (pageId, contractData) => {
    setEditContext({ pageId, data: contractData })
    setActiveTabId(pageId) // Switch to the relevant tab
  }

  // Called when clicking a tab in the TabBar (the form keeps what was typed)
  const handleTabSelect = (id) => {
    setEditContext(null)
    setActiveTabId(id)
  }

  // Called by contract pages when save is successful (optional: resets edit mode)
  const handleSaveSuccess = () => {
    setEditContext(null)
  }

  if (!currentUser) {
    return (
      <>
        <Login onLogin={(user) => setCurrentUser(user)} />
        <DialogHost />
      </>
    )
  }

  return (
    <div className="flex h-screen bg-gray-100 font-sans overflow-hidden text-gray-900">
      <main className="flex-1 flex flex-col min-w-0 bg-white shadow-xl relative transition-all duration-300">
        
        <UpdateBar />

        {/* Header */}
        <div className="bg-white border-b flex items-center shrink-0 h-14 px-4">
          <div className="flex-1 overflow-hidden">
             <TabBar 
              openTabs={openTabs}
              activeTabId={activeTabId}
              onSelectTab={handleTabSelect} // Use wrapper to clear edit context
            />
          </div>

          <button 
            onClick={handleLogout}
            className="ml-2 p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
            title="چوونەدەرەوە"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto bg-gray-50/50 relative p-0">
          {openTabs.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
              <LayoutIcon className="w-8 h-8 text-gray-300 mb-4" />
              <p className="text-lg font-medium text-gray-500">هیچ پەڕەیەک نییە</p>
            </div>
          )}

          {openTabs.map(tab => {
            // Determine props to inject based on the tab type
            let injectedProps = {}

            // Tell every page whether it is visible (pages refresh when opened)
            injectedProps.isActive = activeTabId === tab.id

            // 1. Pages that can open a purchase in the form
            if (tab.id === 'dashboard' || tab.id === 'sales') {
              injectedProps.onEdit = handleEditContract
            }

            // 2. If this tab matches the edit context, pass the data
            if (editContext && editContext.pageId === tab.id) {
              injectedProps.initialData = editContext.data
              injectedProps.onSaveSuccess = handleSaveSuccess
            }

            // The gear that shows / hides fields is for users who may open the settings
            if (tab.id === 'new-purchase' || tab.id === 'new-sale') {
              injectedProps.canEditFields = currentUser.allowedRoutes.includes('system-settings')
            }

            // 3. Special case for Settings
            if (tab.id === 'system-settings') {
              injectedProps.onSettingsChange = fetchSettings
            }

            return (
              <div 
                key={tab.id} 
                className="h-full w-full"
                style={{ display: activeTabId === tab.id ? 'block' : 'none' }}
              >
                {cloneElement(tab.component, injectedProps)}
              </div>
            )
          })}
        </div>

      </main>
      <DialogHost />
    </div>
  )
}

export default App