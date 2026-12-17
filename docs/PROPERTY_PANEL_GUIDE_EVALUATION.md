# Property_Panel_Guide: evaluation and crosswalk plan

## Purpose

Evaluate every file in `Property_Panel_Guide/`, record whether and where each one is implemented in the app, and decide what happens to it.

## Scope

- 161 files outside `OSD/`, one row each in the crosswalk below.
- `OSD/`: 24,407 files, evaluated as one dataset (task T14).
- Git tracks only six of the non-`OSD/` files (all in T01). Work from a local copy and leave the backup untouched.

## Definitions

| Status | Meaning |
|---|---|
| Copied | The app has the same content |
| Adapted | The app file clearly derives from this one, with changes |
| Partial reuse | Some content or logic is in the app |
| Reimplemented | The app has the feature, written independently |
| Not implemented | No equivalent found in the app |
| Reference only | Documentation with nothing to implement |
| Superseded | Replaced by a newer Guide file or app document |
| Unverified | Not yet evaluated |

| Disposition | Meaning |
|---|---|
| Keep in docs | Still accurate and useful: move into `docs/` |
| Backlog | Describes wanted work: record it as a feature item |
| Archive | Historical value only: leave in the backup |
| Delete | Duplicate or obsolete, with a copy confirmed elsewhere |

## How to evaluate a file

1. Read the whole file.
2. List its features, functions, endpoints, data and rules.
3. Search `src/`, `scripts/` and `public/` for each one, by name and by behaviour.
4. For a match, confirm the app file is imported or routed. Unused code is not "implemented".
5. Record status, app location with line numbers, gaps and disposition in the crosswalk row.
6. Where code differs, note which side is newer and whether the Guide has anything worth bringing over.

A task is **done** when none of its rows is Unverified, every implemented row cites an app path, and its key questions are answered in its notes.

## Evaluation log

T02, T03, T04, T06, T07, T11 and T13 were evaluated against commit `69e3cacf`. Code was compared by diff, exports, imports and searches; documentation was classified from headings and opening sections rather than read line by line. For T04, T07 and T11 the Guide's large components and documents were compared by structure, key rules and headings, not line by line. The browser was used only for the soil health results step, the `/land-use` page and the concern name fix; nothing else was confirmed by running the app. T00 is still open.

## Task tracker

Status values: Not started, In progress, Blocked, Done.

| ID | Task | Files | Depends on | Status |
|---|---|---|---|---|
| T00 | Set up and confirm the baseline | - | - | Not started |
| T01 | Soil property panel prototypes | 7 | T00 | Not started |
| T02 | SSURGO area query library | 10 | T00 | Done |
| T03 | GEE API docs and erosion module | 31 | T00 | Done |
| T04 | Drought and resource concern modules | 15 | T00 | Done |
| T05 | Map layer integration guides | 6 | T00 | Not started |
| T06 | Conservation practices module | 17 | T00 | Done |
| T07 | In-field soil health assessment | 26 | T00 | Done |
| T08 | SSURGO soil interpretations | 6 | T00 | Not started |
| T09 | Land Capability Classification | 5 | T00 | Not started |
| T10 | Ecological site (EDIT) integration | 1 | T00 | Not started |
| T11 | Multi land use framework | 28 | T00 | Done |
| T12 | Site design and feature guides | 6 | T00 | Not started |
| T13 | Colour system | 3 | T00 | Done |
| T14 | OSD dataset | 24,407 | T00 | Not started |
| T15 | Consolidate findings and gap backlog | - | T01-T14 | Not started |
| T16 | Apply dispositions and clean up the repo | - | T15 | Not started |

Suggested order: T02, T06 and T13 first (known copies, quick to close), then T03, T04, T07 and T11, then the rest.

## Task details

### T00: Set up and confirm the baseline

- [ ] Compare the backup with the working folder (file count and checksums)
- [ ] Record the app commit being evaluated
- [ ] Run the app and list its routes, to check features in the browser

### T01: Soil property panel prototypes

**Look in:** `src/components/ui/PropertyPanel.tsx`, `ui/LegendPanel.tsx`, `ui/OSDPanel.tsx`, `src/pages/soil-map.tsx`

**Key questions**

- [ ] Which classification classes and thresholds appear in the app?
- [ ] Which panel features (tabs, depth views, ratings) were dropped?

**Work**

- [ ] Evaluate the 7 files
- [ ] Fill in the crosswalk rows
- [ ] Write notes and gaps

**Notes:**

### T02: SSURGO area query library

**Look in:** `src/lib/ssurgo-area-query.ts`, `src/hooks/useSSURGOAreaQuery.ts`, `useFieldSSURGO.ts`

**Key questions**

- [x] Does the Guide copy hold anything the app copy lacks (14 lines were removed or changed)?
- [x] Which documented functions are never called?

**Work**

- [x] Evaluate the 10 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Anything the app copy lacks?** No. The changed lines are the old WKT parser, which the app replaced.
- **Functions never called:** the four utilities in the lib row, and all three hooks (`useSSURGOAreaQuery`, `useSSURGOAreaQueryWithCache`, `useSSURGOProgressiveQuery`).
- Follow-up: remove the unused app hook file.

### T03: GEE API docs and erosion module

**Look in:** `src/lib/geeApiClient.ts`, `src/types/geeApi.ts`, `src/hooks/useRUSLECalculation.ts`, `src/pages/tools/rusle-eos.tsx`, `src/pages/api/gee`, `src/pages/api/gee-properties`

