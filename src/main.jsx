import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from "./context/AuthContext"
import { DateRangeProvider } from './context/DateRangeContext.jsx'

createRoot(document.getElementById('root')).render(
  <AuthProvider>
  <DateRangeProvider>
    <App />
  </DateRangeProvider>
      

  </AuthProvider>
  

)
