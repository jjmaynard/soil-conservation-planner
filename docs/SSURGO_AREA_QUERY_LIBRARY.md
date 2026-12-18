# SSURGO Area Query Library for Next.js

Complete implementation for querying NRCS SSURGO soil data by user-delineated areas in Next.js applications.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [API Reference](#api-reference)
- [Examples](#examples)
- [Advanced Usage](#advanced-usage)
- [Performance Tips](#performance-tips)
- [Troubleshooting](#troubleshooting)

## 🌟 Overview

This library provides a TypeScript/JavaScript interface to the NRCS Soil Data Access (SDA) API for querying SSURGO (Soil Survey Geographic Database) data based on user-drawn polygons. It's optimized for Next.js applications with support for both server and client components.

### What is SSURGO?

SSURGO is the most detailed level of soil mapping produced by the National Cooperative Soil Survey. It contains information about soil as collected by soil scientists over the course of a century. Data includes:

- Map units and their spatial boundaries
- Soil components (soil series)
- Soil horizons and their properties
- Interpretations for various land uses

## ✨ Features

- **Four Query Modes:**
  - `mukey` - Map unit keys only (fastest)
  - `mupolygon` - Geometry with optional area calculation
  - `components` - Component-level data
  - `comprehensive` - Complete data including horizons and interpretations

- **Geometry Support:**
  - Leaflet Polygons
  - GeoJSON Polygons
  - Raw coordinate arrays
  - Automatic WKT conversion

- **React Hooks:**
  - `useSSURGOAreaQuery` - Basic hook
  - `useSSURGOAreaQueryWithCache` - With caching
  - `useSSURGOProgressiveQuery` - Progressive loading

- **Performance Features:**
  - Query timeout control
  - Request cancellation
  - Result caching
  - Progressive data loading

- **TypeScript Support:**
  - Full type definitions
  - IntelliSense support
  - Type-safe API

## 📦 Installation

### 1. Install Dependencies

```bash
npm install leaflet leaflet-draw
npm install -D @types/leaflet @types/leaflet-draw
```

### 2. Copy Library Files

Copy the following files to your Next.js project:

```
your-project/
├── lib/
│   └── ssurgo-area-query.ts
├── hooks/
│   └── useSSURGOAreaQuery.ts
└── components/
    └── SSURGOAreaQueryExample.tsx  (optional, for reference)
```

### 3. Add Leaflet CSS

In your `app/layout.tsx` or `_app.tsx`:

```tsx
import 'leaflet/dist/leaflet.css'
import 'leaflet-draw/dist/leaflet.draw.css'
```

## 🚀 Quick Start

### Basic Example

```tsx
'use client'

import { useSSURGOAreaQuery } from '@/hooks/useSSURGOAreaQuery'
import { useEffect, useRef } from 'react'
import L from 'leaflet'

export default function SoilMap() {
  const mapRef = useRef<L.Map | null>(null)
  const { data, loading, error, query } = useSSURGOAreaQuery()

  useEffect(() => {
    // Initialize map
    const map = L.map('map').setView([36.92, -119.72], 13)
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map)
    
    // Initialize drawing
    const drawnItems = new L.FeatureGroup()
    map.addLayer(drawnItems)
    
    const drawControl = new L.Control.Draw({
      draw: { polygon: true },
      edit: { featureGroup: drawnItems }
    })
    map.addControl(drawControl)
    
    // Handle polygon creation
    map.on(L.Draw.Event.CREATED, async (e: any) => {
      const polygon = e.layer
      drawnItems.addLayer(polygon)
      
      // Query SSURGO data
      await query(polygon, { what: 'components' })
    })
    
    mapRef.current = map
    
    return () => map.remove()
  }, [])

  return (
    <div>
      <div id="map" style={{ height: '600px' }}></div>
      
      {loading && <p>Loading soil data...</p>}
      {error && <p>Error: {error.message}</p>}
      {data && <pre>{JSON.stringify(data, null, 2)}</pre>}
    </div>
  )
}
```

## 📚 API Reference

### `querySSURGOByArea()`

Main query function for SSURGO data.

```typescript
async function querySSURGOByArea(
  geometry: L.Polygon | GeoJSON.Polygon | number[][],
  options?: SSURGOQueryOptions
): Promise<QueryResult>
```

#### Options

```typescript
interface SSURGOQueryOptions {
  what?: 'mukey' | 'mupolygon' | 'components' | 'comprehensive'
  geomIntersection?: boolean  // Clip geometry to intersection
  geomAcres?: boolean          // Calculate area in acres
  db?: 'SSURGO' | 'STATSGO'   // Database to query
  addFields?: string[]         // Additional fields from mapunit table
  timeout?: number             // Timeout in milliseconds (default: 45000)
}
```

#### Return Types

**mukey** - Returns array of:
```typescript
interface MapUnitBasic {
  mukey: string
  musym: string
  muname: string
}
```

**mupolygon** - Returns array of:
```typescript
interface MapUnitPolygon {
  mukey: string
  musym: string
  muname: string
  geom: string      // WKT geometry
  area_ac?: number  // Area in acres
}
```

**components** - Returns array of:
```typescript
interface MapUnitWithComponents {
  mukey: string
  musym: string
  muname: string
  components: Component[]
}

interface Component {
  cokey: string
  compname: string
  comppct_r: number
  majcompflag: string
  slope_r: number
  drainagecl: string
  hydricrating: string
  taxclname: string
  taxorder: string
  // ... additional fields
}
```

**comprehensive** - Returns array of:
```typescript
interface MapUnitComprehensive {
  mukey: string
  musym: string
  muname: string
  muacres: number
  areasymbol: string
  areaname: string
  components: ComponentComprehensive[]
}

interface ComponentComprehensive extends Component {
  horizons: Horizon[]
  interpretations: Interpretation[]
}
```

### React Hooks

#### `useSSURGOAreaQuery()`

Basic hook with state management.

```typescript
const { data, loading, error, query, reset } = useSSURGOAreaQuery()
```

#### `useSSURGOAreaQueryWithCache()`

Hook with automatic caching based on geometry and options.

```typescript
const { data, loading, error, query, reset, clearCache } = 
  useSSURGOAreaQueryWithCache()
```

#### `useSSURGOProgressiveQuery()`

Hook with progressive loading (mukeys first, then detailed data).

```typescript
const { mukeys, detailedData, loading, progress, error, query, reset } = 
  useSSURGOProgressiveQuery()
```

### Utility Functions

#### `geometryToWKT()`

Convert geometry to WKT format.

```typescript
const wkt = geometryToWKT(polygon)
// Returns: "POLYGON((-119.7 36.9, -119.6 36.9, ...))"
```

#### `wktToGeoJSON()`

Convert WKT to GeoJSON.

```typescript
const geojson = wktToGeoJSON(wktString)
```

#### `calculateTotalArea()`

Calculate total area from polygon results.

```typescript
const totalAcres = calculateTotalArea(mapUnitPolygons)
```

#### `filterByArea()`

Filter results by minimum area.

```typescript
const filtered = filterByArea(mapUnitPolygons, 5.0) // >= 5 acres
```

#### `exportToCSV()`

Export results to CSV format.

```typescript
const csv = exportToCSV(data)
```

## 💡 Examples

### Example 1: Simple Map Unit Query

```typescript
const polygon = /* your Leaflet polygon */
const results = await querySSURGOByArea(polygon, { what: 'mukey' })

console.log(`Found ${results.length} map units`)
results.forEach(mu => {
  console.log(`${mu.musym}: ${mu.muname}`)
})
```

### Example 2: Get Clipped Polygons with Area

```typescript
const results = await querySSURGOByArea(polygon, {
  what: 'mupolygon',
  geomIntersection: true,
  geomAcres: true
})

const totalArea = calculateTotalArea(results)
console.log(`Total area: ${totalArea.toFixed(2)} acres`)

// Filter to significant map units only
const significant = filterByArea(results, 1.0)
```

### Example 3: Comprehensive Soil Data

```typescript
const results = await querySSURGOByArea(polygon, {
  what: 'comprehensive'
})

results.forEach(mapUnit => {
  console.log(`Map Unit: ${mapUnit.muname}`)
  
  mapUnit.components.forEach(component => {
    console.log(`  Component: ${component.compname} (${component.comppct_r}%)`)
    console.log(`  Drainage: ${component.drainagecl}`)
    console.log(`  Horizons: ${component.horizons.length}`)
    
    component.horizons.forEach(hz => {
      console.log(`    ${hz.hzname}: ${hz.hzdept_r}-${hz.hzdepb_r} cm`)
    })
  })
})
```

### Example 4: Export to CSV

```typescript
const results = await querySSURGOByArea(polygon, { what: 'components' })

// Flatten data for CSV export
const flatData = results.flatMap(mu => 
  mu.components.map(comp => ({
    mukey: mu.mukey,
    musym: mu.musym,
    muname: mu.muname,
    compname: comp.compname,
    comppct: comp.comppct_r,
    slope: comp.slope_r,
    drainage: comp.drainagecl
  }))
)

const csv = exportToCSV(flatData)
const blob = new Blob([csv], { type: 'text/csv' })
const url = URL.createObjectURL(blob)

// Trigger download
const a = document.createElement('a')
a.href = url
a.download = 'ssurgo-data.csv'
a.click()
```

### Example 5: Progressive Loading with UI Updates

```typescript
const { mukeys, detailedData, loading, progress, query } = 
  useSSURGOProgressiveQuery()

const handleQuery = async (polygon: L.Polygon) => {
  await query(polygon)
}

return (
  <div>
    {loading && (
      <div>
        <p>Loading... {progress}%</p>
        <progress value={progress} max={100} />
      </div>
    )}
    
    {mukeys.length > 0 && !detailedData && (
      <p>Found {mukeys.length} map units, loading details...</p>
    )}
    
    {detailedData && (
      <div>Loaded detailed data for {detailedData.length} map units</div>
    )}
  </div>
)
```

### Example 6: With Leaflet Draw Integration

```tsx
import L from 'leaflet'
import 'leaflet-draw'

useEffect(() => {
  const map = L.map('map').setView([36.92, -119.72], 13)
  
  // Base layer
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map)
  
  // Drawn items
  const drawnItems = new L.FeatureGroup()
  map.addLayer(drawnItems)
  
  // Draw control
  const drawControl = new L.Control.Draw({
    draw: {
      polygon: {
        allowIntersection: false,
        showArea: true,
        metric: false,
        feet: true
      },
      rectangle: true,
      circle: false,
      circlemarker: false,
      marker: false,
      polyline: false
    },
    edit: {
      featureGroup: drawnItems,
      remove: true
    }
  })
  map.addControl(drawControl)
  
  // Events
  map.on(L.Draw.Event.CREATED, async (e: any) => {
    drawnItems.clearLayers()
    drawnItems.addLayer(e.layer)
    await query(e.layer, { what: 'comprehensive' })
  })
  
  map.on(L.Draw.Event.EDITED, async (e: any) => {
    const layers = Object.values(e.layers._layers)
    if (layers.length > 0) {
      await query(layers[0], { what: 'comprehensive' })
    }
  })
  
  map.on(L.Draw.Event.DELETED, () => {
    reset()
  })
  
  return () => map.remove()
}, [])
```

## 🔧 Advanced Usage

### Custom Query with Additional Fields

```typescript
const results = await querySSURGOByArea(polygon, {
  what: 'mupolygon',
  addFields: ['nationalmusym', 'mukind', 'mukey']
})
```

### Querying STATSGO Data

For generalized soil survey (1:250,000 scale):

```typescript
const results = await querySSURGOByArea(polygon, {
  what: 'mupolygon',
  db: 'STATSGO'
})
```

### Custom Timeout

```typescript
const results = await querySSURGOByArea(polygon, {
  what: 'comprehensive',
  timeout: 60000  // 60 seconds
})
```

### Server-Side Query (Next.js API Route)

```typescript
// app/api/ssurgo/route.ts
import { NextResponse } from 'next/server'
import { querySSURGOByArea } from '@/lib/ssurgo-area-query'

export async function POST(request: Request) {
  const { coordinates, options } = await request.json()
  
  try {
    const results = await querySSURGOByArea(coordinates, options)
    return NextResponse.json({ success: true, data: results })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
```

## ⚡ Performance Tips

### 1. Choose the Right Query Type

- **mukey**: Use when you only need map unit identifiers (fastest)
- **components**: Use when you need component data but not horizons
- **comprehensive**: Use only when you need complete data

### 2. Use Caching

```typescript
const { query, clearCache } = useSSURGOAreaQueryWithCache()

// Cache persists across re-renders
// Clear when no longer needed
useEffect(() => {
  return () => clearCache()
}, [])
```

### 3. Limit Area Size

Large polygons can return many map units. Consider:

```typescript
// Check polygon area before querying
const areaInAcres = L.GeometryUtil.geodesicArea(polygon.getLatLngs()[0]) * 0.000247105

if (areaInAcres > 10000) {
  alert('Area too large. Please draw a smaller polygon.')
  return
}
```

### 4. Progressive Loading

For large areas, use progressive loading:

```typescript
const { mukeys, detailedData, query } = useSSURGOProgressiveQuery()

// Show mukeys immediately while details load
```

### 5. Optimize Geometry

Simplify polygons before querying:

```typescript
// Using Turf.js
import * as turf from '@turf/turf'

const simplified = turf.simplify(geojsonPolygon, {
  tolerance: 0.0001,
  highQuality: false
})
```

## 🐛 Troubleshooting

### Common Issues

#### 1. "Query timed out"

**Solution**: Reduce polygon size or increase timeout

```typescript
await query(polygon, { timeout: 90000 }) // 90 seconds
```

#### 2. "No data found"

**Possible causes**:
- Polygon is outside SSURGO coverage area
- Polygon is too small
- Invalid geometry

**Solution**: Verify coordinates and polygon validity

```typescript
// Log WKT to verify
const wkt = geometryToWKT(polygon)
console.log('Querying with WKT:', wkt)
```

#### 3. Leaflet not defined in Next.js

**Solution**: Use dynamic import

```typescript
const LeafletMap = dynamic(() => import('@/components/LeafletMap'), {
  ssr: false
})
```

#### 4. TypeScript errors with Leaflet

**Solution**: Install type definitions

```bash
npm install -D @types/leaflet @types/leaflet-draw
```

#### 5. CORS errors

SDA API supports CORS, but if you encounter issues:

**Solution**: Create a Next.js API route as a proxy

```typescript
// app/api/sda-proxy/route.ts
export async function POST(request: Request) {
  const body = await request.text()
  
  const response = await fetch(
    'https://SDMDataAccess.sc.egov.usda.gov/Tabular/post.rest',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    }
  )
  
  const data = await response.text()
  return new Response(data)
}
```

### Performance Issues

If queries are slow:

1. **Reduce polygon complexity**: Simplify before querying
2. **Use mukey query first**: Then fetch details only if needed
3. **Implement debouncing**: Wait for user to finish drawing
4. **Cache results**: Use `useSSURGOAreaQueryWithCache`

### Data Quality Issues

- SSURGO coverage varies by location
- Some areas only have STATSGO (generalized) data
- Component percentages should sum to ~100% per map unit
- Null values are common in horizon properties

## 📖 Additional Resources

- [NRCS Soil Data Access](https://sdmdataaccess.nrcs.usda.gov)
- [SDA Tutorial](http://ncss-tech.github.io/AQP/soilDB/SDA-tutorial.html)
- [SSURGO Metadata](https://www.nrcs.usda.gov/resources/data-and-reports/ssurgo)
- [Web Soil Survey](https://websoilsurvey.nrcs.usda.gov/)

## 📄 License

Public Domain - Free to use for any purpose

## 🤝 Contributing

Contributions welcome! Please test thoroughly with various geometries and query types.

## ✅ Changelog

### v1.0.0 (2026-01-16)
- Initial release
- Support for all query types
- React hooks with caching
- Comprehensive TypeScript types
- Progressive loading support