**Key questions**

- [x] Which documented endpoints does the app call, and do request and response shapes match?
- [x] Which documents describe an API version older than v2.1.0?

**Work**

- [x] Evaluate the 31 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Which endpoints does the app call?** Those in use and present on the live API: `rusle/calculate`, `climate/drought-assessment`, `climate/comprehensive`, `terrain/polygon`, `sentinel/polygon`, `assessment/core`, `assessment/multitemporal`, `assessment/concentrated-flow`, `assessment/svi`, `assessment/productivity-crop-specific`, `zones/delineate`, `zones/optimize`, `point-assessment/comprehensive`, and the soil and terrain property list and tile routes.
- **Do the shapes match?** Only the RUSLE request was compared. The app sends `start_date` and `end_date`, which the live schema does not define.
- **Which documents are out of date?** The live API reports version 2.1.0. The docs list routes it does not have (`csb/*`, `assessment/all`, `rusle/calculate-async`, `climate/point`) and omit ones it does (`assessment/core`, `multitemporal`, `svi`, `zones/*`, `sampling/*`, `dsm/*`, `point-assessment/*`).

Checked against the live schema at `/openapi.json` on 2026-12-16. No calculation requests were sent.

- **Gap (RUSLE dates):** on the RUSLE-EOS page only the end date's year is used (`rusle-eos.tsx:214`). The start date is sent but the schema does not define it, so it likely has no effect.
- Dead code: `geeApiClient.ts` has methods with no callers, including ones for routes that are not live (`resource-concerns/*`, `climate/point`, `climate/polygon`).
- Duplicate proxy routes: the client's paths resolve to `src/pages/api/gee/api/`; `gee/rusle`, `gee/terrain`, `gee/climate` and `gee/resource-concerns` repeat them and appear unused. The app requests `gee-properties/tiles/[id]`, so `gee-properties/[propertyId]/tiles.ts` also appears unused.

### T04: Drought and resource concern modules

**Look in:** `FieldAnalysis/DroughtDashboard.tsx`, `ResourceConcerns.tsx`, `RankedConcernsList.tsx`, `src/types/drought.ts`, `src/utils/resourceConcernAnalysis.ts`

**Key questions**

- [x] Were the severity, ranking and practice matching rules reimplemented, and do the thresholds agree?
- [x] These use App Router files (`route.ts`, `page.tsx`); the app uses `src/pages`. What would porting need?

**Work**

- [x] Evaluate the 15 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Were the rules reimplemented?** Only loosely. The Guide scores severity from several inputs on five levels; the app applies cut-offs to the share of the field affected. The thresholds are not on the same basis, so they cannot be matched one for one.
- **What would porting need?** A `pages/api` handler in place of the App Router route, a decision on Redis, a source of field geometry, and three modules missing from the folder (`database`, `priority-areas`, `assessment/summary`).
- **Gap (app disagrees with itself):** three field components use different cut-offs, listed below.
- Fixed after evaluation (not yet committed): the API returns the share of the field in each of four SVI classes, and the app averages them to a 1 to 4 value. Two components read that as 0 to 1, and one flagged a field of all low class as high. All three now use `src/utils/svi.ts`, which treats the value as 1 to 4 only.
- Fixed after evaluation (not yet committed): PDSI drought labels were one step too severe. They now follow the Palmer classes (mild from -1, moderate from -2), in `src/utils/pdsi.ts`.
- **Gap (timeframes):** the same component derives its 30, 90 and 365 day conditions from a single water balance and PDSI value; its code comment calls this a simulation.
- **Gap:** the drought request accepts `soil_awc` and `soil_texture`, which the app does not send.

| Concern flagged when | `RankedConcernsList` | `ResourceConcerns` | `PracticeRecommendations` |
|---|---|---|---|
| Erosion high-risk area above | 5% | 10% | 10% |
| Ponding risk above | 5% | 10% | 10% |
| Gully risk above | 3% | 5% | 5% |
| Water balance below | -30 mm | -50 mm | -50 mm |
| Yield gap above | 10% | 15% | 15% |
| Surface loss index above | mean class above 2.0 | mean class above 2.0 | mean class above 2.0 |

### T05: Map layer integration guides

**Look in:** `src/components/Map/` (`GEELayerControl`, `GEELayerProvider`, `DepthSelector`, `LayerControl`)

**Key questions**

- [ ] Which SOLUS and terrain layers are available on the map?
- [ ] Which files duplicate files of the same name in `gee-api-docs/`?

**Work**

- [ ] Evaluate the 6 files
- [ ] Fill in the crosswalk rows
- [ ] Write notes and gaps

**Notes:**

### T06: Conservation practices module

**Look in:** `src/pages/conservation*`, `src/data/`, `FieldAnalysis/ConservationPractices.tsx`, `PracticeRecommendations.tsx`

**Key questions**

- [x] Are both JSON datasets still identical to `src/data/`, and are they current with NRCS?
- [x] Is cost estimation implemented anywhere?

**Work**

- [x] Evaluate the 17 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Datasets:** both are still identical to `src/data/`. Whether they are current with NRCS was **not checked**.
- **Cost estimation:** only in part (see `CostEstimation.tsx`).
- Fixed after evaluation (not yet committed): `/conservation` showed raw concern IDs; it now shows names.
- Gap: the app has two practice datasets: 168 practices in JSON for `/conservation`, and a small hand-written set in `src/data/conservationPractices.ts` for field analysis.
- Gap: the planning wizard "Download Plan" button only shows an alert.

