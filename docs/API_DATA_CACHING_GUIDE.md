# API & Static Data with Caching - Developer Guide

## Overview

This guide provides clear, concise documentation for the API-first data infrastructure that supports both real-time API calls and static JSON configuration files with intelligent browser-based caching.

## Architecture Components

```
┌─────────────────────────────────────────────────────────┐
│                    Your Component                        │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│              resilientFetch()                            │
│  • Automatic retry logic                                │
│  • Rate limiting                                         │
│  • Routes to API or static data                         │
└────────────┬───────────────────────┬────────────────────┘
             │                       │
             ▼                       ▼
    ┌────────────────┐      ┌─────────────────┐
    │  Real API      │      │  Static JSON    │
    │  • SSURGO      │      │  • NRCS         │
    │  • GEE RUSLE   │      │    Practices    │
    │  • CDL         │      │  • Hydric Soils │
    └────────┬───────┘      └────────┬────────┘
             │                       │
             └───────────┬───────────┘
                         ▼
                ┌─────────────────┐
                │  Browser Cache  │
                │  (LocalStorage) │
                └─────────────────┘
```

---

## Quick Start

### 1. Basic API Call with Caching

```typescript
import { resilientFetch } from '@/lib/api/resilient-fetch';
import { getCachedData, setCachedData } from '@/lib/api/cache';

async function fetchSoilData(mukey: string) {
  const cacheKey = `soil_data_${mukey}`;
  const cacheDuration = 7 * 24 * 60 * 60; // 7 days in seconds
  
  // Try cache first
  const cached = await getCachedData(cacheKey, cacheDuration);
  if (cached) {
    console.log('Cache hit!');
    return cached;
  }
  
  // Cache miss - fetch from API
  const data = await resilientFetch(
    'https://sdmdataaccess.sc.egov.usda.gov/tabular/post.rest',
    {
      method: 'POST',
      body: { query: `SELECT * FROM mapunit WHERE mukey = '${mukey}'` },
      sourceId: 'ssurgo',
      retries: 3
    }
  );
  
  // Save to cache
  await setCachedData(cacheKey, data, cacheDuration, 'ssurgo');
  
  return data;
}
```

### 2. Loading Static JSON Data

```typescript
import { loadStaticData } from '@/lib/api/static-data-loader';
import type { ConservationPractice } from '@/lib/api/static-data-loader';

async function getConservationPractices() {
  // Automatically loads from /config/data/nrcs-practices.json
  const practices = await loadStaticData<ConservationPractice[]>('nrcs_practices');
  return practices;
}
```

### 3. Unified Approach (Auto-detect API vs Static)

```typescript
import { resilientFetch } from '@/lib/api/resilient-fetch';

async function getData(sourceId: string) {
  // resilientFetch automatically detects if sourceId is API or static JSON
  const data = await resilientFetch('', { sourceId });
  return data;
}

// Works for both!
const ssurgoData = await getData('ssurgo'); // Calls real API
const practices = await getData('nrcs_practices'); // Loads static JSON
```

---

## Data Sources Registry

### Available Data Sources

| Source ID | Type | Description | Cache Duration |
|-----------|------|-------------|----------------|
| `ssurgo` | API ✅ | NRCS Soil Survey | 7 days |
| `gee_rusle` | API ✅ | Erosion calculations | 1 day |
| `cdl` | API ✅ | Cropland Data Layer | 1 year |
| `nwi` | WMS ⚠️ | Wetlands Inventory | 90 days |
| `nrcs_practices` | Static 📄 | Conservation Practices | 90 days |
| `nrcs_hydric_soils` | Static 📄 | Hydric Soils List | 90 days |
| `nrcs_plants` | Static 📄 | PLANTS Database | 90 days |
| `epa_bmp` | Static 📄 | EPA BMP Database | 90 days |
| `usda_edit` | Static 📄 | Ecological Sites | 90 days |
| `fia` | Static 📄 | Forest Inventory | 90 days |

### Querying the Registry

```typescript
import { getDataSource, isAPI, isStaticJSON, getDataSourcesByType } from '@/lib/api/providers/registry';

// Get specific data source
const source = getDataSource('ssurgo');
console.log(source.baseUrl); // https://sdmdataaccess.sc.egov.usda.gov
console.log(source.rateLimitPerMinute); // 60

// Check source type
if (isAPI('ssurgo')) {
  console.log('This is a real API');
}

if (isStaticJSON('nrcs_practices')) {
  console.log('This loads from static JSON');
}

// Get all APIs
const apis = getDataSourcesByType('api');
```

---

## Caching System

### Cache Operations

