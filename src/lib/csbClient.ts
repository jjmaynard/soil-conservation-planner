// CSB field lookup against the R2-hosted PMTiles archive (no GEE).
// A click is resolved by decoding the zoom-12 tile under the point (all fields live there),
// then stitching the pieces of that field that were clipped at tile edges.
// Geometry is quantized (~2 m at z12); it is good for selection/editing, not for area overlays.

import Pbf from 'pbf'
import { PMTiles } from 'pmtiles'
import { VectorTile } from '@mapbox/vector-tile'
import turfArea from '@turf/area'
import turfBbox from '@turf/bbox'
import turfBooleanPointInPolygon from '@turf/boolean-point-in-polygon'
import turfCentroid from '@turf/centroid'
import { featureCollection, point as turfPoint } from '@turf/helpers'
import turfUnionModule from '@turf/union'
import type { Feature, MultiPolygon, Polygon } from 'geojson'
import type { CSBFieldDetails } from '#types/geeApi'
import { CSB_DATA_MAX_ZOOM, CSB_PMTILES_URL, type CsbTileFeatureProps } from '#lib/csbTiles'
import { analyzeCsbRotation } from '#utils/csbRotation'

type CsbFeature = Feature<Polygon | MultiPolygon, CsbTileFeatureProps>

// The repo's legacy @types/turf declares the v3 signature (two args); @turf/union 7 takes a FeatureCollection.
const turfUnion = turfUnionModule as unknown as (
  features: ReturnType<typeof featureCollection>,
) => Feature<Polygon | MultiPolygon> | null

const TILE_CACHE_MAX = 64
const MAX_STITCH_ROUNDS = 3

let archive: PMTiles | null = null
const tileCache = new Map<string, Promise<CsbFeature[]>>()

function getArchive(): PMTiles {
  if (!archive) archive = new PMTiles(CSB_PMTILES_URL)
  return archive
}

function lngLatToTile(lng: number, lat: number, z: number): { x: number; y: number } {
  const n = 2 ** z
  const latRad = (lat * Math.PI) / 180
  return {
    x: Math.min(n - 1, Math.max(0, Math.floor(((lng + 180) / 360) * n))),
    y: Math.min(
      n - 1,
      Math.max(0, Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n)),
    ),
  }
}

function tileBounds(x: number, y: number, z: number): [number, number, number, number] {
  const n = 2 ** z
  const lng = (tx: number) => (tx / n) * 360 - 180
  const lat = (ty: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * ty) / n))) * 180) / Math.PI
  return [lng(x), lat(y + 1), lng(x + 1), lat(y)] // west, south, east, north
}

function loadTileFeatures(x: number, y: number): Promise<CsbFeature[]> {
  const key = `${x}/${y}`
  const cached = tileCache.get(key)
  if (cached) return cached

  const promise = (async () => {
    const tile = await getArchive().getZxy(CSB_DATA_MAX_ZOOM, x, y)
    if (!tile) return []
    const layer = new VectorTile(new Pbf(tile.data)).layers.csb
    if (!layer) return []
    const out: CsbFeature[] = []
    for (let i = 0; i < layer.length; i++) {
      out.push(layer.feature(i).toGeoJSON(x, y, CSB_DATA_MAX_ZOOM) as unknown as CsbFeature)
    }
    return out
  })()

  promise.catch(() => tileCache.delete(key))
  tileCache.set(key, promise)
  if (tileCache.size > TILE_CACHE_MAX) {
    const oldest = tileCache.keys().next().value
    if (oldest) tileCache.delete(oldest)
  }
  return promise
}