### T07: In-field soil health assessment

**Look in:** `src/pages/soil-health*`, `src/data/soilHealthIndicators.ts`, `src/types/soilHealth.ts`, `src/utils/resourceConcernAnalysis.ts`, `practiceRecommendations.ts`

**Key questions**

- [x] Which indicators and scoring rules match?
- [x] Are photo capture, offline storage and the service worker implemented?

**Work**

- [x] Evaluate the 26 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Which indicators and rules match?** All 11 indicators match the module's `constants.js` in criteria and practice codes, and the four decision rules match `assessmentUtils.js`. The app did not follow the top-level `soilHealthIndicators.ts` or `resourceConcernAnalysis.ts`.
- **Photos, offline, service worker?** None. Data is saved in `localStorage`.
- **Gap (results screen):** the score is calculated and then discarded, and the score and practice recommendation blocks are commented out in the page. Confirmed in the browser: results show resource concerns only.
- **Gap:** a new assessment gets a timestamp id and is not linked to a mapped field.
- Score rating cut-offs differ: the module uses 90, 75, 60, 45; the other Guide analysis and the commented-out app block use 85, 70, 50.

### T08: SSURGO soil interpretations

**Look in:** `src/utils/soilInterpretations.ts`, `src/hooks/useSoilData.tsx`, `ui/SoilDashboard.tsx`, `ui/SoilInterpretationsComponent.tsx`

**Key questions**

- [ ] Which interpretations are queried and shown?
- [ ] Are the app components actually rendered on a page?

**Work**

- [ ] Evaluate the 6 files
- [ ] Fill in the crosswalk rows
- [ ] Write notes and gaps

**Notes:**

### T09: Land Capability Classification

**Look in:** `docs/LCC_ARCHITECTURE.md`, `src/utils/`, `src/pages/api/`

**Key questions**

- [ ] Is any LCC class or subclass logic in the app?
- [ ] Do the SQL queries still run against Soil Data Access?

**Work**

- [ ] Evaluate the 5 files
- [ ] Fill in the crosswalk rows
- [ ] Write notes and gaps

**Notes:**

### T10: Ecological site (EDIT) integration

**Look in:** `src/pages/api/ecological-site`, `ui/ESDDetailModal.tsx`

**Key questions**

- [ ] Which EDIT endpoints are used, and which documented ones are not?

**Work**

- [ ] Evaluate the 1 files
- [ ] Fill in the crosswalk rows
- [ ] Write notes and gaps

**Notes:**

### T11: Multi land use framework

**Look in:** `src/components/land-use/`, `src/pages/land-use`, `FieldAnalysis/LandTypeSelector.tsx`, `FieldUseCaseSelector.tsx`

**Key questions**

- [x] For each land use (cropland, rangeland, forestry, wetland, natural, developed): implemented, stubbed or absent?
- [x] Which documents are superseded (start with `archive_docs/`)?

**Work**

- [x] Evaluate the 28 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

| Land use | State |
|---|---|
| Cropland | Implemented by the general field analysis; `/land-use` tabs do not load |
| Forestry, rangeland, wetland, developed, natural | Stubbed: selectable, with names and use cases in config, but no analysis of their own |

- **Field analysis ignores the choice.** `getDisplayedTabIds`, `useFilteredTabs` and `getDefaultTab` return the same tabs for every use case; the filtering is commented out (`src/hooks/useFilteredTabs.ts`).
- **`/land-use` is a demo.** It offers only a built-in demo field. In the browser (cropland, erosion planning) the erosion tab failed with HTTP 401 from `earthengine.googleapis.com`, and the practices tab failed with `Static data not found: /config/data/nrcs-practices.json`. No link to the page was found in the app.
- From the code, not tested: its SSURGO queries insert the geometry as JSON where WKT is expected (`src/lib/tab-data-fetcher.ts:357`).
- **Superseded documents:** all of `archive_docs/`.
- Decision needed: build out the other land uses, or hide them and remove `/land-use`.

### T12: Site design and feature guides

**Look in:** `src/pages/`, `src/lib/csbTiles.ts`, `src/lib/crop-suitability/`, `src/pages/suitability`, `src/pages/tools/rusle*.tsx`

**Key questions**

- [ ] Which planned sections and routes exist?
- [ ] Is the CSB tile backend described here the one in use?

**Work**

- [ ] Evaluate the 6 files
- [ ] Fill in the crosswalk rows
- [ ] Write notes and gaps

**Notes:**

### T13: Colour system

**Look in:** `src/styles/color-system.css`, `tailwind.config.js`

**Key questions**

- [x] What differs from the app stylesheet, and is any of it wanted?
- [x] Do the palette JSON values match the CSS variables?

**Work**

- [x] Evaluate the 3 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Differences:** 5 values. None is wanted; the app changes were deliberate.
- **JSON against CSS:** every colour value in the JSON is in the app stylesheet. Name-to-variable pairing was not checked.
- Follow-up: `color-system.css` is imported twice (`src/globals.css` and `src/pages/_app.tsx`).

### T14: OSD dataset

**Look in:** `scripts/generateOSDDescriptions.js` and `.ts`, `public/data/osd-descriptions.json`, `src/utils/osdDescriptionLoader.ts`, `src/utils/osdParser.ts`, `src/pages/api/osd.ts`

