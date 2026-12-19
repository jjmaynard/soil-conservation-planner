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

every task was evaluated against commit `69e3cacf`. Code was compared by diff, exports, imports and searches; documentation was classified from headings and opening sections rather than read line by line. For T04, T07 and T11 the Guide's large components and documents were compared by structure, key rules and headings, not line by line. The browser was used only for the soil health results step, the `/land-use` page, the soil map layer list and the concern name fix; nothing else was confirmed by running the app. T00 is still open.

## Task tracker

Status values: Not started, In progress, Blocked, Done.

| ID | Task | Files | Depends on | Status |
|---|---|---|---|---|
| T00 | Set up and confirm the baseline | - | - | Done |
| T01 | Soil property panel prototypes | 7 | T00 | Done |
| T02 | SSURGO area query library | 10 | T00 | Done |
| T03 | GEE API docs and erosion module | 31 | T00 | Done |
| T04 | Drought and resource concern modules | 15 | T00 | Done |
| T05 | Map layer integration guides | 6 | T00 | Done |
| T06 | Conservation practices module | 17 | T00 | Done |
| T07 | In-field soil health assessment | 26 | T00 | Done |
| T08 | SSURGO soil interpretations | 6 | T00 | Done |
| T09 | Land Capability Classification | 5 | T00 | Done |
| T10 | Ecological site (EDIT) integration | 1 | T00 | Done |
| T11 | Multi land use framework | 28 | T00 | Done |
| T12 | Site design and feature guides | 6 | T00 | Done |
| T13 | Colour system | 3 | T00 | Done |
| T14 | OSD dataset | 24,407 | T00 | Done |
| T15 | Consolidate findings and gap backlog | - | T01-T14 | Done |
| T16 | Apply dispositions and clean up the repo | - | T15 | Done |

Suggested order: T02, T06 and T13 first (known copies, quick to close), then T03, T04, T07 and T11, then the rest.

## Task details

### T00: Set up and confirm the baseline

- [x] Compare the backup with the working folder (file count and checksums)
- [x] Record the app commit being evaluated
- [x] Run the app and list its routes, to check features in the browser

**Notes:**

- **Backup:** `Projects/Property_Panel_Guide-SoilInterpExplorer-Backup`, outside this repo. Compared on 2026-12-17 with SHA-256 over every file: 24,568 files in each (161 outside `OSD/` plus 24,407 in `OSD/`), none only on one side, **0 differences**. The working copy is therefore still identical to the backup, and nothing in the evaluation changed it.
- **Commit:** the app was evaluated at `69e3cacf`. Since then four commits landed (`1d82b8e4` concern names, `f478cf0e` drought and SVI, `dcd4c003` this document, merge `276f61e4`). None touched `Property_Panel_Guide/`. Current `master` is `276f61e4`.
- **Routes** (pages router, 17 pages and 20 API routes):
  - Pages: `/`, `/conservation`, `/conservation/planning-wizard`, `/field-analysis`, `/field-analysis/[fieldId]`, `/field-analysis/hybrid/[fieldId]`, `/land-use`, `/reports`, `/soil-health`, `/soil-health/assessment/[fieldId]`, `/soil-map`, `/suitability`, `/suitability/crop-suitability`, `/tools`, `/tools/nutrient-calc`, `/tools/rusle2`, `/tools/rusle-eos`.
  - API: `/api/cdl-value`, `/api/cropscape`, `/api/ecological-site/[ecoclassid]` (and `/overview`), `/api/gee/[...path]` plus fixed proxies for drought, comprehensive resource concerns, RUSLE and terrain (each with and without an `/api` segment) and zone delineate and optimize, `/api/gee-properties/list` and two tile routes, `/api/osd`, `/api/point-assessment/comprehensive`.
  - Not in the app, as the earlier tasks found: Field Work and State Resources sections.
- **Running app:** the dev server on port 3188 (started before this task; I did not start or stop it) answered 200 for `/conservation`, `/soil-map`, `/soil-health`, `/land-use`, `/field-analysis`, `/tools/rusle-eos` and `/tools/nutrient-calc`. The first request to `/` timed out while the page compiled and was not repeated. Status codes show only that the pages render; the browser checks that were made are listed in the evaluation log.

### T01: Soil property panel prototypes

