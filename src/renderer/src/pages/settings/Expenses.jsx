import { useState, useEffect } from 'react'
import { Wallet, Plus, Trash2, Edit2, X } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { appConfirm } from '../../components/DialogHost'

export default function Expenses() {
  const { t } = useLanguage()
  const [expenses, setExpenses] = useState([])
  const [existingTypes, setExistingTypes] = useState([]) // For autocomplete
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  
  const initialForm = {
    id: null,
    type: '',
    name: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    note: '',
    createdBy: 'Admin'
  }
  const [formData, setFormData] = useState(initialForm)

  useEffect(() => { loadExpenses() }, [])

  const loadExpenses = async () => {
    try {
      const res = await window.api.getExpenses({ page: 1 })
      setExpenses(res.expenses || [])
      setExistingTypes(res.types || [])
    } catch (error) {
      console.error("Failed to load expenses", error)
    }
  }

  // --- HANDLERS ---
  
  // FIX 1: Generic Handler to prevent typing lag
  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleAddClick = () => {
    setFormData(initialForm)
    setIsEditing(false)
    setIsModalOpen(true)
  }

  const handleEditClick = (expense) => {
    // FIX 2: Ensure no null values to prevent input freezing
    setFormData({
      id: expense.id,
      type: expense.type || '',
      name: expense.name || '',
      amount: expense.amount || '',
      date: expense.date || new Date().toISOString().split('T')[0],
      note: expense.note || '',
      createdBy: expense.createdBy || 'Admin'
    })
    setIsEditing(true)
    setIsModalOpen(true)
  }

  const handleDelete = async (id) => {
    if(await appConfirm(t('action.confirm') || 'Delete this expense?')) {
      await window.api.deleteExpense(id)
      loadExpenses()
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const data = { ...formData, amount: parseFloat(formData.amount) }
      
      if (isEditing) {
        await window.api.updateExpense(data)
      } else {
        await window.api.addExpense(data)
      }
      
      setIsModalOpen(false)
      loadExpenses()
    } catch (err) {
      console.error(err)
    }
  }

  // Combine default types with existing ones from DB for autocomplete
  const allTypes = Array.from(new Set([
    '', 
    ...existingTypes
  ]))

  return (
    <div className="p-6 h-full flex flex-col animate-in fade-in">
      {/* Header */}
      <div className="flex justify-between items-center border-b pb-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-100 rounded-lg"><Wallet className="text-red-600" /></div>
          <h1 className="text-2xl font-bold">{t('expenses.title')}</h1>
        </div>
        <button onClick={handleAddClick} className="bg-red-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-red-700">
          <Plus size={18}/> {t('action.add')}
        </button>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden flex-1">
        <div className="overflow-auto h-full">
          <table className="w-full text-start text-sm">
            <thead className="bg-gray-50 text-gray-500 font-medium sticky top-0">
              <tr>
                <th className="p-4 text-start">{t('expenses.type')}</th>
                <th className="p-4 text-start">{t('users.name') || 'Name'}</th>
                <th className="p-4 text-start">{t('expenses.date')}</th>
                <th className="p-4 text-start">{t('expenses.amount')}</th>
                <th className="p-4 text-start">{t('expenses.spender')}</th>
                <th className="p-4 text-center">{t('action.edit')}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {expenses.map(ex => (
                <tr key={ex.id} className="hover:bg-gray-50">
                  <td className="p-4"><span className="bg-gray-100 px-2 py-1 rounded text-xs border">{ex.type}</span></td>
                  <td className="p-4 font-bold">{ex.name}</td>
                  <td className="p-4 text-gray-600">{ex.date}</td>
                  <td className="p-4 text-red-600 font-bold" dir="ltr">-${Number(ex.amount).toLocaleString()}</td>
                  <td className="p-4 text-gray-500 text-xs">{ex.createdBy}</td>
                  <td className="p-4">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => handleEditClick(ex)} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16}/></button>
                      <button onClick={() => handleDelete(ex.id)} className="p-2 text-red-500 hover:bg-red-50 rounded"><Trash2 size={16}/></button>
                    </div>
                  </td>
                </tr>
              ))}
              {expenses.length === 0 && <tr><td colSpan="6" className="p-8 text-center text-gray-400">{t('dash.no_data') || 'No expenses found'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 relative animate-in zoom-in-95">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black"><X/></button>
            <h2 className="text-xl font-bold mb-4">{isEditing ? t('action.edit') : t('action.add')}</h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Type with Autocomplete */}
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">{t('expenses.type')}</label>
                <input 
                  list="typeOptions" 
                  name="type"
                  className="w-full border p-2 rounded focus:ring-2 focus:ring-red-200 outline-none" 
                  value={formData.type} 
                  onChange={handleInputChange} 
                  placeholder=""
                  required
                />
                <datalist id="typeOptions">
                  {allTypes.map((t, i) => <option key={i} value={t} />)}
                </datalist>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">{t('users.name') || 'Name'}</label>
                <input 
                  required 
                  name="name"
                  className="w-full border p-2 rounded focus:ring-2 focus:ring-red-200 outline-none" 
                  value={formData.name} 
                  onChange={handleInputChange} 
                  placeholder="" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">{t('expenses.amount')}</label>
                  <input 
                    required 
                    type="number" 
                    step="0.01" 
                    name="amount"
                    className="w-full border p-2 rounded focus:ring-2 focus:ring-red-200 outline-none" 
                    value={formData.amount} 
                    onChange={handleInputChange} 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">{t('expenses.date')}</label>
                  <input 
                    type="date" 
                    name="date"
                    className="w-full border p-2 rounded focus:ring-2 focus:ring-red-200 outline-none" 
                    value={formData.date} 
                    onChange={handleInputChange} 
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">{t('expenses.note')}</label>
                <textarea 
                  name="note"
                  className="w-full border p-2 rounded focus:ring-2 focus:ring-red-200 outline-none resize-none" 
                  rows="2" 
                  value={formData.note} 
                  onChange={handleInputChange}
                />
              </div>

              <button type="submit" className="w-full bg-red-600 text-white py-2 rounded font-bold hover:bg-red-700 shadow-md">
                {t('action.save')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}