- [ ] Count series files against entries in `osd-descriptions.json`
- [ ] Spot-check 20 series for parsing accuracy
- [ ] Decide which of the two generator scripts to keep
- [ ] Decide whether to remove `loadOSDFile`: no callers were found, and it looks for files directly in `OSD/` while they sit in letter subfolders
- [ ] Decide where the source files should live and how to refresh them

**Notes:**

### T15: Consolidate findings

- [ ] Count files by status and disposition
- [ ] List unimplemented features worth building, with priority and rough size
- [ ] List places where the app and the Guide disagree on rules or thresholds

### T16: Apply dispositions

- [ ] Get approval for the disposition list
- [ ] Move "Keep in docs" files into `docs/`
- [ ] Untrack `Property_Panel_Guide/`
- [ ] Update references in `docs/`, root `.md` files, `src/` comments and `tsconfig.json`
- [ ] Run type check, build and Playwright tests

## Crosswalk

Preliminary statuses come from a text comparison only. It does not detect rewrites, and a matching app file may be unused. Confirm every row.

### T01: Soil property panel prototypes

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `implementation-guide.md` | Unverified |  |  | |
| `IMPLEMENTATION_GUIDE_OLD.md` | Unverified |  |  | |
| `QuickUpgrade.jsx` | Unverified |  |  | |
| `soil-property-panel-styles.css` | Unverified |  |  | |
| `soilPropertyClassification.js` | Unverified |  |  | |
| `SoilPropertyDashboard.jsx` | Unverified |  |  | |
| `SoilPropertyPanel.jsx` | Unverified |  |  | |

### T02: SSURGO area query library

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `ssurgo-area-query/components/SSURGOAreaQueryExample.tsx` | Reimplemented | `src/components/FieldAnalysis/FieldMap.tsx:1425`, `src/hooks/useFieldSSURGO.ts:224` | Draw-a-polygon demo; the app has its own draw control and query | Archive |
| `ssurgo-area-query/EXAMPLES.md` | Reference only |  | Recipes. Report export and multi-field comparison have no match in `src/` | Backlog |
| `ssurgo-area-query/GETTING_STARTED.md` | Reference only |  | Setup steps for copying the library in; already done | Archive |
| `ssurgo-area-query/hooks/useSSURGOAreaQuery.ts` | Not implemented | `src/hooks/useSSURGOAreaQuery.ts` (unused) | Copied with only import paths changed, but nothing imports it. The app uses `useFieldSSURGO` | Delete |
| `ssurgo-area-query/INSTALLATION.md` | Reference only |  | Setup steps; already done | Archive |
| `ssurgo-area-query/lib/ssurgo-area-query.ts` | Adapted | `src/lib/ssurgo-area-query.ts` | App copy is newer: MULTIPOLYGON support, ring checks, `area_ac`. Used: `querySSURGOByArea`, `geometryToWKT`, `wktToGeoJSON`. Never called: `calculateTotalArea`, `getDominantComponents`, `filterByArea`, `exportToCSV` | Delete |
| `ssurgo-area-query/package.json` | Reference only |  | Packaging scaffold with placeholder URLs | Archive |
| `ssurgo-area-query/QUICKREF.md` | Reference only |  | Short form of the README | Archive |
| `ssurgo-area-query/README.md` | Reference only | `src/lib/ssurgo-area-query.ts` | API reference for the library in use; its hook sections describe unused code | Keep in docs |
| `ssurgo-area-query/tsconfig.json` | Reference only |  | Packaging scaffold | Archive |

