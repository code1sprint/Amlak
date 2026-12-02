# IndexNow on property publish — design

Approved approach **A**: IndexNow + sitemap `lastmod` (not Google Indexing API).

## Behavior

- On successful `SyncPropertyPublish` change: bump landing `updatedAt`, submit listing URL + `/listings` + `/sitemap.xml` to `api.indexnow.org`.
- Empty `INDEXNOW_KEY` → disabled.
- CRM publish never fails if IndexNow errors.
- Frontend serves `/{KEY}.txt` via rewrite → `/indexnow-key/[key]`.

## Env

- Backend: `INDEXNOW_KEY`, `PUBLIC_SITE_ORIGIN`
- Frontend: `INDEXNOW_KEY` (same value)
