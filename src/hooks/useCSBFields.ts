// Custom hook for CSB (Crop Sequence Boundaries 2018-2025) field selection.
// Data comes from the PMTiles archive on R2 (see #lib/csbClient), not from GEE.

import { useState, useCallback } from 'react'
import { getFieldAtPoint } from '#lib/csbClient'
import type { CSBFieldDetails } from '#types/geeApi'

interface UseCSBFieldsReturn {
  // State
  selectedField: CSBFieldDetails | null
  loading: boolean
  error: string | null

  // Actions
  selectFieldAtPoint: (lat: number, lng: number) => Promise<void>
  clearSelection: () => void
  clearError: () => void
}

export function useCSBFields(): UseCSBFieldsReturn {
  const [selectedField, setSelectedField] = useState<CSBFieldDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /**
   * Select a field by clicking on a point
   */
  const selectFieldAtPoint = useCallback(async (lat: number, lng: number) => {
    setLoading(true)
    setError(null)

    try {
      const field = await getFieldAtPoint(lat, lng)

      if (field) {
        setSelectedField(field)
      } else {
        setError('No field found at this location')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to select field'
      setError(errorMessage)
      console.error('Error selecting field:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedField(null)
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    selectedField,
    loading,
    error,
    selectFieldAtPoint,
    clearSelection,
    clearError,
  }
}
