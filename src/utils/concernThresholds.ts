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

/**
 * Priority from 1 to 10 for a value, on the same scale for every concern so
 * they can be ranked against each other. The band a value falls in sets the
 * range (Low 1-3, Moderate 4-6, High 7-10) and its position inside the band
 * sets the point within it. High reaches 10 once the value is as far past the
 * High cut-off as the High cut-off is past the Moderate one.
 */
export function bandPriority(
  value: number,
  trigger: number,
  moderate: number,
  high: number,
  direction: 'above' | 'below' = 'above'
): number {
  const sign = direction === 'above' ? 1 : -1
  const v = sign * value
  const t = sign * trigger
  const m = sign * moderate
  const h = sign * high
  const frac = (x: number, lo: number, hi: number) => Math.min(1, Math.max(0, (x - lo) / (hi - lo)))
  if (v >= h) return 7 + 3 * frac(v, h, h + (h - m))
  if (v >= m) return 4 + 3 * frac(v, m, h)
  return 1 + 3 * frac(v, t, m)
}

export function concernPriority(key: ConcernKey, value: number): number {
  const t = CONCERN_THRESHOLDS[key]
  return bandPriority(value, t.trigger, t.moderate, t.high, t.direction)
}