/** Which neighbouring tiles (dx,dy) a clipped piece runs into, judged by its bbox vs the tile edge. */
function touchedNeighbours(piece: CsbFeature, x: number, y: number): Array<[number, number]> {
  const [w, s, e, n] = tileBounds(x, y, CSB_DATA_MAX_ZOOM)
  const eps = ((e - w) / 4096) * 2
  const [minX, minY, maxX, maxY] = turfBbox(piece)
  const dxs = [minX <= w + eps ? -1 : 0, maxX >= e - eps ? 1 : 0].filter((d) => d !== 0)
  const dys = [maxY >= n - eps ? -1 : 0, minY <= s + eps ? 1 : 0].filter((d) => d !== 0) // y grows southward
  const out: Array<[number, number]> = []
  for (const dx of [0, ...dxs]) for (const dy of [0, ...dys]) if (dx !== 0 || dy !== 0) out.push([dx, dy])
  return out
}

async function collectFieldPieces(csbId: string, x: number, y: number, seed: CsbFeature[]): Promise<CsbFeature[]> {
  const pieces = [...seed]
  const visited = new Set([`${x}/${y}`])
  let frontier: Array<{ piece: CsbFeature; x: number; y: number }> = seed.map((piece) => ({ piece, x, y }))

  for (let round = 0; round < MAX_STITCH_ROUNDS && frontier.length > 0; round++) {
    const next: typeof frontier = []
    const wanted = new Map<string, [number, number]>()
    for (const f of frontier) {
      for (const [dx, dy] of touchedNeighbours(f.piece, f.x, f.y)) {
        const nx = f.x + dx
        const ny = f.y + dy
        if (!visited.has(`${nx}/${ny}`)) wanted.set(`${nx}/${ny}`, [nx, ny])
      }
    }
    await Promise.all(
      [...wanted.entries()].map(async ([key, [nx, ny]]) => {
        visited.add(key)
        const features = await loadTileFeatures(nx, ny)
        for (const feature of features) {
          if (String(feature.properties?.CSBID) === csbId) {
            pieces.push(feature)
            next.push({ piece: feature, x: nx, y: ny })
          }
        }
      }),
    )
    frontier = next
  }
  return pieces
}

/** Merge clipped pieces into one Polygon (largest polygon wins if the union is still multi-part). */
function mergePieces(pieces: CsbFeature[]): Polygon {
  let merged: Feature<Polygon | MultiPolygon> | null = pieces[0]
  if (pieces.length > 1) {
    try {
      merged = turfUnion(featureCollection(pieces))
    } catch (error) {
      console.warn('[CSB] Could not union field pieces, using first piece:', error)
      merged = pieces[0]
    }
  }
  const geometry = (merged ?? pieces[0]).geometry
  if (geometry.type === 'Polygon') return geometry

  let best: Polygon = { type: 'Polygon', coordinates: geometry.coordinates[0] }
  let bestArea = -1
  for (const coordinates of geometry.coordinates) {
    const polygon: Polygon = { type: 'Polygon', coordinates }
    const area = turfArea({ type: 'Feature', properties: {}, geometry: polygon })
    if (area > bestArea) {
      best = polygon
      bestArea = area
    }
  }
  return best
}

/**
 * Resolve the CSB field under a point: attributes, stitched geometry and rotation analysis.
 * Returns null when no field covers the point.
 */
export async function getFieldAtPoint(lat: number, lng: number): Promise<CSBFieldDetails | null> {
  const { x, y } = lngLatToTile(lng, lat, CSB_DATA_MAX_ZOOM)
  const features = await loadTileFeatures(x, y)
  const point = turfPoint([lng, lat])
  const hit = features.find((f) => turfBooleanPointInPolygon(point, f))
  if (!hit) return null

  const props = hit.properties
  const csbId = String(props.CSBID)
  const seed = features.filter((f) => String(f.properties?.CSBID) === csbId)
  const pieces = await collectFieldPieces(csbId, x, y, seed)
  const geometry = mergePieces(pieces)
  const center = turfCentroid({ type: 'Feature', properties: {}, geometry }).geometry.coordinates

  return {
    clu_id: csbId,
    acres: Number(props.CSBACRES) || 0,
    state: String(props.STATEFIPS ?? ''),
    county: String(props.CNTY ?? ''),
    geometry: geometry as CSBFieldDetails['geometry'],
    centroid: { lat: center[1], lng: center[0] },
    properties: props,
    ...analyzeCsbRotation(props),
  }
}
