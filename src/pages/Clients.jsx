// src/pages/Clients.jsx
import { useState } from "react"
import { useClients } from "../hooks/useClients"
import { useDateRange } from "../context/DateRangeContext"
import {
  FolderOpen,
  Target,
  TrendingUp,
  ShieldCheck,
  Loader2,
  Search,
  Download,
} from "lucide-react"
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts"

const StatusBadge = ({ status }) => (
  <span
    className={`text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 w-fit ${
      status === "ON TRACK"
        ? "bg-green-100 text-green-700"
        : "bg-red-100 text-red-600"
    }`}
  >
    <span
      className={`w-1.5 h-1.5 rounded-full ${
        status === "ON TRACK" ? "bg-green-500" : "bg-red-500"
      }`}
    />
    {status === "ON TRACK" ? "ON TRACK" : "BEHIND TARGET"}
  </span>
)

const StatCard = ({ title, value, subtitle, icon, iconBg, loading, subtitleColor = "text-gray-400" }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm text-gray-500">{title}</p>
      {loading ? (
        <div className="h-8 w-24 bg-gray-200 rounded animate-pulse mt-1" />
      ) : (
        <p className="text-2xl font-bold text-gray-800">{value}</p>
      )}
      {subtitle && !loading && (
        <p className={`text-xs mt-0.5 ${subtitleColor}`}>{subtitle}</p>
      )}
    </div>
  </div>
)

