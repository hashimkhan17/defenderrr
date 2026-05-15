// src/hooks/useClients.js
import { useState, useEffect, useCallback } from 'react'
import { getClientsStats, getClients } from '../api/clients.api'
import { useDateRange } from '../context/DateRangeContext'

export const useClients = () => {
  const { dateRange, selectedClient } = useDateRange()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [clientsStats, setClientsStats] = useState(null)
  const [clientsData, setClientsData] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  })
  const [searchTerm, setSearchTerm] = useState('')

  // Fetch data when date range, pagination, or search changes
  const fetchClientsData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params = {
        startDate: dateRange.startDate.toISOString(),
        endDate: dateRange.endDate.toISOString(),
        page: pagination.page,
        limit: pagination.limit,
        ...(searchTerm && { search: searchTerm }),
        ...(selectedClient && { clientId: selectedClient.id })
      }
      
      console.log('Fetching clients for:', dateRange.label)
      
      const [statsResponse, clientsResponse] = await Promise.all([
        getClientsStats({ 
          startDate: dateRange.startDate.toISOString(),
          endDate: dateRange.endDate.toISOString()
        }),
        getClients(params)
      ])
      
      setClientsStats(statsResponse.data)
      setClientsData(clientsResponse.data.data || [])
      setPagination(prev => ({
        ...prev,
        total: clientsResponse.data.total || 0,
        totalPages: Math.ceil((clientsResponse.data.total || 0) / prev.limit)
      }))
      
    } catch (err) {
      console.error('Error fetching clients data:', err)
      setError(err.response?.data?.message || err.message || 'Failed to fetch clients data')
      setClientsData([])
    } finally {
      setLoading(false)
    }
  }, [dateRange, pagination.page, pagination.limit, searchTerm, selectedClient])

  useEffect(() => {
    fetchClientsData()
  }, [fetchClientsData])

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }))
  }

  const handleLimitChange = (newLimit) => {
    setPagination(prev => ({ ...prev, limit: newLimit, page: 1 }))
  }

  const searchClients = (term) => {
    setSearchTerm(term)
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  return { 
    clientsStats, 
    clientsData,
    loading,
    error,
    pagination,
    handlePageChange,
    handleLimitChange,
    searchClients
  }
}