# CSB on R2: production setup (custom domain, caching, CORS)

The app currently reads `https://pub-7cafdc22a1974e5388e4a2bde83d0dc8.r2.dev/csb/csb1825.pmtiles`. The `r2.dev` address is rate-limited and not cached, so move to a custom domain before real traffic. These steps are done in the Cloudflare dashboard (they need the account that owns the bucket).

## 1. Custom domain
1. The domain's DNS must be on Cloudflare.
2. R2 -> bucket -> **Settings** -> **Custom Domains** -> **Connect Domain** -> e.g. `csb.<your-domain>`.
3. Check: `curl -I https://csb.<your-domain>/csb/csb1825.pmtiles` returns `200` with `Accept-Ranges: bytes`.
4. In the app set `NEXT_PUBLIC_CSB_PMTILES_URL=https://csb.<your-domain>/csb/csb1825.pmtiles` (local `.env.local` and the hosting provider's env vars), then rebuild.
5. When the app works on the new URL, turn off **Public Development URL** (r2.dev) in the same Settings page.

## 2. CORS (narrow from `*`)
R2 -> bucket -> **Settings** -> **CORS policy**:

```json
[
  {
    "AllowedOrigins": ["https://<your-app-domain>", "http://localhost:3000"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["range", "if-match", "if-none-match"],
    "ExposeHeaders": ["Content-Range", "Content-Length", "Accept-Ranges", "ETag"],
    "MaxAgeSeconds": 86400
  }
]
```

`range` must be allowed or PMTiles requests fail the preflight. `ETag` and `Content-Range` must be exposed.

## 3. Caching
- Dashboard: **Caching -> Cache Rules** -> new rule: hostname equals `csb.<your-domain>` and URI path starts with `/csb/` -> **Eligible for cache**, Edge TTL 1 month (or longer), Browser TTL 1 day or longer.
- Object metadata: set `Cache-Control: public, max-age=31536000, immutable` when uploading (S3 API / `wrangler r2 object put --cache-control ...`). To change it on existing objects, re-copy them with new metadata.
- **Caveat:** Cloudflare's edge cache has a per-object size limit (512 MB on non-Enterprise plans at the time of writing; verify in current docs). `csb1825.pmtiles` is 4.8 GB, so it will probably not be edge-cached. It is still served from R2 with no egress fee and without the `r2.dev` rate limit, which is the main gain. If edge caching matters, split the archive into regional PMTiles files under the limit.
- Treat the files as immutable. If the data is rebuilt, upload under a new name (e.g. `csb1825_v2.pmtiles`) and change the env var, so caches never serve a stale mix of old and new bytes.

## 4. Housekeeping
- Revoke the R2 API token used for uploading when no longer needed.
- The parquet (`csb1825.parquet`) is not used by the web app (see `docs/CSB_R2_MIGRATION_PLAN.md`, A0); it needs a re-export before exact-geometry lookups are practical.