const ProgressBar = ({ progress, status }) => (
  <div className="flex items-center gap-3">
    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full ${
          status === "ON TRACK" ? "bg-green-500" : "bg-red-500"
        }`}
        style={{ width: `${Math.min(progress, 100)}%` }}
      />
    </div>
    <span
      className={`text-sm font-semibold w-10 text-right ${
        status === "ON TRACK" ? "text-green-600" : "text-red-500"
      }`}
    >
      {progress}%
    </span>
  </div>
)

const Clients = () => {
  const { dateRange } = useDateRange()
  const {
    clientsStats,
    clientsData,
    loading,
    error,
    pagination,
    handlePageChange,
    handleLimitChange,
    searchClients
  } = useClients()

  const [searchTerm, setSearchTerm] = useState("")
  const [searchTimeout, setSearchTimeout] = useState(null)

  const handleSearch = (value) => {
    setSearchTerm(value)
    if (searchTimeout) clearTimeout(searchTimeout)
    setSearchTimeout(setTimeout(() => {
      searchClients(value)
    }, 500))
  }

  const handleExport = () => {
    const headers = ["Client Name", "Total Applied", "Target", "Progress %", "Status"]
    const rows = clientsData.map(c => [
      c.name,
      c.totalApplied || 0,
      c.target || 300,
      `${c.progress || 0}%`,
      c.status
    ])
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `clients-performance-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading && !clientsStats) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading clients data...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 m-4">
        <div className="flex items-center">
          <ShieldCheck className="w-5 h-5 text-red-600 mr-2" />
          <p className="text-red-600">Error loading clients: {error}</p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="mt-2 text-sm text-red-600 hover:underline"
        >
          Try Again
        </button>
      </div>
    )
  }

  const stats = clientsStats || {
    totalApplications: 0,
    targetPerClient: 300,
    applicationRate: 0,
    complianceStatus: { onTrack: 0, behindTarget: 0 }
  }

  const donutData = [
    { value: stats.complianceStatus?.onTrack || 0 },
    { value: stats.complianceStatus?.behindTarget || 0 },
  ]

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-800">Clients</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Monitor client progress and performance for {dateRange.label}
        </p>
      </div>

      {/* Top Row — Stat Cards + Compliance Overview */}
      <div className="grid grid-cols-5 gap-4">

        <div className="col-span-4 grid grid-cols-4 gap-4">
          <StatCard
            title="Total Applications"
            value={stats.totalApplications?.toLocaleString() || 0}
            subtitle="↑ 12% vs last month"
            iconBg="bg-blue-100"
            icon={<FolderOpen size={22} className="text-blue-600" />}
            loading={loading}
          />
          <StatCard
            title="Target per Client"
            value={stats.targetPerClient || 300}
            subtitle="Fixed daily quota"
            iconBg="bg-green-100"
            icon={<Target size={22} className="text-green-600" />}
            loading={loading}
          />
          <StatCard
            title="Application Rate"
            value={`${stats.applicationRate || 0}%`}
            subtitle="↑ 8% vs last month"
            iconBg="bg-purple-100"
            icon={<TrendingUp size={22} className="text-purple-600" />}
            loading={loading}
          />
          <StatCard
            title="Compliance Status"
            value={
              <span>
                {stats.complianceStatus?.onTrack || 0}{" "}
                <span className="text-sm font-medium text-green-600">ON TRACK</span>
              </span>
            }
            subtitle={`${stats.complianceStatus?.behindTarget || 0} BEHIND TARGET`}
            iconBg="bg-red-100"
            icon={<ShieldCheck size={22} className="text-red-500" />}
            loading={loading}
          />
        </div>

        {/* Compliance Donut */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-800 mb-3">Compliance Overview</h3>
          <div className="flex flex-col items-center">
            <div className="relative w-24 h-24">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius="60%"
                    outerRadius="80%"
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    <Cell fill="#22c55e" />
                    <Cell fill="#ef4444" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {loading ? (
                  <Loader2 size={16} className="animate-spin text-gray-400" />
                ) : (
                  <>
                    <span className="text-lg font-bold text-gray-800">{stats.complianceStatus?.onTrack || 0}</span>
                    <span className="text-[7px] font-bold text-gray-400">ON TRACK</span>
                  </>
                )}
              </div>
            </div>
            <div className="mt-3 space-y-1.5 w-full">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-gray-500">On Track</span>
                </div>
                <span className="font-semibold text-gray-700">{stats.complianceStatus?.onTrack || 0}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-gray-500">Behind Target</span>
                </div>
                <span className="font-semibold text-gray-700">{stats.complianceStatus?.behindTarget || 0}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Clients Performance Table */}
      <div className="bg-white rounded-xl border border-gray-200">

        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-800">Clients Performance</h2>
          <button
            onClick={handleExport}
            disabled={clientsData.length === 0}
            className="flex items-center gap-2 text-sm text-gray-600 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download size={14} />
            Export
          </button>
        </div>

        <div className="px-5 py-3 border-b border-gray-100">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search client name..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full text-sm border border-gray-200 rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                <th className="px-5 py-3 font-medium">Client Name</th>
                <th className="px-5 py-3 font-medium">Total Applied</th>
                <th className="px-5 py-3 font-medium">Target (300)</th>
                <th className="px-5 py-3 font-medium w-64">Progress %</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && clientsData.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto" />
                    <p className="text-sm text-gray-500 mt-2">Loading clients...</p>
                  </td>
                </tr>
              ) : clientsData.length > 0 ? (
                clientsData.map((client) => (
                  <tr key={client.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center">
                          <FolderOpen size={14} className="text-blue-500" />
                        </div>
                        <span className="font-medium text-gray-800">{client.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-600 font-medium">{client.totalApplied || 0}</td>
                    <td className="px-5 py-4 text-gray-600">{client.target || 300}</td>
                    <td className="px-5 py-4 w-64">
                      <ProgressBar progress={client.progress || 0} status={client.status} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={client.status} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="px-5 py-8 text-center text-gray-500">
                    No clients found for this period
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination.total > 0 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <span>Rows per page:</span>
              <select
                className="border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none"
                value={pagination.limit}
                onChange={(e) => handleLimitChange(Number(e.target.value))}
                disabled={loading}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">
                Showing {((pagination.page - 1) * pagination.limit) + 1} to{" "}
                {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
                {pagination.total} clients
              </span>
              <div className="flex gap-1">
                <button
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1 || loading}
                >‹</button>
                <button className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-600 text-white text-sm font-medium">
                  {pagination.page}
                </button>
                <button
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages || loading}
                >›</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default Clients