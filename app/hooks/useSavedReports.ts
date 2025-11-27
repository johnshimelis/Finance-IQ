import { useState, useEffect, useCallback } from 'react'
import { SavedReport } from '@/app/api/saved-reports/route'

interface UseSavedReportsReturn {
  savedReports: SavedReport[]
  loading: boolean
  error: string | null
  fetchSavedReports: () => Promise<void>
  createSavedReport: (reportData: Omit<SavedReport, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<SavedReport | null>
  updateSavedReport: (id: string, updateData: Partial<SavedReport>) => Promise<SavedReport | null>
  deleteSavedReport: (id: string) => Promise<boolean>
  refreshReports: () => void
}

export function useSavedReports(userId?: string): UseSavedReportsReturn {
  const [savedReports, setSavedReports] = useState<SavedReport[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchSavedReports = useCallback(async () => {
    if (!userId) {
      setSavedReports([])
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/saved-reports?userId=${userId}`)
      const result = await response.json()

      console.log("hellow world at fetching")

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch saved reports')
      }

      if (result.success) {
        setSavedReports(result.data || [])
      } else {
        throw new Error(result.error || 'Failed to fetch saved reports')
      }
    } catch (err: any) {
      console.error('Error fetching saved reports:', err)
      setError(err.message || 'Failed to fetch saved reports')
      setSavedReports([])
    } finally {
      setLoading(false)
    }
  }, [userId])

  const createSavedReport = useCallback(async (
    reportData: Omit<SavedReport, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ): Promise<SavedReport | null> => {
    if (!userId) {
      setError('User ID is required to create reports')
      return null
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/saved-reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...reportData,
          color: reportData.color
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create report')
      }

      if (result.success && result.data) {
        // Add the new report to the beginning of the list
        setSavedReports(prev => [result.data, ...prev])
        return result.data
      } else {
        throw new Error(result.error || 'Failed to create report')
      }
    } catch (err: any) {
      console.error('Error creating saved report:', err)
      setError(err.message || 'Failed to create report')
      return null
    } finally {
      setLoading(false)
    }
  }, [userId])

  const updateSavedReport = useCallback(async (
    id: string,
    updateData: Partial<SavedReport>
  ): Promise<SavedReport | null> => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/saved-reports', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id,
          ...updateData,
          color: updateData.color
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update report')
      }

      if (result.success && result.data) {
        // Update the report in the list
        setSavedReports(prev => 
          prev.map(report => 
            report.id === id ? result.data : report
          )
        )
        return result.data
      } else {
        throw new Error(result.error || 'Failed to update report')
      }
    } catch (err: any) {
      console.error('Error updating saved report:', err)
      setError(err.message || 'Failed to update report')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const deleteSavedReport = useCallback(async (id: string): Promise<boolean> => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/saved-reports?id=${id}`, {
        method: 'DELETE',
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete report')
      }

      if (result.success) {
        // Remove the report from the list
        setSavedReports(prev => prev.filter(report => report.id !== id))
        return true
      } else {
        throw new Error(result.error || 'Failed to delete report')
      }
    } catch (err: any) {
      console.error('Error deleting saved report:', err)
      setError(err.message || 'Failed to delete report')
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  const refreshReports = useCallback(() => {
    fetchSavedReports()
  }, [fetchSavedReports])

  // Fetch reports when userId changes
  useEffect(() => {
    fetchSavedReports()
  }, [fetchSavedReports])

  return {
    savedReports,
    loading,
    error,
    fetchSavedReports,
    createSavedReport,
    updateSavedReport,
    deleteSavedReport,
    refreshReports
  }
} 