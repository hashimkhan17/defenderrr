// src/hooks/useDashboard.js
import { useState, useCallback, useRef } from 'react'
import { getDashboardStats, getDashboardTrends, getDashboardPerformance } from '../api/dashboard.api'

export const useDashboard = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [dashboardStats, setDashboardStats] = useState(null)
  const [trendData, setTrendData] = useState([])
  const [dailyPerformance, setDailyPerformance] = useState([])
  
  const abortControllerRef = useRef(null)
  const timeoutRef = useRef(null)
  const retryCountRef = useRef(0)

  const fetchDashboardData = useCallback(async (params) => {
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    
    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    
    // Debounce the request
    timeoutRef.current = setTimeout(async () => {
      const abortController = new AbortController()
      abortControllerRef.current = abortController
      
      try {
        setLoading(true)
        setError(null)
        
        console.log('Fetching dashboard data with params:', params)
        
        const [statsResponse, trendsResponse, performanceResponse] = await Promise.all([
          getDashboardStats(params, { signal: abortController.signal }),
          getDashboardTrends(params, { signal: abortController.signal }),
          getDashboardPerformance(params, { signal: abortController.signal })
        ])
        
        // Reset retry count on success
        retryCountRef.current = 0
        
        setDashboardStats(statsResponse.data)
        setTrendData(trendsResponse.data?.data || trendsResponse.data || [])
        setDailyPerformance(performanceResponse.data?.data || performanceResponse.data || [])
        
      } catch (err) {
        if (err.name !== 'AbortError' && err.code !== 'ERR_CANCELED') {
          console.error('Error fetching dashboard data:', err)
          
          // Handle rate limiting specifically
          if (err.response?.status === 429) {
            setError('Rate limit exceeded. Please wait a moment and try again.')
            
            // Auto retry after 5 seconds
            setTimeout(() => {
              if (params) {
                console.log('Auto-retrying after rate limit...')
                fetchDashboardData(params)
              }
            }, 5000)
          } else {
            setError(err.response?.data?.message || err.message || 'Failed to fetch dashboard data')
          }
          
          setDashboardStats(null)
          setTrendData([])
          setDailyPerformance([])
        }
      } finally {
        setLoading(false)
        abortControllerRef.current = null
      }
    }, 500) // Increased debounce to 500ms
  }, [])

  return { 
    dashboardStats, 
    trendData, 
    dailyPerformance,
    loading,
    error,
    fetchDashboardData
  }
}