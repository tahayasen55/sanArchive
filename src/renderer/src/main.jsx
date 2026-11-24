import './assets/main.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { FieldsProvider } from './context/FieldsContext'
import { LanguageProvider } from './context/LanguageContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <FieldsProvider>
        <App />
      </FieldsProvider>
    </LanguageProvider>
  </StrictMode>
)