// frontend/src/pages/Analytics.jsx
import { useAnalytics } from "../hooks/useAnalytics"
import { useDateRange } from "../context/DateRangeContext"
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ReferenceLine, ResponsiveContainer, Cell,
  PieChart, Pie
} from "recharts"
import { Loader2, AlertTriangle, Download } from "lucide-react"

// Donut Stat Card
const DonutStatCard = ({ title, percentage, subtitle, color, loading }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
    <div className="relative w-20 h-20 shrink-0">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={[{ value: percentage || 0 }, { value: 100 - (percentage || 0) }]}
            cx="50%"
            cy="50%"
            innerRadius="60%"
            outerRadius="80%"
            startAngle={90}
            endAngle={-270}
            dataKey="value"
            strokeWidth={0}
          >
            <Cell fill={color} />
            <Cell fill="#f3f4f6" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex items-center justify-center">
        {loading ? (
          <Loader2 size={16} className="animate-spin text-gray-400" />
        ) : (
          <span className="text-lg font-bold text-gray-800">{percentage || 0}%</span>
        )}
      </div>
    </div>
    <div>
      <p className="text-sm text-gray-500">{title}</p>
      {loading ? (
        <div className="h-8 w-24 bg-gray-200 rounded animate-pulse mt-1" />
      ) : (
        <p className="text-2xl font-bold text-gray-800">{percentage || 0}%</p>
      )}
      {subtitle && !loading && (
        <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>
      )}
    </div>
  </div>
)

