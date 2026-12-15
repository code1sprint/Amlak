# Landing Search & Province-City Filtering Design

- **Date:** 2026-12-15
- **Scope:** Public landing page (`/`) and public listings (`/listings`), scoped to manager-published properties (`featured.items`).

## Intent
Make property search on the landing page functional and realistic using the published properties inventory, and support selecting a province (`استان`) with its corresponding cities (`شهر`) from `iran-cities.json`.

## Approach
Keep filtering client-side on `content.featured.items` (already loaded via `/api/v1/landing` and SSR in `/listings`), synchronized with URL query parameters. No new public backend endpoint is needed because published properties are already delivered in the landing payload.

## Key Changes
1. **Filter & Query Model (`Frontend/src/lib/landing-property-filter.ts`)**
   - Add `province?: string` and `q?: string` (free-text place/title query) to `LandingSearchParams`.
   - Update `filterLandingProperties`, `parseLandingSearchParams`, `buildLandingSearchQuery`, and `summarizeLandingFilters`.
   - Add a helper `parseSearchChipQuery(label, fallbackTab)` to extract `tab`, `type`, and `q` / `city` / `neighborhood` from popular/recent search chip labels.
2. **Province → City Cascading Search Form (`Frontend/src/components/landing/landing-search-form.tsx`)**
   - Add `province` field using `IRAN_PROVINCE_NAMES` from `@/constants`.
   - Dynamically populate `city` options using `getCitiesForProvince(province)` when a province is selected (or published property cities + defaults when no province is selected), clearing `city` if it does not belong to the newly selected province.
   - Dynamically populate `neighborhood` options from published properties matching the selected province/city (falling back to CMS defaults).
   - Add search-inside-dropdown filtering for long lists (`province`, `city`, `neighborhood`).
3. **Hero & SmartSearch & Listings Integration**
   - `hero.tsx`: Use `q` for the free-text place input (matching province, city, district, place, or title), and parse `popularSearches` chips cleanly.
   - `smart-search.tsx`: Persist recent user searches in `localStorage` with full `LandingSearchParams` and apply parsed filters on `popularSearches` / `recentSearches` clicks.
   - `listings-page-client.tsx`: Support removing `province` and `q` filter chips.
4. **Tests**
   - Add unit tests in `Frontend/src/lib/landing-property-filter.test.ts` covering `province`, `city`, `q`, URL round-tripping, and chip parsing.
