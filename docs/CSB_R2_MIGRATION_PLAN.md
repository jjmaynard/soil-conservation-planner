# CSB on Cloudflare R2 (PMTiles + GeoParquet): Plan Summary and Task Tracker

Goal: replace the GEE-served CSB tile layer, boundary query and field-info lookup with the 2018-2025 CSB release on Cloudflare R2 (`csb1825.pmtiles` and `csb1825.parquet`), so the CSB display and select path no longer depends on GEE. Data reference: [CSB1825_web_app_guide.md](CSB1825_web_app_guide.md).

## 1. Summary

### Current state
- soil-mapper `FieldMap.tsx` (Leaflet) gets CSB from the GEE API (`gee-api` repo, FastAPI on Railway, `src/services/csb_service.py`):
  - `GET /api/csb/tiles`: GEE raster tiles colored by rotation complexity
  - `GET /api/csb/bounds`: GeoJSON in a bbox (interactive layer at z>=13)
  - `GET /api/csb/field/{csbid}`: geometry, `rotation_analysis`, `crop_names`, `sustainability_metrics`
- The backend wraps the **old** asset `CSB_1623` (CDL2017-2023).
- The crop-specific productivity endpoint looks up fields by `csbid` in GEE to get geometry and per-year CDL codes.

### Key findings
1. The "analysis" logic is plain arithmetic on CDL codes (unique crop count, pattern type, rating, sustainability score = `min(unique*25,100)` + 10 cover-crop bonus + 15 legume bonus). It ports straight to TypeScript.
2. Only the raster tiling and bbox/ID lookups are GEE-bound, and PMTiles + GeoParquet replace both.
3. **Release change 1623 -> 1825**: years move from 2017-2023 to 2018-2025 and the **CSBID format changes**. Old saved ids no longer resolve, and GEE cannot look up new ids.
4. The productivity endpoint must stop using `csbid` and take `wkt` + `crop_by_year` instead.

### Design decisions
- **Renderer**: keep Leaflet, add `pmtiles` + `protomaps-leaflet`. Hover and click attributes come from tile features, with no network round trip.
- **Rotation / sustainability**: ported to `src/utils/csbRotation.ts` (pure, unit-tested) over 2018-2025. The `CSBFieldDetails` shape is unchanged, so the selection panel is unchanged.
- **Exact geometry on select**: lookup endpoint over the GeoParquet using DuckDB. It filters on `CSBID` plus `INSIDE_X/Y` to prune Hilbert row groups (**unverified**; spike A0 gates this). The fallback is tile geometry at z12.
- **Long-term hardening**: re-export the parquet with a `bbox` column, partitioned by state and sorted by `CSBID`.
- **Assessments**: frontend sends `wkt` + `crop_by_year`, and the backend no longer calls `CSBService.get_field_details`.

### Risks
- INSIDE_X/Y row-group pruning is untested (fallback: re-partition the parquet).
- Saved fields with old-format ids must be treated as custom (WKT) fields.
- `r2.dev` is rate-limited and uncached. Move to a custom domain with caching before production.
- Other clients may still call the old `/api/csb/*` endpoints, so keep them through a deprecation window.

### Key files
- soil-mapper: `src/components/FieldAnalysis/FieldMap.tsx`, `src/lib/geeApiClient.ts`, `src/types/geeApi.ts`, `src/hooks/useCSBFields.ts`, `src/hooks/useComprehensiveFieldAssessment.ts`, `src/pages/field-analysis/[fieldId].tsx`, `src/components/FieldAnalysis/layouts/DetailView.tsx`, `src/utils/cdlCropTypes.ts`. New: `src/lib/csbTiles.ts`, `src/lib/csbClient.ts`, `src/utils/csbRotation.ts`.
- gee-api: `src/services/csb_service.py`, `src/services/assessment_service.py` (~L1291-1520), `src/main.py` (~L3057, L3482-3630), `src/models.py` (~L1247).

## 2. Task tracker

Status: `[ ]` todo, `[~]` in progress, `[x]` done, `[!]` blocked.

### A. Verify
| | ID | Task | Notes |
|---|---|---|---|
| [x] | A0 | DuckDB INSIDE_X/Y pruning spike on R2 parquet (time and bytes read) | **FAILED (2026-10-15)**: every row group spans nearly the whole CONUS extent in X and Y (159/160 candidates), so Hilbert order is not preserved in the file. Pruned lookup took 6-32 s. Exact lookup needs D3 (re-export with `bbox`, state partitions, `CSBID` sort). Interim: stitch z12 tile geometry (see B4) |
| [x] | A1 | PMTiles-in-Leaflet spike (CORS, range requests, layer `csb`) | CORS `*`, 206 range, `PMTiles` magic verified with curl; Verified in browser: layer renders, hover and click work, fast |
| [ ] | A2 | Parity baseline: ~20 sample fields from GEE (rotation/sustainability, 2018-2023 overlap, match by location) | |

