import { useState, useEffect } from 'react'
import { 
  Trash2, UserPlus, Shield, Edit2, Search, 
  ChevronLeft, ChevronRight, X 
} from 'lucide-react'
import { PAGES as PAGE_CONFIG } from '../../config/pages' 
import { useLanguage } from '../../context/LanguageContext'
import { appAlert, appConfirm } from '../../components/DialogHost'

export default function Users() {
  const { t } = useLanguage()
  
  // Data State
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 })
  const [loading, setLoading] = useState(false)
  
  // Filter State
  const [search, setSearch] = useState('')

  // Form State
  const [isEditing, setIsEditing] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({
    userName: '',
    password: '',
    note: '',
    allowedRoutes: []
  })

  // Initial Load
  useEffect(() => {
    fetchUsers(1, search)
  }, []) // eslint-disable-line

  // --- ACTIONS ---

  const fetchUsers = async (page = 1, searchQuery = search) => {
    setLoading(true)
    try {
      // Call backend
      const result = await window.api.getUsers({ 
        page, 
        pageSize: 5, 
        search: searchQuery 
      })
      
      setUsers(result.users)
      setPagination({
        page: result.page,
        totalPages: result.totalPages,
        total: result.total
      })
    } catch (error) {
      console.error('Fetch error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    fetchUsers(1, search)
  }

  const handleEdit = (user) => {
    setIsEditing(true)
    setEditingId(user.id)
    // FIX 1: Ensure values are never null/undefined to prevent input freezing
    setFormData({
      userName: user.userName || '',
      password: '', 
      note: user.note || '',
      allowedRoutes: user.allowedRoutes || []
    })
  }

  const handleDelete = async (id) => {
    if (!await appConfirm(t('action.confirm'))) return
    
    try {
      await window.api.deleteUser(id)
      fetchUsers(pagination.page, search)
    } catch (error) {
      appAlert(t('settings.error_save') || 'Error')
    }
  }

  const resetForm = () => {
    setIsEditing(false)
    setEditingId(null)
    setFormData({ userName: '', password: '', note: '', allowedRoutes: [] })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!formData.userName) return appAlert(t('login.error'))
    if (!isEditing && !formData.password) return appAlert(t('login.error'))

    try {
      if (isEditing) {
        await window.api.updateUser({ ...formData, id: editingId })
      } else {
        await window.api.addUser(formData)
      }
      resetForm()
      fetchUsers(pagination.page, search)
    } catch (error) {
      console.error(error)
      appAlert('هەڵە: لەوانەیە ئەم ناوە پێشتر هەبێت')
    }
  }

  // --- FORM HELPERS ---

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleCheckboxChange = (pageId) => {
    setFormData((prev) => {
      const current = prev.allowedRoutes
      if (current.includes(pageId)) {
        return { ...prev, allowedRoutes: current.filter((id) => id !== pageId) }
      } else {
        return { ...prev, allowedRoutes: [...current, pageId] }
      }
    })
  }

  return (
    <div className="p-6 space-y-6 h-full flex flex-col animate-in fade-in duration-500">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Shield className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{t('users.title')}</h1>
            <p className="text-sm text-gray-500">{t('users.role')} & {t('users.permissions')}</p>
          </div>
        </div>

        {/* SEARCH BAR */}
        <form onSubmit={handleSearch} className="relative">
          {/* FIX 2: Added pointer-events-none so clicking the icon selects the input behind it */}
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input 
            type="text" 
            placeholder={t('action.search')} 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full md:w-64 pr-9 pl-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 min-h-0">
        
        {/* LEFT: FORM */}
        <div className="lg:col-span-1 overflow-y-auto pl-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 sticky top-0">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                {isEditing ? <Edit2 className="w-5 h-5 text-orange-500" /> : <UserPlus className="w-5 h-5 text-blue-500" />}
                {isEditing ? t('action.edit') : t('users.add_new')}
              </h2>
              {isEditing && (
                <button onClick={resetForm} className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1">
                  <X className="w-3 h-3" /> {t('action.cancel')}
                </button>
              )}
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('login.username')}</label>
                <input
                  name="userName"
                  value={formData.userName}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="admin"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {isEditing ? `${t('login.password')} (ئارەزوومەندانە)` : t('login.password')}
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder={isEditing ? '' : '••••••••'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('users.note')}</label>
                <textarea
                  name="note"
                  value={formData.note}
                  onChange={handleInputChange}
                  rows="2"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('users.permissions')}</label>
                <div className="space-y-2 bg-gray-50 p-3 rounded-lg border border-gray-100 max-h-40 overflow-y-auto">
                  {PAGE_CONFIG.map((page) => (
                    <label key={page.id} className="flex items-center space-x-3 space-x-reverse cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.allowedRoutes.includes(page.id)}
                        onChange={() => handleCheckboxChange(page.id)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{t(`nav.${page.id}`) || page.title}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className={`w-full text-white font-medium py-2.5 rounded-lg shadow-sm transition-all
                  ${isEditing 
                    ? 'bg-orange-500 hover:bg-orange-600' 
                    : 'bg-blue-600 hover:bg-blue-700'}
                `}
              >
                {isEditing ? t('action.save') : t('action.add')}
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT: TABLE & PAGINATION */}
        <div className="lg:col-span-2 flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            
            {/* Table Area */}
            <div className="flex-1 overflow-auto">
              <table className="w-full text-start text-sm text-gray-600">
                <thead className="bg-gray-50 text-xs uppercase font-medium text-gray-500 sticky top-0">
                  <tr>
                    <th className="px-6 py-3 text-start">{t('users.name')}</th>
                    <th className="px-6 py-3 text-start">{t('users.role')}</th>
                    <th className="px-6 py-3 text-start">{t('users.note')}</th>
                    <th className="px-6 py-3 text-start">{t('action.view')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                     <tr><td colSpan="4" className="text-center py-10">{t('app.loading')}</td></tr>
                  ) : users.length === 0 ? (
                    <tr><td colSpan="4" className="text-center py-10 italic text-gray-400">{t('dash.no_data')}</td></tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50 transition-colors group">
                        <td className="px-6 py-4 font-medium text-gray-900">{user.userName}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {user.allowedRoutes.slice(0, 3).map(r => (
                              <span key={r} className="px-1.5 py-0.5 rounded text-xs bg-gray-100 border">
                                {t(`nav.${r}`) || r}
                              </span>
                            ))}
                            {user.allowedRoutes.length > 3 && <span className="text-xs text-gray-400">+{user.allowedRoutes.length - 3}</span>}
                          </div>
                        </td>
                        <td className="px-6 py-4 truncate max-w-[150px]">{user.note}</td>
                        <td className="px-6 py-4 text-start">
                          <div className="flex items-center space-x-2 space-x-reverse transition-opacity">
                            <button onClick={() => handleEdit(user)} className="p-1.5 bg-orange-100 text-orange-500 rounded hover:bg-orange-200" title={t('action.edit')}>
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete(user.id)} className="p-1.5 bg-red-100 text-red-500 rounded hover:bg-red-200" title={t('action.delete')}>
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
              <span className="text-xs text-gray-500">
               {pagination.page} / {pagination.totalPages} ({pagination.total})
              </span>
              <div className="flex items-center space-x-2 space-x-reverse">
                <button 
                  disabled={pagination.page === 1}
                  onClick={() => fetchUsers(pagination.page - 1)}
                  className="p-1 rounded border bg-white disabled:opacity-50 hover:bg-gray-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button 
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchUsers(pagination.page + 1)}
                  className="p-1 rounded border bg-white disabled:opacity-50 hover:bg-gray-50"
                >
                   <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

        </div>
      </div>
    </div>
  )
}