### T03: GEE API docs and erosion module

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `gee-api-docs/API_UPDATE_SUMMARY.md` | Reference only |  | v2.1.0 change summary | Archive |
| `gee-api-docs/architecture.md` | Reference only |  | Backend design. Lists CSB and `calculate-async` routes the live API does not have | Archive |
| `gee-api-docs/DEPLOYMENT.md` | Reference only |  | Backend (Railway) deployment; belongs with the API project, not this app | Archive |
| `gee-api-docs/DOCUMENTATION_UPDATE_SUMMARY.md` | Reference only |  | Record of documentation edits | Delete |
| `gee-api-docs/ENDPOINT_EXAMPLES.md` | Superseded |  | RUSLE response uses the old `soil_loss_tons_acre_year` field | Archive |
| `gee-api-docs/nextjs-erosion-module/_SYNCAPP/metadata.xml` | Reference only |  | File-sync tool metadata, unrelated to the app | Delete |
| `gee-api-docs/nextjs-erosion-module/MIGRATION_GUIDE.md` | Reference only |  | v1 to v2 migration; not needed by the app | Archive |
| `gee-api-docs/nextjs-erosion-module/package-lock.json` | Reference only |  | Lock file for the scaffold | Delete |
| `gee-api-docs/nextjs-erosion-module/package.json` | Reference only |  | Module scaffold | Archive |
| `gee-api-docs/nextjs-erosion-module/QUICK_REFERENCE.md` | Reference only |  | Module usage | Archive |
| `gee-api-docs/nextjs-erosion-module/README.md` | Reference only |  | Lists `assessment/erosion` and `assessment/water-quality`, which are not live | Archive |
| `gee-api-docs/nextjs-erosion-module/src/components/ConservationPractices.tsx` | Reimplemented | `src/pages/tools/rusle-eos.tsx` | Practice selection. Component-level behaviour not compared | Archive |
| `gee-api-docs/nextjs-erosion-module/src/components/ErosionResults.tsx` | Reimplemented | `src/pages/tools/rusle-eos.tsx` | Results and factor display | Archive |
| `gee-api-docs/nextjs-erosion-module/src/components/ErosionWorkflow.tsx` | Reimplemented | `src/pages/tools/rusle-eos.tsx` | Same workflow, written independently | Archive |
| `gee-api-docs/nextjs-erosion-module/src/components/FieldInput.tsx` | Reimplemented | `src/pages/tools/rusle-eos.tsx` | Field geometry input | Archive |
| `gee-api-docs/nextjs-erosion-module/src/lib/erosion/index.ts` | Not implemented |  | Client-side `RUSLECalculator`; the app gets results from the API | Archive |
| `gee-api-docs/nextjs-erosion-module/src/lib/erosion/types.ts` | Not implemented |  | Types for the client-side calculator | Archive |
| `gee-api-docs/nextjs-erosion-module/src/lib/gee-client/index.ts` | Reimplemented | `src/lib/geeApiClient.ts` | App client is axios based and covers more endpoints | Delete |
| `gee-api-docs/nextjs-erosion-module/src/lib/gee-client/types.ts` | Superseded | `src/types/geeApi.ts` | Old flat response and `k_factor_ssurgo`, despite the v2.1.0 label | Delete |
| `gee-api-docs/nextjs-erosion-module/src/lib/ssurgo/index.ts` | Not implemented |  | `SSURGOClient`; the app queries through `src/lib/ssurgo-area-query.ts` | Archive |
| `gee-api-docs/nextjs-erosion-module/src/lib/ssurgo/types.ts` | Not implemented |  | Types for that client | Archive |
| `gee-api-docs/nextjs-erosion-module/tests/example_polygon_request.json` | Reference only |  | Sample request for the backend | Archive |
| `gee-api-docs/nextjs-erosion-module/tests/example_terrain_request.json` | Reference only |  | Sample request for the backend | Archive |
| `gee-api-docs/nextjs-erosion-module/tests/test_api.py` | Reference only |  | Backend test | Archive |
| `gee-api-docs/nextjs-erosion-module/tests/test_polygon_api.py` | Reference only |  | Backend test | Archive |
| `gee-api-docs/nextjs-erosion-module/tests/test_registration.py` | Reference only |  | Earth Engine login check. Expects a key file; none is in this folder | Archive |
| `gee-api-docs/nextjs-erosion-module/tests/test_terrain_api.py` | Reference only |  | Backend test | Archive |
| `gee-api-docs/nextjs-erosion-module/UPDATE_SUMMARY.md` | Reference only |  | Change record | Delete |
| `gee-api-docs/nextjs-integration.md` | Reference only | `src/lib/geeApiClient.ts` | Client setup guide; the app has its own client. Includes CSB routes that are not live | Archive |
| `gee-api-docs/nextjs-react-hooks.md` | Reference only | `src/hooks/` | Hook patterns; the app has its own hooks | Archive |
| `gee-api-docs/README.md` | Reference only | `src/lib/geeApiClient.ts` | Endpoint list is partly out of date (see notes below) | Archive |

### T04: Drought and resource concern modules

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `gee-api-docs/drought_nextjs/conservation-planner-page.tsx` | Reimplemented | `src/components/FieldAnalysis/layouts/DetailView.tsx:456` | Standalone page with point entry and soil inputs; the app shows drought as a field tab | Archive |
| `gee-api-docs/drought_nextjs/drought.types.ts` | Adapted | `src/types/drought.ts` | Same response shapes, renamed and looser. Pentad date types were not carried over | Delete |
| `gee-api-docs/drought_nextjs/DroughtDashboard.tsx` | Reimplemented | `src/components/FieldAnalysis/DroughtRiskAnalysis.tsx` | Severity, index agreement, impacts and technical indices are shown. `FieldAnalysis/DroughtDashboard.tsx` is a separate summary | Archive |
| `gee-api-docs/drought_nextjs/useDroughtData.ts` | Superseded | `src/hooks/useDroughtAssessment.ts` | Sends query parameters and calls latest-date and pentad-date routes; the live API has neither form | Delete |
| `gee-api-docs/resource_concern_nextjs/api/resource-concerns/route.ts` | Not implemented |  | App Router handler with Redis cache. Imports three modules that are not in the folder | Archive |
| `gee-api-docs/resource_concern_nextjs/lib/assessment/combiner.ts` | Not implemented |  | Merges GEE and SSURGO results per concern. The app merges data in `useComprehensiveFieldAssessment` with no severity model | Backlog |
| `gee-api-docs/resource_concern_nextjs/lib/assessment/ranking.ts` | Reimplemented | `src/components/FieldAnalysis/RankedConcernsList.tsx` | App ranks by affected area only. No trend, category weight or confidence | Backlog |
| `gee-api-docs/resource_concern_nextjs/lib/assessment/severity.ts` | Not implemented |  | Five-level scores from several inputs. The app uses simple area and value cut-offs | Backlog |
| `gee-api-docs/resource_concern_nextjs/lib/gee-client.ts` | Superseded | `src/lib/geeApiClient.ts` | Written for a different backend interface | Archive |
| `gee-api-docs/resource_concern_nextjs/lib/practices/database.ts` | Not implemented |  | Practice records with slope limits and costs. The app hard-codes its suggestions | Backlog |
| `gee-api-docs/resource_concern_nextjs/lib/practices/matcher.ts` | Reimplemented | `src/components/FieldAnalysis/PracticeRecommendations.tsx` | App uses fixed if-then rules. No suitability filtering or practice suites | Backlog |
| `gee-api-docs/resource_concern_nextjs/lib/ssurgo-client.ts` | Not implemented |  | The app queries SSURGO through `src/lib/ssurgo-area-query.ts` | Archive |
| `gee-api-docs/resource_concern_nextjs/types/assessment.ts` | Not implemented |  | Types for the severity model | Archive |
| `gee-api-docs/resource_concern_nextjs/types/gee-results.ts` | Not implemented | `src/types/geeApi.ts` | App types follow the live API instead | Archive |
| `gee-api-docs/resource_concern_nextjs/types/ssurgo.ts` | Not implemented |  | Types for the unused client | Archive |

