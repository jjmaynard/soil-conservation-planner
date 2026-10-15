# Using the CSB 2018–2025 data in a web app

How to display the Crop Sequence Boundaries (CSB) field polygons from the PMTiles file and let users click a field to see its attributes. It also covers when to use the GeoParquet file instead.

## The data

| File | URL | Size |
|---|---|---|
| PMTiles (vector tiles, for the map) | `https://pub-7cafdc22a1974e5388e4a2bde83d0dc8.r2.dev/csb/csb1825.pmtiles` | 4.8 GB |
| GeoParquet (full-detail rows, for queries) | `https://pub-7cafdc22a1974e5388e4a2bde83d0dc8.r2.dev/csb/csb1825.parquet` | 6.0 GB |

Both are served from a Cloudflare R2 bucket with HTTP range requests and CORS enabled (`GET`/`HEAD` from any origin). Browsers fetch only the bytes they need, so nothing is downloaded in full. The `r2.dev` address is for testing; it is rate-limited and not cached. For real traffic, attach a custom domain to the bucket and change the URLs.

### Attributes (same names in both files)

| Field | Meaning |
|---|---|
| `CSBID` | Unique field ID (string, e.g. `351825000000001`) |
| `CSBYEARS` | Year range of the release (`1825` = 2018–2025) |
| `CSBACRES` | Field area in acres |
| `CDL2018` … `CDL2025` | USDA Cropland Data Layer crop code for each year |
| `STATEFIPS`, `CNTYFIPS` | State and county FIPS codes |
| `STATEASD`, `ASD` | Agricultural statistics district codes |
| `CNTY` | County name |
| `INSIDE_X`, `INSIDE_Y` | A point inside the field, in EPSG:5070 metres |
| `OBJECTID`, `ORIG_FID` | Row IDs from the source geodatabase |
| `Shape_Length`, `Shape_Area` | Perimeter and area in EPSG:5070 metres |

The CDL fields are numeric codes. Join them to the CDL legend (code → crop name) in your app, for example `1 = Corn`, `5 = Soybeans`, `24 = Winter Wheat`. Download the full legend from USDA NASS.

### What is in the PMTiles

- Tile layer name: **`csb`**. Tiles are Mapbox Vector Tiles (MVT), WGS84 / Web Mercator.
- Zoom range: **3 to 12**. Use `minzoom: 3` and `maxzoom: 12` on the source. MapLibre overzooms past 12.
- **Zoom 12 holds all 15,973,095 fields. Coarser zooms are generalized and hold fewer features.** For example, zoom 8 has about 2.1M and zoom 10 about 5.9M. Features at lower zooms are simplified, and some fields are absent.
- All attributes are attached to every tile feature.
- A few tiles at zooms 6–9 are larger than 512 KB (996 in total), so they may load slowly.

## Minimal map with click-to-query (MapLibre GL JS)

Save as `index.html` and serve it over HTTP (for example `python -m http.server`). Opening it from `file://` can break the range requests.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CSB 2018–2025</title>
  <link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <script src="https://unpkg.com/pmtiles@3.2.1/dist/pmtiles.js"></script>
  <style>
    html, body, #map { margin: 0; height: 100%; }
    .tbl { border-collapse: collapse; font: 12px system-ui, sans-serif; }
    .tbl td { padding: 2px 8px 2px 0; }
    .tbl td:first-child { color: #555; }
  </style>
</head>
<body>
<div id="map"></div>
<script>
  const PMTILES_URL =
    "https://pub-7cafdc22a1974e5388e4a2bde83d0dc8.r2.dev/csb/csb1825.pmtiles";

  // Crop code -> name. Extend this from the USDA CDL legend.
  const CDL = { 1: "Corn", 5: "Soybeans", 24: "Winter Wheat", 36: "Alfalfa", 61: "Fallow/Idle Cropland" };
  const crop = (c) => (c == null ? "–" : `${CDL[c] ?? "Code " + c} (${c})`);

  // Register the pmtiles:// protocol so MapLibre can read the archive with range requests.
  const protocol = new pmtiles.Protocol();
  maplibregl.addProtocol("pmtiles", protocol.tile);

  const map = new maplibregl.Map({
    container: "map",
    style: "https://demotiles.maplibre.org/style.json", // swap for your own basemap
    center: [-96, 39],
    zoom: 4,
  });
  map.addControl(new maplibregl.NavigationControl());

  map.on("load", () => {
    map.addSource("csb", {
      type: "vector",
      url: "pmtiles://" + PMTILES_URL,
      minzoom: 3,
      maxzoom: 12,
      promoteId: "CSBID", // lets us use feature-state for hover/selection
    });

    map.addLayer({
      id: "csb-fill",
      type: "fill",
      source: "csb",
      "source-layer": "csb",
      minzoom: 9, // fields are too small and sparse to be useful at low zoom
      paint: {
        "fill-color": "#2e7d32",
        "fill-opacity": [
          "case",
          ["boolean", ["feature-state", "selected"], false], 0.7,
          ["boolean", ["feature-state", "hover"], false], 0.5,
          0.25,
        ],
      },
    });
    map.addLayer({
      id: "csb-line",
      type: "line",
      source: "csb",
      "source-layer": "csb",
      minzoom: 9,
      paint: { "line-color": "#1b5e20", "line-width": 0.6 },
    });

    let hoverId = null;
    let selectedId = null;
    const setState = (id, state) =>
      id != null && map.setFeatureState({ source: "csb", sourceLayer: "csb", id }, state);

    map.on("mousemove", "csb-fill", (e) => {
      map.getCanvas().style.cursor = "pointer";
      const f = e.features[0];
      if (hoverId !== f.id) {
        setState(hoverId, { hover: false });
        hoverId = f.id;
        setState(hoverId, { hover: true });
      }
    });
    map.on("mouseleave", "csb-fill", () => {
      map.getCanvas().style.cursor = "";
      setState(hoverId, { hover: false });
      hoverId = null;
    });

    map.on("click", "csb-fill", (e) => {
      const p = e.features[0].properties;
      setState(selectedId, { selected: false });
      selectedId = e.features[0].id;
      setState(selectedId, { selected: true });

      const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]
        .map((y) => `<tr><td>${y}</td><td>${crop(p["CDL" + y])}</td></tr>`)
        .join("");
      new maplibregl.Popup({ maxWidth: "320px" })
        .setLngLat(e.lngLat)
        .setHTML(`
          <table class="tbl">
            <tr><td>CSBID</td><td>${p.CSBID}</td></tr>
            <tr><td>Area</td><td>${Number(p.CSBACRES).toFixed(1)} ac</td></tr>
            <tr><td>County</td><td>${p.CNTY} (${p.STATEFIPS}${p.CNTYFIPS})</td></tr>
            ${years}
          </table>`)
        .addTo(map);
    });
  });
