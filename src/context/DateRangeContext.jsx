// src/context/DateRangeContext.jsx
import { createContext, useContext, useState, useCallback } from 'react'

const DateRangeContext = createContext()

export const useDateRange = () => {
  const context = useContext(DateRangeContext)
  if (!context) {
    throw new Error('useDateRange must be used within DateRangeProvider')
  }
  return context
}

export const DateRangeProvider = ({ children }) => {
  // Set default to current month
  const now = new Date()
  const [dateRange, setDateRange] = useState({
    startDate: new Date(now.getFullYear(), now.getMonth(), 1),
    endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0),
    label: getMonthLabel(now.getFullYear(), now.getMonth())
  })
  
  const [selectedClient, setSelectedClient] = useState(null)
  const [clients, setClients] = useState([])

  function getMonthLabel(year, month) {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const start = new Date(year, month, 1)
    const end = new Date(year, month + 1, 0)
    return `${monthNames[month]} 1, ${year} — ${monthNames[month]} ${end.getDate()}, ${year}`
  }

  const updateDateRange = useCallback((type, value) => {
    if (type === 'month') {
      const [year, month] = value.split('-')
      const start = new Date(parseInt(year), parseInt(month) - 1, 1)
      const end = new Date(parseInt(year), parseInt(month), 0)
      
      setDateRange({
        startDate: start,
        endDate: end,
        label: getMonthLabel(parseInt(year), parseInt(month) - 1)
      })
    }
  }, [])

  const resetToCurrentMonth = useCallback(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth()
    
    setDateRange({
      startDate: new Date(year, month, 1),
      endDate: new Date(year, month + 1, 0),
      label: getMonthLabel(year, month)
    })
  }, [])

  const getAvailableMonths = useCallback(() => {
    const months = []
    const now = new Date()
    
    // Generate last 12 months
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const year = date.getFullYear()
      const month = date.getMonth()
      const monthName = date.toLocaleString('default', { month: 'long' })
      
      months.push({
        year,
        month,
        label: `${monthName} ${year}`,
        value: `${year}-${String(month + 1).padStart(2, '0')}`
      })
    }
    
    return months
  }, [])

  const value = {
    dateRange,
    selectedClient,
    setSelectedClient,
    clients,
    setClients,
    updateDateRange,
    getAvailableMonths,
    resetToCurrentMonth,
    currentMonthLabel: dateRange.label
  }

  return (
    <DateRangeContext.Provider value={value}>
      {children}
    </DateRangeContext.Provider>
  )
}