**Look in:** `src/components/ui/PropertyPanel.tsx`, `ui/LegendPanel.tsx`, `ui/OSDPanel.tsx`, `src/pages/soil-map.tsx`

**Key questions**

- [x] Which classification classes and thresholds appear in the app?
- [x] Which panel features (tabs, depth views, ratings) were dropped?

**Work**

- [x] Evaluate the 7 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Which classes and thresholds appear in the app?** The five property classifications (clay, organic matter, pH, available water, conductivity), with the same ranges, in `OSDPanel.tsx`. One label differs (see the classification row).
- **Which panel features were dropped?** The taxonomy tab, the quality score and the generated legends. The app added SSURGO and cropland tabs.
- Nothing in the Guide's panel files is imported by the app, so none of the files needs to stay for the app to run.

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

- [x] Which SOLUS and terrain layers are available on the map?
- [x] Which files duplicate files of the same name in `gee-api-docs/`?

**Work**

- [x] Evaluate the 6 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Which layers are on the map?** All of the live API's properties: 25 soil (including the four SOLUS layers, three SVI layers and five crop productivity layers) and 11 terrain, which match the Guide's lists. Checked by calling the two list routes on 2026-12-17 and loading `/soil-map` in a browser, where the properties list returned 200 and SOLUS and terrain names appeared. Every layer was not counted on screen.
- **Duplicates:** `nextjs-integration.md` and `nextjs-react-hooks.md` here are byte-identical to the copies in `gee-api-docs/`.
- Out of date: the Guide and `docs/GEE_MAP_LAYER_INTEGRATION.md` say 29 soil and 40 total properties; the live API has 25 and 36. The same count is in comments in `src/hooks/` and `src/types/mapLayers.ts`.
- **Gap (depth selector):** the depth control does not change any map layer. In `SoilMap.tsx` the selected depth is only logged for rasters; it is passed to the point soil profile request, which `.env.local` points at `http://localhost:8000`. The SOLUS layers exist only at 0 cm.
- Dead code: `GEELayerControl.tsx`, `GEELayerProvider.tsx` and `useLayerGroups` are not used by any page, and `hooks/useMapLayers.tsx` is a different file hidden behind `useMapLayers.ts`. `DepthSelector.tsx` is not used.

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

- [x] Which interpretations are queried and shown?
- [x] Are the app components actually rendered on a page?

**Work**

- [x] Evaluate the 6 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Which interpretations are queried and shown?** All `cointerp` rows for each component are queried in `SoilMap.tsx:853` with no filter, and shown by `OSDPanel`. Plain-language translations exist for land capability, hydrologic group and drainage class only.
- **Are the app components rendered?** `ui/SoilDashboard.tsx` is (from `PropertyPanel.tsx:2607`). `ui/SoilInterpretationsComponent.tsx` is not imported anywhere, although `docs/LCC_ARCHITECTURE.md` describes it as the "Interpretations Tab".
- **Gap:** the Guide's wildlife habitat, engineering, corrosion and frost action translations, and its recommendation generator, were not ported.

### T09: Land Capability Classification

**Look in:** `docs/LCC_ARCHITECTURE.md`, `src/utils/`, `src/pages/api/`

**Key questions**

- [x] Is any LCC class or subclass logic in the app?
- [x] Do the SQL queries still run against Soil Data Access?

**Work**

- [x] Evaluate the 5 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Is any LCC logic in the app?** Yes. `src/lib/lcc-formatter.ts` parses the class and subclass, describes them, lists limitations and builds management notes for the dominant component. It is used by `OSDPanel`, `PropertyPanel` and `SoilDashboard`.
- **Do the SQL queries still run?** No. All 8 queries fail on Soil Data Access (run 2026-12-17 with placeholder values). They use columns that do not exist, for example `cointerp.interpname`, `rating_class`, `component.awc_r` and `kffact`. LCC is stored in `component.nirrcapcl`, `nirrcapscl`, `irrcapcl` and `irrcapscl`, which the app already reads.
- **Gap:** no map unit or area-weighted LCC summary. The field analysis soil table shows the non-irrigated class of each component only (`useFieldSSURGO.ts:443`).
- The field analysis components do not import `lcc-formatter.ts`.

### T10: Ecological site (EDIT) integration

