# Grounded SEO/GEO — What shipped (2026-11-19)

Follow-up to [`P0_SHIPPED.md`](./P0_SHIPPED.md). Implements remaining **Grounded** items from `SENIOR_REVIEW.md` (P1 JSON-LD, home SSR H1, contact, S7 hotfixes). **No commit** in this pass.

## Blog = out of product scope

**Permanently out of scope** for this product: blog routes, `Article` / `BlogPosting` schema, blog sitemap entries, blog CMS public features, RSS/IndexNow tied to articles. Do not build them. See also `SENIOR_REVIEW.md` Aspirational table and `README.md`.

## Done this pass

| ID | Item | Notes |
| --- | --- | --- |
| **P1-1** | JSON-LD hub | `lib/seo/entity.ts`, `lib/seo/jsonld.ts`, `<JsonLd>` server-only. Graph on `/`, `/about`, `/listings`, `/listings/[id]`. |
| **P1-1** | Organization / RealEstateAgent | From `fetchAgencyForMetadata` / `DEFAULT_AGENCY`. `sameAs` only non-empty URLs. `contactPoint` only if phone/email set. |
| **P1-1** | WebSite + WebPage | Home/about/listings/detail. **No SearchAction.** |
| **P1-1** | BreadcrumbList | Only listing detail (matches visible crumbs: خانه → املاک ویژه → type). |
| **P1-1** | RealEstateListing | Detail pages. **No Offer** (تومان vs IRR unconfirmed — senior judgment). |
| **P1-2** | FAQPage gated | `filterSafeFaqItems` drops app / هزاران / ۲۴۷ / absolute legal / virtual-tour overclaims. |
| **P1-1** | No AggregateRating | Testimonials never become Review/AggregateRating. |
| **P0-5 rem** | Home SSR | Nested `LandingContentProvider initialContent`; H1 is plain `<h1>` (not motion opacity:0). About H1 outside Reveal. |
| **P1-4** | Contact | Shared `agency-contact.tsx`; footer `tel:`/`mailto:`; linkedin in socials when set; empty socials stay hidden (no «به‌زودی»). |
| **P1-6** | Font preload | Root layout loads **only** Vazirmatn 400/500/700. Extended family removed from layout. `global-error` capped to same 3. Hero/about/detail H1 → `font-bold`. |
| **P1-7** | LCP image basics | Hero banner `width`/`height` + `fetchPriority="high"`. Featured cards no longer `priority`/`eager`. Nav logo no longer `priority`. |

## Explicitly not built (deferred / aspirational)

| Item | Why |
| --- | --- |
| **Blog / Article / blog sitemap** | **Out of product scope** |
| Neighborhood hubs / CollectionPage | No unique SSR content |
| `/llms.txt`, IndexNow, hreflang `en` | Aspirational / preconditions |
| SearchAction | Listings query SSR not solid enough |
| Offer currency | B6 open — skip safer than wrong IRR |
| Definition sentence + AnswerBlock publish | Needs business confirmation (B4/B5) — not forced into seed |
| GSC/Bing verify | Tokens / manual |
| Full Lighthouse campaign / CI seo suite | S7/S9 acceptance still open |
| enamad slot | No real code yet |

## Verify after deploy

1. View-source `/`: `<h1>` text visible **without** `opacity:0` / blur; `application/ld+json` with RealEstateAgent + WebSite + WebPage (+ FAQPage only if safe items remain).
2. View-source `/listings/lst_…`: BreadcrumbList + RealEstateListing; **no** `AggregateRating`; **no** `offers` unless currency later confirmed.
3. View-source `/about` + footer: `tel:` / `mailto:` on phone/email; no «به‌زودی».
4. Network: ≤3 Vazirmatn font preloads (400/500/700).
5. Re-check P0 checklist in `P0_SHIPPED.md` (404, robots, sitemap, CRM redirect).

## Key files

- `Frontend/src/lib/seo/entity.ts`, `jsonld.ts`, `metadata.ts`, `landing-fetch.ts`
- `Frontend/src/components/seo/json-ld.tsx`
- `Frontend/src/components/landing/agency-contact.tsx`
- `Frontend/src/app/page.tsx`, `about/page.tsx`, `listings/page.tsx`, `listings/[id]/page.tsx`
- `Frontend/src/app/layout.tsx`, `global-error.tsx`
- `Frontend/src/components/landing/sections/hero.tsx`, `footer.tsx`, `featured-properties.tsx`
