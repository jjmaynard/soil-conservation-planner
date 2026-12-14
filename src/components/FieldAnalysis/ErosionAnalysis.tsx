// Erosion Analysis Component - stable dual-source layout (SSURGO + GEE)

'use client'

import { AlertTriangle, Info } from 'lucide-react'
import type { ProcessedFieldData } from '#hooks/useFieldSSURGO'
import type { EnhancedFieldData } from '#hooks/useComprehensiveFieldAssessment'

interface ErosionAnalysisProps {
  fieldId: string
  ssurgoData?: ProcessedFieldData | null
  geeData?: EnhancedFieldData | null
  geeLoading?: boolean
}

const getGEERiskLevel = (meanRisk: number, combinedRisk?: string | null): string => {
  if (combinedRisk && combinedRisk !== 'Unknown') {
    return combinedRisk
  }

  if (!Number.isFinite(meanRisk)) return 'Unknown'
  if (meanRisk >= 0.75) return 'High'
  if (meanRisk >= 0.5) return 'Moderate'
  return 'Low'
}

const getRiskTone = (riskLevel?: string | null) => {
  const level = (riskLevel || 'Unknown').toLowerCase()

  if (level === 'high') {
    return {
      bg: '#fef2f2',
      border: '#fecaca',
      text: '#991b1b',
      chipBg: '#fee2e2',
    }
  }

  if (level === 'moderate') {
    return {
      bg: '#fffbeb',
      border: '#fde68a',
      text: '#92400e',
      chipBg: '#fef3c7',
    }
  }

  if (level === 'low') {
    return {
      bg: '#f0fdf4',
      border: '#bbf7d0',
      text: '#166534',
      chipBg: '#dcfce7',
    }
  }

  return {
    bg: '#f9fafb',
    border: '#e5e7eb',
    text: '#374151',
    chipBg: '#f3f4f6',
  }
}

const getSSURGODisplayRisk = (ratio: number | null, fallback: string): string => {
  if (ratio === null || !Number.isFinite(ratio)) return fallback
  if (ratio >= 1) return 'High (Above T)'
  if (ratio >= 0.8) return 'Moderate (Near T)'
  if (ratio >= 0.5) return 'Moderate'
  return 'Low'
}

