// src/components/topbar/TopBar.jsx
import { useState, useEffect, useRef } from "react"
import { Bell, Calendar, ChevronDown, Search, Flag } from "lucide-react"
import { useAuth } from "../../context/AuthContext"
import { useDateRange } from "../../context/DateRangeContext"
import axiosInstance from "../../api/axiosInstance"

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

const TopBar = () => {
  const { user, isSupervisor } = useAuth()
  const {
    dateRange,
    selectedClient,
    setSelectedClient,
    clients,
    setClients,
    updateDateRange,
    getAvailableMonths,
    resetToCurrentMonth
  } = useDateRange()

  const [showDatePicker, setShowDatePicker] = useState(false)
  const [showClientDropdown, setShowClientDropdown] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [loadingClients, setLoadingClients] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [notificationCount, setNotificationCount] = useState(0)
  const eventSourceRef = useRef(null)

  // Fetch clients from config (only for supervisors)
  useEffect(() => {
    if (!isSupervisor) return
    const fetchClients = async () => {
      try {
        setLoadingClients(true)
        const response = await axiosInstance.get("/clients/config")
        const clientsData = response.data?.data || response.data
        setClients(Array.isArray(clientsData) ? clientsData : [])
      } catch {
        setClients([])
      } finally {
        setLoadingClients(false)
      }
    }
    fetchClients()
  }, [setClients, isSupervisor])

  // SSE for real-time notifications
  useEffect(() => {
    const connectSSE = () => {
      try {
        const token = localStorage.getItem("token")
        const es = new EventSource(`${API_BASE}/notifications/stream?token=${token}`)
        eventSourceRef.current = es

        es.onopen = () => {
          console.log("[SSE] Connected to notifications stream")
        }

        es.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)
            console.log("[SSE] Message received:", data)
            if (data.type === "new_flagged") {
              setNotifications(prev => [
                { ...data, time: new Date().toLocaleTimeString() },
                ...prev
              ].slice(0, 10))
              setNotificationCount(prev => prev + 1)
            }
          } catch (e) {
            console.error("[SSE] Parse error:", e)
          }
        }

        es.onerror = (err) => {
          console.error("[SSE] Error:", err)
          es.close()
          setTimeout(connectSSE, 5000)
        }
      } catch (e) {
        console.error("[SSE] Connection error:", e)
      }
    }

    connectSSE()
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }
    }
  }, [])

  const handleMonthSelect = (monthValue) => {
    updateDateRange('month', monthValue)
    setShowDatePicker(false)
  }

  const availableMonths = getAvailableMonths()

  const closeAll = () => {
    setShowDatePicker(false)
    setShowClientDropdown(false)
    setShowNotifications(false)
  }

  return (
    <div
      className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0"
      style={{ zIndex: 100 }}
    >
      <div />
      <div className="flex items-center gap-4">

        {/* Date Range Picker */}
        <div className="relative">
          <button
            onClick={() => {
              const next = !showDatePicker
              closeAll()
              setShowDatePicker(next)
            }}
            className="flex items-center gap-2 text-sm text-gray-600 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
          >
            <Calendar size={16} />
            {dateRange.label}
            <ChevronDown size={14} />
          </button>
          {showDatePicker && (
            <div
              className="absolute top-full mt-2 right-0 bg-white border border-gray-200 rounded-lg shadow-lg w-64"
              style={{ zIndex: 9999 }}
            >
              <div className="p-3 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-700">Select Month</h3>
              </div>
              <div className="max-h-64 overflow-y-auto p-2">
                <button
                  onClick={() => { resetToCurrentMonth(); setShowDatePicker(false) }}
                  className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-md transition-colors"
                >
                  Current Month
                </button>
                <div className="border-t border-gray-100 my-2" />
                {availableMonths.map((month) => (
                  <button
                    key={month.value}
                    onClick={() => handleMonthSelect(month.value)}
                    className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-md transition-colors"
                  >
                    {month.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Client Filter — SUPERVISOR only */}
        {isSupervisor && (
          <div className="relative">
            <button
              onClick={() => {
                const next = !showClientDropdown
                closeAll()
                setShowClientDropdown(next)
              }}
              className="flex items-center gap-2 text-sm text-gray-600 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
            >
              {selectedClient ? selectedClient.name : "All Clients"}
              <ChevronDown size={14} />
            </button>
            {showClientDropdown && (
              <div
                className="absolute top-full mt-2 right-0 bg-white border border-gray-200 rounded-lg shadow-lg w-64"
                style={{ zIndex: 9999 }}
              >
                <div className="p-3 border-b border-gray-100">
                  <h3 className="text-sm font-semibold text-gray-700">Select Client</h3>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  <button
                    onClick={() => { setSelectedClient(null); setShowClientDropdown(false) }}
                    className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 flex items-center justify-between"
                  >
                    <span>All Clients</span>
                    {!selectedClient && <span className="text-blue-600">✓</span>}
                  </button>
                  {loadingClients ? (
                    <div className="px-3 py-2 text-sm text-gray-400">Loading clients...</div>
                  ) : clients.length > 0 ? (
                    clients.map((client) => (
                      <button
                        key={client.id}
                        onClick={() => { setSelectedClient(client); setShowClientDropdown(false) }}
                        className="w-full text-left px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 flex items-center justify-between"
                      >
                        <span>{client.name}</span>
                        {selectedClient?.id === client.id && <span className="text-blue-600">✓</span>}
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-sm text-gray-400">No clients found</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Search */}
        <form onSubmit={e => e.preventDefault()} className="relative">
          <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg pl-9 pr-3 py-1.5 w-48 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </form>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => {
              const next = !showNotifications
              closeAll()
              setShowNotifications(next)
              if (next) setNotificationCount(0)
            }}
            className="relative text-gray-500 hover:text-gray-700 transition-colors p-1"
          >
            <Bell size={20} />
            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center animate-pulse font-bold">
                {notificationCount > 9 ? "9+" : notificationCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              className="absolute top-full mt-2 right-0 bg-white border border-gray-200 rounded-xl shadow-xl w-80"
              style={{ zIndex: 9999 }}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-700">Notifications</h3>
                {notifications.length > 0 && (
                  <button
                    onClick={() => { setNotifications([]); setNotificationCount(0) }}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-2 text-gray-400">
                    <Bell size={24} className="opacity-30" />
                    <p className="text-xs">No new notifications</p>
                    <p className="text-[10px] text-gray-300">Live notifications active</p>
                  </div>
                ) : (
                  notifications.map((n, i) => (
                    <div key={i} className="flex items-start gap-3 px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Flag size={14} className="text-red-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-800">New Flagged Application</p>
                        <p className="text-xs text-gray-500 truncate mt-0.5">{n.latest?.jobTitle} — {n.latest?.company}</p>
                        <p className="text-xs text-red-500 mt-0.5">{n.latest?.reason}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{n.time}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {notifications.length > 0 && (
                <div className="px-4 py-2 border-t border-gray-100">
                  <a href="/flagged" className="text-xs text-blue-600 hover:underline">
                    View all flagged applications →
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Avatar */}
        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-medium text-white shadow-sm">
          {user?.name?.charAt(0)?.toUpperCase() ?? "U"}
        </div>

      </div>
    </div>
  )
}

export default TopBar