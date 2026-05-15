// src/pages/Reports.jsx
import { useState, useEffect } from "react"
import { useDateRange } from "../context/DateRangeContext"
import axiosInstance from "../api/axiosInstance"
import {
  FileText, Download, Loader2, AlertTriangle,
  CheckCircle2, Flag, Copy, Calendar, RefreshCw
} from "lucide-react"

const Reports = () => {
  const { dateRange, selectedClient } = useDateRange()
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [reportData, setReportData] = useState(null)

  useEffect(() => {
    fetchReportData()
  }, [dateRange, selectedClient])

  const fetchReportData = async () => {
    try {
      setLoading(true)
      setError(null)
      const params = {
        startDate: dateRange.startDate.toISOString(),
        endDate: dateRange.endDate.toISOString(),
        ...(selectedClient && { clientId: selectedClient.id }),
      }
      const [statsRes, metricsRes, flaggedRes, clientsRes] = await Promise.all([
        axiosInstance.get("/analytics/stats", { params }),
        axiosInstance.get("/analytics/metrics", { params }),
        axiosInstance.get("/flagged/stats", { params }),
        axiosInstance.get("/clients/stats", { params }),
      ])
      setReportData({
        stats: statsRes.data,
        metrics: metricsRes.data?.data || [],
        flagged: flaggedRes.data,
        clients: clientsRes.data,
      })
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load report data")
    } finally {
      setLoading(false)
    }
  }

  const handleCSVExport = () => {
    if (!reportData?.metrics?.length) return
    setGenerating(true)
    try {
      const headers = ["Date", "Total Submitted", "Valid", "Flagged", "Expected", "Status"]
      const rows = reportData.metrics.map((r) =>
        [r.date, r.total, r.valid, r.flagged, r.expected, r.status].join(",")
      )
      const csv = [headers.join(","), ...rows].join("\n")
      const blob = new Blob([csv], { type: "text/csv" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `report_${dateRange.label.replace(/ /g, "_")}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setGenerating(false)
    }
  }

  const handlePDFExport = () => {
    if (!reportData) return
    setGenerating(true)
    try {
      const content = `
JOB APPLICATION VERIFICATION REPORT
=====================================
Period  : ${dateRange.label}
Client  : ${selectedClient?.name || "All Clients"}
Generated: ${new Date().toLocaleDateString()}

SUMMARY
-------
Total Submitted   : ${reportData.stats?.totalApplications?.count ?? 0}
Valid Applications: ${reportData.stats?.detectionAccuracy?.valid ?? 0}
Flagged           : ${reportData.flagged?.totalFlagged ?? 0}
Duplicates        : ${reportData.flagged?.duplicateApplications ?? 0}
Pending Review    : ${reportData.flagged?.pendingReview ?? 0}
Detection Accuracy: ${reportData.stats?.detectionAccuracy?.percentage ?? 0}%
Duplicate Rate    : ${reportData.stats?.duplicateRate?.percentage ?? 0}%
Compliance        : ${reportData.stats?.compliance?.percentage ?? 0}%

DAILY METRICS
-------------
${(reportData.metrics || []).map(r =>
  `${r.date} | Total: ${r.total} | Valid: ${r.valid} | Flagged: ${r.flagged} | Status: ${r.status}`
).join("\n")}
      `.trim()

      const blob = new Blob([content], { type: "text/plain" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `report_${dateRange.label.replace(/ /g, "_")}.txt`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading report data...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center">
          <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
          <p className="text-red-600">{error}</p>
        </div>
        <button onClick={fetchReportData} className="mt-2 text-sm text-red-600 hover:underline">
          Try Again
        </button>
      </div>
    )
  }

  const stats = reportData?.stats || {}
  const flagged = reportData?.flagged || {}
  const metrics = reportData?.metrics || []

  const summaryCards = [
    { label: "Total Submitted", value: stats.totalApplications?.count ?? 0, icon: <FileText size={20} className="text-blue-600" />, bg: "bg-blue-100" },
    { label: "Valid Applications", value: stats.detectionAccuracy?.valid ?? 0, icon: <CheckCircle2 size={20} className="text-green-600" />, bg: "bg-green-100" },
    { label: "Flagged Applications", value: flagged.totalFlagged ?? 0, icon: <Flag size={20} className="text-red-500" />, bg: "bg-red-100" },
    { label: "Duplicate Screenshots", value: flagged.duplicateApplications ?? 0, icon: <Copy size={20} className="text-orange-500" />, bg: "bg-orange-100" },
  ]

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <FileText size={20} className="text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">Reports</h1>
            <p className="text-sm text-gray-500">{dateRange.label}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchReportData}
            disabled={loading}
            className="flex items-center gap-2 text-sm text-gray-600 border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <button
            onClick={handleCSVExport}
            disabled={generating || !metrics.length}
            className="flex items-center gap-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg px-4 py-1.5 transition-colors disabled:opacity-50"
          >
            <Download size={14} />
            Export CSV
          </button>
          <button
            onClick={handlePDFExport}
            disabled={generating || !reportData}
            className="flex items-center gap-2 text-sm text-blue-600 border border-blue-200 hover:bg-blue-50 rounded-lg px-4 py-1.5 transition-colors disabled:opacity-50"
          >
            <Download size={14} />
            Export PDF
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        {summaryCards.map((card, i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${card.bg}`}>
              {card.icon}
            </div>
            <div>
              <p className="text-sm text-gray-500">{card.label}</p>
              <p className="text-2xl font-bold text-gray-800">{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Detection Accuracy</h3>
          <p className="text-3xl font-bold text-green-600">{stats.detectionAccuracy?.percentage ?? 0}%</p>
          <p className="text-xs text-gray-400 mt-1">{stats.detectionAccuracy?.valid ?? 0} of {stats.detectionAccuracy?.total ?? 0} valid</p>
          <div className="mt-3 h-2 bg-gray-100 rounded-full">
            <div className="h-full bg-green-500 rounded-full" style={{ width: `${stats.detectionAccuracy?.percentage ?? 0}%` }} />
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Duplicate Rate</h3>
          <p className="text-3xl font-bold text-orange-500">{stats.duplicateRate?.percentage ?? 0}%</p>
          <p className="text-xs text-gray-400 mt-1">{stats.duplicateRate?.duplicates ?? 0} of {stats.duplicateRate?.total ?? 0} total</p>
          <div className="mt-3 h-2 bg-gray-100 rounded-full">
            <div className="h-full bg-orange-500 rounded-full" style={{ width: `${stats.duplicateRate?.percentage ?? 0}%` }} />
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Compliance Rate</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.compliance?.percentage ?? 0}%</p>
          <p className="text-xs text-gray-400 mt-1">{stats.compliance?.daysOnTrack ?? 0} days on track · {stats.compliance?.behind ?? 0} behind</p>
          <div className="mt-3 h-2 bg-gray-100 rounded-full">
            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${stats.compliance?.percentage ?? 0}%` }} />
          </div>
        </div>
      </div>

      {/* Daily Metrics Table */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-800">Daily Metrics Report</h2>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Calendar size={14} />
            {dateRange.label}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Total</th>
                <th className="px-5 py-3 font-medium">Valid</th>
                <th className="px-5 py-3 font-medium">Flagged</th>
                <th className="px-5 py-3 font-medium">Expected</th>
                <th className="px-5 py-3 font-medium">Compliance</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {metrics.length > 0 ? (
                metrics.map((row, i) => (
                  <tr key={i} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5 text-gray-600">{row.date}</td>
                    <td className="px-5 py-3.5 font-medium text-gray-800">{row.total}</td>
                    <td className="px-5 py-3.5 text-gray-600">{row.valid}</td>
                    <td className="px-5 py-3.5 text-gray-600">{row.flagged}</td>
                    <td className="px-5 py-3.5 text-gray-600">{row.expected}</td>
                    <td className="px-5 py-3.5 text-gray-600">{row.compliance}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        row.status === "ON TRACK" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"
                      }`}>
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-5 py-8 text-center text-gray-400">
                    No data available for the selected period
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pending review callout */}
        {(flagged.pendingReview ?? 0) > 0 && (
          <div className="mx-5 my-4 flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
            <Flag size={16} className="text-amber-600 flex-shrink-0" />
            <p className="text-sm text-amber-700">
              <span className="font-semibold">{flagged.pendingReview}</span> flagged application{flagged.pendingReview > 1 ? "s" : ""} are still pending supervisor review.
            </p>
          </div>
        )}
      </div>

    </div>
  )
}

export default Reports
