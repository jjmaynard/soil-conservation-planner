// Drainage Assessment Component with SSURGO and GEE data

'use client'

import { useState, useEffect, useCallback } from 'react'
import { Droplet, AlertCircle, Info } from 'lucide-react'
import type { ProcessedFieldData } from '#hooks/useFieldSSURGO'
import type { EnhancedFieldData } from '#hooks/useComprehensiveFieldAssessment'

interface DrainageAssessmentProps {
  fieldId: string
  ssurgoData?: ProcessedFieldData | null
  geeData?: EnhancedFieldData | null
}

type RecommendationPriority = 'High' | 'Planning' | 'Monitoring' | 'Maintain'

interface RecommendationViewModel {
  text: string
  priority: RecommendationPriority
  category: string
  colors: {
    border: string
    bg: string
    text: string
    chipBg: string
  }
}

const getRecommendationMeta = (recommendation: string): RecommendationViewModel => {
  const rec = recommendation.toLowerCase()

  if (rec.includes('priority for drainage improvement')) {
    return {
      text: recommendation,
      priority: 'High',
      category: 'Ponding Risk',
      colors: {
        border: '#fecaca',
        bg: '#fef2f2',
        text: '#991b1b',
        chipBg: '#fee2e2',
      },
    }
  }

  if (rec.includes('tile drainage') || rec.includes('wet areas')) {
    return {
      text: recommendation,
      priority: 'Planning',
      category: 'Water Management',
      colors: {
        border: '#fde68a',
        bg: '#fffbeb',
        text: '#92400e',
        chipBg: '#fef3c7',
      },
    }
  }

  if (rec.includes('wetland compliance') || rec.includes('monitor')) {
    return {
      text: recommendation,
      priority: 'Monitoring',
      category: rec.includes('wetland') ? 'Compliance' : 'Operations',
      colors: {
        border: '#bfdbfe',
        bg: '#eff6ff',
        text: '#1e40af',
        chipBg: '#dbeafe',
      },
    }
  }

  return {
    text: recommendation,
    priority: 'Maintain',
    category: 'General',
    colors: {
      border: '#bbf7d0',
      bg: '#f0fdf4',
      text: '#166534',
      chipBg: '#dcfce7',
    },
  }
}