const Analytics = () => {
  const { dateRange } = useDateRange()
  const { 
    analyticsStats, 
    analyticsMetrics, 
    expectedVsActual, 
    loading, 
    error,
    refreshData 
  } = useAnalytics()

  // Prepare trend data with total, valid, flagged from metrics
  const trendData = analyticsMetrics.map(metric => ({
    date: metric.date,
    total: metric.total,
    valid: metric.valid,
    flagged: metric.flagged
  }))

  const handleGenerateCSV = () => {
    const headers = ["Date", "Total", "Valid", "Flagged", "Expected", "Status"]
    const rows = analyticsMetrics.map((r) =>
      [r.date, r.total, r.valid, r.flagged, r.expected, r.status].join(",")
    )
    const csv = [headers.join(","), ...rows].join("\n")
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `analytics_${dateRange.label.replace(/ /g, "_")}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading && !analyticsStats) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading analytics data...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 m-4 text-center">
        <AlertTriangle className="w-12 h-12 text-red-600 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-red-800 mb-2">Unable to Load Analytics</h3>
        <p className="text-red-600 mb-4">{error}</p>
        <button 
          onClick={refreshData}
          className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
        >
          Try Again
        </button>
      </div>
    )
  }

  const stats = analyticsStats || {
    detectionAccuracy: { percentage: 0, valid: 0, total: 0 },
    duplicateRate: { percentage: 0, duplicates: 0, total: 0 },
    totalApplications: { count: 0, change: 0 },
    compliance: { percentage: 0, daysOnTrack: 0, behind: 0 }
  }

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-800">Analytics</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Daily Metrics & Trends for {dateRange.label}
        </p>
      </div>

      {/* Stat Cards Row */}
      <div className="grid grid-cols-4 gap-4">

        {/* Detection Accuracy - Donut */}
        <DonutStatCard
          title="Detection Accuracy"
          percentage={stats.detectionAccuracy.percentage}
          subtitle={`${stats.detectionAccuracy.valid} / ${stats.detectionAccuracy.total} Valid Applications`}
          color="#22c55e"
          loading={loading}
        />

        {/* Duplicate Rate - Donut */}
        <DonutStatCard
          title="Duplicate Rate"
          percentage={stats.duplicateRate.percentage}
          subtitle={`${stats.duplicateRate.duplicates} Duplicate Applications`}
          color="#ef4444"
          loading={loading}
        />

        {/* Total Applications - Regular Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
          <div className="w-20 h-20 shrink-0 flex items-center justify-center">
            {loading ? (
              <Loader2 size={24} className="animate-spin text-gray-400" />
            ) : (
              <span className="text-4xl font-bold text-gray-800">
                {stats.totalApplications.count}
              </span>
            )}
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Applications</p>
            {loading ? (
              <div className="h-8 w-24 bg-gray-200 rounded animate-pulse mt-1" />
            ) : (
              <p className="text-2xl font-bold text-gray-800">
                {stats.totalApplications.count}
              </p>
            )}
            {!loading && (
              <p className={`text-xs mt-0.5 ${stats.totalApplications.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {stats.totalApplications.change >= 0 ? '+' : ''}{stats.totalApplications.change}% vs last month
              </p>
            )}
          </div>
        </div>

        {/* Compliance - Donut with extra info */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[{ value: stats.compliance.percentage || 0 }, { value: 100 - (stats.compliance.percentage || 0) }]}
                    cx="50%"
                    cy="50%"
                    innerRadius="60%"
                    outerRadius="80%"
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    <Cell fill="#3b82f6" />
                    <Cell fill="#f3f4f6" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center">
                {loading ? (
                  <Loader2 size={16} className="animate-spin text-gray-400" />
                ) : (
                  <span className="text-lg font-bold text-gray-800">{stats.compliance.percentage || 0}%</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-500">Compliance</p>
              {loading ? (
                <div className="h-8 w-24 bg-gray-200 rounded animate-pulse mt-1" />
              ) : (
                <div>
                  <p className="text-2xl font-bold text-gray-800">{stats.compliance.percentage || 0}%</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-semibold text-gray-800">
                      {stats.compliance.daysOnTrack} days
                    </span>
                    <span className="text-xs font-semibold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                      {stats.compliance.behind} BEHIND
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Daily Application Trends - Line Chart with 3 lines */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-base font-semibold text-gray-800 mb-4">
          Daily Application Trends
        </h2>
        {loading ? (
          <div className="h-64 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trendData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 11, fill: "#9ca3af" }} 
                axisLine={false} 
                tickLine={false}
                interval={Math.floor(trendData.length / 10)}
              />
              <YAxis 
                tick={{ fontSize: 11, fill: "#9ca3af" }} 
                axisLine={false} 
                tickLine={false}
              />
              <Tooltip 
                contentStyle={{ 
                  borderRadius: "8px", 
                  border: "1px solid #e5e7eb", 
                  fontSize: "12px",
                  backgroundColor: "white"
                }} 
              />
              <Legend 
                iconType="circle" 
                iconSize={8} 
                wrapperStyle={{ fontSize: "12px", paddingTop: "16px" }} 
              />
              {/* Three lines: Total, Valid, Flagged */}
              <Line 
                type="monotone" 
                dataKey="total" 
                stroke="#3b82f6" 
                strokeWidth={2} 
                dot={{ r: 3, fill: "#3b82f6" }} 
                name="Total Applications"
                activeDot={{ r: 6 }}
              />
              <Line 
                type="monotone" 
                dataKey="valid" 
                stroke="#22c55e" 
                strokeWidth={2} 
                dot={{ r: 3, fill: "#22c55e" }} 
                name="Valid Applications"
              />
              <Line 
                type="monotone" 
                dataKey="flagged" 
                stroke="#ef4444" 
                strokeWidth={2} 
                dot={{ r: 3, fill: "#ef4444" }} 
                name="Flagged Applications"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Bottom Row - Expected vs Actual Bar Chart + Daily Metrics Table */}
      <div className="grid grid-cols-2 gap-4">

        {/* Expected vs Actual Bar Chart */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-800">Expected vs Actual</h2>
            <div className="flex items-center gap-1.5 text-xs text-blue-500">
              <span className="w-3 h-1 bg-blue-400 inline-block rounded" />
              Daily Target: 10 applications
            </div>
          </div>
          {loading ? (
            <div className="h-56 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart 
                data={expectedVsActual} 
                margin={{ top: 5, right: 30, left: 0, bottom: 5 }}
                barCategoryGap="20%"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 10, fill: "#9ca3af" }} 
                  axisLine={false} 
                  tickLine={false}
                  interval={Math.floor(expectedVsActual.length / 8)}
                />
                <YAxis 
                  tick={{ fontSize: 11, fill: "#9ca3af" }} 
                  axisLine={false} 
                  tickLine={false} 
                  domain={[0, 'auto']}
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: "8px", 
                    border: "1px solid #e5e7eb", 
                    fontSize: "12px" 
                  }} 
                />
                <ReferenceLine y={10} stroke="#3b82f6" strokeWidth={1.5} strokeDasharray="3 3" />
                <Bar dataKey="expected" fill="#bfdbfe" radius={[4, 4, 0, 0]} name="Expected" barSize={35} />
                <Bar dataKey="actual" fill="#22c55e" radius={[4, 4, 0, 0]} name="Actual" barSize={35} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Daily Metrics Table */}
        <div className="bg-white rounded-xl border border-gray-200 flex flex-col">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-800">Daily Metrics</h2>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Total</th>
                  <th className="px-5 py-3 font-medium">Valid</th>
                  <th className="px-5 py-3 font-medium">Flagged</th>
                  <th className="px-5 py-3 font-medium">Expected</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                 </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-5 py-8 text-center">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto" />
                    </td>
                  </tr>
                ) : analyticsMetrics.length > 0 ? (
                  analyticsMetrics.map((row, index) => (
                    <tr key={index} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3.5 text-gray-600">{row.date}</td>
                      <td className="px-5 py-3.5 text-gray-800 font-medium">{row.total}</td>
                      <td className="px-5 py-3.5 text-gray-600">{row.valid}</td>
                      <td className="px-5 py-3.5 text-gray-600">{row.flagged}</td>
                      <td className="px-5 py-3.5 text-gray-600">{row.expected}</td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          row.status === "ON TRACK" 
                            ? "bg-green-100 text-green-700" 
                            : "bg-red-100 text-red-600"
                        }`}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-5 py-8 text-center text-gray-500">
                      No data available for this period
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Generate Buttons */}
          <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-gray-100">
            <button
              onClick={handleGenerateCSV}
              disabled={loading || analyticsMetrics.length === 0}
              className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download size={14} />
              Generate CSV
            </button>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Generate PDF
            </button>
          </div>

        </div>
      </div>

    </div>
  )
}

export default Analytics