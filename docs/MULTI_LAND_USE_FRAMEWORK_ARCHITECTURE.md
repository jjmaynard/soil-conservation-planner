# Multi-Land Use Soil Conservation Framework - Architecture

## Executive Summary

This document defines the complete architecture for expanding the Soil Conservation Explorer from a cropland-focused tool to a comprehensive, multi-land use decision support system covering cropland, forestry, rangeland, wetlands, developed lands, and natural areas.

**Architecture Approach**: This system uses a **lightweight, API-first architecture** that fetches data from authoritative external sources (USDA EDIT, USFS FIA, EPA, NRCS APIs) with intelligent caching, rather than storing reference data locally. This results in:
- **98% smaller database** (<100 MB vs. 10+ GB)
- **Always-current data** from USDA/USFS/EPA sources
- **Zero maintenance** for reference data updates
- **Resilient operation** with automatic retry and fallback logic

## Table of Contents

1. [System Architecture](#system-architecture)
2. [API-First Architecture](#api-first-architecture) ⭐ NEW
3. [Data Models](#data-models)
4. [Component Hierarchy](#component-hierarchy)
5. [State Management](#state-management)
6. [API Design](#api-design)
7. [Tab Adaptation System](#tab-adaptation-system)
8. [Analysis Engine](#analysis-engine)
9. [Recommendation System](#recommendation-system)
10. [External API Integration](#external-api-integration) ⭐ NEW

---

## System Architecture

### High-Level Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    Landing Page                              │
│                 /field-analysis                              │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│              Land Type Selection                             │
│  [Cropland] [Forestry] [Rangeland] [Wetland] [Urban] [Natural]│
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│           Use Case Selection (Land Type Specific)            │
│  e.g., Cropland: Erosion | Production | Water | Compliance   │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│              Field Selection Interface                       │
│           Browse | Draw | Upload                             │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│         Analysis Processing & Display                        │
│    Tabs filtered by Land Type + Use Case                     │
│    Parameters adapted for Land Type context                  │
│    ⭐ Data fetched from External APIs (cached)               │
│    Recommendations tailored to management objectives         │
└─────────────────────────────────────────────────────────────┘
```

### System Layers

#### 1. Presentation Layer
- Next.js pages and components
- Responsive UI with Tailwind CSS
- Interactive maps (Mapbox/Leaflet)
- Data visualization (Recharts/D3)
- Data source attribution (USDA/USFS/EPA badges) ⭐

#### 2. Business Logic Layer
- Use case filtering and routing
- Tab adaptation logic
- Analysis orchestration
- Recommendation generation
- ⭐ API response transformation and caching

#### 3. API Integration Layer ⭐ NEW
- Resilient fetch with retry logic
- Intelligent caching system (7-365 days by data type)
- Rate limiting
- API health monitoring
- Fallback to stale cache on failures
- Multiple external API clients (EDIT, FIA, SSURGO, etc.)

#### 4. Data Access Layer (Lightweight) ⭐
- Minimal PostgreSQL database (<100 MB)
- Configuration data only (not reference data)
- User session tracking
- API response cache
- Spatial field boundaries (PostGIS)

#### 5. External Services Layer ⭐
- USDA EDIT API (ecological sites)
- USFS FIA DataMart (forestry data)
- NRCS SSURGO (soil properties)
- ARS RUSLE2 (erosion factors)
- USFWS NWI (wetland features)
- EPA BMP Database (stormwater practices)
- NRCS Practice Standards
- NRCS Hydric Soils List

---

## API-First Architecture

### Overview

The system uses a **lightweight, API-first architecture** where reference data is fetched from authoritative external sources rather than stored locally. This approach provides:

- **Always-current data** from USDA, USFS, and EPA
- **98% smaller database** (<100 MB vs. 10+ GB)
- **Zero maintenance** for reference data updates
- **Authoritative sources** reducing liability
- **Scalable** - easy to add new APIs

### Core Principles

1. **Configuration, Not Data**: Database stores only configuration (land types, use cases, parameters)
2. **Cache Aggressively**: Cache stable data for 7-365 days
3. **Fail Gracefully**: Multiple fallback strategies (stale cache, estimation)
4. **Monitor Everything**: Track API health, cache performance, response times
5. **Transparent Sources**: Always show data provenance to users

### Lightweight Database Schema

Only **7 tables** for configuration (vs. 20+ in heavy approach):

```sql
-- 1. Land types configuration (6 rows)
CREATE TABLE land_types (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(100),
  icon VARCHAR(50),
  color VARCHAR(20),
  enabled BOOLEAN DEFAULT true
);

-- 2. Use cases (31 rows)
CREATE TABLE use_cases (
  id VARCHAR(50) PRIMARY KEY,
  land_type_id VARCHAR(20) REFERENCES land_types(id),
  name VARCHAR(200),
  tab_ids TEXT[],
  api_integrations JSONB,  -- Which APIs are needed
  enabled BOOLEAN DEFAULT true
);

-- 3. Tab configurations (32 rows)
CREATE TABLE tab_configs (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100),
  display_name VARCHAR(200),
  applicable_land_types TEXT[],
  api_provider VARCHAR(50),     -- 'edit', 'fia', 'ssurgo', etc.
  api_endpoint VARCHAR(500),     -- Endpoint template
  cache_duration INT,            -- Minutes
  enabled BOOLEAN DEFAULT true
);

-- 4. Land type parameters (interpretation rules only)
CREATE TABLE land_type_parameters (
  land_type_id VARCHAR(20),
  tab_id VARCHAR(50),
  interpretation_rules JSONB,
  thresholds JSONB,
  PRIMARY KEY (land_type_id, tab_id)
);

-- 5. Analysis sessions (user tracking)
CREATE TABLE analysis_sessions (
  session_id UUID PRIMARY KEY,
  user_id VARCHAR(100),
  land_type_id VARCHAR(20),
  use_case_id VARCHAR(50),
  field_geometry GEOMETRY(Polygon, 4326),
  ssurgo_mukeys TEXT[],          -- Reference to external data
  external_references JSONB,      -- API lookup IDs
  created_at TIMESTAMP DEFAULT NOW()
);

-- 6. API cache (temporary, auto-cleanup)
CREATE TABLE api_cache (
  cache_key VARCHAR(255) PRIMARY KEY,
  api_source VARCHAR(100),
  response_data JSONB,
  cached_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,
  hit_count INT DEFAULT 0
);

-- 7. User preferences (optional)
CREATE TABLE user_preferences (
  user_id VARCHAR(100) PRIMARY KEY,
  default_land_type VARCHAR(20),
  saved_fields JSONB,
  api_keys JSONB
);
```

### External API Providers

| API Provider | Purpose | Cache Duration | Land Types |
|-------------|---------|----------------|------------|
| **USDA EDIT** | Ecological site descriptions, forage production | 7 days | Rangeland |
| **USFS FIA** | Site index curves, species data, carbon factors | 30 days | Forestry |
| **NRCS SSURGO** | Soil properties, map units | 365 days | All |
| **ARS RUSLE2** | Erosion factors (R, K values) | 7 days | Cropland |
| **USFWS NWI** | Wetland features, spatial data | 90 days | Wetland |
| **EPA BMP** | Stormwater practices, design criteria | 90 days | Developed |
| **NRCS Practices** | Conservation practice standards | 30 days | Cropland |
| **NRCS Hydric** | Hydric soil indicators | 30 days | Wetland |

### Resilient Fetch Pattern

```typescript
// src/lib/api/resilient-fetch.ts

/**
 * Core API fetch with retry, caching, and fallback
 */
export async function resilientFetch<T>(
  apiSource: string,
  url: string,
  options: {
    cacheKey?: string;
    useCache?: boolean;
    retries?: number;
    timeout?: number;
    fallbackToStale?: boolean;
  } = {}
): Promise<T> {
  
  const {
    cacheKey = generateCacheKey(url),
    useCache = true,
    retries = 3,
    timeout = 10000,
    fallbackToStale = true
  } = options;

  // 1. Check cache first
  if (useCache) {
    const cached = await checkCache(apiSource, cacheKey);
    if (cached && !isCacheExpired(cached)) {
      return cached.response_data as T;
    }
  }

  // 2. Try API with retries
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      await checkRateLimit(apiSource);
      
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeout)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      
      // Cache successful response
      if (useCache) {
        await cacheAPIResponse(
          apiSource,
          cacheKey,
          data,
          getCacheDuration(apiSource)
        );
      }

      return data as T;
      
    } catch (error) {
      if (attempt === retries - 1) break;
      await sleep(Math.pow(2, attempt) * 1000); // Exponential backoff
    }
  }

  // 3. Fallback to stale cache
  if (fallbackToStale) {
    const staleCache = await checkCache(apiSource, cacheKey);
    if (staleCache) {
      console.warn('Using stale cache due to API failure');
      return staleCache.response_data as T;
    }
  }

  throw new Error('All retry attempts failed');
}
```

### API Client Example (EDIT)

```typescript
// src/lib/api/clients/edit.ts

import { resilientFetch } from '../resilient-fetch';

const EDIT_BASE = 'https://edit.jornada.nmsu.edu/services';

/**
 * Get ecological site from USDA EDIT API
 */
export async function getEcologicalSite(
  siteId: string
): Promise<EcologicalSite> {
  
  const url = `${EDIT_BASE}/descriptions/esd/${siteId}`;
  
  const rawData = await resilientFetch<any>('edit', url, {
    cacheKey: `esd_${siteId}`,
    useCache: true,
    fallbackToStale: true
  });

  // Transform EDIT response to internal format
  return {
    siteId: rawData.id,
    siteName: rawData.name,
    productionData: {
      favorableYear: rawData.production.favorable,
      normalYear: rawData.production.normal,
      unfavorableYear: rawData.production.unfavorable,
      units: 'lbs/acre/year'
    },
    // ... rest of transformation
  };
}
```

### Cache Management

```typescript
// src/lib/api/cache.ts

/**
 * Check cache for existing data
 */
export async function checkCache(
  apiSource: string,
  cacheKey: string
): Promise<CachedData | null> {
  
  const result = await query(`
    SELECT response_data, cached_at, expires_at, hit_count
    FROM api_cache
    WHERE cache_key = $1 AND api_source = $2
  `, [cacheKey, apiSource]);

  return result.rows[0] || null;
}

/**
 * Store API response in cache
 */
export async function cacheAPIResponse(
  apiSource: string,
  cacheKey: string,
  data: any,
  durationMinutes: number
): Promise<void> {
  
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + durationMinutes);

  await query(`
    INSERT INTO api_cache (cache_key, api_source, response_data, expires_at)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (cache_key) 
    DO UPDATE SET 
      response_data = $3,
      cached_at = NOW(),
      expires_at = $4,
      hit_count = 0
  `, [cacheKey, apiSource, JSON.stringify(data), expiresAt]);
}

/**
 * Clean expired cache (run periodically)
 */
export async function cleanExpiredCache(): Promise<number> {
  const result = await query(`
    DELETE FROM api_cache WHERE expires_at < NOW()
  `);
  return result.rowCount || 0;
}
```

### Data Flow: API-First Pattern

```
┌─────────────────────────────────────────────────────────────┐
│                User Requests Analysis                        │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│         Next.js API Route Handler                           │
│         /api/rangeland/forage-production                    │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│         Analysis Function                                   │
│         calculateForageProduction()                         │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
          ┌──────────┴──────────┐
          │                     │
          ▼                     ▼
┌──────────────────┐   ┌──────────────────────┐
│  Check Cache     │   │ Need Eco Site ID?    │
│  (80% hit rate)  │   │ Query SSURGO         │
└─────┬────────────┘   └──────────┬───────────┘
      │ HIT                        │
      │                            │ ecoclassid
      │                            ▼
      │                   ┌──────────────────────┐
      │                   │  Call EDIT API       │
      │                   │  getEcologicalSite() │
      │                   └──────────┬───────────┘
      │                              │
      │                              │ MISS (20%)
      │                              ▼
      │                   ┌──────────────────────┐
      │                   │  Fetch from USDA     │
      │                   │  EDIT API            │
      │                   │  (800ms)             │
      │                   └──────────┬───────────┘
      │                              │
      │                              │ SUCCESS
      │                              ▼
      │                   ┌──────────────────────┐
      │                   │  Cache Response      │
      │                   │  (7 days)            │
      │                   └──────────┬───────────┘
      │                              │
      └──────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│         Transform & Calculate                               │
│         - Apply interpretation rules                        │
│         - Calculate metrics                                 │
│         - Generate recommendations                          │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│         Return Results to User                              │
│         - Show data source (USDA EDIT)                      │
│         - Display cache status                              │
│         - Link to EDIT reference sheet                      │
└─────────────────────────────────────────────────────────────┘
```

### Error Handling Strategy

```typescript
// Fallback hierarchy
try {
  // 1. Fresh API call (primary)
  return await fetchFromAPI();
} catch (error) {
  // 2. Valid cache (within expiry)
  const cached = await checkCache();
  if (cached) return cached;
  
  // 3. Stale cache (expired but better than nothing)
  const stale = await checkStaleCache();
  if (stale) {
    console.warn('Using stale data');
    return stale;
  }
  
  // 4. Estimated values (where safe)
  if (canEstimate()) {
    console.warn('Using estimated values');
    return estimateValues();
  }
  
  // 5. Graceful error to user
  throw new UserFacingError(
    'Unable to fetch data from USDA. Please try again later.'
  );
}
```

### Benefits of API-First Architecture

| Aspect | Heavy Database | API-First | Improvement |
|--------|---------------|-----------|-------------|
| **Database Size** | 10-15 GB | <100 MB | 98% reduction |
| **Data Freshness** | Annual updates | Real-time | Always current |
| **Maintenance** | 40 hrs/year | 2 hrs/year | 95% reduction |
| **Data Authority** | Copied data | Direct from USDA | Authoritative |
| **Initial Setup** | Complex seeding | Simple config | 80% faster |
| **Scalability** | Vertical (storage) | Horizontal (caching) | Better |
| **Add New Data** | Database migration | Add API client | 10x faster |

### Monitoring & Observability

```typescript
// Track these metrics
interface APIMetrics {
  // Performance
  responseTime: number;          // p50, p95, p99
  cacheHitRate: number;          // Target: >80%
  apiErrorRate: number;          // Target: <1%
  
  // Usage
  callsPerHour: number;
  callsByProvider: Record<string, number>;
  staleCacheFallbacks: number;
  
  // Health
  apiAvailability: Record<string, boolean>;
  rateLimitHits: number;
  timeout: number;
}
```

---

## Data Models

### Core TypeScript Interfaces

```typescript
// src/types/landUse.ts

/**
 * Primary land type categories
 */
export type LandType = 
  | 'cropland'
  | 'forestry'
  | 'rangeland'
  | 'wetland'
  | 'developed'
  | 'natural';

/**
 * Land type metadata and configuration
 */
export interface LandTypeConfig {
  id: LandType;
  name: string;
  displayName: string;
  description: string;
  icon: string;
  color: string; // Tailwind color class
  primaryResourceConcerns: string[];
  applicableEcologicalSites?: boolean;
  requiresSpecialAnalysis?: string[]; // e.g., ['wetland_delineation']
}

/**
 * Use case definition
 */
export interface UseCase {
  id: string;
  landType: LandType;
  name: string;
  shortName: string;
  description: string;
  objectives: string[];
  tabs: TabId[];
  estimatedTime: string; // e.g., "2-3 minutes"
  targetUsers: string[]; // e.g., ["farmers", "conservation planners"]
  keywords: string[];
  sortOrder: number;
  
  // ⭐ API Integration Requirements
  apiIntegrations?: {
    required_apis: Array<{
      api: 'edit' | 'fia' | 'ssurgo' | 'rusle2' | 'nwi' | 'epa' | 'nrcs_practices' | 'nrcs_hydric';
      endpoints: string[];
      fallback: 'use_cached_or_estimated' | 'required';
    }>;
  };
}

/**
 * Analysis tab configuration
 */
export interface TabConfig {
  id: TabId;
  name: string;
  displayName: string;
  description: string;
  icon?: string;
  applicableLandTypes: LandType[];
  component: React.ComponentType<TabProps>;
  dataRequirements: DataRequirement[];
  analysisType: AnalysisType;
  requiresUserInput?: boolean;
  
  // ⭐ API Integration
  apiProvider?: 'edit' | 'fia' | 'ssurgo' | 'rusle2' | 'nwi' | 'epa' | 'internal';
  apiEndpoint?: string;  // Template: "descriptions/esd/{ecoclassid}"
  cacheDuration?: number; // Minutes
}

/**
 * Tab IDs - comprehensive list
 */
export type TabId =
  // Universal tabs
  | 'soil'           // Soil composition/properties
  | 'erosion'        // Erosion risk assessment
  | 'drainage'       // Drainage characteristics
  | 'productivity'   // Land productivity
  | 'concerns'       // Resource concerns
  | 'practices'      // Conservation practices
  
  // Cropland-specific
  | 'svi'            // Soil Vulnerability Index
  | 'flow'           // Concentrated flow
  | 'drought'        // Drought risk
  | 'zones'          // Management zones
  
  // Forestry-specific
  | 'site_index'     // Forest site productivity
  | 'species'        // Species suitability
  | 'harvest'        // Harvest planning
  | 'carbon'         // Carbon sequestration
  
  // Rangeland-specific
  | 'forage'         // Forage productivity
  | 'grazing'        // Grazing management
  | 'ecological_site' // Ecological site description
  | 'condition'      // Range condition
  
  // Wetland-specific
  | 'hydric'         // Hydric soil indicators
  | 'hydrology'      // Hydrologic function
  | 'restoration'    // Restoration potential
  | 'buffer'         // Buffer zone planning
  
  // Developed/urban-specific
  | 'infiltration'   // Infiltration capacity
  | 'stormwater'     // Stormwater management
  | 'septic'         // Septic suitability
  | 'contamination'  // Contamination screening
  
  // Natural areas-specific
  | 'baseline'       // Baseline ecological assessment
  | 'invasive'       // Invasive species risk
  | 'trail'          // Trail sustainability
  | 'climate_adapt'; // Climate adaptation

/**
 * Analysis types
 */
export type AnalysisType = 
  | 'descriptive'    // Just presenting data
  | 'interpretive'   // Adding context/meaning
  | 'predictive'     // Modeling/forecasting
  | 'prescriptive';  // Providing recommendations

/**
 * Data requirements for analyses
 */
export interface DataRequirement {
  source: DataSource;
  required: boolean;
  fallbackStrategy?: 'default' | 'estimate' | 'skip';
}

export type DataSource =
  | 'ssurgo'
  | 'elevation'
  | 'climate'
  | 'satellite'
  | 'user_input'
  // ⭐ API Sources
  | 'edit_api'           // USDA EDIT ecological sites
  | 'fia_api'            // USFS FIA forestry data
  | 'rusle2_api'         // ARS RUSLE2 erosion
  | 'nwi_api'            // USFWS wetlands
  | 'epa_api'            // EPA stormwater
  | 'nrcs_practices_api' // NRCS practices
  | 'nrcs_hydric_api';   // NRCS hydric soils

/**
 * Land type specific parameters
 */
export interface LandTypeParameters {
  landType: LandType;
  tabId: TabId;
  parameters: Record<string, any>;
  interpretationRules: InterpretationRule[];
  thresholds: Record<string, Threshold>;
}

export interface InterpretationRule {
  condition: string; // e.g., "slope > 8 && kFactor > 0.32"
  interpretation: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  recommendation?: string;
}

export interface Threshold {
  low?: number;
  medium?: number;
  high?: number;
  units: string;
  description: string;
}

/**
 * Analysis session state
 */
export interface AnalysisSession {
  sessionId: string;
  userId?: string;
  landType: LandType;
  useCase: UseCase;
  fieldGeometry: GeoJSON.Geometry;
  fieldArea: number; // acres
  location: {
    state: string;
    county: string;
    mlra?: string;
  };
  soilData: SoilData;
  
  // ⭐ API Data References (not full data)
  externalReferences?: {
    ssurgoMukeys: string[];
    ecologicalSiteId?: string;
    fiaPlotIds?: string[];
    nwiFeatureIds?: string[];
  };
  
  analysisResults: Record<TabId, AnalysisResult>;
  recommendations: Recommendation[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Soil data from SSURGO/gSSURGO
 */
export interface SoilData {
  mapUnits: MapUnit[];
  dominantComponent?: Component;
  areaWeightedProperties: Record<string, number>;
  restrictiveFeatures?: RestrictiveFeature[];
}

export interface MapUnit {
  mukey: string;
  musym: string;
  muname: string;
  acres: number;
  percent: number;
  components: Component[];
}

export interface Component {
  cokey: string;
  compname: string;
  comppct_r: number;
  slope_r: number;
  hydricRating: string;
  drainageClass: string;
  taxorder: string;
  taxsubgrp: string;
  ecoclassid?: string;
  horizons: Horizon[];
  properties: Record<string, any>;
}

export interface Horizon {
  hzname: string;
  hzdept_r: number;
  hzdepb_r: number;
  texture: string;
  sandtotal_r?: number;
  silttotal_r?: number;
  claytotal_r?: number;
  om_r?: number;
  ph1to1h2o_r?: number;
  ksat_r?: number;
  awc_r?: number;
  kffact?: number;
}

/**
 * Analysis result structure
 */
export interface AnalysisResult {
  tabId: TabId;
  landType: LandType;
  status: 'pending' | 'processing' | 'complete' | 'error';
  data: any;
  interpretation: string;
  visualizations: Visualization[];
  metadata: {
    processedAt: Date;
    dataQuality: 'high' | 'medium' | 'low';
    confidence: number; // 0-100
    limitations?: string[];
  };
}

export interface Visualization {
  type: 'map' | 'chart' | 'table' | 'gauge' | 'text';
  title: string;
  data: any;
  config?: Record<string, any>;
}

/**
 * Recommendation system
 */
export interface Recommendation {
  id: string;
  category: RecommendationCategory;
  priority: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  rationale: string;
  practiceCode?: string; // NRCS practice code
  estimatedCost?: CostEstimate;
  expectedBenefits: string[];
  implementation: {
    timing: string;
    steps: string[];
    considerations: string[];
  };
  applicableTo: {
    landType: LandType;
    conditions: string[];
  };
  resources: Resource[];
}

export type RecommendationCategory =
  | 'erosion_control'
  | 'water_management'
  | 'productivity_improvement'
  | 'habitat_enhancement'
  | 'compliance'
  | 'soil_health';

export interface CostEstimate {
  low: number;
  high: number;
  unit: 'acre' | 'linear_foot' | 'structure' | 'total';
  currency: 'USD';
  year: number;
  source: string;
}

export interface Resource {
  type: 'document' | 'website' | 'contact' | 'tool';
  title: string;
  url?: string;
  description: string;
}
```

### Database Schema (PostgreSQL + PostGIS)

```sql
-- Land Types Configuration
CREATE TABLE land_types (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(10),
  color VARCHAR(50),
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Use Cases
CREATE TABLE use_cases (
  id VARCHAR(50) PRIMARY KEY,
  land_type_id VARCHAR(20) REFERENCES land_types(id),
  name VARCHAR(200) NOT NULL,
  short_name VARCHAR(100),
  description TEXT,
  objectives JSONB, -- Array of objectives
  tab_ids TEXT[], -- Array of tab IDs
  estimated_time VARCHAR(20),
  target_users TEXT[],
  keywords TEXT[],
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Tab Configurations
CREATE TABLE tab_configs (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(10),
  applicable_land_types TEXT[],
  analysis_type VARCHAR(20),
  data_requirements JSONB,
  requires_user_input BOOLEAN DEFAULT false,
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true
);

-- Land Type Specific Parameters
CREATE TABLE land_type_parameters (
  id SERIAL PRIMARY KEY,
  land_type_id VARCHAR(20) REFERENCES land_types(id),
  tab_id VARCHAR(50) REFERENCES tab_configs(id),
  parameters JSONB NOT NULL,
  interpretation_rules JSONB,
  thresholds JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(land_type_id, tab_id)
);

-- Analysis Sessions
CREATE TABLE analysis_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  land_type_id VARCHAR(20) REFERENCES land_types(id),
  use_case_id VARCHAR(50) REFERENCES use_cases(id),
  field_geometry GEOMETRY(Polygon, 4326) NOT NULL,
  field_area_acres DECIMAL(10, 2),
  state VARCHAR(2),
  county VARCHAR(100),
  mlra VARCHAR(10),
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP
);

-- Analysis Results
CREATE TABLE analysis_results (
  id SERIAL PRIMARY KEY,
  session_id UUID REFERENCES analysis_sessions(session_id) ON DELETE CASCADE,
  tab_id VARCHAR(50) REFERENCES tab_configs(id),
  status VARCHAR(20) DEFAULT 'pending',
  result_data JSONB,
  interpretation TEXT,
  visualizations JSONB,
  metadata JSONB,
  processed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Recommendations
CREATE TABLE recommendations (
  id SERIAL PRIMARY KEY,
  session_id UUID REFERENCES analysis_sessions(session_id) ON DELETE CASCADE,
  category VARCHAR(50),
  priority VARCHAR(20),
  title VARCHAR(200),
  description TEXT,
  rationale TEXT,
  practice_code VARCHAR(10),
  estimated_cost JSONB,
  expected_benefits TEXT[],
  implementation JSONB,
  applicable_to JSONB,
  resources JSONB,
  is_accepted BOOLEAN,
  user_notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- User Preferences
CREATE TABLE user_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id),
  default_land_type VARCHAR(20),
  preferred_units VARCHAR(10) DEFAULT 'imperial',
  analysis_depth VARCHAR(20) DEFAULT 'standard', -- quick, standard, comprehensive
  notification_settings JSONB,
  custom_thresholds JSONB,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Ecological Sites (for rangeland/natural areas)
CREATE TABLE ecological_sites (
  id VARCHAR(50) PRIMARY KEY,
  site_id VARCHAR(20) UNIQUE,
  site_name VARCHAR(200),
  mlra VARCHAR(10),
  state VARCHAR(2),
  description TEXT,
  soil_features JSONB,
  vegetation_description TEXT,
  production_data JSONB,
  reference_sheet_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT NOW()
);

-- NRCS Conservation Practices
CREATE TABLE conservation_practices (
  practice_code VARCHAR(10) PRIMARY KEY,
  practice_name VARCHAR(200) NOT NULL,
  category VARCHAR(50),
  description TEXT,
  applicable_land_types TEXT[],
  resource_concerns_addressed TEXT[],
  typical_cost_range JSONB,
  implementation_requirements TEXT[],
  maintenance_requirements TEXT[],
  nrcs_standard_url VARCHAR(500),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_analysis_sessions_user ON analysis_sessions(user_id);
CREATE INDEX idx_analysis_sessions_created ON analysis_sessions(created_at DESC);
CREATE INDEX idx_analysis_sessions_geom ON analysis_sessions USING GIST(field_geometry);
CREATE INDEX idx_analysis_results_session ON analysis_results(session_id);
CREATE INDEX idx_recommendations_session ON recommendations(session_id);
CREATE INDEX idx_use_cases_land_type ON use_cases(land_type_id);
```

---

## Component Hierarchy

### Page Structure

```
src/pages/
├── field-analysis/
│   ├── index.tsx                 # Entry point - Land type selection
│   ├── [landType]/
│   │   └── index.tsx             # Use case selection for land type
│   └── [sessionId]/
│       └── index.tsx             # Analysis results display
│
├── api/
│   ├── analysis/
│   │   ├── initialize.ts         # Create new analysis session
│   │   ├── process.ts            # Process field analysis
│   │   ├── [tabId].ts            # Individual tab analysis
│   │   └── recommendations.ts    # Generate recommendations
│   ├── land-types/
│   │   └── index.ts              # Get all land types
│   ├── use-cases/
│   │   └── [landType].ts         # Get use cases for land type
│   └── soil-data/
│       └── query.ts              # Query SSURGO data
```

### Component Structure

```
src/components/
├── FieldAnalysis/
│   ├── LandTypeSelector/
│   │   ├── index.tsx
│   │   ├── LandTypeCard.tsx
│   │   └── LandTypeGrid.tsx
│   │
│   ├── UseCaseSelector/
│   │   ├── index.tsx
│   │   ├── UseCaseCard.tsx
│   │   ├── UseCaseComparison.tsx
│   │   └── BackToLandTypes.tsx
│   │
│   ├── FieldSelection/
│   │   ├── index.tsx
│   │   ├── BrowseMode.tsx
│   │   ├── DrawMode.tsx
│   │   ├── UploadMode.tsx
│   │   └── SelectionSummary.tsx
│   │
│   ├── AnalysisDisplay/
│   │   ├── index.tsx
│   │   ├── AnalysisHeader.tsx
│   │   ├── TabNavigation.tsx
│   │   ├── TabContent.tsx
│   │   ├── ProgressIndicator.tsx
│   │   └── SessionControls.tsx
│   │
│   ├── Tabs/
│   │   ├── Universal/
│   │   │   ├── SoilCompositionTab/
│   │   │   ├── ErosionRiskTab/
│   │   │   ├── DrainageTab/
│   │   │   ├── ProductivityTab/
│   │   │   ├── ResourceConcernsTab/
│   │   │   └── ConservationPracticesTab/
│   │   │
│   │   ├── Cropland/
│   │   │   ├── SVITab/
│   │   │   ├── ConcentratedFlowTab/
│   │   │   ├── DroughtRiskTab/
│   │   │   └── ManagementZonesTab/
│   │   │
│   │   ├── Forestry/
│   │   │   ├── SiteIndexTab/
│   │   │   ├── SpeciesSuitabilityTab/
│   │   │   ├── HarvestPlanningTab/
│   │   │   └── CarbonSequestrationTab/
│   │   │
│   │   ├── Rangeland/
│   │   │   ├── ForageProductivityTab/
│   │   │   ├── GrazingManagementTab/
│   │   │   ├── EcologicalSiteTab/
│   │   │   └── RangeConditionTab/
│   │   │
│   │   ├── Wetland/
│   │   │   ├── HydricSoilsTab/
│   │   │   ├── HydrologicFunctionTab/
│   │   │   ├── RestorationPotentialTab/
│   │   │   └── BufferZoneTab/
│   │   │
│   │   ├── Developed/
│   │   │   ├── InfiltrationTab/
│   │   │   ├── StormwaterTab/
│   │   │   ├── SepticSuitabilityTab/
│   │   │   └── ContaminationScreeningTab/
│   │   │
│   │   └── Natural/
│   │       ├── BaselineEcologicalTab/
│   │       ├── InvasiveSpeciesTab/
│   │       ├── TrailSustainabilityTab/
│   │       └── ClimateAdaptationTab/
│   │
│   ├── Recommendations/
│   │   ├── index.tsx
│   │   ├── RecommendationCard.tsx
│   │   ├── RecommendationFilters.tsx
│   │   ├── PracticeDetails.tsx
│   │   └── CostEstimator.tsx
│   │
│   └── Shared/
│       ├── MapViewer.tsx
│       ├── DataTable.tsx
│       ├── Chart.tsx
│       ├── SoilPropertyCard.tsx
│       ├── InterpretationBox.tsx
│       └── LoadingState.tsx
```

---

## State Management

### Context Providers

```typescript
// src/contexts/AnalysisContext.tsx

import { createContext, useContext, useReducer, ReactNode } from 'react';
import type { 
  LandType, 
  UseCase, 
  AnalysisSession, 
  AnalysisResult 
} from '@/types/landUse';

interface AnalysisState {
  landType: LandType | null;
  useCase: UseCase | null;
  session: AnalysisSession | null;
  results: Record<string, AnalysisResult>;
  isProcessing: boolean;
  error: string | null;
}

type AnalysisAction =
  | { type: 'SET_LAND_TYPE'; payload: LandType }
  | { type: 'SET_USE_CASE'; payload: UseCase }
  | { type: 'SET_SESSION'; payload: AnalysisSession }
  | { type: 'UPDATE_RESULT'; payload: { tabId: string; result: AnalysisResult } }
  | { type: 'SET_PROCESSING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'RESET' };

const initialState: AnalysisState = {
  landType: null,
  useCase: null,
  session: null,
  results: {},
  isProcessing: false,
  error: null,
};

function analysisReducer(state: AnalysisState, action: AnalysisAction): AnalysisState {
  switch (action.type) {
    case 'SET_LAND_TYPE':
      return { ...state, landType: action.payload };
    case 'SET_USE_CASE':
      return { ...state, useCase: action.payload };
    case 'SET_SESSION':
      return { ...state, session: action.payload };
    case 'UPDATE_RESULT':
      return {
        ...state,
        results: {
          ...state.results,
          [action.payload.tabId]: action.payload.result,
        },
      };
    case 'SET_PROCESSING':
      return { ...state, isProcessing: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

const AnalysisContext = createContext<{
  state: AnalysisState;
  dispatch: React.Dispatch<AnalysisAction>;
} | undefined>(undefined);

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(analysisReducer, initialState);

  return (
    <AnalysisContext.Provider value={{ state, dispatch }}>
      {children}
    </AnalysisContext.Provider>
  );
}

export function useAnalysis() {
  const context = useContext(AnalysisContext);
  if (!context) {
    throw new Error('useAnalysis must be used within AnalysisProvider');
  }
  return context;
}
```

### Custom Hooks

```typescript
// src/hooks/useLandTypes.ts
export function useLandTypes() {
  const [landTypes, setLandTypes] = useState<LandTypeConfig[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/land-types')
      .then(res => res.json())
      .then(data => setLandTypes(data))
      .finally(() => setLoading(false));
  }, []);

  return { landTypes, loading };
}

// src/hooks/useUseCases.ts
export function useUseCases(landType: LandType) {
  const [useCases, setUseCases] = useState<UseCase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!landType) return;
    
    fetch(`/api/use-cases/${landType}`)
      .then(res => res.json())
      .then(data => setUseCases(data))
      .finally(() => setLoading(false));
  }, [landType]);

  return { useCases, loading };
}

// src/hooks/useAdaptiveTabs.ts
export function useAdaptiveTabs(landType: LandType, useCase: UseCase) {
  const [tabs, setTabs] = useState<TabConfig[]>([]);

  useEffect(() => {
    // Filter tabs based on use case
    const filteredTabs = getAllTabs().filter(tab => 
      useCase.tabs.includes(tab.id) && 
      tab.applicableLandTypes.includes(landType)
    );

    // Adapt parameters for land type
    const adaptedTabs = filteredTabs.map(tab => ({
      ...tab,
      parameters: getLandTypeParameters(tab.id, landType),
      component: getTabComponent(tab.id, landType),
    }));

    setTabs(adaptedTabs);
  }, [landType, useCase]);

  return tabs;
}
```

---

## API Design

### REST Endpoints

```typescript
// GET /api/land-types
// Returns all available land types
interface LandTypesResponse {
  landTypes: LandTypeConfig[];
}

// GET /api/use-cases/:landType
// Returns use cases for a specific land type
interface UseCasesResponse {
  landType: string;
  useCases: UseCase[];
}

// POST /api/analysis/initialize
// Creates a new analysis session
interface InitializeAnalysisRequest {
  landType: LandType;
  useCaseId: string;
  geometry: GeoJSON.Geometry;
  userInputs?: Record<string, any>;
}

interface InitializeAnalysisResponse {
  sessionId: string;
  session: AnalysisSession;
}

// POST /api/analysis/process
// Processes all tabs for a session
interface ProcessAnalysisRequest {
  sessionId: string;
}

interface ProcessAnalysisResponse {
  sessionId: string;
  status: 'processing' | 'complete' | 'error';
  results: Record<TabId, AnalysisResult>;
  progress: number; // 0-100
}

// GET /api/analysis/:sessionId
// Retrieves analysis session and results
interface GetAnalysisResponse {
  session: AnalysisSession;
  results: Record<TabId, AnalysisResult>;
  recommendations: Recommendation[];
}

// POST /api/analysis/:sessionId/recommendations
// Generates recommendations for a session
interface GenerateRecommendationsResponse {
  recommendations: Recommendation[];
}
```

---

## Tab Adaptation System

### Configuration Registry

```typescript
// src/lib/tabRegistry.ts

import { LandType, TabId, LandTypeParameters } from '@/types/landUse';

/**
 * Central registry for land-type specific tab configurations
 */
export const tabParameterRegistry: Record<string, LandTypeParameters> = {
  // Erosion tab - different models by land type
  'erosion-cropland': {
    landType: 'cropland',
    tabId: 'erosion',
    parameters: {
      model: 'RUSLE2',
      displayUnits: 'tons/acre/year',
      criticalThreshold: 5,
      includeManagementFactors: true,
    },
    interpretationRules: [
      {
        condition: 'erosionRate > 5',
        interpretation: 'Soil loss exceeds tolerable (T) level. Conservation practices needed.',
        severity: 'high',
        recommendation: 'Consider contour farming, terraces, or conservation tillage',
      },
    ],
    thresholds: {
      low: { value: 2, units: 'tons/acre/year', description: 'Below T value' },
      medium: { value: 5, units: 'tons/acre/year', description: 'At T value' },
      high: { value: 10, units: 'tons/acre/year', description: 'Severe erosion risk' },
    },
  },
  
  'erosion-forestry': {
    landType: 'forestry',
    tabId: 'erosion',
    parameters: {
      model: 'Forest-RUSLE',
      displayUnits: 'tons/acre',
      criticalThreshold: 3,
      includeHarvestImpacts: true,
      recoveryPeriod: 10, // years
    },
    interpretationRules: [
      {
        condition: 'slope > 35 && harvestPlanned',
        interpretation: 'Steep slopes increase erosion risk during harvest operations.',
        severity: 'high',
        recommendation: 'Implement Best Management Practices for timber harvest',
      },
    ],
    thresholds: {
      low: { value: 1, units: 'tons/acre', description: 'Low risk' },
      medium: { value: 3, units: 'tons/acre', description: 'Moderate risk' },
      high: { value: 7, units: 'tons/acre', description: 'High risk during harvest' },
    },
  },

  'erosion-rangeland': {
    landType: 'rangeland',
    tabId: 'erosion',
    parameters: {
      model: 'RHEM',
      displayUnits: 'tons/acre/year',
      includeVegetationCover: true,
      grazingIntensity: 'user_input',
    },
    interpretationRules: [
      {
        condition: 'vegetationCover < 40 && slope > 10',
        interpretation: 'Low vegetation cover on slopes increases erosion risk.',
        severity: 'high',
        recommendation: 'Implement rotational grazing and rest periods',
      },
    ],
    thresholds: {
      low: { value: 1, units: 'tons/acre/year', description: 'Stable range' },
      medium: { value: 3, units: 'tons/acre/year', description: 'Declining condition' },
      high: { value: 6, units: 'tons/acre/year', description: 'Severe degradation' },
    },
  },

  // Add more tab-landtype combinations...
};

/**
 * Get parameters for a specific tab and land type
 */
export function getTabParameters(tabId: TabId, landType: LandType): LandTypeParameters {
  const key = `${tabId}-${landType}`;
  return tabParameterRegistry[key] || getDefaultParameters(tabId);
}

/**
 * Get component for a specific tab and land type
 */
export function getTabComponent(tabId: TabId, landType: LandType) {
  const componentMap = {
    // Erosion components
    'erosion-cropland': CroplandErosionTab,
    'erosion-forestry': ForestryErosionTab,
    'erosion-rangeland': RangelandErosionTab,
    
    // Productivity components
    'productivity-cropland': CropProductivityTab,
    'productivity-forestry': SiteIndexTab,
    'productivity-rangeland': ForageProductivityTab,
    
    // Add more mappings...
  };

  const key = `${tabId}-${landType}`;
  return componentMap[key] || GenericTab;
}
```

---

## Analysis Engine

### Processing Pipeline

```typescript
// src/lib/analysisEngine.ts

import type { AnalysisSession, TabId, AnalysisResult } from '@/types/landUse';

/**
 * Main analysis orchestrator
 */
export class AnalysisEngine {
  private session: AnalysisSession;

  constructor(session: AnalysisSession) {
    this.session = session;
  }

  /**
   * Process all tabs for the current use case
   */
  async processAll(): Promise<Record<TabId, AnalysisResult>> {
    const tabs = this.session.useCase.tabs;
    const results: Record<TabId, AnalysisResult> = {};

    // Process tabs in parallel where possible
    const processors = tabs.map(tabId => this.processTab(tabId));
    const analysisResults = await Promise.allSettled(processors);

    // Collect results
    tabs.forEach((tabId, index) => {
      const result = analysisResults[index];
      if (result.status === 'fulfilled') {
        results[tabId] = result.value;
      } else {
        results[tabId] = {
          tabId,
          landType: this.session.landType,
          status: 'error',
          data: null,
          interpretation: 'Analysis failed',
          visualizations: [],
          metadata: {
            processedAt: new Date(),
            dataQuality: 'low',
            confidence: 0,
            limitations: [result.reason?.message || 'Unknown error'],
          },
        };
      }
    });

    return results;
  }

  /**
   * Process a single tab
   */
  private async processTab(tabId: TabId): Promise<AnalysisResult> {
    const processor = this.getProcessor(tabId);
    return processor.analyze(this.session);
  }

  /**
   * Get the appropriate processor for a tab
   */
  private getProcessor(tabId: TabId): TabProcessor {
    const processorMap: Record<TabId, TabProcessor> = {
      soil: new SoilCompositionProcessor(),
      erosion: new ErosionProcessor(),
      drainage: new DrainageProcessor(),
      productivity: new ProductivityProcessor(),
      // ... more processors
    };

    return processorMap[tabId] || new GenericProcessor();
  }
}

/**
 * Base class for tab processors
 */
abstract class TabProcessor {
  abstract analyze(session: AnalysisSession): Promise<AnalysisResult>;

  protected async getSoilData(session: AnalysisSession) {
    // Query SSURGO/gSSURGO
    return session.soilData;
  }

  protected getParameters(tabId: TabId, landType: LandType) {
    return getTabParameters(tabId, landType);
  }

  protected applyInterpretation(
    data: any,
    rules: InterpretationRule[]
  ): string {
    for (const rule of rules) {
      if (this.evaluateCondition(rule.condition, data)) {
        return rule.interpretation;
      }
    }
    return 'No specific interpretation available.';
  }

  private evaluateCondition(condition: string, data: any): boolean {
    // Simple expression evaluation
    // In production, use a safe expression evaluator
    try {
      const func = new Function(...Object.keys(data), `return ${condition}`);
      return func(...Object.values(data));
    } catch {
      return false;
    }
  }
}

/**
 * Example: Erosion Processor
 */
class ErosionProcessor extends TabProcessor {
  async analyze(session: AnalysisSession): Promise<AnalysisResult> {
    const params = this.getParameters('erosion', session.landType);
    const soilData = await this.getSoilData(session);

    // Calculate erosion based on land type and model
    let erosionRate: number;
    
    switch (session.landType) {
      case 'cropland':
        erosionRate = await this.calculateRUSLE2(soilData, session);
        break;
      case 'forestry':
        erosionRate = await this.calculateForestRUSLE(soilData, session);
        break;
      case 'rangeland':
        erosionRate = await this.calculateRHEM(soilData, session);
        break;
      default:
        erosionRate = await this.calculateGenericErosion(soilData, session);
    }

    const interpretation = this.applyInterpretation(
      { erosionRate, slope: soilData.dominantComponent?.slope_r },
      params.interpretationRules
    );

    return {
      tabId: 'erosion',
      landType: session.landType,
      status: 'complete',
      data: {
        erosionRate,
        model: params.parameters.model,
        factors: {
          // R, K, LS, C, P factors etc.
        },
      },
      interpretation,
      visualizations: [
        {
          type: 'gauge',
          title: 'Annual Soil Loss',
          data: { value: erosionRate, max: 20, threshold: params.thresholds.medium },
        },
      ],
      metadata: {
        processedAt: new Date(),
        dataQuality: 'high',
        confidence: 85,
      },
    };
  }

  private async calculateRUSLE2(soilData: SoilData, session: AnalysisSession) {
    // RUSLE2 implementation
    return 0;
  }

  private async calculateForestRUSLE(soilData: SoilData, session: AnalysisSession) {
    // Forest RUSLE implementation
    return 0;
  }

  private async calculateRHEM(soilData: SoilData, session: AnalysisSession) {
    // RHEM implementation
    return 0;
  }

  private async calculateGenericErosion(soilData: SoilData, session: AnalysisSession) {
    // Generic erosion estimation
    return 0;
  }
}
```

---

## Recommendation System

```typescript
// src/lib/recommendationEngine.ts

import type { AnalysisSession, AnalysisResult, Recommendation } from '@/types/landUse';

export class RecommendationEngine {
  private session: AnalysisSession;
  private results: Record<string, AnalysisResult>;

  constructor(session: AnalysisSession, results: Record<string, AnalysisResult>) {
    this.session = session;
    this.results = results;
  }

  /**
   * Generate recommendations based on analysis results
   */
  async generateRecommendations(): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];

    // Analyze results for issues and opportunities
    const issues = this.identifyIssues();
    
    // Get applicable conservation practices
    const practices = await this.getApplicablePractices(issues);

    // Create recommendations
    for (const practice of practices) {
      const recommendation = this.createRecommendation(practice, issues);
      if (recommendation) {
        recommendations.push(recommendation);
      }
    }

    // Sort by priority
    return recommendations.sort((a, b) => {
      const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }

  private identifyIssues() {
    const issues: Array<{ type: string; severity: string; data: any }> = [];

    // Check erosion
    if (this.results.erosion?.data?.erosionRate > 5) {
      issues.push({
        type: 'erosion',
        severity: 'high',
        data: this.results.erosion.data,
      });
    }

    // Check drainage
    if (this.results.drainage?.data?.drainageClass === 'Poorly drained') {
      issues.push({
        type: 'drainage',
        severity: 'medium',
        data: this.results.drainage.data,
      });
    }

    // Add more issue detection logic...

    return issues;
  }

  private async getApplicablePractices(issues: any[]) {
    // Query conservation practices database
    const practiceIds = this.mapIssuesToPractices(issues);
    
    // Fetch from database
    return fetch(`/api/conservation-practices?ids=${practiceIds.join(',')}`)
      .then(res => res.json());
  }

  private mapIssuesToPractices(issues: any[]): string[] {
    const practiceMap = {
      erosion: ['329', '410', '484', '590'], // Terraces, contour farming, etc.
      drainage: ['554', '606'], // Drainage management, subsurface drain
      // ... more mappings
    };

    const practices = new Set<string>();
    issues.forEach(issue => {
      practiceMap[issue.type]?.forEach(code => practices.add(code));
    });

    return Array.from(practices);
  }

  private createRecommendation(practice: any, issues: any[]): Recommendation | null {
    // Create recommendation based on practice and issues
    return {
      id: `rec-${practice.practice_code}-${Date.now()}`,
      category: this.mapPracticeToCategory(practice),
      priority: this.determinePriority(practice, issues),
      title: practice.practice_name,
      description: practice.description,
      rationale: this.generateRationale(practice, issues),
      practiceCode: practice.practice_code,
      estimatedCost: practice.typical_cost_range,
      expectedBenefits: this.identifyBenefits(practice, issues),
      implementation: {
        timing: this.suggestTiming(practice),
        steps: practice.implementation_requirements,
        considerations: this.generateConsiderations(practice, this.session),
      },
      applicableTo: {
        landType: this.session.landType,
        conditions: this.getApplicableConditions(practice),
      },
      resources: [
        {
          type: 'document',
          title: 'NRCS Practice Standard',
          url: practice.nrcs_standard_url,
          description: 'Official conservation practice standard',
        },
      ],
    };
  }

  // Helper methods...
  private mapPracticeToCategory(practice: any): string {
    // Map practice to recommendation category
    return 'erosion_control';
  }

  private determinePriority(practice: any, issues: any[]): 'critical' | 'high' | 'medium' | 'low' {
    // Determine priority based on severity and practice effectiveness
    return 'high';
  }

  private generateRationale(practice: any, issues: any[]): string {
    // Generate rationale for recommendation
    return `This practice addresses identified ${issues.map(i => i.type).join(', ')} concerns.`;
  }

  private identifyBenefits(practice: any, issues: any[]): string[] {
    return practice.resource_concerns_addressed || [];
  }

  private suggestTiming(practice: any): string {
    // Suggest implementation timing
    return 'Before next growing season';
  }

  private generateConsiderations(practice: any, session: AnalysisSession): string[] {
    // Generate site-specific considerations
    return [];
  }

  private getApplicableConditions(practice: any): string[] {
    return [];
  }
}
```

---

## External API Integration

### API Client Architecture

All external API integrations follow a consistent pattern for reliability and maintainability.

#### API Provider Registry

```typescript
// src/config/api-providers.ts

export interface APIProvider {
  id: string;
  name: string;
  baseUrl: string;
  authType: 'none' | 'api_key' | 'oauth';
  defaultTimeout: number;
  defaultCacheDuration: number; // minutes
  rateLimit?: {
    requests: number;
    period: number; // seconds
  };
}

export const API_PROVIDERS: Record<string, APIProvider> = {
  edit: {
    id: 'edit',
    name: 'USDA EDIT',
    baseUrl: 'https://edit.jornada.nmsu.edu/services',
    authType: 'none',
    defaultTimeout: 10000,
    defaultCacheDuration: 10080, // 7 days
  },
  
  fia: {
    id: 'fia',
    name: 'USFS FIA DataMart',
    baseUrl: 'https://apps.fs.usda.gov/fia/datamart/API',
    authType: 'api_key',
    defaultTimeout: 15000,
    defaultCacheDuration: 43200, // 30 days
  },
  
  ssurgo: {
    id: 'ssurgo',
    name: 'NRCS SSURGO',
    baseUrl: 'https://sdmdataaccess.nrcs.usda.gov',
    authType: 'none',
    defaultTimeout: 20000,
    defaultCacheDuration: 525600, // 365 days
  },
  
  rusle2: {
    id: 'rusle2',
    name: 'ARS RUSLE2',
    baseUrl: 'https://fargo.nserl.purdue.edu/rusle2_dataweb',
    authType: 'none',
    defaultTimeout: 10000,
    defaultCacheDuration: 10080, // 7 days
  },
  
  nwi: {
    id: 'nwi',
    name: 'USFWS NWI',
    baseUrl: 'https://www.fws.gov/wetlands/arcgis/rest/services',
    authType: 'none',
    defaultTimeout: 10000,
    defaultCacheDuration: 129600, // 90 days
  },
  
  epa: {
    id: 'epa',
    name: 'EPA BMP Database',
    baseUrl: 'https://www.epa.gov/water-research',
    authType: 'none',
    defaultTimeout: 10000,
    defaultCacheDuration: 129600, // 90 days
  },
};
```

#### API Client Template

```typescript
// Example: src/lib/api/clients/template.ts

import { resilientFetch } from '../resilient-fetch';
import { API_PROVIDERS } from '@/config/api-providers';

const BASE_URL = API_PROVIDERS.edit.baseUrl;

export class APIClient {
  /**
   * Get data from API
   */
  async getData(id: string): Promise<DataType> {
    const url = `${BASE_URL}/endpoint/${id}`;
    
    const rawData = await resilientFetch<RawAPIResponse>(
      'edit',
      url,
      {
        cacheKey: `prefix_${id}`,
        useCache: true,
        fallbackToStale: true,
        retries: 3
      }
    );

    // Transform API response to internal format
    return this.transformResponse(rawData);
  }

  /**
   * Transform external API format to internal format
   */
  private transformResponse(raw: RawAPIResponse): DataType {
    return {
      id: raw.id,
      name: raw.name,
      // ... transformation logic
    };
  }
}
```

### Integration Points by Land Type

#### Rangeland
```typescript
// Uses USDA EDIT API
import { getEcologicalSite } from '@/lib/api/clients/edit';

const ecoSite = await getEcologicalSite(ecoclassid);
// Returns: Production data, species, grazing considerations
```

#### Forestry
```typescript
// Uses USFS FIA API
import { getSiteIndexCurves, getRegionalSpecies } from '@/lib/api/clients/fia';

const curves = await getSiteIndexCurves('PIPO', 'PNW');
const species = await getRegionalSpecies(lat, lon);
```

#### Cropland
```typescript
// Uses RUSLE2 and NRCS Practice APIs
import { getRFactor } from '@/lib/api/clients/rusle2';
import { getPracticeStandard } from '@/lib/api/clients/nrcs-practices';

const rFactor = await getRFactor(lat, lon);
const practice = await getPracticeStandard('329'); // No-till
```

#### Wetland
```typescript
// Uses NWI and NRCS Hydric Soils APIs
import { queryWetlands } from '@/lib/api/clients/nwi';
import { getHydricSoilsList } from '@/lib/api/clients/nrcs-hydric';

const wetlands = await queryWetlands(geometry);
const hydricSoils = await getHydricSoilsList('CO');
```

#### Developed/Urban
```typescript
// Uses EPA BMP Database
import { getBMPData, searchBMPs } from '@/lib/api/clients/epa';

const bmp = await getBMPData('rain_garden');
const suitable = await searchBMPs({ infiltrationRate: 0.5 });
```

#### Natural Areas
```typescript
// Uses NRCS state sources
import { getRareSoils } from '@/lib/api/clients/nrcs';

const rareSoils = await getRareSoils('CO');
```

### API Health Monitoring

```typescript
// Background job: Monitor API health
export async function monitorAPIHealth() {
  for (const [id, provider] of Object.entries(API_PROVIDERS)) {
    try {
      const start = Date.now();
      const response = await fetch(`${provider.baseUrl}/health`, {
        signal: AbortSignal.timeout(provider.defaultTimeout)
      });
      
      const latency = Date.now() - start;
      
      await recordMetric({
        api: id,
        status: response.ok ? 'up' : 'down',
        latency,
        timestamp: new Date()
      });
      
    } catch (error) {
      await recordMetric({
        api: id,
        status: 'down',
        error: error.message,
        timestamp: new Date()
      });
    }
  }
}
```

### Cache Warming Strategy

```typescript
// Proactively cache frequently-accessed data
export async function warmCache() {
  // Cache common ecological sites
  const commonSites = ['R042XY123CO', 'R048XY456WY', ...];
  for (const siteId of commonSites) {
    await getEcologicalSite(siteId);
  }
  
  // Cache regional species lists
  const regions = ['PNW', 'SE', 'NE', ...];
  for (const region of regions) {
    await getRegionalSpecies(region);
  }
}
```

---

## Summary

This API-first architecture provides a solid foundation for your multi-land use soil conservation system with:

✅ **Lightweight database** (<100 MB configuration only)  
✅ **External API integration** (8 authoritative sources)  
✅ **Intelligent caching** (80-95% hit rate target)  
✅ **Resilient operations** (retry, fallback, monitoring)  
✅ **Always-current data** (from USDA/USFS/EPA)  
✅ **Minimal maintenance** (no manual data updates)  
✅ **Scalable** (easy to add new APIs)  
✅ **Transparent** (clear data provenance)  

The architecture supports 6 land types, 31 use cases, and 32 adaptive analysis tabs while dramatically reducing storage requirements and maintenance burden.

For detailed implementation guidance, see:
- **API_FIRST_ARCHITECTURE.md** - Complete API system design
- **API_FIRST_UPDATE_GUIDE.md** - Migration guide
- **RANGELAND_API_MIGRATION_EXAMPLE.md** - Complete transformation example
- **Land-type specific guides** - API integration details per land type