#### 1. Get Cached Data

```typescript
import { getCachedData } from '@/lib/api/cache';

const data = await getCachedData('my_cache_key', 3600); // 1 hour
if (data) {
  // Use cached data
} else {
  // Fetch fresh data
}
```

#### 2. Set Cached Data

```typescript
import { setCachedData } from '@/lib/api/cache';

await setCachedData(
  'my_cache_key',    // Unique key
  data,              // Data to cache
  3600,              // Duration in seconds
  'ssurgo',          // Optional: source ID
  '/properties'      // Optional: endpoint
);
```

#### 3. Stale Data Fallback

```typescript
import { getStaleData } from '@/lib/api/cache';

try {
  const data = await resilientFetch(url, options);
} catch (error) {
  // API failed - try to use stale cached data
  const staleData = await getStaleData('my_cache_key');
  if (staleData) {
    console.warn('Using expired cache due to API failure');
    return staleData;
  }
  throw error;
}
```

#### 4. Cache Invalidation

```typescript
import { invalidateCache, invalidateCacheBySource, clearAllCache } from '@/lib/api/cache';

// Invalidate specific key
await invalidateCache('soil_data_123456');

// Invalidate all cache for a data source
await invalidateCacheBySource('ssurgo');

// Clear all cache
await clearAllCache();
```

#### 5. Cache Cleanup

```typescript
import { cleanupExpiredCache } from '@/lib/api/cache';

// Remove all expired entries
const removed = await cleanupExpiredCache();
console.log(`Removed ${removed} expired entries`);
```

### Cache Statistics

```typescript
import { getCacheStats, listCacheKeys } from '@/lib/api/cache';

// Get overall stats
const stats = getCacheStats();
console.log(stats);
// {
//   totalEntries: 42,
//   totalSize: "1.23 KB",
//   totalHits: 156,
//   avgHitsPerEntry: "3.71",
//   expiredEntries: 3,
//   activeEntries: 39,
//   bySource: { ssurgo: { entries: 20, hits: 80 } },
//   percentFull: "0.02%"
// }

// List all cache keys
const keys = listCacheKeys();
keys.forEach(entry => {
  console.log(`${entry.key}: ${entry.sizeKB} KB, ${entry.hitCount} hits`);
});
```

---

## Common Patterns

### Pattern 1: Fetch with Cache Helper

```typescript
async function fetchWithCache<T>(
  cacheKey: string,
  fetchFn: () => Promise<T>,
  duration: number,
  sourceId?: string
): Promise<T> {
  // Try cache
  const cached = await getCachedData<T>(cacheKey, duration);
  if (cached) return cached;
  
  // Fetch fresh
  const data = await fetchFn();
  
  // Cache it
  await setCachedData(cacheKey, data, duration, sourceId);
  
  return data;
}

// Usage
const soilData = await fetchWithCache(
  'soil_123',
  () => resilientFetch(url, { sourceId: 'ssurgo' }),
  604800, // 7 days
  'ssurgo'
);
```

### Pattern 2: Resilient Fetch with Fallback

```typescript
async function fetchWithFallback<T>(
  cacheKey: string,
  url: string,
  options: any
): Promise<T> {
  try {
    // Try fresh fetch
    const data = await resilientFetch<T>(url, options);
    await setCachedData(cacheKey, data, 86400);
    return data;
  } catch (error) {
    console.error('API failed, trying stale cache:', error);
    
    // Try stale cache
    const stale = await getStaleData<T>(cacheKey);
    if (stale) return stale;
    
    throw new Error('No data available: API failed and no cache exists');
  }
}
```

### Pattern 3: Batch Fetch with Parallel Caching

```typescript
async function fetchMultipleSoils(mukeys: string[]) {
  const promises = mukeys.map(async (mukey) => {
    const cacheKey = `soil_${mukey}`;
    
    // Check cache
    const cached = await getCachedData(cacheKey, 604800);
    if (cached) return { mukey, data: cached, source: 'cache' };
    
    // Fetch from API
    const data = await resilientFetch(url, { 
      body: { mukey },
      sourceId: 'ssurgo'
    });
    
    // Cache it
    await setCachedData(cacheKey, data, 604800, 'ssurgo');
    
    return { mukey, data, source: 'api' };
  });
  
  return await Promise.all(promises);
}
```

### Pattern 4: Static Data with Filtering

