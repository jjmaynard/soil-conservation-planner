// Warns that part of the GEE assessment failed, so missing values are not read as "no problem"

import { AlertTriangle } from 'lucide-react'
import type { EnhancedFieldData } from '#hooks/useComprehensiveFieldAssessment'

const NOT_MEASURED = {
  core: 'erosion, ponding, gully risk, water balance and soil vulnerability',
  multitemporal: 'productivity and yield gap'
}

export function getUnavailableMeasurements(geeData?: EnhancedFieldData | null): string | null {
  const unavailable = geeData?.geeAssessment?.unavailable
  if (!unavailable?.length) return null
  return unavailable.map((source) => NOT_MEASURED[source]).join(', ')
}

export default function AssessmentUnavailableNotice({ geeData }: { geeData?: EnhancedFieldData | null }) {
  const missing = getUnavailableMeasurements(geeData)
  if (!missing) return null

  return (
    <div
      role="alert"
      className="flex items-start gap-2 p-3 rounded-lg"
      style={{ backgroundColor: '#fffbeb', border: '1px solid #fcd34d' }}
    >
      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#b45309' }} />
      <p className="text-xs" style={{ color: '#92400e' }}>
        <strong>Assessment incomplete.</strong> Not measured: {missing}. The analysis service did not return these, so
        this is not an all-clear. Reload the page to try again.
      </p>
    </div>
  )
}
