// src/pages/Dashboard.jsx
import { useEffect } from "react"
import { useDashboard } from "../hooks/useDashboard"
import { useDateRange } from "../context/DateRangeContext"
import StatCard from "../components/shared/StatCard"
import TrendLineChart from "../components/charts/TrendLineChart"
import DonutChart from "../components/charts/DonutChart"
import StatusBadge from "../components/shared/StatusBadge"
import {
  CheckCircle2,
  LayoutList,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from "lucide-react"

const Dashboard = () => {
  const { dateRange, selectedClient } = useDateRange()
  const {
    dashboardStats,
    trendData,
    dailyPerformance,
    loading,
    error,
    fetchDashboardData
  } = useDashboard()

  useEffect(() => {
    const params = {
      startDate: dateRange.startDate.toISOString(),
      endDate: dateRange.endDate.toISOString(),
      clientName: selectedClient?.name || null,
    }
    fetchDashboardData(params)
  }, [dateRange, selectedClient, fetchDashboardData])

  if (loading && !dashboardStats) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading dashboard data...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 m-4">
        <div className="flex items-center">
          <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
          <p className="text-red-600">Error loading dashboard: {error}</p>
        </div>
        <button
          onClick={() => {
            const params = {
              startDate: dateRange.startDate.toISOString(),
              endDate: dateRange.endDate.toISOString(),
              clientName: selectedClient?.name || null,
            }
            fetchDashboardData(params)
          }}
          className="mt-2 text-sm text-red-600 hover:underline"
        >
          Try Again
        </button>
      </div>
    )
  }

  if (!dashboardStats) return null

  const { complianceStatus, detectionAccuracy, duplicateRate } = dashboardStats

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-800">Dashboard Overview</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {dateRange.label}{selectedClient ? ` — ${selectedClient.name}` : ""}
        </p>
      </div>

      {/* Stat Cards Row */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="Applicants Today"
          value={dashboardStats.applicantsToday || 0}
          iconBg="bg-blue-100"
          icon={<CheckCircle2 size={20} className="text-blue-600" />}
        />
        <StatCard
          title="Total This Month"
          value={dashboardStats.totalThisMonth || 0}
          iconBg="bg-green-100"
          icon={<LayoutList size={20} className="text-green-600" />}
        />
        <StatCard
          title="Valid Applications"
          value={dashboardStats.validApplications || 0}
          iconBg="bg-green-100"
          icon={<ShieldCheck size={20} className="text-green-600" />}
        />
        <StatCard
          title="Flagged Applications"
          value={dashboardStats.flaggedApplications || 0}
          iconBg="bg-red-100"
          icon={<AlertCircle size={20} className="text-red-500" />}
        />
      </div>

      {/* Chart + Right Panel */}
      <div className="grid grid-cols-3 gap-4">

        {/* Trend Chart */}
        <div className="col-span-2">
          <TrendLineChart data={trendData} />
        </div>

        {/* Right Panel */}
        <div className="space-y-4">

          {/* Compliance Status */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              Compliance Status
            </h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-gray-800">
                  {complianceStatus.current}
                  <span className="text-sm text-gray-400 font-normal">
                    /{complianceStatus.target}
                  </span>
                </p>
              </div>
              <span className="text-sm font-semibold text-gray-600">
                {complianceStatus.percentage}%
              </span>
            </div>
            <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full"
                style={{ width: `${complianceStatus.percentage}%` }}
              />
            </div>
          </div>

          {/* Detection Accuracy */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              Detection Accuracy
            </h3>
            <div className="flex items-center gap-4">
              <DonutChart
                percentage={detectionAccuracy.percentage}
                color="#22c55e"
              />
              <div>
                <p className="text-2xl font-bold text-gray-800">
                  {detectionAccuracy.percentage}%
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {detectionAccuracy.valid}/{detectionAccuracy.total}
                </p>
                <p className="text-xs text-gray-400">Valid Applications</p>
              </div>
            </div>
          </div>

          {/* Duplicate Rate */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              Duplicate Rate
            </h3>
            <div className="flex items-center gap-4">
              <DonutChart
                percentage={duplicateRate.percentage}
                color="#f97316"
              />
              <div>
                <p className="text-2xl font-bold text-gray-800">
                  {duplicateRate.percentage}%
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {duplicateRate.duplicates}/{duplicateRate.total}
                </p>
                <p className="text-xs text-gray-400">Duplicate Applications</p>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Daily Performance Table */}
      <div className="bg-white rounded-xl border border-gray-200">

        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-800">Daily Performance</h2>
          <button className="text-sm text-blue-600 hover:underline">View All</button>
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
              {dailyPerformance && dailyPerformance.length > 0 ? (
                dailyPerformance.map((row, index) => (
                  <tr key={index} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5 text-gray-600">{row.date}</td>
                    <td className="px-5 py-3.5 text-gray-800 font-medium">{row.total}</td>
                    <td className="px-5 py-3.5 text-gray-600">{row.valid}</td>
                    <td className="px-5 py-3.5 text-gray-600">{row.flagged}</td>
                    <td className="px-5 py-3.5 text-gray-600">{row.expected}</td>
                    <td className="px-5 py-3.5 text-gray-600">{row.compliance}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-5 py-8 text-center text-gray-500">
                    No data available for the selected period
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
            <select className="border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none">
              <option>10</option>
              <option>20</option>
              <option>50</option>
            </select>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">
              Showing 1 to {dailyPerformance?.length || 0} of {dailyPerformance?.length || 0} applications
            </span>
            <div className="flex gap-1">
              <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50">‹</button>
              <button className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-600 text-white text-sm font-medium">1</button>
              <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50">›</button>
            </div>
          </div>
        </div>

      </div>

    </div>
  )
}

export default Dashboard