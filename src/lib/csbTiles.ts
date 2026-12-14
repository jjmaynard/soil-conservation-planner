// CSB 2018-2025 vector tile layer (PMTiles on Cloudflare R2) for Leaflet.
// Tiles use layer name `csb`, zoom 3-12; every feature carries all CSB attributes.

import type { LeafletLayerOptions, PaintRule } from 'protomaps-leaflet'
import { getRotationComplexity, ROTATION_COLORS } from '#utils/csbRotation'

export const CSB_PMTILES_URL =
  process.env.NEXT_PUBLIC_CSB_PMTILES_URL ||
  'https://pub-7cafdc22a1974e5388e4a2bde83d0dc8.r2.dev/csb/csb1825.pmtiles'

export const CSB_DATA_MAX_ZOOM = 12
/** Polygons are drawn from this zoom (lower zooms are too sparse to be useful). */
export const CSB_MIN_DISPLAY_ZOOM = 9
/** Field selection is only reliable at this zoom (lower zooms hold generalized features). */
export const CSB_MIN_SELECT_ZOOM = 12

export interface CsbTileFeatureProps {
  CSBID?: string
  CSBACRES?: number
  CNTY?: string
  STATEFIPS?: string
  CNTYFIPS?: string
  [key: string]: unknown
}

/** Which parts of the CSB layer are drawn. Read on every tile render. */
export interface CsbVisibility {
  boundaries: boolean
  rotation: boolean
}

/**
 * Create the Leaflet CSB layer: field outlines, plus a fill by crop-rotation
 * complexity (1 red monoculture ... 4+ blue diverse rotation).
 * The two are toggled independently: mutate `visibility`, then call `rerenderTiles()`.
 * Imports protomaps-leaflet lazily so nothing runs during SSR.
 */
export async function createCsbTileLayer(options: { opacity?: number; visibility: CsbVisibility }) {
  const { leafletLayer, LineSymbolizer, PolygonSymbolizer } = await import('protomaps-leaflet')
  const fillOpacity = options.opacity ?? 0.6
  const { visibility } = options

  const paintRules: PaintRule[] = [
    {
      dataLayer: 'csb',
      minzoom: CSB_MIN_DISPLAY_ZOOM,
      filter: () => visibility.rotation,
      symbolizer: new PolygonSymbolizer({
        fill: (_z, f) => ROTATION_COLORS[getRotationComplexity((f?.props ?? {}) as Record<string, unknown>)],
        opacity: fillOpacity,
        perFeature: true,
      }),
    },
    {
      dataLayer: 'csb',
      minzoom: CSB_MIN_DISPLAY_ZOOM,
      filter: () => visibility.boundaries,
      symbolizer: new LineSymbolizer({
        // Dark outlines vanish on imagery, so use orange when there is no fill
        color: () => (visibility.rotation ? '#1f2937' : '#FF6B35'),
        width: () => (visibility.rotation ? 0.6 : 1.2),
        opacity: 0.8,
        perFeature: true,
      }),
    },
  ]

  const layerOptions: LeafletLayerOptions = {
    url: CSB_PMTILES_URL,
    maxDataZoom: CSB_DATA_MAX_ZOOM,
    paintRules,
    labelRules: [],
    attribution: 'USDA NASS Crop Sequence Boundaries 2018-2025',
    maxZoom: 22,
  }
  return leafletLayer(layerOptions)
}

export type CsbTileLayer = Awaited<ReturnType<typeof createCsbTileLayer>>

/** Attributes of the CSB field under a point, from already-loaded tile data (no network). */
export function queryCsbPropsAt(layer: CsbTileLayer, lat: number, lng: number): CsbTileFeatureProps | null {
  // Results are keyed by data-source name (empty for a single `url` source), not by tile layer name.
  for (const picked of layer.queryTileFeaturesDebug(lng, lat, 0).values()) {
    const hit = picked.find((p) => p.layerName === 'csb')
    if (hit) return hit.feature.props as CsbTileFeatureProps
  }
  return null
}
