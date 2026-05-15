// src/pages/FlaggedApplications.jsx
import { useState, useEffect, useRef } from "react"
import { useFlagged } from "../hooks/useFlagged"
import { useAuth } from "../context/AuthContext"
import axiosInstance from "../api/axiosInstance"
import {
  Flag, Copy, AlertTriangle, Clock,
  Search, CheckCircle2, Loader2, X, ExternalLink, Bell, MessageSquare
} from "lucide-react"

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api"
const reasons  = ["All Reasons", "DUPLICATE", "NO SUBMISSION PROOF", "JOB MISMATCH", "KEYWORD MISSING", "INVALID FORMAT"]
const statuses = ["All Status", "PENDING", "APPROVED", "REJECTED"]

const playNotificationSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()
    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)
    oscillator.type = "sine"
    oscillator.frequency.setValueAtTime(880, ctx.currentTime)
    oscillator.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.3)
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4)
    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + 0.4)
  } catch { }
}

const StatCard = ({ title, value, subtitle, icon, iconBg, loading }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>{icon}</div>
    <div>
      <p className="text-sm text-gray-500">{title}</p>
      {loading ? <div className="h-8 w-24 bg-gray-200 rounded animate-pulse mt-1" /> : <p className="text-2xl font-bold text-gray-800">{value}</p>}
      {subtitle && !loading && <p className={`text-xs mt-0.5 ${subtitle.startsWith("↑") ? "text-green-500" : subtitle.startsWith("↓") ? "text-red-500" : "text-gray-400"}`}>{subtitle}</p>}
    </div>
  </div>
)

const ReasonBadge = ({ reason }) => {
  const styles = {
    "DUPLICATE": "bg-red-500 text-white",
    "Duplicate screenshot detected": "bg-red-500 text-white",
    "NO SUBMISSION PROOF": "bg-orange-400 text-white",
    "NO_SUBMISSION_PROOF": "bg-orange-400 text-white",
    "JOB MISMATCH": "bg-orange-500 text-white",
    "JOB_MISMATCH": "bg-orange-500 text-white",
    "KEYWORD MISSING": "bg-yellow-500 text-white",
    "KEYWORD_MISSING": "bg-yellow-500 text-white",
    "INVALID FORMAT": "bg-gray-400 text-white",
  }
  return <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${styles[reason] || "bg-gray-200 text-gray-600"}`}>{reason}</span>
}

const StatusBadge = ({ status }) => {
  const styles = { "PENDING": "bg-yellow-100 text-yellow-700", "APPROVED": "bg-green-100 text-green-700", "REJECTED": "bg-red-100 text-red-600" }
  return <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${styles[status] || "bg-gray-100 text-gray-600"}`}>{status}</span>
}

