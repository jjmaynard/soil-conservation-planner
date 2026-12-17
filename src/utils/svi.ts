// The API reports the share of the field in each ACPF Soil Vulnerability Index
// class (1 Low, 2 Moderate, 3 Moderately High, 4 High). The hook turns that into a
// mean class, ignoring unclassified area, so every value here is on a 1-4 scale
export interface SurfaceLossRating {
  isConcern: boolean
  severity: 'High' | 'Moderate' | 'Low'
  /** Position on the 1-4 scale, as 0-100 */
  score: number
}

export function rateSurfaceLoss(meanClass: number | null | undefined): SurfaceLossRating {
  const value = meanClass ?? 1

  return {
    isConcern: value > 2.0,
    severity: value > 3.2 ? 'High' : value > 2.5 ? 'Moderate' : 'Low',
    score: Math.min(100, Math.max(0, ((value - 1) / 3) * 100))
  }
}