</script>
</body>
</html>
```

### How the click works

- `map.on("click", "csb-fill", …)` fires only when the user clicks a polygon in that layer. `e.features[0].properties` is the object with every attribute from the table above.
- `promoteId: "CSBID"` makes `CSBID` the feature ID, which `setFeatureState` needs for the hover and selected highlights. If a feature has no ID, highlighting will silently do nothing.
- Number fields (`CSBACRES`, `CDL…`) arrive as numbers. `CSBID` and the FIPS codes arrive as strings, so leading zeros are kept.

## Limits to design around

- **Query at zoom 12 or higher.** Below zoom 12, tiles contain only a generalized subset of fields. A click at zoom 9 may land on a simplified shape or on a gap with no polygon. A common choice is to show the polygons from zoom 9 and show a "zoom in to query fields" hint below zoom 12.
- **Boundaries are simplified below zoom 12, and slightly quantized at all zooms.** About 19,000 features were quantized at export. Don't use tile geometry for area or overlay calculations.
- **Attributes are not edited in the tiles.** To change a value you must rebuild the files.
- **About 5% of polygons fail `ST_IsValid`** in the sample I checked. This is unlikely to matter for display but can matter in spatial joins. Check the source if validity is important to you.
- **`r2.dev` is rate-limited.** Heavy use will start returning errors; move to a custom domain with caching.

## Using the GeoParquet for exact queries

Use the GeoParquet when you need things the tiles can't give: exact geometry, or attribute searches (all fields in a county, all fields over 100 acres). You can read it directly from R2 without downloading it.

### In DuckDB (desktop or server)

```sql
INSTALL httpfs; LOAD httpfs;
INSTALL spatial; LOAD spatial;

-- One field by ID
SELECT CSBID, CSBACRES, CDL2024, ST_AsGeoJSON(geometry) AS geojson
FROM read_parquet('https://pub-7cafdc22a1974e5388e4a2bde83d0dc8.r2.dev/csb/csb1825.parquet')
WHERE CSBID = '351825000000001';

-- Summary by crop for one county
SELECT CDL2024, count(*) AS fields, sum(CSBACRES) AS acres
FROM read_parquet('https://pub-7cafdc22a1974e5388e4a2bde83d0dc8.r2.dev/csb/csb1825.parquet')
WHERE STATEFIPS = '35' AND CNTYFIPS = '059'
GROUP BY 1 ORDER BY acres DESC;
```

### Performance notes

- The file is sorted along a Hilbert curve, so nearby fields sit in the same row groups (160 groups of about 100,000 rows). Filters on `INSIDE_X`/`INSIDE_Y` (EPSG:5070 metres) can therefore skip most of the file, provided your engine uses Parquet row-group statistics.
- **Queries by `CSBID`, county or crop code will usually scan most of the file**, because those columns are not sorted. Expect them to download a large part of the 6 GB. For frequent lookups, prefer the tile properties or build a small lookup service.
- The file has no `bbox` covering column, so engines can't prune by geometry directly. The `INSIDE_X`/`INSIDE_Y` filter above is the workaround. I have not tested how well it prunes.
- Geometry is stored as WKB in a binary `geometry` column, in EPSG:4326. The `geo` metadata has no explicit CRS, which defaults to lon/lat.

### In the browser

DuckDB-WASM can read Parquet over HTTP with range requests. A 6 GB remote file is heavy for a browser, though, and spatial support there is limited. For a click-to-query app, the tile attributes are the better choice. If you need exact geometry for a clicked field, a small server-side endpoint that runs the `WHERE CSBID = …` query above is more reliable.

## Production checklist

- [ ] Attach a custom domain to the bucket and replace the `r2.dev` URLs.
- [ ] Narrow the CORS `AllowedOrigins` from `*` to your site's origin(s).
- [ ] Add a cache rule on the custom domain for `/csb/*` with a long `Cache-Control`, since the files rarely change.
- [ ] Add the full CDL legend (code → crop name and color) to the app.
- [ ] Decide the zoom range for display (suggested: show from 9, enable queries from 12).
- [ ] Add a basemap whose terms allow your use, instead of the MapLibre demo style.
- [ ] Revoke the R2 API token used for uploading when it is no longer needed.

## Provenance

Built from `NationalCSB_2018-2025_rev23/CSB1825.gdb` (layer `national1825`, 15,973,095 multipolygons, EPSG:5070). Converted with DuckDB (reproject to EPSG:4326, Hilbert sort, zstd GeoParquet) and tylertoo 0.8.0 (PMTiles, zooms 3–12, layer `csb`). The conversion scripts are in `D:\csb_work`.