export default function ErosionAnalysis({ fieldId, ssurgoData, geeData, geeLoading = false }: ErosionAnalysisProps) {
  const ssurgoErosion = ssurgoData?.erosion || null
  const geeErosion = geeData?.geeAssessment?.erosion_risk || null
  const combinedErosion = geeData?.combined?.erosion || null

  const ssurgoReady = !!ssurgoErosion
  const geeReady = !!geeErosion
  const geePending = !!fieldId && !geeReady && geeLoading
  const ssurgoPending = !!fieldId && !ssurgoReady

  const ssurgoAvg = ssurgoErosion?.avgErosion ?? null
  const ssurgoT = ssurgoErosion?.tolerable ?? 5
  const ssurgoRiskLevel = ssurgoErosion?.riskLevel || 'Unknown'
  const ssurgoHighRisk = ssurgoAvg !== null ? ssurgoAvg > ssurgoT : false
  const ssurgoFactors = (ssurgoErosion as any)?.factors as Record<string, unknown> | undefined

  const geeStats = geeErosion?.statistics
  const geeMeanRisk = geeStats?.mean_risk ?? null
  const geeMinRisk = geeStats?.min_risk ?? null
  const geeMaxRisk = geeStats?.max_risk ?? null
  const geeStdDev = geeStats?.std_dev ?? null
  const geeHighRiskPct = combinedErosion?.high_risk_area_pct ?? geeStats?.high_risk_area_pct ?? null
  const geeRiskLevel = geeMeanRisk !== null
    ? getGEERiskLevel(geeMeanRisk, combinedErosion?.combined_risk)
    : 'Unknown'
  const geeRiskPct = geeMeanRisk !== null ? geeMeanRisk * 100 : null
  const geeHighRisk = geeMeanRisk !== null ? geeMeanRisk >= 0.5 : false
  const ssurgoRatio = ssurgoReady && ssurgoAvg !== null && ssurgoT > 0 ? ssurgoAvg / ssurgoT : null
  const geeRiskBarPct = geeRiskPct !== null ? Math.max(0, Math.min(100, geeRiskPct)) : 0
  const ssurgoDisplayRisk = getSSURGODisplayRisk(ssurgoRatio, ssurgoRiskLevel)

  const showActionAlert = ssurgoHighRisk || geeHighRisk || ((geeHighRiskPct ?? 0) > 15)
  const ssurgoTone = getRiskTone(ssurgoDisplayRisk)
  const geeTone = getRiskTone(geeRiskLevel)

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 p-2 rounded" style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe' }}>
        <Info className="w-3 h-3 flex-shrink-0 mt-0.5" style={{ color: '#2563eb' }} />
        <div className="flex-1">
          <p className="text-xs" style={{ color: '#1e40af' }}>
            <strong>Data sources:</strong> SSURGO estimates erosion in T/A/Y, while GEE reports normalized spatial risk on a 0-1 scale (also shown as percent).
          </p>
          {geeErosion?.methodology && (
            <p className="text-xs mt-1" style={{ color: '#1e40af' }}>
              <strong>GEE Methodology:</strong> {geeErosion.methodology}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-gray-900">SSURGO Erosion Estimate</h4>
              <p className="text-xs text-gray-600">Physical estimate (tons/acre/year)</p>
            </div>
            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${ssurgoReady ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
              {ssurgoReady ? 'Ready' : (ssurgoPending ? 'Loading' : 'Waiting')}
            </span>
          </div>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 shadow-sm">
                <div className="text-xs text-gray-600 mb-1">Average Erosion</div>
                <div className="text-2xl font-bold text-gray-900">
                  {ssurgoReady ? `${ssurgoAvg?.toFixed(1)} ` : '-- '}<span className="text-sm font-normal">T/A/Y</span>
                </div>
              </div>
              <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 shadow-sm">
                <div className="text-xs text-gray-600 mb-1">Tolerable (T)</div>
                <div className="text-2xl font-bold text-gray-900">
                  {ssurgoReady ? `${ssurgoT.toFixed(1)} ` : '-- '}<span className="text-sm font-normal">T/A/Y</span>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg border" style={{ backgroundColor: ssurgoTone.bg, borderColor: ssurgoTone.border }}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-gray-600">Risk Classification</div>
                  <div className="text-base font-semibold" style={{ color: ssurgoTone.text }}>
                    {ssurgoReady ? ssurgoDisplayRisk : 'Pending SSURGO results'}
                  </div>
                </div>
                {ssurgoReady && (
                  <span className="text-xs font-semibold px-2 py-1 rounded-full" style={{ backgroundColor: ssurgoTone.chipBg, color: ssurgoTone.text }}>
                    {ssurgoRatio !== null ? `${(ssurgoRatio * 100).toFixed(0)}% of T` : 'N/A'}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600">Erosion vs Tolerable Threshold</span>
                <span className="font-medium text-gray-700">
                  {ssurgoReady && ssurgoRatio !== null ? `${ssurgoAvg?.toFixed(1)} / ${ssurgoT.toFixed(1)} T/A/Y` : '--'}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden border border-gray-200">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${ssurgoReady && ssurgoRatio !== null ? Math.min(100, Math.max(0, ssurgoRatio * 100)) : 0}%`,
                    backgroundColor: ssurgoReady ? (ssurgoHighRisk ? '#ef4444' : '#22c55e') : '#d1d5db',
                  }}
                />
              </div>
              {ssurgoReady && ssurgoRatio !== null && ssurgoRatio > 1 && (
                <p className="text-xs text-red-700">Estimated erosion exceeds tolerable loss by {(ssurgoRatio * 100 - 100).toFixed(0)}%.</p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-gray-900">GEE Erosion Risk</h4>
              <p className="text-xs text-gray-600">Normalized risk index (0-1) with map-based spatial weighting</p>
            </div>
            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${geeReady ? 'bg-green-100 text-green-700' : (geePending ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-700')}`}>
              {geeReady ? 'Ready' : (geePending ? 'Loading' : 'Waiting')}
            </span>
          </div>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 shadow-sm">
                <div className="text-xs text-gray-600 mb-1">Average Risk Score</div>
                <div className="text-2xl font-bold text-gray-900">
                  {geeReady ? `${geeRiskPct?.toFixed(0)}%` : '--'}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  {geeReady ? `${geeMeanRisk?.toFixed(2)} / 1.00` : 'Pending GEE results'}
                </div>
              </div>
              <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 shadow-sm">
                <div className="text-xs text-gray-600 mb-1">Risk Classification</div>
                <div className="text-lg font-bold" style={{ color: geeTone.text }}>
                  {geeReady ? geeRiskLevel : 'Pending'}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600">Spatial Risk Intensity</span>
                <span className="font-medium text-gray-700">{geeReady ? `${geeRiskPct?.toFixed(0)}%` : '--'}</span>
              </div>
              <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden border border-gray-200">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${geeReady ? geeRiskBarPct : 0}%`,
                    backgroundColor: geeReady
                      ? (geeRiskBarPct >= 75 ? '#ef4444' : geeRiskBarPct >= 50 ? '#f59e0b' : '#22c55e')
                      : '#d1d5db',
                  }}
                />
              </div>
            </div>

            {geeReady && (
              <div className="grid grid-cols-2 gap-2">
                {geeMinRisk !== null && (
                  <div className="p-2 rounded border border-gray-200 bg-white shadow-sm">
                    <div className="text-xs text-gray-600">Min Risk</div>
                    <div className="text-base font-semibold text-gray-900">{geeMinRisk.toFixed(2)} / 1.00</div>
                  </div>
                )}
                {geeMaxRisk !== null && (
                  <div className="p-2 rounded border border-gray-200 bg-white shadow-sm">
                    <div className="text-xs text-gray-600">Max Risk</div>
                    <div className="text-base font-semibold text-gray-900">{geeMaxRisk.toFixed(2)} / 1.00</div>
                  </div>
                )}
                {geeStdDev !== null && (
                  <div className="p-2 rounded border border-gray-200 bg-white shadow-sm">
                    <div className="text-xs text-gray-600">Std Deviation</div>
                    <div className="text-base font-semibold text-gray-900">{geeStdDev.toFixed(2)}</div>
                  </div>
                )}
                {geeHighRiskPct !== null && (
                  <div className="p-2 rounded border border-gray-200 bg-white shadow-sm">
                    <div className="text-xs text-gray-600">High Risk Area</div>
                    <div className="text-base font-semibold text-gray-900">{geeHighRiskPct.toFixed(1)}%</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showActionAlert && (
        <div className="flex items-start gap-2 p-3 rounded-lg" style={{ backgroundColor: '#fef3c7', border: '1px solid #fde68a' }}>
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#d97706' }} />
          <div>
            <p className="text-xs font-semibold mb-1" style={{ color: '#92400e' }}>Action Recommended</p>
            <p className="text-xs" style={{ color: '#92400e' }}>
              Erosion concern is elevated in at least one source. Compare SSURGO T/A/Y against tolerance and GEE risk percent to prioritize practices.
            </p>
          </div>
        </div>
      )}

      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-2">Interpretation Guide</h4>
        <div className="rounded-lg border border-gray-200 bg-white p-3 text-xs text-gray-700 space-y-2 leading-relaxed">
          <p>
            SSURGO answers: &quot;How much soil loss (T/A/Y) is estimated from soil and slope properties?&quot;
          </p>
          <p>
            GEE answers: &quot;How much of the field expresses elevated spatial erosion risk (0-1 scale, shown as %)?&quot;
          </p>
          <p>
            Use both together: treat SSURGO as the baseline rate context and GEE as where risk concentrates within the field.
          </p>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-2">Contributing Factors</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
            <div className="text-xs font-semibold text-gray-700 mb-2">SSURGO Factors</div>
            <div className="grid grid-cols-2 gap-2">
              {ssurgoReady && ssurgoFactors
                ? Object.entries(ssurgoFactors).map(([factor, level]: [string, unknown]) => (
                  <div key={`ssurgo-${factor}`} className="p-2 rounded-lg border border-gray-200 bg-gray-50">
                    <div className="text-xs text-gray-500 uppercase tracking-wide">{factor.replace(/([A-Z])/g, ' $1').trim()}</div>
                    <div className="text-sm font-semibold text-gray-900 mt-0.5">{String(level)}</div>
                  </div>
                ))
                : <div className="text-xs text-gray-500 col-span-2">Pending SSURGO factor results</div>}
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
            <div className="text-xs font-semibold text-gray-700 mb-2">GEE Factors</div>
            <div className="grid grid-cols-2 gap-2">
              {geeReady ? (
                <>
                  <div className="p-2 rounded-lg border border-gray-200 bg-gray-50">
                    <div className="text-xs text-gray-500 uppercase tracking-wide">Mean Slope</div>
                    <div className="text-sm font-semibold text-gray-900 mt-0.5">{(geeStats as any)?.mean_slope_pct?.toFixed(1) || '0.0'}%</div>
                  </div>
                  <div className="p-2 rounded-lg border border-gray-200 bg-gray-50">
                    <div className="text-xs text-gray-500 uppercase tracking-wide">Mean K-Factor</div>
                    <div className="text-sm font-semibold text-gray-900 mt-0.5">{(geeStats as any)?.mean_k_factor?.toFixed(3) || '0.000'}</div>
                  </div>
                  <div className="p-2 rounded-lg border border-gray-200 bg-gray-50">
                    <div className="text-xs text-gray-500 uppercase tracking-wide">Mean SPI</div>
                    <div className="text-sm font-semibold text-gray-900 mt-0.5">{(geeStats as any)?.mean_spi?.toFixed(1) || '0.0'}</div>
                  </div>
                  <div className="p-2 rounded-lg border border-gray-200 bg-gray-50">
                    <div className="text-xs text-gray-500 uppercase tracking-wide">Mean Runoff Factor</div>
                    <div className="text-sm font-semibold text-gray-900 mt-0.5">{(geeStats as any)?.mean_runoff_factor?.toFixed(2) || '0.00'}</div>
                  </div>
                </>
              ) : (
                <div className="text-xs text-gray-500 col-span-2">Pending GEE factor results</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