### B. soil-mapper
| | ID | Task | Notes |
|---|---|---|---|
| [x] | B1 | Add deps (`pmtiles`, `protomaps-leaflet`) and `NEXT_PUBLIC_CSB_PMTILES_URL` in `.env.example` / `.env.local` | Deps added (plus `@mapbox/vector-tile`, `pbf`, `@turf/*`). Env var optional (defaults to r2.dev URL); documented in `.env.example` |
| [x] | B2 | `src/lib/csbTiles.ts`: layer factory, point hit-test, hover highlight by `CSBID` | Show z9+, select from z12. Hover tooltip via `queryTileFeaturesDebug` (results keyed by source name, not layer name) |
| [x] | B3 | `src/utils/csbRotation.ts` (2018-2025) | Port of `_analyze_rotation_pattern`, `_calculate_sustainability_score`, `_get_crop_names`. No test framework in repo, so checked ad hoc against live data (corn/soy -> 2 crops, score 65, Good) |
| [x] | B4 | `src/lib/csbClient.ts`: `getFieldAtPoint`, geometry from z12 tile pieces stitched by `CSBID` across neighbouring tiles (primary until D3), expose `cdl_by_year` | Verified live in Node: Story Co. IA fields, cold 1.4 s, cached ~1 ms; stitched area within 0.7% of `Shape_Area` for 8 fields spanning a tile edge. CDL codes available via `field.properties` + `getCropsByYear` |
| [x] | B5 | Rewrite CSB effect and click handler in `FieldMap.tsx`; keep `showCSBLayer` / `showCSBTileLayer` toggles | Done and compiles (`tsc`, `next build --no-lint`); layer lifecycle and click handler are now separate effects. Verified in browser (render, hover tooltip + green highlight polygon, click select). Pre-existing lint errors in `ErosionAnalysis.tsx` fail `next build` with lint on |
| [x] | B6 | Switch productivity calls to `wkt` + `crop_by_year` (hook, `[fieldId].tsx`, `DetailView.tsx`, types) | Code done, `tsc` clean: `FieldMap` adds `cropByYear` to the selected-field payload, hook sends `wkt` + `crop_by_year` and never `csbid`. Needs end-to-end test once C2 is deployed. Until then the deployed API ignores `crop_by_year` and falls back to CDL-in-polygon |
| [x] | B7 | Update `useCSBFields.ts`; change 2017-2023 text/defaults to 2018-2025 (FieldMap panel title done); `useCSBFields` now only supports `selectFieldAtPoint` via `csbClient` (no bbox/ID lookups without GEE). `startYear: 2017` in productivity calls kept on purpose: it's the API minimum for the CDL-in-polygon path; treat legacy `clu_id`s as custom | |
| [x] | B8 | Remove dead GEE CSB client code, types, Next proxy routes (`src/pages/api/gee/**/csb/**`) | Done: 8 proxy routes deleted, CSB methods/caches/types removed from `geeApiClient.ts` / `geeApi.ts`; `tsc` clean. Older guides in the repo root (`CSB_*.md`, `docs/CSB_ARCHITECTURE.md`) still describe the GEE flow |

### C. gee-api
| | ID | Task | Notes |
|---|---|---|---|
| [ ] | C1 | DuckDB parquet service + `/api/csb/field/{csbid}` + LRU cache | Blocked on D3 (A0 showed no usable pruning on current file) |
| [x] | C2 | Add `crop_by_year` to productivity request model; update `assess_productivity_crop_specific` | Code done in `gee-api` (`models.py`, `main.py`, `assessment_service.py`; compiles, uncommitted, not deployed). `crop_by_year` takes precedence over legacy `csbid` and the CDL lookup. No automated test run |
| [x] | C3 | Extract `CROP_CODES` into a standalone module | `gee-api/src/services/cdl_crops.py` (`CDL_CROP_NAMES`) |
| [~] | C4 | Code done in `gee-api` (uncommitted): `csb_service.py`, `/api/csb/*` endpoints, CSB models and the legacy `csbid` request field removed; `wkt` is now required. **Deploy soil-mapper first**, otherwise the live frontend calls endpoints that no longer exist. Checked only by compile + model test (deps for a full import are not installed locally); `openapi.json` not regenerated | |

### D. Release
| | ID | Task | Notes |
|---|---|---|---|
| [ ] | D1 | Parity check passes; `npm run build` and `npm run lint` clean | |
| [~] | D2 | R2 custom domain, long `Cache-Control` for `/csb/*`, narrowed CORS origins | Runbook written: `docs/CSB_R2_PRODUCTION_SETUP.md`. Needs the Cloudflare account to apply; note the 512 MB edge-cache limit vs the 4.8 GB file |
| [ ] | D3 | **Now required for exact-geometry lookups (C1).** Re-export parquet with `bbox`, state-partitioned, sorted by `CSBID` | Needs `D:\csb_work` scripts |

## 3. Verification checklist
- [ ] Browse mode: polygons render from R2 (range requests to `csb1825.pmtiles`, no `/api/csb/*` calls); hover/click work; "zoom in" hint below z12
- [ ] Field select: panel shows ID, acres, state/county, rotation and sustainability score, crop list for 2018-2025; polygon is editable
- [ ] `/field-analysis/[fieldId]`: all assessments run, including crop-specific productivity via `wkt` + `crop_by_year`
- [ ] `csbRotation.ts` unit tests match the Python logic (e.g. monoculture -> poor / 25)
- [ ] Lookup endpoint: exact geometry area matches tile area; cold under ~2 s, cached under 100 ms
