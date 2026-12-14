import { useState, useCallback, useEffect } from 'react'
import { geeApi } from '@/lib/geeApiClient'
import type { DroughtAssessmentResponse, DroughtAssessmentRequest } from '@/types/drought'

const CACHE_DURATION_HOURS = 24
const CACHE_KEY_PREFIX = 'drought_assessment_'
const droughtAssessmentInFlight = new Map<string, Promise<DroughtAssessmentResponse>>()

function getDroughtCacheKey(wkt: string, date?: string): string {
  const effectiveDate = date || new Date().toISOString().split('T')[0]
  return `${CACHE_KEY_PREFIX}${wkt}::${effectiveDate}`
}

function getCachedDroughtAssessment(cacheKey: string): DroughtAssessmentResponse | null {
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
    console.error('Failed to read drought assessment cache:', error)
    return null
  }
}

function setCachedDroughtAssessment(cacheKey: string, data: DroughtAssessmentResponse) {
  if (typeof window === 'undefined') return

  try {
    const cacheEntry = { data, timestamp: Date.now() }
    localStorage.setItem(cacheKey, JSON.stringify(cacheEntry))
  } catch (error) {
    console.error('Failed to cache drought assessment:', error)
    try {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith(CACHE_KEY_PREFIX) && key !== cacheKey) {
          localStorage.removeItem(key)
        }
      })
      localStorage.setItem(cacheKey, JSON.stringify({ data, timestamp: Date.now() }))
    } catch {
      console.warn('Unable to cache drought assessment - localStorage may be full')
    }
  }
}

export async function prefetchDroughtAssessment(options: {
  wkt?: string
  date?: string
}): Promise<void> {
  if (!options.wkt) {
    return
  }

  const cacheKey = getDroughtCacheKey(options.wkt, options.date)
  const cached = getCachedDroughtAssessment(cacheKey)
  if (cached) {
    return
  }

  const inFlightRequest = droughtAssessmentInFlight.get(cacheKey)
  if (inFlightRequest) {
    await inFlightRequest
    return
  }

  const request: DroughtAssessmentRequest = {
    wkt: options.wkt,
    date: options.date || new Date().toISOString().split('T')[0],
    include_technical: true,
    auto_adjust_date: true,
  }

  const requestPromise = geeApi.getDroughtAssessment(request)
  droughtAssessmentInFlight.set(cacheKey, requestPromise)

  try {
    const result = await requestPromise
    setCachedDroughtAssessment(cacheKey, result)
  } finally {
    droughtAssessmentInFlight.delete(cacheKey)
  }
}

interface UseDroughtAssessmentOptions {
  wkt: string;
  date?: string;
  autoFetch?: boolean;
}

export function useDroughtAssessment(options: UseDroughtAssessmentOptions) {
  const [data, setData] = useState<DroughtAssessmentResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const cacheKey = getDroughtCacheKey(options.wkt, options.date)

  const fetchDroughtData = useCallback(async (forceRefresh = false) => {
    if (!options.wkt) return

    if (!forceRefresh) {
      const cached = getCachedDroughtAssessment(cacheKey)
      if (cached) {
        setData(cached)
        setError(null)
        return
      }
    }

    const inFlightRequest = droughtAssessmentInFlight.get(cacheKey)
    if (inFlightRequest) {
      setLoading(true)
      setError(null)

      try {
        const result = await inFlightRequest
        setData(result)
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to fetch drought assessment'))
      } finally {
        setLoading(false)
      }
      return
    }

    setLoading(true)
    setError(null)
    
    try {
      const request: DroughtAssessmentRequest = {
        wkt: options.wkt,
        date: options.date || new Date().toISOString().split('T')[0],
        include_technical: true,
        auto_adjust_date: true
      }
      
      const requestPromise = geeApi.getDroughtAssessment(request)
      droughtAssessmentInFlight.set(cacheKey, requestPromise)

      const result = await requestPromise
      setCachedDroughtAssessment(cacheKey, result)
      setData(result)
    } catch (err) {
      console.error('Error fetching drought assessment:', err)
      setError(err instanceof Error ? err : new Error('Failed to fetch drought assessment'))
    } finally {
      droughtAssessmentInFlight.delete(cacheKey)
      setLoading(false)
    }
  }, [cacheKey, options.wkt, options.date])

  useEffect(() => {
    if (!options.wkt) {
      setData(null)
      setError(null)
      return
    }

    const cached = getCachedDroughtAssessment(cacheKey)
    setData(cached)
    setError(null)
  }, [cacheKey, options.wkt])

  useEffect(() => {
    if (!options.autoFetch || !options.wkt || loading || error) {
      return
    }

    if (!data) {
      fetchDroughtData()
    }
  }, [options.autoFetch, options.wkt, fetchDroughtData, data, loading, error])

  return {
    data,
    loading,
    error,
    refetch: () => fetchDroughtData(true)
  }
}
