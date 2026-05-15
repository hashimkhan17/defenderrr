// frontend/src/hooks/useAnalytics.js
import { useState, useEffect, useCallback } from 'react'
import { useDateRange } from '../context/DateRangeContext'
import { 
  getAnalyticsStats, 
  getAnalyticsMetrics, 
  getExpectedVsActual 
} from '../api/analytics.api'

export const useAnalytics = () => {
  const { dateRange, selectedClient } = useDateRange()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [analyticsStats, setAnalyticsStats] = useState(null)
  const [analyticsMetrics, setAnalyticsMetrics] = useState([])
  const [expectedVsActual, setExpectedVsActual] = useState([])

  const fetchAnalyticsData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params = {
        startDate: dateRange.startDate.toISOString(),
        endDate: dateRange.endDate.toISOString(),
        ...(selectedClient && { clientId: selectedClient.id })
      }
      
      console.log('Fetching analytics for:', dateRange.label)
      
      const [statsResponse, metricsResponse, expectedResponse] = await Promise.all([
        getAnalyticsStats(params),
        getAnalyticsMetrics(params),
        getExpectedVsActual(params)
      ])
      
      setAnalyticsStats(statsResponse.data)
      setAnalyticsMetrics(metricsResponse.data.data || [])
      setExpectedVsActual(expectedResponse.data.data || [])
      
    } catch (err) {
      console.error('Error fetching analytics data:', err)
      setError(err.response?.data?.message || err.message || 'Failed to fetch analytics data')
      setAnalyticsStats(null)
      setAnalyticsMetrics([])
      setExpectedVsActual([])
    } finally {
      setLoading(false)
    }
  }, [dateRange, selectedClient])

  useEffect(() => {
    fetchAnalyticsData()
  }, [fetchAnalyticsData])

  return {
    analyticsStats,
    analyticsMetrics,
    expectedVsActual,
    loading,
    error,
    refreshData: fetchAnalyticsData
  }
}