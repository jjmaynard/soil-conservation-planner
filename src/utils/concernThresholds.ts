// One set of cut-offs for the GEE-based resource concerns, shared by the
// Resource Concerns, Ranked Concerns and Practice Recommendations tabs so a
// concern is flagged, or not, the same way in all of them.
//
// "above" concerns grow as the value rises (percent of field affected);
// "below" concerns grow as it falls (water balance, mm).

export type ConcernKey = 'erosion' | 'ponding' | 'gully' | 'drought' | 'yieldGap'
export type ConcernSeverity = 'High' | 'Moderate' | 'Low'

interface Threshold {
  direction: 'above' | 'below'
  /** Concern is flagged past this value */
  trigger: number
  /** Severity is at least Moderate past this value */
  moderate: number
  /** Severity is High past this value */
  high: number
}

export const CONCERN_THRESHOLDS: Record<ConcernKey, Threshold> = {
  erosion: { direction: 'above', trigger: 10, moderate: 15, high: 30 },
  ponding: { direction: 'above', trigger: 10, moderate: 15, high: 25 },
  gully: { direction: 'above', trigger: 5, moderate: 8, high: 15 },
  drought: { direction: 'below', trigger: -50, moderate: -100, high: -150 },
  yieldGap: { direction: 'above', trigger: 15, moderate: 20, high: 30 }
}

function passes(t: Threshold, value: number, limit: number): boolean {
  return t.direction === 'above' ? value > limit : value < limit
}

export function isConcern(key: ConcernKey, value: number | null | undefined): boolean {
  if (value === null || value === undefined || Number.isNaN(value)) return false
  const t = CONCERN_THRESHOLDS[key]
  return passes(t, value, t.trigger)
}

export function rateConcernSeverity(key: ConcernKey, value: number): ConcernSeverity {
  const t = CONCERN_THRESHOLDS[key]
  if (passes(t, value, t.high)) return 'High'
  if (passes(t, value, t.moderate)) return 'Moderate'
  return 'Low'
}
