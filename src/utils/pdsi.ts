// Palmer Drought Severity Index classes
export type PDSIDroughtClass = 'Mild Drought' | 'Moderate Drought' | 'Severe Drought' | 'Extreme Drought'

/** Returns null when the value is not in a drought class (above -1.0) */
export function getPDSIDroughtClass(pdsi: number): PDSIDroughtClass | null {
  if (pdsi > -1) return null
  if (pdsi > -2) return 'Mild Drought'
  if (pdsi > -3) return 'Moderate Drought'
  if (pdsi > -4) return 'Severe Drought'
  return 'Extreme Drought'
}