const ScreenshotModal = ({ url, onClose }) => {
  if (!url) return null
  const getPreviewUrl = (driveUrl) => {
    if (!driveUrl) return null
    const match = driveUrl.match(/\/d\/([a-zA-Z0-9_-]+)/)
    if (match) return `https://drive.google.com/file/d/${match[1]}/preview`
    return driveUrl
  }
  const previewUrl = getPreviewUrl(url)
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl overflow-hidden shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-800">Screenshot Preview</h3>
          <div className="flex items-center gap-2">
            <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs text-blue-600 hover:underline">
              <ExternalLink size={13} /> Open in Drive
            </a>
            <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
              <X size={15} />
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 p-4">
          {previewUrl ? (
            <iframe src={previewUrl} className="w-full h-[500px] rounded-lg border border-gray-100" title="Screenshot Preview" allow="autoplay" />
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400">
              <p className="text-sm">Unable to preview this screenshot</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const NotificationToast = ({ notification, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 6000)
    return () => clearTimeout(timer)
  }, [onClose])
  return (
    <div className="fixed top-5 right-5 z-50 bg-white border border-red-200 rounded-xl shadow-lg p-4 w-80">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
          <Flag size={16} className="text-red-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">New Flagged Application</p>
          <p className="text-xs text-gray-500 mt-0.5 truncate">{notification.latest?.jobTitle} — {notification.latest?.company}</p>
          <p className="text-xs text-red-500 mt-0.5">{notification.latest?.reason}</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 flex-shrink-0"><X size={14} /></button>
      </div>
    </div>
  )
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
const FlaggedApplications = () => {
  const {
    flaggedStats, flaggedQueue, loading, error, updating, pagination,
    handleApprove, handleReject, handlePageChange, handleLimitChange,
    searchFlagged, filterByReason, filterByStatus, filterByClient,
  } = useFlagged()

  const { isSupervisor, isViewer } = useAuth()

  const [clientList, setClientList] = useState(["All Clients"])
  const [searchTerm, setSearchTerm] = useState("")
  const [filterReason, setFilterReason] = useState("All Reasons")
  const [filterStatus, setFilterStatus] = useState("All Status")
  const [filterClient, setFilterClient] = useState("All Clients")
  const [searchTimeout, setSearchTimeout] = useState(null)
  const [screenshotUrl, setScreenshotUrl] = useState(null)
  const [notification, setNotification] = useState(null)
  const [rejectItem, setRejectItem] = useState(null)
  const [rejectNotes, setRejectNotes] = useState("")

  const eventSourceRef = useRef(null)
  const rejectNotesRef = useRef("")

  useEffect(() => {
    axiosInstance.get("/clients/config")
      .then(res => {
        const data = res.data?.data || res.data || []
        setClientList(["All Clients", ...data.map(c => c.name)])
      })
      .catch(() => setClientList(["All Clients"]))
  }, [])

  useEffect(() => {
    const connectSSE = () => {
      // Pass JWT token so backend knows role + clientName
      const token = localStorage.getItem("token")
      const es = new EventSource(`${API_BASE}/notifications/stream?token=${token}`)
      eventSourceRef.current = es
      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === "new_flagged") {
            playNotificationSound()
            setNotification(data)
            if (Notification.permission === "granted") {
              new Notification("New Flagged Application", {
                body: `${data.latest?.jobTitle} — ${data.latest?.reason}`,
                icon: "/favicon.ico"
              })
            }
          }
        } catch { }
      }
      es.onerror = () => { es.close(); setTimeout(connectSSE, 5000) }
    }
    if (Notification.permission === "default") Notification.requestPermission()
    connectSSE()
    return () => eventSourceRef.current?.close()
  }, [])

  const handleSearch = (value) => {
    setSearchTerm(value)
    if (searchTimeout) clearTimeout(searchTimeout)
    setSearchTimeout(setTimeout(() => searchFlagged(value), 500))
  }

  const openRejectModal = (item) => {
    rejectNotesRef.current = ""
    setRejectNotes("")
    setRejectItem(item)
  }

  const handleTextareaChange = (e) => {
    const val = e.target.value
    rejectNotesRef.current = val
    setRejectNotes(val)
  }

  const handleConfirmReject = async () => {
    if (!rejectItem) return
    const finalNotes = rejectNotesRef.current || rejectNotes || ""
    await handleReject(rejectItem.id, finalNotes)
    setRejectItem(null)
    setRejectNotes("")
    rejectNotesRef.current = ""
  }

  if (loading && !flaggedStats) return (
    <div className="flex items-center justify-center h-96">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      <span className="ml-2 text-gray-600">Loading flagged applications...</span>
    </div>
  )

  if (error) return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-center"><AlertTriangle className="w-5 h-5 text-red-600 mr-2" /><p className="text-red-600">Error: {error}</p></div>
      <button onClick={() => window.location.reload()} className="mt-2 text-sm text-red-600 hover:underline">Try Again</button>
    </div>
  )

  const stats = flaggedStats || { totalFlagged: 0, totalFlaggedChange: 0, duplicateApplications: 0, duplicatePercent: 0, invalidApplications: 0, invalidChange: 0, pendingReview: 0, pendingChange: 0 }

  return (
    <div className="space-y-6">

      {notification && <NotificationToast notification={notification} onClose={() => setNotification(null)} />}
      {screenshotUrl && <ScreenshotModal url={screenshotUrl} onClose={() => setScreenshotUrl(null)} />}

      {/* REJECT MODAL — only for supervisors */}
      {rejectItem && isSupervisor && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setRejectItem(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-800">Reject Application</h3>
              <button onClick={() => setRejectItem(null)} className="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600">
                <X size={15} />
              </button>
            </div>
            <div className="px-5 py-4 space-y-4">
              <div className="bg-gray-50 rounded-xl p-3 space-y-2">
                <p className="text-sm font-medium text-gray-800">{rejectItem.jobTitle}</p>
                <p className="text-xs text-gray-500">{rejectItem.company}</p>
                <ReasonBadge reason={rejectItem.reason} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  <MessageSquare size={12} className="inline mr-1" />
                  Rejection Notes <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <textarea
                  value={rejectNotes}
                  onChange={handleTextareaChange}
                  placeholder="Add a reason or note for this rejection..."
                  rows={3}
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-gray-100">
              <button onClick={() => setRejectItem(null)} className="text-sm text-gray-600 border border-gray-200 rounded-lg px-4 py-2 hover:bg-gray-50">
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={updating}
                className="flex items-center gap-2 text-sm text-white bg-red-600 hover:bg-red-700 rounded-lg px-4 py-2 transition-colors disabled:opacity-50"
              >
                {updating ? <Loader2 size={13} className="animate-spin" /> : <X size={13} />}
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center"><Flag size={20} className="text-red-500" /></div>
        <div>
          <h1 className="text-xl font-bold text-gray-800">Flagged Applications</h1>
          <p className="text-sm text-gray-500">
            {isViewer ? "View your flagged applications" : "Review and action flagged items"}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs text-green-600 bg-green-50 border border-green-200 rounded-lg px-3 py-1.5">
          <Bell size={12} />
          Live notifications active
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard title="Total Flagged" value={stats.totalFlagged} subtitle={`↓ ${Math.abs(stats.totalFlaggedChange || 0)}% vs last month`} iconBg="bg-red-100" icon={<Flag size={22} className="text-red-500" />} loading={loading} />
        <StatCard title="Duplicate Applications" value={stats.duplicateApplications} subtitle={`${stats.duplicatePercent || 0}% of flagged`} iconBg="bg-orange-100" icon={<Copy size={22} className="text-orange-500" />} loading={loading} />
        <StatCard title="Invalid Applications" value={stats.invalidApplications} subtitle={`↓ ${Math.abs(stats.invalidChange || 0)}% vs last month`} iconBg="bg-yellow-100" icon={<AlertTriangle size={22} className="text-yellow-500" />} loading={loading} />
        <StatCard title="Pending Review" value={stats.pendingReview} subtitle={`↑ ${stats.pendingChange || 0}% vs last month`} iconBg="bg-blue-100" icon={<Clock size={22} className="text-blue-500" />} loading={loading} />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-800">Flagged Applications Queue</h2>
          <div className="flex items-center gap-2">
            {isSupervisor && (
              <select value={filterClient} onChange={e => { setFilterClient(e.target.value); filterByClient(e.target.value) }} className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600" disabled={loading}>
                {clientList.map(c => <option key={c}>{c}</option>)}
              </select>
            )}
            <select value={filterReason} onChange={e => { setFilterReason(e.target.value); filterByReason(e.target.value) }} className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600" disabled={loading}>
              {reasons.map(r => <option key={r}>{r}</option>)}
            </select>
            <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); filterByStatus(e.target.value) }} className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600" disabled={loading}>
              {statuses.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div className="px-5 py-3 border-b border-gray-100">
          <div className="relative w-72">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search by job title or company..." value={searchTerm} onChange={e => handleSearch(e.target.value)} className="w-full text-sm border border-gray-200 rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" disabled={loading} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                <th className="px-5 py-3 font-medium">Screenshot</th>
                <th className="px-5 py-3 font-medium">Job Title</th>
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Reason</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Notes</th>
                {isSupervisor && <th className="px-5 py-3 font-medium">Action</th>}
              </tr>
            </thead>
            <tbody>
              {loading && flaggedQueue.length === 0 ? (
                <tr><td colSpan={isSupervisor ? 7 : 6} className="px-5 py-8 text-center"><Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto" /></td></tr>
              ) : flaggedQueue.length > 0 ? (
                flaggedQueue.map((item) => (
                  <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <button onClick={() => item.screenshotUrl && setScreenshotUrl(item.screenshotUrl)} disabled={!item.screenshotUrl}
                        className={`w-16 h-12 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center overflow-hidden transition-all ${item.screenshotUrl ? "hover:border-blue-400 hover:bg-blue-50 cursor-pointer" : "cursor-default opacity-50"}`}>
                        {item.screenshotUrl ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <ExternalLink size={14} className="text-blue-500" />
                            <span className="text-[9px] text-blue-500 font-medium">Preview</span>
                          </div>
                        ) : (
                          <div className="space-y-1 w-10">
                            <div className="h-1 bg-gray-300 rounded" />
                            <div className="h-1 bg-gray-300 rounded w-3/4" />
                            <div className="h-1 bg-blue-300 rounded" />
                            <div className="h-1 bg-gray-300 rounded w-1/2" />
                          </div>
                        )}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">{item.jobTitle}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{item.appliedAt ? new Date(item.appliedAt).toLocaleDateString() : ""}</p>
                    </td>
                    <td className="px-5 py-4"><p className="text-gray-700">{item.company}</p></td>
                    <td className="px-5 py-4"><ReasonBadge reason={item.reason} /></td>
                    <td className="px-5 py-4"><StatusBadge status={item.status} /></td>
                    <td className="px-5 py-4">
                      {item.notes ? (
                        <div className="flex items-start gap-1.5 max-w-[160px]">
                          <MessageSquare size={12} className="text-gray-400 mt-0.5 flex-shrink-0" />
                          <p className="text-xs text-gray-500 truncate" title={item.notes}>{item.notes}</p>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>
                    {isSupervisor && (
                      <td className="px-5 py-4">
                        {item.status === "PENDING" ? (
                          <div className="flex items-center gap-2">
                            <button onClick={() => handleApprove(item.id)} disabled={updating} className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                              {updating ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />} Approve
                            </button>
                            <button onClick={() => openRejectModal(item)} disabled={updating} className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                              Reject
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs text-gray-400">
                            <CheckCircle2 size={13} className="text-green-500" />
                            {item.reviewedAt ? `Reviewed ${item.reviewedAt}` : "Reviewed"}
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr><td colSpan={isSupervisor ? 7 : 6} className="px-5 py-8 text-center text-gray-500">No flagged applications found</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>Rows per page:</span>
            <select className="border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none" value={pagination.limit} onChange={e => handleLimitChange(Number(e.target.value))} disabled={loading}>
              <option value={10}>10</option><option value={20}>20</option><option value={50}>50</option>
            </select>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">
              Showing {Math.min(((pagination.page - 1) * pagination.limit) + 1, pagination.total)} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
            </span>
            <div className="flex gap-1">
              <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-50" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1 || loading}>‹</button>
              <button className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-600 text-white text-sm font-medium">{pagination.page}</button>
              <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-50" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === pagination.totalPages || loading}>›</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FlaggedApplications