### T05: Map layer integration guides

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `map_layer_integration/FIELD_ANALYSIS_INTEGRATION.md` | Unverified |  |  | |
| `map_layer_integration/nextjs-integration.md` | Unverified |  |  | |
| `map_layer_integration/nextjs-react-hooks.md` | Unverified |  |  | |
| `map_layer_integration/soil-terrain-map-explorer.md` | Unverified |  |  | |
| `map_layer_integration/SOLUS_INTEGRATION.md` | Unverified |  |  | |
| `map_layer_integration/TERRAIN_INTEGRATION.md` | Unverified |  |  | |

### T06: Conservation practices module

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `Conservation/conservation-practices-data.ts` | Reimplemented | `src/pages/conservation.tsx:46` | The page imports the JSON directly; the helper functions were not ported | Archive |
| `Conservation/ConservationPracticesModule.tsx` | Reimplemented | `src/pages/conservation.tsx` | Browse, search and category filter are on the page | Archive |
| `Conservation/CostEstimation.tsx` | Partial reuse | `src/components/FieldAnalysis/ConservationPractices.tsx:131` | Field tab has cost ranges from its own data (`src/data/conservationPractices.ts`). `/conservation` has none. Guide figures are mock data, so do not port them. Planning wizard costs are hard-coded | Backlog |
| `Conservation/demo.html` | Reference only |  | Static mock-up | Archive |
| `Conservation/enhanced-demo.html` | Reference only |  | Static mock-up | Archive |
| `Conservation/enhanced-page.tsx` | Reimplemented | `src/pages/conservation.tsx` | Same, with resource concerns view | Archive |
| `Conservation/Enhanced-README.md` | Reference only |  | Install guide for the prototype; lists the 47 concerns, which are in the JSON | Archive |
| `Conservation/nrcs-conservation-practices-data.json` | Copied | `src/data/nrcs-conservation-practices-data.json` | Identical. 90 of 168 practices still have generic concern labels, not concern IDs | Delete |
| `Conservation/nrcs-resource-concerns-data.json` | Copied | `src/data/nrcs-resource-concerns-data.json` | Identical. Refers to practice code 589, which is not in the practices file. `assessmentTools` (14) is not shown in the app | Delete |
| `Conservation/page.tsx` | Reimplemented | `src/pages/conservation.tsx` | App Router page; the app uses `src/pages` | Archive |
| `Conservation/PracticeCategories.tsx` | Reimplemented | `src/pages/conservation.tsx` | Category filtering only; separate category browser not compared | Archive |
| `Conservation/README.md` | Reference only |  | Install guide for the prototype | Archive |
| `Conservation/RESOURCE_CONCERNS_UPDATE.md` | Reference only |  | Records how practices were mapped to concern IDs | Keep in docs |
| `Conservation/ResourceConcerns.tsx` | Reimplemented | `src/pages/conservation.tsx` | Concern selection and matching practices. `FieldAnalysis/ResourceConcerns.tsx` is a different, field-based feature | Archive |
| `Conservation/resourceConcernUtils.ts` | Not implemented | `src/pages/conservation.tsx:473` | The page printed raw concern IDs; fixed with a small lookup in the page (uncommitted). This file was not ported | Archive |
| `Conservation/test_resource_concerns.js` | Reference only |  | One-off check of the data mapping | Archive |
| `Conservation/update_practice_concerns.py` | Reference only |  | One-off script whose result is already in the JSON | Archive |