**Look in:** `src/pages/api/ecological-site`, `ui/ESDDetailModal.tsx`

**Key questions**

- [x] Which EDIT endpoints are used, and which documented ones are not?

**Work**

- [x] Evaluate the 1 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Which endpoints are used?** Both documented ones: the full description and the overview.
- **Gap (host):** `edit-api.ts:121` still uses `edit.jornada.nmsu.edu`. It redirects to `edit.sc.egov.usda.gov`, and the redirect for the full description repeats the query string (`?measurementSystem=usc?measurementSystem=usc`). Whether the app copes with that was not tested.
- **Not checked:** on 2026-12-17 both hosts answered 503, so the response shape could not be compared with the app's types.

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

- [x] Which planned sections and routes exist?
- [x] Is the CSB tile backend described here the one in use?

**Work**

- [x] Evaluate the 6 files
- [x] Fill in the crosswalk rows
- [x] Write notes and gaps

**Notes:**

- **Which planned sections and routes exist?** Of the six sections in the layout plan, Field Work and State Resources have no pages. `/tools/nutrient-calc` exists but its sidebar entry is commented out, and `/tools/rusle2` only redirects to `/tools/rusle-eos`.
- **Is the CSB tile backend in use?** No. The app reads a PMTiles archive on Cloudflare R2 (`docs/CSB_ARCHITECTURE.md` and `docs/CSB_R2_*.md` cover it), not the FastAPI service in the Guide.
- **Gap:** the crop suitability host (`us-gaez-api.vercel.app`) is hard-coded.
- Found in passing: the top navigation "Github" link points to the starter template's repository (`richard-unterberg/typescript-next-leaflet-starter`), not this project.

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

- [x] Count series files against entries in `osd-descriptions.json`
- [x] Spot-check 20 series for parsing accuracy
- [x] Decide which of the two generator scripts to keep
- [x] Decide whether to remove `loadOSDFile`: no callers were found, and it looks for files directly in `OSD/` while they sit in letter subfolders
- [x] Decide where the source files should live and how to refresh them

**Notes:**

- **Counts match.** 24,407 `.txt` files (A-Z subfolders, 169.7 MB, none empty, every file sits in the folder of its first letter) and 24,407 JSON entries. No series is missing in either direction. All entries carry the same `lastUpdated` of 2025-12-10, so the JSON was built in one run. The 24,407 files are tracked in git, and so is `public/data/osd-descriptions.json` (15.6 MB).
- **The JSON is a build product that depends on this folder.** `scripts/generateOSDDescriptions.js` reads `Property_Panel_Guide/OSD` by path. Untracking or moving the folder (T16) would break regeneration unless the script's `OSD_SOURCE_DIR` changes with it. The app at run time reads only the JSON, through `osdDescriptionLoader.ts` (used by `OSDPanel`, `PropertyPanel`, `SoilDashboard`).
- **Parsing is lossy for most series (important).** The generator finds a section only when the header sits alone on its line (`GEOGRAPHIC SETTING` or `GEOGRAPHIC SETTING:`). In 18,771 of 24,407 files the header is followed by text on the same line (`GEOGRAPHIC SETTING:  Dredge soils are...`), and only 5,455 have it alone. So for most series the generator never reads the geographic, drainage or use sections. Results:
  - Only 4,426 entries (18%) have more than one paragraph; the rest hold just the first descriptive paragraph.
  - 13,489 entries have a `RANGE IN CHARACTERISTICS` section in the source but no `rangeCharacteristics` in the JSON (13,637 without in total; 148 files have no such section).
  - 33 entries have an empty description (for example ATSION, CHICONE, CROSSNORE). Their files use a short `KEY: value` list after the `SERIES` line, and the generator's "synthesise from structured data" step produced nothing.
  - 709 descriptions are under 200 characters.