export default function DrainageAssessment({ fieldId, ssurgoData, geeData }: DrainageAssessmentProps) {
  const [drainageData, setDrainageData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const loadDrainageData = useCallback(async () => {
    setLoading(true)
    try {
      // Prefer GEE ponding data, supplement with SSURGO
      const hasPondingData = geeData?.geeAssessment?.ponding
      
      if (hasPondingData || ssurgoData?.drainage) {
        const combinedDrainage = geeData?.combined?.drainage
        const pondingMetrics = geeData?.geeAssessment?.ponding?.ponding_metrics
        const twiStats = geeData?.geeAssessment?.ponding?.twi_stats
        const pondingData = geeData?.geeAssessment?.ponding
        
        setDrainageData({
          // SSURGO drainage data
          hydricSoils: ssurgoData?.drainage?.hydricSoils || 0,
          hydricPercent: ssurgoData?.drainage?.hydricPercent || 0,
          drainageClasses: ssurgoData?.drainage?.drainageClasses?.filter(dc => dc.acres > 0) || [],
          
          // GEE ponding data
          depressionAreaPct: pondingMetrics?.depression_area_pct || 0,
          twiAbove12Pct: pondingMetrics?.twi_above_12_pct || 0,
          highPondingRiskPct: pondingMetrics?.high_ponding_risk_pct || combinedDrainage?.gee_ponding_risk_pct || 0,
          twiMean: twiStats?.mean || 0,
          twiP75: twiStats?.p75 || 0,
          twiP90: twiStats?.p90 || 0,
          
          methodology: pondingData?.methodology,
          
          hasGEEData: !!hasPondingData,
          hasSSURGOData: !!ssurgoData?.drainage,
          recommendations: generateRecommendations(ssurgoData?.drainage, combinedDrainage, pondingMetrics),
        })
      } else {
        // Try session storage
        const stored = sessionStorage.getItem('comprehensiveFieldAssessment')
        if (stored) {
          const parsed = JSON.parse(stored) as EnhancedFieldData
          const combinedDrainage = parsed.combined?.drainage
          const pondingMetrics = parsed.geeAssessment?.ponding?.ponding_metrics
          const twiStats = parsed.geeAssessment?.ponding?.twi_stats
          
          setDrainageData({
            hydricSoils: parsed.ssurgoData?.drainage?.hydricSoils || 0,
            hydricPercent: parsed.ssurgoData?.drainage?.hydricPercent || 0,
            drainageClasses: parsed.ssurgoData?.drainage?.drainageClasses?.filter(dc => dc.acres > 0) || [],
            
            depressionAreaPct: pondingMetrics?.depression_area_pct || 0,
            twiAbove12Pct: pondingMetrics?.twi_above_12_pct || 0,
            highPondingRiskPct: pondingMetrics?.high_ponding_risk_pct || combinedDrainage?.gee_ponding_risk_pct || 0,
            twiMean: twiStats?.mean || 0,
            twiP75: twiStats?.p75 || 0,
            twiP90: twiStats?.p90 || 0,
            
            methodology: parsed.geeAssessment?.ponding?.methodology,
            
            hasGEEData: !!parsed.geeAssessment?.ponding,
            hasSSURGOData: !!parsed.ssurgoData?.drainage,
            recommendations: generateRecommendations(parsed.ssurgoData?.drainage, combinedDrainage, pondingMetrics),
          })
          return
        }
        
        // Fallback to placeholder data
        const mockData = {
          hydricSoils: 0,
          hydricPercent: 0,
          drainageClasses: [],
          depressionAreaPct: 0,
          twiAbove12Pct: 0,
          highPondingRiskPct: 0,
          hasGEEData: false,
          hasSSURGOData: false,
          recommendations: ['No drainage data available. Draw or select a field to analyze.'],
        }
        setDrainageData(mockData)
      }
    } catch (error) {
      console.error('Error loading drainage data:', error)
    } finally {
      setLoading(false)
    }
  }, [ssurgoData, geeData])

  useEffect(() => {
    loadDrainageData()
  }, [loadDrainageData])

  function generateRecommendations(drainage: any, combinedDrainage: any, pondingMetrics: any): string[] {
    const recs: string[] = []
    
    // GEE ponding data
    if (combinedDrainage?.gee_ponding_risk_pct > 10) {
      recs.push(`${combinedDrainage.gee_ponding_risk_pct.toFixed(1)}% of field has high ponding risk - priority for drainage improvement`)
    }
    
    const hasWetAreas = (pondingMetrics?.twi_above_12_pct || 0) > 15
    
    // SSURGO drainage class data
    if (drainage?.hydricPercent > 20) {
      recs.push('Significant hydric soils present - monitor for wetland compliance')
    }
    
    const poorlyDrained = drainage?.drainageClasses?.find((dc: any) => 
      dc.class.toLowerCase().includes('poorly')
    )
    const hasPoorlyDrainedRisk = !!(poorlyDrained && poorlyDrained.percent > 15)

    // Merge overlapping planning guidance into one clearer recommendation.
    if (hasWetAreas && hasPoorlyDrainedRisk) {
      recs.push('Significant wet areas detected, especially in poorly drained zones - consider targeted tile drainage and water management')
    } else if (hasWetAreas) {
      recs.push('Significant wet areas detected - consider tile drainage or water management')
    } else if (hasPoorlyDrainedRisk) {
      recs.push('Poorly drained areas are prominent - consider targeted tile drainage')
    }
    
    if (recs.length === 0) {
      recs.push('Drainage conditions are generally favorable')
    }
    
    recs.push('Monitor drainage system performance annually')
    
    return recs
  }

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 mx-auto mb-2" style={{ border: '2px solid #e5e7eb', borderTopColor: '#06b6d4' }}></div>
        <p className="text-sm text-gray-600">Loading drainage data...</p>
      </div>
    )
  }

  const recommendationCards: RecommendationViewModel[] = (drainageData.recommendations || []).map((rec: string) => getRecommendationMeta(rec))
  const recommendationCounts = recommendationCards.reduce(
    (acc, rec) => {
      acc[rec.priority] += 1
      return acc
    },
    { High: 0, Planning: 0, Monitoring: 0, Maintain: 0 } as Record<RecommendationPriority, number>
  )

  const groupedRecommendations = recommendationCards.reduce((acc, rec) => {
    const key = rec.priority === 'Monitoring' ? rec.priority : `${rec.priority}::${rec.category}`
    const existing = acc.get(key)

    if (existing) {
      existing.items.push({ text: rec.text, category: rec.category })
    } else {
      acc.set(key, {
        ...rec,
        // Monitoring recommendations intentionally share one card with per-item descriptors.
        category: rec.priority === 'Monitoring' ? '' : rec.category,
        items: [{ text: rec.text, category: rec.category }],
      })
    }

    return acc
  }, new Map<string, RecommendationViewModel & { items: Array<{ text: string; category: string }> }>())

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 p-2 rounded" style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe' }}>
        <Info className="w-3 h-3 flex-shrink-0 mt-0.5" style={{ color: '#2563eb' }} />
        <div className="flex-1">
          <p className="text-xs" style={{ color: '#1e40af' }}>
            <strong>Data sources:</strong> SSURGO drainage classes describe soil wetness propensity; GEE metrics quantify topographic wetness and ponding concentration.
          </p>
          {drainageData.methodology && (
            <p className="text-xs mt-1" style={{ color: '#1e40af' }}>
              <strong>GEE Methodology:</strong> {drainageData.methodology}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-gray-900">SSURGO Drainage Classes</h4>
              <p className="text-xs text-gray-600">Component-weighted drainage profile</p>
            </div>
            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${drainageData.hasSSURGOData ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
              {drainageData.hasSSURGOData ? 'Ready' : 'Waiting'}
            </span>
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 shadow-sm">
                <div className="text-xs text-gray-600 mb-1">Hydric Soils</div>
                <div className="text-2xl font-bold text-gray-900">
                  {drainageData.hasSSURGOData ? `${drainageData.hydricPercent.toFixed(1)}%` : '--'}
                </div>
              </div>
              <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 shadow-sm">
                <div className="text-xs text-gray-600 mb-1">Hydric Acres</div>
                <div className="text-2xl font-bold text-gray-900">
                  {drainageData.hasSSURGOData ? `${drainageData.hydricSoils.toFixed(1)} ac` : '--'}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-gray-700">Dominant Classes</div>
              <div className="grid grid-cols-2 gap-2">
                {(drainageData.drainageClasses || []).slice(0, 4).map((drainage: any) => (
                  <div key={drainage.class} className="p-2 rounded-lg border border-gray-200 bg-gray-50">
                    <div className="text-xs text-gray-500 uppercase tracking-wide truncate">{drainage.class}</div>
                    <div className="text-sm font-semibold text-gray-900 mt-0.5">{drainage.percent.toFixed(1)}%</div>
                  </div>
                ))}
                {!drainageData.hasSSURGOData && (
                  <div className="text-xs text-gray-500 col-span-2">Pending SSURGO drainage classes</div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-gray-900">GEE Ponding Risk</h4>
              <p className="text-xs text-gray-600">Terrain-derived wetness and ponding indicators</p>
            </div>
            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${drainageData.hasGEEData ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
              {drainageData.hasGEEData ? 'Ready' : 'Waiting'}
            </span>
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 rounded-lg text-center border shadow-sm" style={{ backgroundColor: drainageData.depressionAreaPct > 5 ? '#fee2e2' : '#f0fdf4', borderColor: drainageData.depressionAreaPct > 5 ? '#fecaca' : '#bbf7d0' }}>
                <div className="text-xs text-gray-600 mb-1">Depressions</div>
                <div className="text-lg font-bold" style={{ color: drainageData.depressionAreaPct > 5 ? '#991b1b' : '#166534' }}>
                  {drainageData.hasGEEData ? `${drainageData.depressionAreaPct.toFixed(1)}%` : '--'}
                </div>
              </div>
              <div className="p-2 rounded-lg text-center border shadow-sm" style={{ backgroundColor: drainageData.twiAbove12Pct > 15 ? '#fef3c7' : '#f0fdf4', borderColor: drainageData.twiAbove12Pct > 15 ? '#fde68a' : '#bbf7d0' }}>
                <div className="text-xs text-gray-600 mb-1">High TWI</div>
                <div className="text-lg font-bold" style={{ color: drainageData.twiAbove12Pct > 15 ? '#92400e' : '#166534' }}>
                  {drainageData.hasGEEData ? `${drainageData.twiAbove12Pct.toFixed(1)}%` : '--'}
                </div>
              </div>
              <div className="p-2 rounded-lg text-center border shadow-sm" style={{ backgroundColor: drainageData.highPondingRiskPct > 10 ? '#fee2e2' : '#f0fdf4', borderColor: drainageData.highPondingRiskPct > 10 ? '#fecaca' : '#bbf7d0' }}>
                <div className="text-xs text-gray-600 mb-1">High Risk</div>
                <div className="text-lg font-bold" style={{ color: drainageData.highPondingRiskPct > 10 ? '#991b1b' : '#166534' }}>
                  {drainageData.hasGEEData ? `${drainageData.highPondingRiskPct.toFixed(1)}%` : '--'}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600">Ponding Intensity</span>
                <span className="font-medium text-gray-700">{drainageData.hasGEEData ? `${drainageData.highPondingRiskPct.toFixed(1)}%` : '--'}</span>
              </div>
              <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden border border-gray-200">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${drainageData.hasGEEData ? Math.max(0, Math.min(100, drainageData.highPondingRiskPct)) : 0}%`,
                    backgroundColor: drainageData.highPondingRiskPct >= 20 ? '#ef4444' : drainageData.highPondingRiskPct >= 10 ? '#f59e0b' : '#22c55e',
                  }}
                />
              </div>
            </div>

            {drainageData.twiMean > 0 && (
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2 rounded-lg border border-gray-200 bg-gray-50">
                  <div className="text-xs text-gray-500 uppercase tracking-wide">TWI Mean</div>
                  <div className="text-sm font-semibold text-gray-900 mt-0.5">{drainageData.twiMean.toFixed(2)}</div>
                </div>
                <div className="p-2 rounded-lg border border-gray-200 bg-gray-50">
                  <div className="text-xs text-gray-500 uppercase tracking-wide">TWI P75</div>
                  <div className="text-sm font-semibold text-gray-900 mt-0.5">{drainageData.twiP75?.toFixed(2) || '0.00'}</div>
                </div>
                <div className="p-2 rounded-lg border border-gray-200 bg-gray-50">
                  <div className="text-xs text-gray-500 uppercase tracking-wide">TWI P90</div>
                  <div className="text-sm font-semibold text-gray-900 mt-0.5">{drainageData.twiP90?.toFixed(2) || '0.00'}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-500 italic px-1">
        Depressions % uses a strict ≥0.15m depth threshold from the 10m DEM. The map layer can visually emphasize shallower low areas not counted in this metric.
      </p>

      {/* Hydric Soils Alert */}
      {drainageData.hydricPercent > 20 && (
        <div className="flex items-start gap-2 p-3 rounded-lg" style={{ backgroundColor: '#ecfeff', border: '1px solid #a5f3fc' }}>
          <Droplet className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#0891b2' }} />
          <div>
            <p className="text-xs font-semibold mb-1" style={{ color: '#155e75' }}>Hydric Soils Present</p>
            <p className="text-xs" style={{ color: '#155e75' }}>
              {drainageData.hydricPercent.toFixed(1)}% of field contains hydric soils ({drainageData.hydricSoils.toFixed(1)} acres).
            </p>
          </div>
        </div>
      )}

      {/* Drainage Class Distribution */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-2">Drainage Classes (SSURGO Component Summary)</h4>
        {drainageData.hasGEEData && drainageData.hasSSURGOData && (
          <p className="text-xs text-gray-500 mb-2">
            Bars use SSURGO component-weighted acreage. The map &quot;Drainage Class&quot; layer is a GEE raster product and may differ spatially.
          </p>
        )}
        <div className="space-y-2">
          {drainageData.drainageClasses.map((drainage: any) => (
            <div key={drainage.class}>
              <div className="flex items-center justify-between text-xs mb-1">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: drainage.color }} />
                  <span className="font-medium text-gray-700">{drainage.class}</span>
                </div>
                <span className="text-gray-600">{drainage.acres.toFixed(1)} ac</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${drainage.percent}%`,
                    backgroundColor: drainage.color
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-2">Recommendations</h4>
        <div className="flex flex-wrap gap-2 mb-2">
          {recommendationCounts.High > 0 && (
            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-red-100 text-red-700">
              {recommendationCounts.High} high priority
            </span>
          )}
          {recommendationCounts.Planning > 0 && (
            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-amber-100 text-amber-700">
              {recommendationCounts.Planning} planning
            </span>
          )}
          {recommendationCounts.Monitoring > 0 && (
            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-blue-100 text-blue-700">
              {recommendationCounts.Monitoring} monitoring
            </span>
          )}
          {recommendationCounts.Maintain > 0 && (
            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-green-100 text-green-700">
              {recommendationCounts.Maintain} maintain
            </span>
          )}
        </div>
        <div className="space-y-2">
          {Array.from(groupedRecommendations.values()).map((rec, idx: number) => (
            <div
              key={idx}
              className="flex items-start gap-2 p-3 rounded-lg border"
              style={{
                backgroundColor: rec.colors.bg,
                borderColor: rec.colors.border,
              }}
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: rec.colors.text }} />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: rec.colors.text }}>
                    {rec.priority}
                  </span>
                  {rec.priority !== 'Monitoring' && rec.priority !== 'Planning' && rec.category && (
                    <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded" style={{ backgroundColor: rec.colors.chipBg, color: rec.colors.text }}>
                      {rec.category}
                    </span>
                  )}
                </div>
                {rec.items.length === 1 && rec.priority !== 'Monitoring' && rec.priority !== 'Planning' ? (
                  <span className="text-xs" style={{ color: rec.colors.text }}>
                    {rec.items[0].text}
                  </span>
                ) : (
                  <ul className="list-disc pl-4 space-y-1">
                    {rec.items.map((item, itemIdx) => (
                      <li key={itemIdx} className="text-xs" style={{ color: rec.colors.text }}>
                        {rec.priority === 'Monitoring' || rec.priority === 'Planning'
                          ? `${item.category}: ${item.text}`
                          : item.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