### T07: In-field soil health assessment

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `nrcs-soil-health-assessment/assessments.ts` | Not implemented |  | In-memory demo API. The app saves to `localStorage` | Archive |
| `nrcs-soil-health-assessment/globals.css` | Not implemented | `src/globals.css` | Prototype stylesheet | Archive |
| `nrcs-soil-health-assessment/IMPLEMENTATION_GUIDE.md` | Reference only |  | Describes offline, photo and PWA features the app does not have | Backlog |
| `nrcs-soil-health-assessment/in_field_soil_health_module/assessmentUtils.js` | Adapted | `src/utils/resourceConcernAnalysis.ts` | Same four decision rules and thresholds, with renamed indicator ids and severity labels. Completeness, timing checks and CSV export not ported | Backlog |
| `nrcs-soil-health-assessment/in_field_soil_health_module/constants.js` | Partial reuse | `src/data/soilHealthIndicators.ts` | All 11 indicators have identical criteria and practice codes. The 14 management questions are not in the app | Backlog |
| `nrcs-soil-health-assessment/in_field_soil_health_module/index.js` | Reference only |  | Module entry point; imports a file that is not in the folder | Archive |
| `nrcs-soil-health-assessment/in_field_soil_health_module/IndicatorDetail.jsx` | Reimplemented | `src/components/common/IndicatorDetailModal.tsx` | Indicator detail popup | Archive |
| `nrcs-soil-health-assessment/in_field_soil_health_module/IntegratedDecisionTreeVisualization.jsx` | Not implemented |  | The app lists failed indicators but shows no decision tree | Backlog |
| `nrcs-soil-health-assessment/in_field_soil_health_module/package.json` | Reference only |  | Module scaffold | Archive |
| `nrcs-soil-health-assessment/in_field_soil_health_module/README.md` | Reference only |  | Module documentation | Archive |
| `nrcs-soil-health-assessment/in_field_soil_health_module/SoilHealthAssessmentForm.jsx` | Reimplemented | `src/pages/soil-health/assessment/[fieldId].tsx` | Four-step form. Management history and field information are largely missing | Backlog |
| `nrcs-soil-health-assessment/in_field_soil_health_module/SoilHealthAssessmentWorkflowSimple.jsx` | Not implemented |  | Demo with sample data | Archive |
| `nrcs-soil-health-assessment/in_field_soil_health_module/SoilHealthDashboard.jsx` | Reimplemented | `src/pages/soil-health.tsx` | App page is an assessment list, not an indicator browser | Archive |
| `nrcs-soil-health-assessment/in_field_soil_health_module/SoilHealthDashboardSimple.jsx` | Not implemented |  | Simplified demo of the dashboard | Delete |
| `nrcs-soil-health-assessment/in_field_soil_health_module/tailwind.config.js` | Reference only | `tailwind.config.js` | Module scaffold | Archive |
| `nrcs-soil-health-assessment/IndicatorCard.tsx` | Reimplemented | `src/pages/soil-health/assessment/[fieldId].tsx` | Indicators are rendered inline; no confidence level or photos | Archive |
| `nrcs-soil-health-assessment/indicators.ts` | Not implemented |  | API route serving indicator data; the app imports the data directly | Archive |
| `nrcs-soil-health-assessment/IndicatorStep.tsx` | Reimplemented | `src/pages/soil-health/assessment/[fieldId].tsx` | No search, priority filter or GPS location capture | Backlog |
| `nrcs-soil-health-assessment/offlineStorage.ts` | Not implemented | `src/pages/soil-health/assessment/[fieldId].tsx` | Only plain `localStorage` saving. No sync queue, photo store or import and export | Backlog |
| `nrcs-soil-health-assessment/PhotoCapture.tsx` | Not implemented |  | No photo capture in the app | Backlog |
| `nrcs-soil-health-assessment/practiceRecommendations.ts` | Copied | `src/utils/practiceRecommendations.ts` | Same code. Its output is saved as names but never displayed | Delete |
| `nrcs-soil-health-assessment/resourceConcernAnalysis.ts` | Superseded | `src/utils/resourceConcernAnalysis.ts` | Older rules and indicator ids. The app follows `assessmentUtils.js` | Delete |
| `nrcs-soil-health-assessment/ResourceConcernAnalysis.tsx` | Reimplemented | `src/pages/soil-health/assessment/[fieldId].tsx` | Concern results are shown; per-concern decision trees are not | Archive |
| `nrcs-soil-health-assessment/soilHealth.ts` | Adapted | `src/types/soilHealth.ts` | App version adds field context and management history types | Delete |
| `nrcs-soil-health-assessment/soilHealthIndicators.ts` | Superseded | `src/data/soilHealthIndicators.ts` | Different ids and fields | Delete |
| `nrcs-soil-health-assessment/sw.js` | Not implemented |  | No service worker in `src/` or `public/` | Backlog |

### T08: SSURGO soil interpretations

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `Interpretations/README.md` | Unverified |  |  | |
| `Interpretations/soil-api.ts` | Unverified |  |  | |
| `Interpretations/soil-interpretation-framework.md` | Unverified |  |  | |
| `Interpretations/SoilDashboard.tsx` | Unverified |  |  | |
| `Interpretations/soilInterpretations.ts` | Partial reuse | `src/utils/soilInterpretations.ts` | Preliminary: about half of lines | |
| `Interpretations/useSoilData.ts` | Unverified |  |  | |

### T09: Land Capability Classification

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `LCC/nextjs_api_implementation.js` | Unverified |  |  | |
| `LCC/react_lcc_components.jsx` | Unverified |  |  | |
| `LCC/ssurgo_lcc_framework.md` | Unverified |  |  | |
| `LCC/ssurgo_lcc_sql_queries.sql` | Unverified |  |  | |
| `LCC/supporting_utilities.js` | Unverified |  |  | |

### T10: Ecological site (EDIT) integration

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `ESD/edit-api-integration-guide.md` | Unverified |  |  | |