```typescript
import { loadStaticData } from '@/lib/api/static-data-loader';
import type { ConservationPractice } from '@/lib/api/static-data-loader';

async function findPracticesByLandType(landType: string) {
  // Load all practices (cached by browser after first load)
  const allPractices = await loadStaticData<ConservationPractice[]>('nrcs_practices');
  
  // Filter for land type
  return allPractices.filter(p => 
    p.applicable_land_types.includes(landType)
  );
}

async function findPracticeByCode(code: string) {
  const practices = await loadStaticData<ConservationPractice[]>('nrcs_practices');
  return practices.find(p => p.code === code);
}
```

---

## Rate Limiting

### Automatic Rate Limiting

Rate limiting is handled automatically when you provide a `sourceId`:

```typescript
// This automatically respects the 60/min rate limit for SSURGO
for (let i = 0; i < 100; i++) {
  const data = await resilientFetch(url, { 
    sourceId: 'ssurgo'  // Will auto-throttle if needed
  });
}
```

### Rate Limit Monitoring

```typescript
import { getRateLimitStats } from '@/lib/api/resilient-fetch';

const stats = getRateLimitStats('ssurgo');
console.log(stats);
// {
//   callsInLastMinute: 45,
//   limit: 60,
//   remaining: 15
// }

if (stats.remaining < 5) {
  console.warn('Approaching rate limit!');
}
```

---

## Error Handling

### Retry Logic

```typescript
// Automatic retries with exponential backoff
const data = await resilientFetch(url, {
  retries: 3,        // Retry up to 3 times
  timeoutMs: 10000,  // 10 second timeout per attempt
  sourceId: 'ssurgo'
});

// Retry delays: 1s, 2s, 4s
```

### Timeout Handling

```typescript
try {
  const data = await resilientFetch(url, {
    timeoutMs: 5000,  // 5 second timeout
    retries: 2
  });
} catch (error) {
  if (error.name === 'AbortError') {
    console.error('Request timed out');
  }
}
```

### Complete Error Strategy

```typescript
async function robustFetch<T>(cacheKey: string, url: string): Promise<T> {
  // 1. Try cache
  const cached = await getCachedData<T>(cacheKey, 3600);
  if (cached) {
    console.log('✓ Cache hit');
    return cached;
  }
  
  // 2. Try API with retries
  try {
    console.log('→ Fetching from API...');
    const data = await resilientFetch<T>(url, {
      retries: 3,
      timeoutMs: 10000,
      sourceId: 'ssurgo'
    });
    
    await setCachedData(cacheKey, data, 3600);
    console.log('✓ API fetch successful');
    return data;
    
  } catch (apiError) {
    console.error('✗ API failed:', apiError);
    
    // 3. Try stale cache as fallback
    const stale = await getStaleData<T>(cacheKey);
    if (stale) {
      console.warn('⚠ Using stale cache');
      return stale;
    }
    
    // 4. All options exhausted
    throw new Error('Unable to fetch data: API failed and no cache available');
  }
}
```

---

## Static JSON Data Types

### Available Types

```typescript
import type {
  ConservationPractice,
  HydricSoilIndicator,
  PlantSpecies,
  EPABestManagementPractice,
  EcologicalSite,
  FIASiteIndex
} from '@/lib/api/static-data-loader';

// Type-safe loading
const practices = await loadStaticData<ConservationPractice[]>('nrcs_practices');
const hydricSoils = await loadStaticData<HydricSoilIndicator[]>('nrcs_hydric_soils');
const plants = await loadStaticData<PlantSpecies[]>('nrcs_plants');
const bmps = await loadStaticData<EPABestManagementPractice[]>('epa_bmp');
const sites = await loadStaticData<EcologicalSite[]>('usda_edit');
const fia = await loadStaticData<FIASiteIndex[]>('fia');
```

### Type Guards

```typescript
import { isConservationPractice, isPlantSpecies } from '@/lib/api/static-data-loader';

const data = await loadStaticData('nrcs_practices');

if (Array.isArray(data) && data.length > 0) {
  if (isConservationPractice(data[0])) {
    // TypeScript now knows this is ConservationPractice[]
    console.log(data[0].code);
  }
}
```

---

## Best Practices

### ✅ DO

```typescript
// ✓ Use sourceId for automatic routing
await resilientFetch(url, { sourceId: 'ssurgo' });

// ✓ Set appropriate cache durations
await setCachedData(key, data, 7 * 24 * 60 * 60); // 7 days for static data
await setCachedData(key, data, 3600); // 1 hour for dynamic data

// ✓ Check cache first
const cached = await getCachedData(key, duration);
if (cached) return cached;

// ✓ Use stale cache as fallback
try {
  return await fetchFromAPI();
} catch {
  return await getStaleData(key);
}

// ✓ Clean up periodically
useEffect(() => {
  cleanupExpiredCache();
}, []);
```

