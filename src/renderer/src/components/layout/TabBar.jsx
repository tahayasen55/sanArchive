import PropTypes from 'prop-types'
import { useLanguage } from '../../context/LanguageContext'

export default function TabBar({ openTabs, activeTabId, onSelectTab }) {
  const { t } = useLanguage()

  if (openTabs.length === 0) {
    return (
      <div className="flex h-11 items-center border-b border-blue-900 bg-blue-950 px-4 text-sm italic text-white">
        Loading...
      </div>
    )
  }

  return (
    <div className="custom-scrollbar flex items-center overflow-x-auto border-b border-blue-900 bg-blue-950">
      {openTabs.map((tab) => {
        const isActive = activeTabId === tab.id
        const Icon = tab.icon
        
        const title = t(`nav.${tab.id}`) || t(tab.title) || tab.title

        return (
          <div
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            className={`
              group flex h-11 min-w-40 max-w-60 cursor-pointer select-none items-center border-r border-blue-900 px-4 text-sm transition-colors duration-150
              ${
                isActive
                  ? 'border-t-2 border-t-white bg-blue-900 font-medium text-white'
                  : 'border-t-2 border-t-transparent bg-blue-950 text-gray-300 hover:bg-blue-900 hover:text-white'
              }
            `}
          >
            <Icon
              className={`mr-2 h-4 w-4 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-white'}`}
            />
            <span className="flex-1 truncate">{title}</span>
          </div>
        )
      })}
      
      <style>{`
        /* Increased height for WebKit browsers */
        .custom-scrollbar::-webkit-scrollbar {
          height: 12px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #172554;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #1e3a8a;
          border-radius: 6px; /* Adjusted radius for the thicker bar */
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: #1e40af;
        }
        /* Set to 'auto' for standard thickness in Firefox */
        .custom-scrollbar {
          scrollbar-width: auto;
          scrollbar-color: #1e3a8a #172554;
        }
      `}</style> 
    </div>
  )
}

TabBar.propTypes = {
  openTabs: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      title: PropTypes.string,
      icon: PropTypes.elementType
    })
  ).isRequired,
  activeTabId: PropTypes.string,
  onSelectTab: PropTypes.func.isRequired,
}