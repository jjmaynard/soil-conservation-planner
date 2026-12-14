import { useState, useCallback, useEffect, useRef } from 'react'
import { geeApi } from '@/lib/geeApiClient'
import type { ClimateHistoryRequest, ClimateHistoryResponse } from '@/types/geeApi'

const CACHE_DURATION_HOURS = 24
const CACHE_KEY_PREFIX = 'climate_history_'
const climateHistoryInFlight = new Map<string, Promise<ClimateHistoryResponse>>()

function getClimateHistoryCacheKey(wkt?: string, year?: number): string {
  return `${CACHE_KEY_PREFIX}${wkt || ''}::${year || 'default'}`
}

function getClimateYearRange(year?: number): { start_year: number; end_year: number } {
  if (!year) {
    return { start_year: 2010, end_year: 2024 }
  }

  return {
    start_year: Math.max(2008, year - 14),
    end_year: year,
  }
}

function getCachedClimateHistory(cacheKey: string): ClimateHistoryResponse | null {
  if (typeof window === 'undefined') return null

  try {
    const cached = localStorage.getItem(cacheKey)
    if (!cached) return null

    const { data, timestamp } = JSON.parse(cached)
    const now = Date.now()
    const ageHours = (now - timestamp) / (1000 * 60 * 60)

    if (ageHours < CACHE_DURATION_HOURS) {
      return data
    }

    localStorage.removeItem(cacheKey)
    return null
  } catch (error) {
    console.error('Failed to read climate history cache:', error)
    return null
  }
}

function setCachedClimateHistory(cacheKey: string, data: ClimateHistoryResponse) {
  if (typeof window === 'undefined') return

  try {
    const cacheEntry = { data, timestamp: Date.now() }
    localStorage.setItem(cacheKey, JSON.stringify(cacheEntry))
  } catch (error) {
    console.error('Failed to cache climate history:', error)
    try {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith(CACHE_KEY_PREFIX) && key !== cacheKey) {
          localStorage.removeItem(key)
        }
      })
      localStorage.setItem(cacheKey, JSON.stringify({ data, timestamp: Date.now() }))
    } catch {
      console.warn('Unable to cache climate history - localStorage may be full')
    }
  }
}

export async function prefetchClimateHistory(options: { wkt?: string; year?: number }): Promise<void> {
  if (!options.wkt) {
    return
  }

  const cacheKey = getClimateHistoryCacheKey(options.wkt, options.year)
  const cached = getCachedClimateHistory(cacheKey)
  if (cached) {
    return
  }

  const inFlightRequest = climateHistoryInFlight.get(cacheKey)
  if (inFlightRequest) {
    await inFlightRequest
    return
  }

  const request: ClimateHistoryRequest = {
    wkt: options.wkt,
    ...getClimateYearRange(options.year),
  }

  const requestPromise = geeApi.getClimateHistory(request)
  climateHistoryInFlight.set(cacheKey, requestPromise)

  try {
    const result = await requestPromise
    setCachedClimateHistory(cacheKey, result)
  } finally {
    climateHistoryInFlight.delete(cacheKey)
  }
}

interface UseClimateHistoryOptions {
  wkt?: string
  autoFetch?: boolean
  year?: number
}

interface UseClimateHistoryResult {
  data: ClimateHistoryResponse | null
  loading: boolean
  error: Error | null
  refetch: () => Promise<void>
}

export function useClimateHistory(options: UseClimateHistoryOptions): UseClimateHistoryResult {
  const [data, setData] = useState<ClimateHistoryResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const fetchInProgress = useRef(false)
  const cacheKey = getClimateHistoryCacheKey(options.wkt, options.year)

  const fetchClimateData = useCallback(async (forceRefresh = false) => {
    if (!options.wkt) return
    if (fetchInProgress.current) return

    if (!forceRefresh) {
      const cached = getCachedClimateHistory(cacheKey)
      if (cached) {
        setData(cached)
        setError(null)
        return
      }
    }

    const inFlightRequest = climateHistoryInFlight.get(cacheKey)
    if (inFlightRequest) {
      setLoading(true)
      setError(null)

      try {
        const result = await inFlightRequest
        setData(result)
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to fetch climate history'))
      } finally {
        setLoading(false)
      }
      return
    }

    fetchInProgress.current = true
    setLoading(true)
    setError(null)

    try {
      const request: ClimateHistoryRequest = {
        wkt: options.wkt,
        ...getClimateYearRange(options.year),
      }

      console.log('[useClimateHistory] Fetching climate history')
      const requestPromise = geeApi.getClimateHistory(request)
      climateHistoryInFlight.set(cacheKey, requestPromise)

      const result = await requestPromise
      setCachedClimateHistory(cacheKey, result)
      setData(result)
    } catch (err) {
      console.error('Error fetching climate history:', err)
      setError(err instanceof Error ? err : new Error('Failed to fetch climate history'))
    } finally {
      climateHistoryInFlight.delete(cacheKey)
      setLoading(false)
      fetchInProgress.current = false
    }
  }, [cacheKey, options.wkt, options.year])

  useEffect(() => {
    if (!options.wkt) {
      setData(null)
      setError(null)
      return
    }

    const cached = getCachedClimateHistory(cacheKey)
    setData(cached)
    setError(null)
  }, [cacheKey, options.wkt])

  useEffect(() => {
    if (options.autoFetch && options.wkt && !data && !loading && !error) {
      fetchClimateData()
    }
  }, [options.autoFetch, options.wkt, fetchClimateData, data, loading, error])

  return {
    data,
    loading,
    error,
    refetch: () => fetchClimateData(true)
  }
}
