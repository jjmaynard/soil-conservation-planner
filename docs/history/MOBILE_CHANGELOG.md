# Mobile changelog: soil-mapper

Branch `mobile/soil-mapper` · 2026-12-08 · remediation of MOBILE_AUDIT.md **P1 #1–#6** only.

## Changes

| Audit item | Commit | What changed | Status |
|---|---|---|---|
| P1 #1 search button has no name | `1321fd31` | `aria-label` + `aria-expanded` on the collapsed search button; labels on the search input and clear button (`MapSearch.tsx`) | **Fixed** (axe `button-name` gone) |
| P1 #4 date inputs/select unlabeled | `1321fd31` | `aria-label` on RUSLE-EOS date inputs and four selects (`rusle-eos.tsx`) | **Fixed** (axe `label`, `select-name` gone) |
| P1 #5 soil-health select unnamed | `1321fd31` | `aria-label` on the status filter (`soil-health.tsx:178`) | **Fixed** |
| P1 #4 14px inputs, iOS zoom | `ce9d7394` | `text-base md:text-sm` on RUSLE-EOS date inputs, practice select, sort select, and the map search input | **Fixed** (0 sub-16px inputs at 360–412) |
| P1 #3 layer panel/zoom targets | `20652ac9` | `min-h-11 lg:min-h-0` on the 5 section toggles and the checkbox row (`LayerControl.tsx`); Leaflet zoom/draw buttons 44×44 below 1024px (`globals.css`) | **Fixed below lg**; desktop unchanged by design |
| P1 #6 20px link-buttons | `20652ac9` | `min-h-11 lg:min-h-0` on both location links (`LocationInput.tsx`) | **Fixed below lg** |
| P1 #2 search overlaps layer panel | `0581945c`, `f1186638` | Removed the duplicate `MapSearch` (two were stacked at `soil-map.tsx`). Below `md` the remaining one sits in the top-right stack under the basemap button; `md`+ stays top-center. `f1186638` caps the panel at `100vw - 5rem` wide so it clears the right-hand controls at 320px | **Fixed** (320px and up) |
| 320px panel (new, found by tests) | `f1186638` | `minWidth: min(280px, calc(100vw - 5rem))` (still 280px from 360px up); layer list capped at `min(24rem, 35dvh)` below `lg` so it scrolls inside the panel (`lg+` keeps `max-h-96`) | **Fixed**; also shortens the panel on short screens and in landscape |

Verified with a production build (`next build --no-lint`), `tests/mobile/audit-dom.js`, axe, and screenshots at 375/390/768/1280. Soil-map at 390px went from 1 fail + 7 warn target hits to 0; RUSLE-EOS at 390px from 3 zoom inputs and 3 axe criticals to 0; soil-health axe clean. **No 1280px "before" screenshot existed**, so desktop was checked by viewing the 1280 render and by every change being breakpoint-guarded (`lg:`/`md:`/media query), not by pixel diff.

Your uncommitted work (about 20 files, staged deletion of `src/pages/map/index.tsx`, your `rusle-eos.tsx` hunks) was not staged, committed or modified.

## Test results (Playwright, Chromium only)

Suite: layout, targets, a11y, forms, console × 13 static routes, plus soil-map flows, across 5 projects: Pixel 7, "iPhone SE" (**320×568**), iPad Mini, landscape 844×390, Desktop Chrome. **WebKit is not installed, so iPhone/iPad entries are Chromium emulation, not Safari.** `visual.spec` was **not generated**: the baselines predate the fixes, and creating snapshots needs your approval.

Full run (before the 320px fix): **284 passed, 56 skipped, 5 failed** (7.9 min). Two of the failures were bugs in my test code (drag started inside the panel; desktop map width ignored the 288px sidebar), which I fixed. The other three were the 320px panel problem, fixed in `f1186638`. After the fixes, the soil-map specs across all 5 projects: **37 passed, 8 skipped, 0 failed**. I did **not** re-run the other routes' specs after `f1186638`, since that commit only touches `LayerControl.tsx` (soil-map). Current state:

