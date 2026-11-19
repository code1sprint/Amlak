# P0 SEO/GEO — What shipped (2026-11-19)

Implementation pass against `SENIOR_REVIEW.md` Sprint 1 / Foundation indexing. **No commit** in this pass.

## Done

| ID | Item | Notes |
| --- | --- | --- |
| **P0-1** | `metadataBase` + `lib/seo/metadata.ts` + canonical/OG/Twitter | Root layout + `/`, `/about`, `/listings`, `/listings/[id]`. Absolute `https://amlakepaliz.ir` — no more relative OG → localhost. |
| **P0-2** | CRM leak + noindex | `proxy.ts` + Nginx apex regex include `assistant|chat|marketing|live-location|notifications|activity-log`. CRM/API Nginx `robots.txt` → `Disallow: /`. `(dashboard)`, `(print)`, `/offline` → `noindex`. |
| **P0-3** | Soft-404 → `notFound()` | `/listings/[id]` server resolve; unknown `publicId` → HTTP 404. |
| **P0-4** | `/listings` server wrapper + dedicated metadata | `page.tsx` (server) + `listings-page-client.tsx`; canonical `/listings` (no query). |
| **P0-5** *(partial)* | SSR body for bots | `/listings` + detail seeded with server-fetched featured items (no skeleton-only first HTML when API returns). **Home body still client-hydrated** (deferred). |
| **P0-6** | `robots.ts` + `sitemap.ts` | Host-aware CRM disallow; marketing Allow + CRM path Disallow; AI crawlers allow by default. Sitemap: `/`, `/about`, `/listings`, `lst_*` featured only. |
| **P0-7** | Overclaim seed cleanup | Defaults FE+BE: `mobile`/`analytics` off; hero/analytics stats emptied; mobile FAQ removed; trust/copy softened. Merge forces `mobile: false` and strips app FAQ items from CMS. |
| **P0-8** | Remove «به‌زودی» placeholders | Footer social block hidden when empty; about contact empty state no longer says «به‌زودی». |

## Deferred (intentional)

| Item | Why |
| --- | --- |
| Full JSON-LD / home H1 / contact / font hotfixes | **Shipped in** [`GROUNDED_SHIPPED.md`](./GROUNDED_SHIPPED.md) |
| **Blog** (routes / Article / sitemap / CMS) | **Permanently out of product scope** |
| Neighborhoods, `/llms.txt`, IndexNow, hreflang `en` | Aspirational / out of scope |
| GSC/Bing verify + submit | Needs tokens (env keys added to `.env.example` only) |
| Live Mongo CMS purge of old FAQ/stats | Seed/merge mitigations above; **operators should turn off analytics + delete app FAQ in CMS** if already saved |

## Verify after deploy

1. `curl -sI https://amlakepaliz.ir/listings/not-a-real-id` → **404**
2. View-source `/` and a listing: `og:url` / `og:image` host = `amlakepaliz.ir` (not `localhost`)
3. `https://amlakepaliz.ir/robots.txt` + `/sitemap.xml` — sitemap lists only public URLs
4. `https://amlakepaliz.ir/assistant` (and chat/marketing/live-location) → **301** to `crm.…`
5. `https://crm.amlakepaliz.ir/robots.txt` → `Disallow: /`
6. `/listings` `<title>` = املاک ویژه (not home title)
7. Confirm CMS: no mobile section, no fake analytics numbers on live content

## Key files

- `Frontend/src/lib/seo/metadata.ts`, `landing-fetch.ts`
- `Frontend/src/app/robots.ts`, `sitemap.ts`
- `Frontend/src/app/listings/page.tsx`, `listings-page-client.tsx`, `listings/[id]/page.tsx`
- `Frontend/src/proxy.ts`, `deploy/nginx/conf.d/amlak.conf`
- `Frontend/src/lib/default-landing.ts`, `Backend/internal/landing/defaults.go`