- **Spot-check of 20 series** (seeded sample: DREDGE, BLEUMONT, MIRES, DARR, HASSELL, ANNISQUAM, KAWAIHAE, BTREE, TERRIER, ZAYANTE, SURYON, LESHARA, OLENTANGY, TALAWA, MUGWUMP, BLUESKY, CANYOUNG, WAUMAC, VANTO, TOKO): all 20 have a geographic setting and a use section in the source, and in 19 of the 20 neither shows in the JSON text (only MUGWUMP's description mentions use or vegetation). 7 of 20 have no range characteristics. Text that is present is accurate to the source apart from the intended simplifications (for example "mixed alluvium" becomes "mixed river sediments"). The extracted range list covers seven property names only (clay content, soil temperature, moisture regime, soil pH, soil reaction, dry period, depth to restrictive layer) and shows a single item for BLEUMONT. The parser did not misread values; it leaves most of the content out.
- **Two generators, two parsers.** The `.js` script holds its own parser and produced the shipped JSON (it writes `rangeCharacteristics`). The `.ts` script imports `src/utils/osdTextParser.ts`, writes no range data, needs `ts-node/esm` (check that `ts-node` is installed before relying on it), and its entry type has no `rangeCharacteristics`. `osdTextParser.ts` is imported by nothing except that script. Keep the `.js` script (it is what the data came from and needs no extra tooling); delete the `.ts` script and `osdTextParser.ts`, or fold the better of the two parsers into one file. Neither is run from a `package.json` script.
- **`loadOSDFile`** (`osdParser.ts:421`) has no callers, builds `OSD/<NAME>.txt` without the letter subfolder, and so would fail. Remove it. `parseOSD`/`osdParser.ts` is used only through `useOSDData.ts` with `osdApi.ts` (live UC Davis proxy, `/api/osd`); not re-checked live here.
- **Where the source should live (recommendation).** Keep one copy of the raw files, in a data folder that is not named after a documentation guide (for example `data/osd-source/`), and point `OSD_SOURCE_DIR` there. Add an npm script (`generate:osd`) so the refresh is one command. Because the folder is 170 MB and the JSON is committed anyway, consider keeping the raw files out of git and fetching them from the NRCS source when a refresh is needed. That is a decision for you. Do not move anything before the parser fix, because a rerun is what changes the JSON.
- **Suggested follow-ups (not done):** fix section detection to accept inline text after the colon (match a header at the start of a line, read to the next all-caps header), then regenerate and compare entry counts and lengths; give the 33 empty entries a fallback built from the `KEY: value` lines; decide whether the range-characteristics list should cover more than seven properties.
- **Generator fix applied (code only):** `scripts/generateOSDDescriptions.js` now finds sections whose header has text on the same line, keeps the source units for soil temperature and depth (it printed "degrees C" for Fahrenheit values), matches drainage classes case-insensitively and most specific first, accepts "frost-free season", and builds a sentence from the `KEY: value` lines for files with no descriptive paragraph. Checked on 22 series (the 20 spot-check series plus ATSION and CHICONE): multi-paragraph descriptions went from 3 to 19, entries with range data from 13 to 16, empty descriptions from 2 to 0. `public/data/osd-descriptions.json` has **not** been regenerated, so the app still serves the old text until `npm run generate:osd` is run and the result is reviewed. Reading the 24,407 files from disk takes several minutes on this drive; parsing takes seconds. `OSD_OUTPUT_FILE` writes the output elsewhere for a comparison run.

### T15: Consolidate findings

- [x] Count files by status and disposition
- [x] List unimplemented features worth building, with priority and rough size
- [x] List places where the app and the Guide disagree on rules or thresholds

**Counts (161 non-OSD files, none Unverified; counted from the crosswalk rows).**

| Status | Files |
|---|---|
| Reference only | 55 |
| Not implemented | 34 |
| Reimplemented | 31 |
| Superseded | 21 |
| Partial reuse | 11 |
| Adapted | 5 |
| Copied | 4 |

| Disposition | Files |
|---|---|
| Archive | 103 |
| Delete | 27 |
| Backlog | 26 |
| Keep in docs | 5 |

Status by disposition: Delete = 11 Superseded, 4 Not implemented, 4 Adapted, 4 Reference only, 3 Copied, 1 Reimplemented. Backlog = 13 Not implemented, 5 Partial reuse, 4 Reimplemented, 3 Reference only, 1 Adapted. Keep in docs = 4 Reference only, 1 Partial reuse. OSD (24,407 files) is a separate dataset (T14): every file has a JSON entry, but the generator reads most of them incompletely.

Backlog rows per task: T07 9, T11 7, T04 5, T02 1, T06 1, T08 1, T09 1, T12 1. The 26 Backlog rows collapse into the 12 items below.

**Gap backlog (proposed priority; sizes are rough: S = under a day, M = a few days, L = a week or more).**

| # | Item | Why it matters | Source | Size | Priority |
|---|---|---|---|---|---|
| 1 | Fix OSD section detection, regenerate `osd-descriptions.json`, add an npm script, give the 33 empty entries a fallback | The shipped data lacks geography, drainage, use and range text for about 82% of series, and the folder it is built from is slated for untracking | T14 | S-M | High |
| 2 | Unify the resource-concern thresholds in one module | Three field components use different cut-offs for the same concerns (see the disagreement table); a concern can be flagged in one tab and not another | T04 (`severity.ts`, `combiner.ts`, `ranking.ts`) | M | High |
| 3 | Fix the EDIT base URL and handle the redirect and 503 | The app still calls `edit.jornada.nmsu.edu`, which redirects to `edit.sc.egov.usda.gov` and duplicates the query string; both hosts returned 503 when tested | T10 | S | High |
| 4 | Real multi-timeframe drought data (30/90/365 day) | Timeframes are simulated from one value; the request supports soil AWC and texture, which the app does not send | T04 | M | Medium |
| 5 | Soil health results: restore score and practice recommendations, add completeness checks and CSV export | The score and recommendation blocks are commented out, so the results step shows only concerns | T07 (`assessmentUtils.js`, `constants.js`, `SoilHealthAssessmentForm.jsx`) | S-M | Medium |
| 6 | Soil health field features: photo capture, offline sync queue, service worker | In the Guide; absent in the app (plain `localStorage` only) | T07 (`PhotoCapture.tsx`, `offlineStorage.ts`, `sw.js`, `IMPLEMENTATION_GUIDE.md`) | L | Low until field use is confirmed |
| 7 | Soil health decision-tree visualisation and the 14 management questions | Not in the app | T07 | M | Low |
| 8 | Soil interpretations: wildlife, engineering, corrosion, frost action, generated recommendations; wire in or delete the unused `SoilInterpretationsComponent` | `docs/LCC_ARCHITECTURE.md` calls the component the "Interpretations Tab" but nothing imports it | T08 | M | Medium |
| 9 | Map-unit and area-weighted LCC roll-up, built on valid SDA columns | All 8 Guide LCC queries fail on live SDA, so they cannot be reused; the app reads component values directly | T09 | M | Medium |
| 10 | Land uses beyond cropland (rangeland, forestry, wetland, developed, natural areas) | Listed in config but the analyses do not load; `/land-use` fails (HTTP 401 on erosion, missing practices JSON) and has no nav link. Decide: build, or hide and remove | T11 (`api_usecases/*`) | L | Decision needed |
| 11 | Field Work and State Resources sections; nutrient calculator in the sidebar; field report export and multi-field comparison | Planned sections have no routes; the calculator exists but its sidebar entry is commented out | T12, T02 | M-L | Low-Medium |
| 12 | Conservation practice cost ranges on `/conservation` | The field tab has them; `/conservation` does not. Guide figures are mock data, so do not port them | T06 | S-M | Low |

**Where the app and the Guide disagree, or the app disagrees with itself.**

| Area | Guide | App | Note |
|---|---|---|---|
| Resource-concern cut-offs across three field components | Five-level severity from several inputs | Erosion 5/10/10%, ponding 5/10/10%, gully 3/5/5%, water balance -30/-50/-50 mm, yield gap 10/15/15%, differing between components | App disagrees with itself; backlog 2 |
| Soil health rating cut-offs | Module 90/75/60/45; other Guide analysis 85/70/50 | Commented-out block uses 85/70/50 | Guide disagrees with itself; choose one before restoring the score |
| Soil health indicators and decision rules | `constants.js`, `assessmentUtils.js` | Same criteria, practice codes and four decision rules | Agree (3 indicator ids and severity labels renamed) |
| Organic matter class, 2-4% band | "Good" | "Moderate-High" | One label; the app is newer |
| Drought classes | PDSI table | `getPDSIDroughtClass` matches the NWS and Wikipedia scales (-1 mild, -2 moderate, -3 severe, -4 extreme) | Fixed earlier |
| Soil vulnerability index | Class-based 1-4 | `rateSurfaceLoss` reads the value as a class mean; flags above 2.0 | Fixed earlier |
| LCC queries | Eight SQL queries | Direct component columns | Guide queries invalid on live SDA |
| SSURGO area queries in the land-use fetcher | WKT geometry | `JSON.stringify(geometry)` where WKT is needed | App bug in `tab-data-fetcher.ts` (demo page) |
| Colour variables | 242 variables | All 242 present; 5 values differ (2 for contrast, 3 from removing dark mode) | App is newer; keep the app |
| Layer and property counts | Docs say 29 soil and 40 terrain | Live API has 25 soil and 11 terrain | Docs out of date |
| Field-analysis tabs by land use | Land-use specific tabs | Same tabs for every land use (`useFilteredTabs.ts` filtering commented out) | App gap |
| Drought request inputs | `soil_awc`, `soil_texture` accepted | Not sent | App gap (backlog 4) |

**Other findings to carry into T16.**
- Dead code in the app: `GEELayerControl`, `GEELayerProvider`, `DepthSelector`, `useLayerGroups`, `hooks/useMapLayers.tsx` (shadowed by `useMapLayers.ts`), `ui/SoilInterpretationsComponent.tsx`, `loadOSDFile`, `osdTextParser.ts`.
- `color-system.css` is imported twice (`src/globals.css` and `src/pages/_app.tsx`).
- The top-nav "Github" link points to the starter template repository, not this project.
- `NEXT_PUBLIC_SOIL_API_URL` is `http://localhost:8000` in `.env.local`, so the point profile fetch (and so the depth selector) has no backend in a shared environment.
- The crop suitability host `us-gaez-api.vercel.app` is hard-coded.
- The OSD generator reads from `Property_Panel_Guide/OSD`, so untracking the folder in T16 needs a new source path first.
- T00 (baseline) is done: the backup is identical to the working folder. T16 has been applied (see its notes).

### T16: Apply dispositions

- [x] Get approval for the disposition list (approved by the user on 2026-12-18, together with the instruction to start T16 on the `docs/property-panel-evaluation-complete` branch)
- [x] Move "Keep in docs" files into `docs/`
- [x] Untrack `Property_Panel_Guide/`
- [x] Update references in `docs/`, root `.md` files, `src/` comments and `tsconfig.json`
- [x] Run type check, build and Playwright tests

**Notes:**

- **Commits on the branch:** `850151e4` moves the five kept docs; `f99f3920` moves the OSD source and tidies the OSD tooling; `285cb8de` untracks the Guide; `a77741a8` updates references.
- **Kept docs, new names:** `ssurgo-area-query/README.md` is `docs/SSURGO_AREA_QUERY_LIBRARY.md`; `RESOURCE_CONCERNS_UPDATE.md`, `API_DATA_CACHING_GUIDE.md` and `MULTI_LAND_USE_FRAMEWORK_ARCHITECTURE.md` keep their names; `color-palette-guide.md` is `docs/COLOR_PALETTE_GUIDE.md`.
- **OSD source:** the 24,407 files were moved with `git mv` to `data/osd-source/` and stay tracked, so the generator still works. `scripts/generateOSDDescriptions.js` reads from there and `npm run generate:osd` runs it. `public/data/osd-descriptions.json` was not regenerated. The inline-header parsing fix (T14 backlog item 1) is still to do.
- **Removed code (T14 decisions):** `scripts/generateOSDDescriptions.ts`, `src/utils/osdTextParser.ts` and `loadOSDFile` in `src/utils/osdParser.ts`. Nothing imported them.
- **Untracked:** the six prototype files that were still tracked (`QuickUpgrade.jsx`, `SoilPropertyDashboard.jsx`, `SoilPropertyPanel.jsx`, `implementation-guide.md`, `soil-property-panel-styles.css`, `soilPropertyClassification.js`). `.gitignore` already listed the folder. The folder stays on disk, and the backup is identical (T00). Delete dispositions therefore mean "not carried into the repo"; no file in the backup was removed.
- **References:** the three `src/` comments and the root and `docs/` mentions now say "archived Property_Panel_Guide"; markdown links to Guide files became plain text; links to the moved SSURGO doc point to `docs/`. `tsconfig.json` no longer includes the Guide JSON; its `exclude` entry stays because the folder is still on disk.
- **Checks:** `tsc --noEmit` clean; `next build` succeeded (all pages compiled); Playwright 371 passed, 121 skipped, 0 failed (the skips are the suite's own, not changed here).
- **Not done:** the wider root cleanup (root `.md` files into `docs/`, `build-output.log`, `debug_imports.js`, `test-cdl-stac.html`, `ssurgo-api.http`, `navigation_functions.R`) was never approved and is not part of T16. `docs/OSD_INTEGRATION.md` and `docs/OSD_INTEGRATION_GUIDE.md` are partly stale (the API route now proxies UC Davis), and only the paths were corrected.

## Crosswalk

Preliminary statuses come from a text comparison only. It does not detect rewrites, and a matching app file may be unused. Confirm every row.

### T01: Soil property panel prototypes

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `implementation-guide.md` | Reference only |  | Install and integration steps for the two prototype panels; the app did not adopt them | Archive |
| `IMPLEMENTATION_GUIDE_OLD.md` | Superseded |  | Build plan for the first version of the app ("SoilViz Pro"), written before the current structure | Archive |
| `QuickUpgrade.jsx` | Not implemented |  | Styling suggestions for the old panel header and property grid | Delete |
| `soil-property-panel-styles.css` | Not implemented |  | Not imported anywhere. The app styles its panels with Tailwind and `src/styles/color-system.css` | Delete |
| `soilPropertyClassification.js` | Partial reuse | `src/components/ui/OSDPanel.tsx:91` | Clay, pH, available water and conductivity ranges and labels are the same; organic matter differs in one label (4 to 2 band: "Good" here, "Moderate-High" in the app). Colours became CSS variables. The quality score, legend and regional optimum helpers were not ported | Archive |
| `SoilPropertyDashboard.jsx` | Reimplemented | `src/components/ui/SoilDashboard.tsx` | Chart dashboard; the app version is larger and uses the same chart library | Archive |
| `SoilPropertyPanel.jsx` | Reimplemented | `src/components/ui/PropertyPanel.tsx` | Guide tabs are overview, components, taxonomy and horizons. The app has profile, SSURGO, components, horizons and cropland. No taxonomy tab | Archive |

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
| `map_layer_integration/FIELD_ANALYSIS_INTEGRATION.md` | Reference only | `src/hooks/useComprehensiveFieldAssessment.ts` | Describes the assessment endpoints the field analysis module calls (see T03) | Archive |
| `map_layer_integration/nextjs-integration.md` | Superseded | `src/lib/geeApiClient.ts` | Byte-identical to `gee-api-docs/nextjs-integration.md` | Delete |
| `map_layer_integration/nextjs-react-hooks.md` | Superseded | `src/hooks/` | Byte-identical to `gee-api-docs/nextjs-react-hooks.md`; uses React Query, which the app does not | Delete |
| `map_layer_integration/soil-terrain-map-explorer.md` | Reimplemented | `src/pages/soil-map.tsx`, `src/components/Map/LayerControl.tsx` | The map explorer exists and builds its layer list from the live API. Guide says 29 soil properties; the API has 25 | Archive |
| `map_layer_integration/SOLUS_INTEGRATION.md` | Reimplemented | `src/lib/mapLayerApi.ts`, `src/pages/api/gee-properties/` | The four SOLUS layers (sand, clay, silt, organic carbon at 0 cm) are in the live list, so the map offers them. Guide uses MapLibre; the app uses Leaflet | Archive |
| `map_layer_integration/TERRAIN_INTEGRATION.md` | Reimplemented | `src/components/Map/LayerControl.tsx` | All 11 terrain ids match the live API and appear under "Terrain Properties" | Archive |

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
| `Interpretations/README.md` | Reference only |  | Setup guide for the framework, including database setup the app does not use | Archive |
| `Interpretations/soil-api.ts` | Not implemented |  | Next.js route reading component data (land capability, drainage, flooding). The app queries SDA from the browser instead | Archive |
| `Interpretations/soil-interpretation-framework.md` | Reference only | `src/utils/soilInterpretations.ts` | Design document; the plain-language translation idea is in the app for three classes only | Archive |
| `Interpretations/SoilDashboard.tsx` | Reimplemented | `src/components/ui/SoilDashboard.tsx` | App dashboard is much larger (1331 lines against 418) and is rendered by `PropertyPanel.tsx:2607` | Archive |
| `Interpretations/soilInterpretations.ts` | Partial reuse | `src/utils/soilInterpretations.ts` | App has land capability, hydrologic group and drainage translations. Guide also has wildlife habitat, engineering, corrosion, frost action and `generateRecommendations` | Backlog |
| `Interpretations/useSoilData.ts` | Not implemented | `src/hooks/useSoilData.tsx` | Different purpose: the app hook fetches a point soil profile from a backend. Guide hook is a React Query data layer with filters and analytics | Archive |

### T09: Land Capability Classification

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `LCC/nextjs_api_implementation.js` | Not implemented |  | Component, map unit and area LCC routes. Imports modules that are not in the folder | Archive |
| `LCC/react_lcc_components.jsx` | Not implemented | `src/components/ui/OSDPanel.tsx` | Summary card, area summary, legend and comparison table. The app shows LCC inside the OSD and property panels | Backlog |
| `LCC/ssurgo_lcc_framework.md` | Reference only | `docs/LCC_ARCHITECTURE.md` | The app has its own architecture document for its LCC code | Archive |
| `LCC/ssurgo_lcc_sql_queries.sql` | Superseded | `src/components/Map/SoilMap.tsx:587` | None of the 8 queries runs against Soil Data Access. LCC is read from the component columns `nirrcapcl` and `irrcapcl`, as the app does | Delete |
| `LCC/supporting_utilities.js` | Partial reuse | `src/lib/lcc-formatter.ts` | App has class and subclass parsing, descriptions and limitations per component. No map unit or area-weighted roll-up | Archive |

### T10: Ecological site (EDIT) integration

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `ESD/edit-api-integration-guide.md` | Reimplemented | `src/lib/edit-api.ts`, `src/pages/api/ecological-site/`, `src/lib/esd-formatter.ts`, `src/components/ui/ESDDetailModal.tsx` | Both documented endpoints (full description and overview) are used, with a request queue and in-memory cache. The guide host `edit.jornada.nmsu.edu` now redirects to `edit.sc.egov.usda.gov` | Archive |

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
| `CSB_tile_service.md` | Superseded | `src/lib/csbTiles.ts`, `src/lib/csbClient.ts` | Describes a FastAPI and Earth Engine service. The app reads a PMTiles file on Cloudflare R2 (reachable when tested) | Archive |
| `NEXTJS_CROP_SUITABILITY_MODULE.md` | Reimplemented | `src/lib/crop-suitability/api.ts`, `src/pages/suitability/` | Same two endpoints (`/api/v1/crops`, `/api/v1/calculate`). The crops route answered 200 when tested. The app hard-codes the host instead of reading an environment variable | Archive |
| `NEXTJS_RUSLE_INTEGRATION_GUIDE.md` | Reimplemented | `src/pages/tools/rusle-eos.tsx`, `src/types/geeApi.ts` | Multi-scenario request and result types are in the app and the page asks for scenarios | Archive |
| `RUSLE_MULTI_SCENARIO_GUIDE.md` | Reference only | `src/pages/tools/rusle-eos.tsx` | User guide for the same feature. Its timing claims were not checked | Archive |
| `site_layout/site_layout.md` | Partial reuse | `src/components/layout/SidebarLayout.tsx` | Navigation shell exists; the document is an implementation plan for a different file structure | Archive |
| `site_layout/site_layout_description.md` | Partial reuse | `src/components/layout/SidebarLayout.tsx`, `src/components/Dashboard/ModuleGrid.tsx` | Six planned sections. The app has pages for conservation planning, soil assessment, technical tools and reports. Field Work and State Resources have no routes | Backlog |

### T13: Colour system

| Guide file | Status | App location | Gaps and notes | Disposition |
|---|---|---|---|---|
| `web_colors/color-palette-guide.md` | Reference only | `src/styles/color-system.css` | Usage and accessibility guidance; all 150 colour values it cites are in the app | Keep in docs |
| `web_colors/color-palette.json` | Copied | `src/styles/color-system.css` | All 151 colour values are in the app stylesheet; the JSON itself is not imported | Archive |
| `web_colors/color-system.css` | Adapted | `src/styles/color-system.css` | All 242 variables are in the app. 5 values differ: 2 for contrast, 3 from removing dark mode. App is newer | Delete |