### T11: Multi land use framework

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `api_usecases/API_DATA_CACHING_GUIDE.md` | Reference only | `src/lib/api/` | Describes the cache, retry and registry code. Only `tab-data-fetcher.ts` uses it, so only `/land-use` | Keep in docs |
| `api_usecases/API_FIRST_ARCHITECTURE.md` | Partial reuse | `src/lib/api/` | Data layer exists; database schema and most providers do not | Archive |
| `api_usecases/API_FIRST_TESTING_GUIDE.md` | Reference only |  | Test plan; matching tests not looked for | Archive |
| `api_usecases/API_FIRST_UPDATE_GUIDE.md` | Reference only |  | Record of a documentation refactor | Archive |
| `api_usecases/archive_docs/COMPLETE_IMPLEMENTATION_SUMMARY.md` | Superseded |  | Database-based design, replaced by the API-first documents | Delete |
| `api_usecases/archive_docs/MULTI_LAND_USE_IMPLEMENTATION_GUIDE.md` | Superseded |  | Database-based design, replaced by the API-first documents | Delete |
| `api_usecases/archive_docs/old_use_cases/CROPLAND_IMPLEMENTATION.md` | Superseded |  | Database-based version of the guide | Archive |
| `api_usecases/archive_docs/old_use_cases/DEVELOPED_URBAN_IMPLEMENTATION.md` | Superseded |  | Database-based version of the guide | Archive |
| `api_usecases/archive_docs/old_use_cases/FORESTRY_IMPLEMENTATION.md` | Superseded |  | Database-based version of the guide | Archive |
| `api_usecases/archive_docs/old_use_cases/NATURAL_AREAS_IMPLEMENTATION.md` | Superseded |  | Database-based version of the guide | Archive |
| `api_usecases/archive_docs/old_use_cases/RANGELAND_IMPLEMENTATION.md` | Superseded |  | Database-based version of the guide | Archive |
| `api_usecases/archive_docs/old_use_cases/WETLAND_IMPLEMENTATION.md` | Superseded |  | Database-based version of the guide | Archive |
| `api_usecases/archive_docs/TESTING_VALIDATION_GUIDE.md` | Superseded |  | Database-based design, replaced by the API-first documents | Delete |
| `api_usecases/archive_docs/USE_CASE_SEED_DATA.md` | Superseded |  | Database-based design, replaced by the API-first documents | Delete |
| `api_usecases/CROPLAND_CURRENT_IMPLEMENTATION.md` | Reference only | `src/pages/field-analysis/` | Describes the cropland field analysis; details not checked | Archive |
| `api_usecases/DEPLOYMENT_ROLLOUT_STRATEGY.md` | Reference only |  | Rollout plan; no feature flags looked for | Archive |
| `api_usecases/DEVELOPED_URBAN_API_FIRST.md` | Not implemented | `src/config/use-cases.ts` | Use cases are listed in config; no developed-land analyses | Backlog |
| `api_usecases/EXECUTIVE_SUMMARY_ROADMAP.md` | Reference only |  | Roadmap | Backlog |
| `api_usecases/FORESTRY_API_FIRST.md` | Not implemented | `src/config/use-cases.ts` | Use cases are listed in config; site index data is absent | Backlog |
| `api_usecases/IMPLEMENTATION_GUIDE_API_FIRST.md` | Partial reuse | `src/components/land-use/` | Selection screens and tab shell exist; analyses do not load | Backlog |
| `api_usecases/MULTI_LAND_USE_FRAMEWORK_ARCHITECTURE.md` | Partial reuse | `src/config/`, `src/components/land-use/` | Configuration and UI shell exist | Keep in docs |
| `api_usecases/NATURAL_AREAS_API_FIRST.md` | Not implemented | `src/config/use-cases.ts` | Use cases are listed in config only | Backlog |
| `api_usecases/PHASE_5_ARCHITECTURE.md` | Reference only | `src/components/land-use/TabContainer.tsx` | Diagram of the tab system | Archive |
| `api_usecases/PHASE_5_COMPLETE.md` | Reference only | `src/lib/tab-data-fetcher.ts` | Marks SSURGO, RUSLE and practices tabs as implemented; RUSLE and practices failed in the browser | Archive |
| `api_usecases/RANGELAND_API_MIGRATION_EXAMPLE.md` | Not implemented | `src/config/use-cases.ts` | Use cases are listed in config only | Backlog |
| `api_usecases/README_api.md` | Reference only |  | Index of the document set | Archive |
| `api_usecases/UNIFIED_API_REGISTRY.md` | Partial reuse | `src/lib/api/providers/registry.ts` | Some providers are registered | Archive |
| `api_usecases/WETLAND_API_FIRST.md` | Not implemented | `src/config/use-cases.ts` | Use cases are listed in config; hydric and wetland data are absent | Backlog |

### T12: Site design and feature guides

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `CSB_tile_service.md` | Unverified |  |  | |
| `NEXTJS_CROP_SUITABILITY_MODULE.md` | Unverified |  |  | |
| `NEXTJS_RUSLE_INTEGRATION_GUIDE.md` | Unverified |  |  | |
| `RUSLE_MULTI_SCENARIO_GUIDE.md` | Unverified |  |  | |
| `site_layout/site_layout.md` | Unverified |  |  | |
| `site_layout/site_layout_description.md` | Unverified |  |  | |

### T13: Colour system

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `web_colors/color-palette-guide.md` | Reference only | `src/styles/color-system.css` | Usage and accessibility guidance; all 150 colour values it cites are in the app | Keep in docs |
| `web_colors/color-palette.json` | Copied | `src/styles/color-system.css` | All 151 colour values are in the app stylesheet; the JSON itself is not imported | Archive |
| `web_colors/color-system.css` | Adapted | `src/styles/color-system.css` | All 242 variables are in the app. 5 values differ: 2 for contrast, 3 from removing dark mode. App is newer | Delete |