| Spec | Pixel 7 | iPhone SE 320 | iPad Mini | Landscape | Desktop |
|---|---|---|---|---|---|
| layout (13 routes) | pass | pass | pass | pass | pass |
| targets (fail < 24px) | pass | pass | pass | pass | skipped (by design) |
| a11y (serious/critical) | pass* | pass* | pass* | pass* | pass* |
| forms (≥16px at phone widths) | pass | pass | skipped (768) | skipped (844) | skipped |
| console / network | pass | pass | pass | pass | pass |
| soil-map: canvas fills viewport | pass | pass | pass | pass | pass |
| soil-map: panel leaves ≥60% clear | pass | pass | skipped | skipped | skipped |
| soil-map: search clear of panel, one button | pass | pass | pass | pass | pass |
| soil-map: one-finger drag pans map | pass | pass | pass | pass | skipped |

\* Known, unfixed findings are **annotated, not failed**: axe `color-contrast` (P1 #8, out of scope) and `scrollable-region-focusable` (P2 #15). Target warnings (24–43px) are annotated too.

### What the 320px failures were
Before `f1186638` the fixed 280px Data Layers panel nearly filled a 320px screen: it covered 63% of the viewport area, covered part of the layers toggle (axe `target-size`), overlapped the search button, and left no uncovered map area to pan from. It was a real issue below the 360px range the audit covered, not a regression from the earlier commits. The panel is now 240×259 at 320×568 (about 66% clear), 280×284 at 360×640, 280×355 at 390×844, and unchanged on desktop (280×331 at 1280×800).

### Corrections to earlier statements
- I said the panel would leave "~52%" clear after the 44px toggles. That was a height-only estimate. By area at 390×844 the panel covers 35% (65% clear), which passes the 60% rule; by height it covers 48%.

## Not fixed / deferred
- **P1 #7** mouse-only PropertyPanel drag and **P1 #8** colour contrast: not in scope for this pass.
- **All P2 items** unchanged.
- At 390×844 the layer list now scrolls inside the panel (4 of 5 sections visible at once, Terrain Properties below the fold) because of the 35dvh cap. To show all sections and accept a taller panel, raise the cap in `LayerControl.tsx`.
- **7px gap** between the layer panel's header and first section (below the 8px guideline; 44px targets exceed WCAG 2.5.8).
- Leaflet zoom +/- are a joined control (0px gap by design).
- axe `link-in-text-block` on the soil-map attribution link at 375px (Leaflet markup; not investigated).
- Desktop-sidebar and breadcrumb links are 20px tall at 1280px. Pre-existing and desktop-only.
- `[fieldId]` routes remain untested (no field ID).

## Uncommitted artifacts (left for you)
`package.json` and `package-lock.json` (added `@playwright/test`, `@axe-core/playwright`), `playwright.config.ts`, `tests/mobile/` (specs, helpers, `audit-dom.js`, `routes.json`, baseline screenshots), `MOBILE_AUDIT.md`, `MOBILE_CHANGELOG.md`, `test-results/`. `test-results/` is not in `.gitignore`.

To re-run: `npx next build --no-lint`, then `npx playwright test` (the config starts `next start` on port 3107).

## Real-device check
Status of each: **not tested** (no physical device was used).
- [ ] Phone and computer on the same Wi-Fi; app started with `npx next start -H 0.0.0.0` (add the LAN IP to `allowedDevOrigins` if assets are blocked; geolocation needs HTTPS: `next dev --experimental-https`).
- [ ] Thumb reach on primary actions (menu button, search, layers, "Select Field").
- [ ] **Keyboard overlap:** focus the RUSLE-EOS date inputs, the crop-suitability latitude/longitude fields, and the map search input; confirm the field and its submit button stay visible and iOS does **not** zoom.
- [ ] Rotate to landscape on `/soil-map` (the panel is now shorter at 844×390; confirm the inner list scrolls by touch).
- [ ] Pinch and one-finger drag on the Leaflet map with the panel open; tap the 44px zoom buttons.
- [ ] Search button position under the basemap button on a real notch device; safe-area spacing at top and bottom (no `viewport-fit=cover` yet).
- [ ] Address-bar collapse with the mixed `vh`/`dvh` shells.
- [ ] A 320px-wide phone or browser window: confirm the narrower panel clears the layers toggle and search button.
- [ ] PropertyPanel drag on a touchscreen (P1 #7, unfixed).
