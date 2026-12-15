# Mobile Audit: soil-mapper

Audited 2026-12-08 · read-only · no app code changed.

## Re-baseline 2026-12-15 (Phase 1)

Run against `master` at `998ddfa7` (PR #1, mobile/soil-mapper merged), production build with lint enabled (`next build` passes; warnings only).

**Suite:** `tests/mobile`, 6 projects (Pixel 7, iPhone SE, iPad Mini, Landscape 844×390, Dark mode iPhone 13, Desktop Chrome). **356 passed, 15 failed, 121 skipped.** Installed Chromium 1243 was used because the pinned Playwright expects build 1255, which isn't installed.

| Failure | Projects | Assessment |
|---|---|---|
| `console: soil-map` | 6 | **Sandbox only.** Requests to external hosts (GEE, map tiles) are blocked by this environment's proxy. The app works against live GEE data for the maintainer. |
| `console: crop-suitability` | 6 | **Sandbox only.** `ERR_TUNNEL_CONNECTION_FAILED` for external hosts. Crop suitability works for the maintainer. |
| `a11y: soil-map` | 3 (Pixel 7, iPhone SE, Dark mode) | **Real.** axe `link-in-text-block` on the Leaflet attribution link (`a[href$="leafletjs.com"]`), serious. Not network-related. New since the Dec 8 audit. Add to Phase 2. |

No horizontal overflow, target-size, or form-input (≥16px) failures on any route. Only `soil-map` and `crop-suitability` failed; all other static routes pass in every project.

**Not yet covered:** `/field-analysis/[fieldId]`, `/field-analysis/hybrid/[fieldId]`, `/soil-health/assessment/[fieldId]`. These need a real CLU field ID.

**Desktop baseline:** 13 static routes at 1280×800 were captured outside the repo. Map areas render blank in this sandbox because external tiles are blocked.

## Status after Phase 2 (2026-12-15)

Commits are on `claude/nifty-fermi-gr38b3`. Verification: lint-enabled build passes; mobile suite (6 projects) after the changes: 299 passed, 72 failed. Of the 72, 60 were a false positive now fixed in the target audit (a visually hidden skip link counted as a 1×1 tap target), and 12 are the known sandbox console errors on `soil-map` and `crop-suitability`.

| Item | Status | Commit | Notes |
|---|---|---|---|
| P1 #1–#6 | Fixed | on `master` via PR #1 | Per the mobile changelog. |
| P1 #7 drag | **Partly fixed** | `0adfe378` | Pointer Events, so touch and pen drag the panel. Bottom sheet below `md` not done. Not exercised by tests (needs map data); check on a phone. |
| P1 #8 contrast | Fixed | `a7599ea9` | Zero axe colour-contrast violations on 12 routes at 390px. |
| New: attribution link | Fixed | `5a27e10d` | Leaflet attribution underlined (axe `link-in-text-block`). |
| P2 #9 inline hover handlers | Not started | — | About 72 `onMouseEnter` handlers remain. |
| P2 #10 `100vh`/`min-h-screen` | Fixed | `303efbef` | `min-h-dvh` and `100dvh` throughout. |
| P2 #11 viewport-fit and safe area | **Deferred** | — | Needs a real iPhone (notch and home indicator); WebKit isn't available here. |
| P2 #12 breadcrumbs | Fixed | `f1793da6` | Single line with truncation; `land-use` label added. |
| P2 #13 tab and stepper scroll | Fixed | `f1793da6` | Right-edge fade on the conservation tabs; stepper scrolls sideways. Check on a phone. |
| P2 #14 landscape layer panel | Fixed | `f1793da6` | Capped to the viewport and scrolls. |
| P2 #15 scroll region focusable | Fixed | `f1793da6` | Labelled, focusable page region. |
| P2 #16 drawer dialog | **Mostly fixed** | `f1793da6` | `role=dialog`, `aria-modal`, Escape, initial focus, scroll containment. No focus trap and no focus return on close. |
| P2 #17 heavy first-load JS | Not started | — | Field-analysis is 325 kB and soil-map 279 kB. |
| P2 #18 `<img>` vs `next/image` | Not started | — | |
| P2 #19 conservation placeholder | Not started | — | |

## Fingerprint
- Next.js 14.2.35, **pages router**, Tailwind 3 plus heavy inline `style={{}}`, React 18, `@tanstack/react-query`.
- Map and chart libraries: Leaflet 1.9 (`react-leaflet`, `leaflet-draw`, `protomaps-leaflet`/PMTiles), Recharts, react-select.
- Layout: `_app.tsx` wraps module pages in `SidebarLayout` (drawer below `lg`) plus `Breadcrumbs`. `/` is full-width.
- Routes are listed in `tests/mobile/routes.json` (14 static, 3 `[fieldId]`).

## How this was run
- **Runtime:** production build (`next build --no-lint`), served on port 3107, headless **Chromium only** (WebKit not installed). 13 static routes × 5 viewports (360×640, 390×844, 412×915, 768×1024, 844×390). `/tools/rusle2` redirects to `/tools/rusle-eos` and was folded into it.
- **Collectors:** `tests/mobile/audit-dom.js`; axe (wcag2a, wcag2aa, wcag22aa); computed font-size < 12px; console and network errors.
- **Screenshots:** full-page screenshots in `tests/mobile/baseline/`. I viewed 390×844 for soil-map, home, conservation, crop-suitability, rusle-eos, field-analysis, soil-health, land-use, tools, suitability and planning-wizard. I viewed 768×1024 and 844×390 for soil-map only.
- **Static review:** `web-design-guidelines` ran on `SidebarLayout.tsx`, `_app.tsx` and `LayerControl.tsx` only. `next-best-practices` is **not installed**, so Next conventions were checked by hand.
- **Build gate:** `next build` **fails lint** on `ErosionAnalysis.tsx:285,288` (`react/no-unescaped-entities`). I rebuilt with `--no-lint` to proceed. See "Other" below.

## Summary

| Severity | Count |
|---|---|
| P0 (unusable) | **0** |
| P1 (poor) | **8** |
| P2 (polish) | **11** |

**Verdict:** mobile-usable. No route overflows horizontally at any tested viewport (document `scrollWidth` equals viewport width everywhere), no console errors or failed requests, and no text under 12px. The sidebar is a real mobile drawer with 44px targets, and tables sit in `overflow-x-auto` wrappers. The problems are concentrated in the **soil-map overlay controls**, **form accessibility and iOS zoom** (RUSLE-EOS), and **mouse-only interaction** in the map panels. Several pages render only an empty state without a field. Their analysis views are **untested** (see the end).

## P1

| # | Issue | Viewport(s) | file:line | Suggested fix |
|---|---|---|---|---|
| 1 | Icon-only search button has no accessible name (axe `button-name`, critical) | all | `src/pages/soil-map.tsx:240,285` → `src/components/Map/MapSearch.tsx` | Add `aria-label="Search location"`. |
| 2 | Search button overlaps the Data Layers panel header. Gap 0 on the same top row. Also overlaps the other `left-1/2` control. **Visual.** | 360–412 (and 768, 844×390) | `src/pages/soil-map.tsx:240,284` + `src/components/Map/LayerControl.tsx:104` | Move search to the top-right stack under the layers button, or make the layer panel a collapsed-by-default bottom sheet below `md`. |
| 3 | Layer panel tap targets too small. Checkbox 16×16 (fail), section toggles 32–33px tall, Leaflet zoom 30×30 | all | `src/components/Map/LayerControl.tsx:483` (checkbox), `:179,235,293,349` (toggles, padding `6px 8px` at `:182,238,296,352`) | `min-h-11` on toggles. Wrap the checkbox in a 44px label. Enlarge `.leaflet-control-zoom a` to 44×44 via CSS. |
| 4 | RUSLE-EOS inputs at 14px trigger iOS zoom (2 date inputs and 1 select). Date inputs have no label (axe `label`, critical). Select has no name (axe `select-name`, critical). | 360–412 | `src/pages/tools/rusle-eos.tsx:396,405,422` | `text-base md:text-sm`. Add `<label htmlFor>` or `aria-label` on each date input and the select. Also fix the other selects at `:1396,2029,2381`. |
| 5 | Select without an accessible name (axe `select-name`) | all | `src/pages/soil-health.tsx:178` | `aria-label="Filter by status"`. |
| 6 | Link-style buttons only 20px tall ("Use my current location", "Select from Soil Map Explorer"). Fails WCAG 2.5.8 minimum. | 768, 844×390 | `src/components/CropSuitability/LocationInput.tsx:96,107` | `min-h-11 py-2` (or `inline-flex items-center`). |
| 7 | Draggable results panel is mouse-only. No touch/pointer handler and no tap alternative. Not exercised at runtime (needs a map click). | touch | `src/components/ui/PropertyPanel.tsx:912` (`onMouseDown={handleMouseDown}`) | Pointer Events plus `touch-action: none` on the handle. Below `md`, render as a bottom sheet instead of a draggable window. |
| 8 | Colour-contrast failures (axe `color-contrast`, serious). Home 8 nodes, tools 6, suitability 2, soil-health 2, conservation 1, crop-suitability 1, rusle-eos 1. | 390, 768 | e.g. home map-unit chips (`.rounded-xl[href$="soil-map"] … span`), `tools/index.tsx` status badges, `suitability/index.tsx` amber badge, `.btn-conservation` | Darken the offending text or badge colours to ≥ 4.5:1. The `.btn-conservation` rule (`src/styles/color-system.css:462`) is the likely fix for the soil-health button. |

## P2

| # | Issue | file:line | Suggested fix |
|---|---|---|---|
| 9 | ~100 inline `onMouseEnter`/`onMouseLeave` handlers that only restyle. Hover colour sticks after a tap on touch. | e.g. `SidebarLayout.tsx:182,207,239,278,344,370`, `LayerControl.tsx:128,186,242…`, `PropertyPanel.tsx:272,1007,…`, `conservation.tsx:310…`, `OSDPanel.tsx:485…` | Replace with CSS `hover:` classes under `@media (hover: hover)`. |
| 10 | `100vh` / `min-h-screen` on page shells and modals (address-bar jump). Already `h-[100dvh]` in `_app.tsx:53` and `SidebarLayout.tsx:129`. | `_app.tsx:53` (full-width branch); `CroplandLegend.tsx:236,244`; `PropertyPanel.tsx:887,897`; `LandUseWorkflow.tsx:131,259`; `rusle-eos.tsx:557`; `TabNarrativeModal.tsx:106,171`; `IndicatorDetailModal.tsx:48`; most `pages/*.tsx` `min-h-screen` | Use `min-h-dvh` / `dvh` in `calc()`. |
| 11 | Viewport meta has no `viewport-fit=cover`. Safe-area padding exists only in the sidebar footer. The mobile header and floating bottom controls have none. | `_app.tsx:46`; `SidebarLayout.tsx:365` (header), `FieldMap.tsx:2500,2832,3069` | Add `viewport-fit=cover`, then `env(safe-area-inset-*)` on the header and bottom controls. |
| 12 | Breadcrumbs wrap to two lines and clip on deep routes. "Planning Tool" is cut off. The land-use crumb shows the raw slug "land-use". **Visual.** | `src/components/layout/Breadcrumbs.tsx` | Truncate middle crumbs on mobile, map slugs to labels. |
| 13 | Tab and stepper strips clip with no scroll affordance ("Practice Selector" cut off; stepper step 6 half visible). **Visual.** | `pages/conservation.tsx` (tab bar), `pages/conservation/planning-wizard.tsx` (stepper) | Edge fade or scroll-snap; shorten labels. |
| 14 | Landscape (844×390): the Data Layers panel runs the full viewport height. The lower sections are pushed below the fold. **Visual.** | `LayerControl.tsx:104` | `max-h-[calc(100dvh-…)] overflow-y-auto`. |
| 15 | `scrollable-region-focusable` (axe) on `/reports` and `/tools/nutrient-calc`. | `_app.tsx:56` (the `overflow-auto` content wrapper) | `tabIndex={0}` on the scroller or a named region. |
| 16 | Drawer: no skip-to-content link, no focus trap or `role="dialog"`, no `overscroll-behavior: contain`. | `SidebarLayout.tsx:132-150` | Add the dialog semantics and focus management. |
| 17 | Heavy first-load JS: `/field-analysis/[fieldId]` 325 kB, `/soil-map` 279 kB, `/land-use` 206 kB, `/field-analysis` 193 kB (shared 117 kB). | build output | Dynamic-import Recharts and the map panels. |
| 18 | `<img>` instead of `next/image`. | `ManagementZones.tsx:621,640`, `OSDPanel.tsx:1664` | `next/image` with `sizes`. |
| 19 | Conservation search placeholder truncated at 390px ("…code, or desc"). Input is 276×42. | `pages/conservation.tsx` | Shorten the placeholder. |

## Other
- **Build blocker, not mobile:** `next build` fails lint on `ErosionAnalysis.tsx:285,288` (unescaped `"`). That file has uncommitted edits. A normal deploy build would fail until these are escaped. Warnings (`exhaustive-deps`, `no-img-element`) also appear in `ConcentratedFlowAnalysis.tsx:120`, `ManagementZones.tsx:277`.

## Passed
- Horizontal overflow: none, on 13 routes at 5 viewports.
- Text under 12px: none.
- Console errors and failed requests: none.
- Inputs under 16px at phone widths: only RUSLE-EOS (P1 #4).
- Data tables (`SoilComposition.tsx:109`, `TabNarrativeModal.tsx:171`) are wrapped in `overflow-x-auto`.
- Sidebar drawer, 44px targets on nav, `dvh` on app shells.

## Untested
- `/field-analysis/[fieldId]`, `/field-analysis/hybrid/[fieldId]`, `/soil-health/assessment/[fieldId]`: need a real field ID. These are the heaviest routes and most likely hold remaining issues, including analysis tabs, the field map with boundary drawing, and the narrative modal.
- Pages whose content depends on a selected field (`/field-analysis`, `/land-use`, `/soil-health`, `/conservation/planning-wizard`) were checked in their empty state only.
- Open states: soil-map layer panel sections and results panel, modals, drawers. Only the default-closed drawer and default panel were captured.
- WebKit/Safari (not installed). Screenshots were viewed for 11 of 13 routes at 390×844, and for soil-map only at 768×1024 and 844×390.

## Needs real-device check
- iOS Safari toolbar collapse with the mixed `vh`/`dvh` shells (P2 #10).
- Keyboard overlap on RUSLE-EOS, crop-suitability and planning-wizard forms.
- One-finger pan and two-finger pinch on the Leaflet map with the layer panel and search button on top.
- PropertyPanel drag on a real touchscreen.
- Notch/home-indicator spacing (P2 #11).
- Landscape orientation on the map routes.
