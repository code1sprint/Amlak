# IndexNow on property publish

## Goal

When a consultant publishes/unpublishes a property to the public site, notify IndexNow and keep sitemap `lastmod` fresh. Do **not** use Google Indexing API (unsupported for real estate).

## Files

- `Backend/internal/indexnow/` — client + submit helper
- `Backend/pkg/config` + `.env.example` — `INDEXNOW_KEY`, `PUBLIC_SITE_ORIGIN`
- `Backend/internal/landing/service.go` — fire notify after successful sync
- `Backend/cmd/api/bootstrap/app.go` — wire client
- `Frontend/src/app/[key].txt/route.ts` or root key route — serve key file
- `Frontend/src/app/sitemap.ts` — fresher lastmod for listings + `/listings`

## Behavior

1. Empty `INDEXNOW_KEY` → no-op
2. After `SyncPropertyPublish` change: async POST `https://api.indexnow.org/indexnow` with host, key, keyLocation, urlList (`/listings/{lst_*}`, `/listings`, `/sitemap.xml`)
3. Unpublish still submits the listing URL (engines treat as update/removal discovery)
4. Never fail CRM publish if IndexNow errors; log only

## Test

- Unit test client request body / skipped when no key
- Sync publish still works with nil notifier
