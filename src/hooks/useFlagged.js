// src/hooks/useFlagged.js
import { useState, useEffect } from 'react'
import { getFlaggedStats, getFlaggedQueue, updateFlaggedStatus } from '../api/flagged.api'
import { useDateRange } from '../context/DateRangeContext'

export const useFlagged = () => {
  const { dateRange, selectedClient } = useDateRange()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [flaggedStats, setFlaggedStats] = useState(null)
  const [flaggedQueue, setFlaggedQueue] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  })
  const [updating, setUpdating] = useState(false)
  const [filters, setFilters] = useState({
    search: "",
    reason: "",
    status: "",
    client: ""
  })

  useEffect(() => {
    fetchFlaggedData()
  }, [dateRange, pagination.page, pagination.limit, filters, selectedClient])

  const fetchFlaggedData = async () => {
    try {
      setLoading(true)
      setError(null)

      const params = {
        startDate: dateRange.startDate.toISOString(),
        endDate: dateRange.endDate.toISOString(),
        page: pagination.page,
        limit: pagination.limit,
        ...(filters.search && { search: filters.search }),
        ...(filters.reason && { reason: filters.reason }),
        ...(filters.status && { status: filters.status }),
        ...(selectedClient && { client: selectedClient.name }),
      }

      const [statsResponse, queueResponse] = await Promise.all([
        getFlaggedStats({
          startDate: dateRange.startDate.toISOString(),
          endDate: dateRange.endDate.toISOString()
        }),
        getFlaggedQueue(params)
      ])

      setFlaggedStats(statsResponse.data)
      setFlaggedQueue(queueResponse.data.data || [])
      setPagination(prev => ({
        ...prev,
        total: queueResponse.data.total || 0,
        totalPages: queueResponse.data.totalPages || 0
      }))

    } catch (err) {
      console.error('Error fetching flagged data:', err)
      setError(err.response?.data?.message || err.message || 'Failed to fetch flagged data')
      setFlaggedQueue([])
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id) => {
    try {
      setUpdating(true)
      await updateFlaggedStatus(id, 'APPROVED', '')
      await fetchFlaggedData()
    } catch (err) {
      console.error('Error approving application:', err)
      setError(err.response?.data?.message || 'Failed to approve application')
    } finally {
      setUpdating(false)
    }
  }

  const handleReject = async (id, notes = "") => {
    try {
      setUpdating(true)
      await updateFlaggedStatus(id, 'REJECTED', notes)
      await fetchFlaggedData()
    } catch (err) {
      console.error('Error rejecting application:', err)
      setError(err.response?.data?.message || 'Failed to reject application')
    } finally {
      setUpdating(false)
    }
  }

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }))
  }

  const handleLimitChange = (newLimit) => {
    setPagination(prev => ({ ...prev, limit: newLimit, page: 1 }))
  }

  const searchFlagged = (value) => {
    setFilters(prev => ({ ...prev, search: value }))
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const filterByReason = (reason) => {
    setFilters(prev => ({ ...prev, reason: reason !== 'All Reasons' ? reason : "" }))
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const filterByStatus = (status) => {
    setFilters(prev => ({ ...prev, status: status !== 'All Status' ? status : "" }))
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const filterByClient = (client) => {
    setFilters(prev => ({ ...prev, client: client !== 'All Clients' ? client : "" }))
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  return {
    flaggedStats,
    flaggedQueue,
    loading,
    error,
    updating,
    pagination,
    handleApprove,
    handleReject,
    handlePageChange,
    handleLimitChange,
    searchFlagged,
    filterByReason,
    filterByStatus,
    filterByClient
  }
}