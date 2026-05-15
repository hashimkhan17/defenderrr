// src/pages/AuditLog.jsx
import { useState, useEffect } from "react"
import axiosInstance from "../api/axiosInstance"
import { useDateRange } from "../context/DateRangeContext"
import {
  ClipboardList, CheckCircle2, XCircle,
  Loader2, AlertTriangle, Search, Download, MessageSquare
} from "lucide-react"

const DecisionBadge = ({ decision }) => {
  const styles = {
    "Approved": "bg-green-100 text-green-700",
    "APPROVED": "bg-green-100 text-green-700",
    "Rejected": "bg-red-100 text-red-600",
    "REJECTED": "bg-red-100 text-red-600",
  }
  const icons = {
    "Approved": <CheckCircle2 size={11} />,
    "APPROVED": <CheckCircle2 size={11} />,
    "Rejected": <XCircle size={11} />,
    "REJECTED": <XCircle size={11} />,
  }
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${styles[decision] || "bg-gray-100 text-gray-600"}`}>
      {icons[decision]}
      {decision}
    </span>
  )
}

const AuditLog = () => {
  const { dateRange } = useDateRange()
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState("")
  const [searchTimeout, setSearchTimeout] = useState(null)
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 })
  const [filterDecision, setFilterDecision] = useState("All")

  useEffect(() => {
    fetchAuditLogs()
  }, [dateRange, pagination.page, pagination.limit])

  const fetchAuditLogs = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await axiosInstance.get("/flagged/audit", {
        params: {
          startDate: dateRange.startDate.toISOString(),
          endDate: dateRange.endDate.toISOString(),
          page: pagination.page,
          limit: pagination.limit,
        }
      })
      setLogs(res.data?.data || [])
      setPagination(prev => ({
        ...prev,
        total: res.data?.total || 0,
        totalPages: res.data?.totalPages || 0
      }))
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load audit logs")
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (value) => {
    setSearch(value)
    if (searchTimeout) clearTimeout(searchTimeout)
    setSearchTimeout(setTimeout(() => { }, 500))
  }

  const handleExport = () => {
    const headers = ["ID", "Job Title", "Company", "Client", "Decision", "Notes", "Performed By", "Date"]
    const rows = filteredLogs.map(log => [
      log.applicationId,
      log.jobTitle,
      log.company,
      log.clientName,
      log.decision,
      log.notes || "",
      log.performedBy,
      log.performedAt
    ])
    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `audit-log-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Filter logs by search and decision
  const filteredLogs = logs.filter(log => {
    const matchesSearch = !search.trim() ||
      log.jobTitle?.toLowerCase().includes(search.toLowerCase()) ||
      log.company?.toLowerCase().includes(search.toLowerCase()) ||
      log.clientName?.toLowerCase().includes(search.toLowerCase()) ||
      log.performedBy?.toLowerCase().includes(search.toLowerCase())

    const matchesDecision = filterDecision === "All" ||
      log.decision?.toLowerCase() === filterDecision.toLowerCase()

    return matchesSearch && matchesDecision
  })

  // Summary stats
  const totalApproved = logs.filter(l => l.decision === "Approved" || l.decision === "APPROVED").length
  const totalRejected = logs.filter(l => l.decision === "Rejected" || l.decision === "REJECTED").length

  if (loading && logs.length === 0) return (
    <div className="flex items-center justify-center h-96">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      <span className="ml-2 text-gray-600">Loading audit logs...</span>
    </div>
  )

  if (error) return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-center">
        <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
        <p className="text-red-600">Error: {error}</p>
      </div>
      <button onClick={fetchAuditLogs} className="mt-2 text-sm text-red-600 hover:underline">Try Again</button>
    </div>
  )

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
            <ClipboardList size={20} className="text-purple-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">Audit Log</h1>
            <p className="text-sm text-gray-500">Track all supervisor review actions</p>
          </div>
        </div>
        <button
          onClick={handleExport}
          disabled={filteredLogs.length === 0}
          className="flex items-center gap-2 text-sm text-gray-600 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors disabled:opacity-40"
        >
          <Download size={14} />
          Export CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
            <ClipboardList size={22} className="text-purple-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Actions</p>
            <p className="text-2xl font-bold text-gray-800">{pagination.total}</p>
            <p className="text-xs text-gray-400 mt-0.5">{dateRange.label}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
          <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
            <CheckCircle2 size={22} className="text-green-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Approved</p>
            <p className="text-2xl font-bold text-gray-800">{totalApproved}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {pagination.total ? Math.round((totalApproved / logs.length) * 100) : 0}% of reviewed
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
          <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
            <XCircle size={22} className="text-red-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Rejected</p>
            <p className="text-2xl font-bold text-gray-800">{totalRejected}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {pagination.total ? Math.round((totalRejected / logs.length) * 100) : 0}% of reviewed
            </p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200">

        {/* Filters */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-800">Action History</h2>
          <div className="flex items-center gap-2">
            <select
              value={filterDecision}
              onChange={e => setFilterDecision(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600"
            >
              <option value="All">All Decisions</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Search */}
        <div className="px-5 py-3 border-b border-gray-100">
          <div className="relative w-72">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by job title, company, client..."
              value={search}
              onChange={e => handleSearch(e.target.value)}
              className="w-full text-sm border border-gray-200 rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Table content */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                <th className="px-5 py-3 font-medium">#</th>
                <th className="px-5 py-3 font-medium">Job Title</th>
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Client</th>
                <th className="px-5 py-3 font-medium">Decision</th>
                <th className="px-5 py-3 font-medium">Notes</th>
                <th className="px-5 py-3 font-medium">Reviewed By</th>
                <th className="px-5 py-3 font-medium">Date & Time</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="px-5 py-8 text-center"><Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto" /></td></tr>
              ) : filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5 text-xs text-gray-400">#{log.applicationId}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-gray-800 text-sm">{log.jobTitle || "—"}</p>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">{log.company || "—"}</td>
                    <td className="px-5 py-3.5">
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                        {log.clientName || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <DecisionBadge decision={log.decision} />
                    </td>
                    <td className="px-5 py-3.5">
                      {log.notes ? (
                        <div className="flex items-start gap-1.5 max-w-[200px]">
                          <MessageSquare size={11} className="text-gray-400 mt-0.5 flex-shrink-0" />
                          <p className="text-xs text-gray-500 truncate" title={log.notes}>{log.notes}</p>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center text-xs font-semibold text-gray-600">
                          {log.performedBy?.charAt(0)?.toUpperCase() ?? "S"}
                        </div>
                        <span className="text-xs text-gray-600">{log.performedBy || "Supervisor"}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-500">{log.performedAt}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="px-5 py-10 text-center">
                    <ClipboardList size={32} className="mx-auto text-gray-300 mb-2" />
                    <p className="text-sm text-gray-400">No audit logs found for this period</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>Rows per page:</span>
            <select
              className="border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none"
              value={pagination.limit}
              onChange={e => setPagination(prev => ({ ...prev, limit: Number(e.target.value), page: 1 }))}
            >
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">
              Showing {filteredLogs.length} of {pagination.total} actions
            </span>
            <div className="flex gap-1">
              <button
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-50"
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                disabled={pagination.page === 1 || loading}
              >‹</button>
              <button className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-600 text-white text-sm font-medium">
                {pagination.page}
              </button>
              <button
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-50"
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                disabled={pagination.page === pagination.totalPages || loading}
              >›</button>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}

export default AuditLog