### ❌ DON'T

```typescript
// ✗ Don't skip sourceId (loses rate limiting and auto-routing)
await resilientFetch(url, {});

// ✗ Don't set extreme cache durations
await setCachedData(key, data, 999999999); // Too long

// ✗ Don't ignore cache
// This bypasses the entire caching layer:
const data = await fetch(url).then(r => r.json());

// ✗ Don't cache everything
if (data.isUserSpecific) {
  // Don't cache user-specific data in shared storage
}
```

---

## Performance Tips

### 1. Pre-load Static Data

```typescript
// Load once at app startup
const [practices, setPractices] = useState<ConservationPractice[]>([]);

useEffect(() => {
  loadStaticData<ConservationPractice[]>('nrcs_practices')
    .then(setPractices);
}, []);
```

### 2. Parallel Fetching

```typescript
// Fetch multiple sources in parallel
const [soil, erosion, practices] = await Promise.all([
  fetchWithCache('soil', () => fetchSoil(), 604800),
  fetchWithCache('erosion', () => fetchErosion(), 86400),
  loadStaticData('nrcs_practices')
]);
```

### 3. Cache Key Strategies

```typescript
// Good: Specific, deterministic keys
const key = `soil_${mukey}_properties`;
const key = `erosion_${fieldId}_${year}`;
const key = `practices_${landType}_${resourceConcern}`;

// Bad: Ambiguous keys
const key = 'data';
const key = `${Math.random()}`;
```

### 4. Monitor Cache Performance

```typescript
// Check cache effectiveness periodically
const stats = getCacheStats();
if (stats.avgHitsPerEntry < 1) {
  console.warn('Cache hit rate is low - review cache keys and durations');
}
```

---

## Testing

### Mock Data Source

```typescript
// For testing, add a mock data source
import { DATA_SOURCES } from '@/lib/api/providers/registry';

DATA_SOURCES['test_mock'] = {
  name: 'Test Mock API',
  type: 'static_json',
  configPath: '/test/fixtures/mock-data.json',
  cacheStrategy: 'short-term',
  cacheDuration: 60
};
```

### Clear Cache in Tests

```typescript
beforeEach(async () => {
  await clearAllCache();
});
```

---

## Migration Guide

### From Direct fetch() to resilientFetch()

**Before:**
```typescript
const response = await fetch(url);
const data = await response.json();
```

**After:**
```typescript
const data = await resilientFetch(url, { 
  sourceId: 'ssurgo',
  retries: 3 
});
```

### Adding Caching to Existing Code

**Before:**
```typescript
async function getSoilData(mukey: string) {
  return await fetch(`/api/soil/${mukey}`).then(r => r.json());
}
```

**After:**
```typescript
async function getSoilData(mukey: string) {
  const cacheKey = `soil_${mukey}`;
  const cached = await getCachedData(cacheKey, 604800);
  if (cached) return cached;
  
  const data = await resilientFetch(`/api/soil/${mukey}`, {
    sourceId: 'ssurgo'
  });
  
  await setCachedData(cacheKey, data, 604800, 'ssurgo');
  return data;
}
```

---

## Troubleshooting

### Issue: Cache not persisting

**Solution:** Check LocalStorage quota
```typescript
const stats = getCacheStats();
console.log(stats.percentFull); // Should be < 100%

if (stats.percentFull > 90%) {
  await cleanupExpiredCache();
}
```

### Issue: Rate limit errors

**Solution:** Check rate limit status
```typescript
const stats = getRateLimitStats('ssurgo');
if (stats.remaining < 10) {
  console.warn('Near rate limit, slowing down...');
  await new Promise(r => setTimeout(r, 5000));
}
```

### Issue: Stale data being used

**Solution:** Invalidate cache manually
```typescript
await invalidateCacheBySource('ssurgo');
// Or invalidate specific key
await invalidateCache('soil_123456');
```

### Issue: Static JSON not loading

**Solution:** Check file path and structure
```typescript
const source = getDataSource('nrcs_practices');
console.log(source.configPath); // Verify path is correct

// Ensure JSON file exists at: src/config/data/nrcs-practices.json
```

---

## Summary

This infrastructure provides:

✅ **Automatic routing** between APIs and static data  
✅ **Intelligent caching** with expiration and hit tracking  
✅ **Rate limiting** to prevent API throttling  
✅ **Retry logic** with exponential backoff  
✅ **Stale data fallback** for resilience  
✅ **Type safety** with TypeScript throughout  
✅ **Zero configuration** for registered data sources  

Use `resilientFetch()` for all data fetching and let the system handle the complexity!
