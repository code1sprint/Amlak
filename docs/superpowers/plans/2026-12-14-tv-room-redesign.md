# TV Room Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `/tv` (`TvRoomView`) into a widescreen dark-glassmorphism office display matching the approved mockup, complete with live clock/city header, thumbnail counters, floating property summary card, scannable QR card, and technical facts/amenities card with golden progress bar.

**Architecture:** Extract pure formatting and data-mapping logic into `Frontend/src/lib/tv-room.ts` (tested with `node:test`), install `qrcode.react` for client-side crisp SVG QR rendering, split the UI into focused components under `Frontend/src/components/tv-room/`, and compose them inside `TvRoomView` while preserving existing slideshow timers, preloading, CMS refresh, and idle cursor hiding.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons, `qrcode.react`, Node built-in test runner (`node --experimental-strip-types --test`).

**Spec:** [docs/superpowers/specs/2026-12-14-tv-room-redesign-design.md](../../specs/2026-12-14-tv-room-redesign-design.md)

## Global Constraints

- Reuse existing `useLandingContent`, `useAgency`, `listingFacts`, `listingHighlights`, `listingGallery`, `landingListingPath`, `toFa`, `formatToman`, and `resolveMediaUrl`.
- Never expose CRM property IDs or raw private addresses.
- Keep `pointer-events-none` on overlay containers while applying `pointer-events-auto` to interactive controls (`جزئیات بیشتر ←` link).
- Preserve RTL Persian layout (`fa-IR` digits), autoplay timers (`IMAGE_MS`, `SINGLE_IMAGE_MS`), 5-minute CMS refresh, and 3-second idle cursor hide.
- Must render cleanly on 16:9 widescreen displays (`lg+`) and stack without horizontal overflow on narrow viewports.

## Review Focus

- Missing `property.id` or empty `agency.website`: QR card hides/omits listing link safely without broken URLs or runtime errors.
- Property with 0 or 1 gallery images: pagination dots and photo counter hide gracefully while single-image dwell timer still loops.
- Missing optional fields (`subPrice`, `priceValue`, `city`, `district`, `amenities`, or fewer than 6 `listingFacts`): no empty dividers, blank badges, or `undefined` strings render.
- Long title, address, or amenity list: truncates/wraps without pushing bottom cards off-screen or causing horizontal overflow.
- Clicking `جزئیات بیشتر ←` inside `pointer-events-none` overlay navigates to `/listings/[id]` reliably.

---

### Task 1: TV Room Pure Formatting & Data Helpers

**Files:**
- Create: `Frontend/src/lib/tv-room.ts`
- Create: `Frontend/src/lib/tv-room.test.ts`

**Interfaces:**
- Consumes: `LandingFeaturedProperty` (`@/types`), `landingListingPath` (`@/lib/landing-listing`), `formatToman` (`@/components/landing/data/content`)
- Produces:
  - `resolveTvCity(property: Pick<LandingFeaturedProperty, "city" | "place">): string`
  - `resolveTvPriceDisplay(property: Pick<LandingFeaturedProperty, "price" | "subPrice" | "priceValue">): { primary: string; secondary?: string }`
  - `resolveTvListingUrl(options: { origin: string; website?: string; propertyId?: string }): { href: string; qrValue: string; displayHost: string }`
  - `selectTvBottomFacts(facts: { label: string; value: string }[], maxCount?: number): { label: string; value: string }[]`
  - `formatTvClock(date: Date): string`

- [ ] **Step 1: Write the failing unit tests in `Frontend/src/lib/tv-room.test.ts`**

```ts
import test from "node:test";
import assert from "node:assert/strict";

import {
  formatTvClock,
  resolveTvCity,
  resolveTvListingUrl,
  resolveTvPriceDisplay,
  selectTvBottomFacts,
} from "./tv-room.ts";

test("resolveTvCity prefers property.city and falls back cleanly", () => {
  assert.equal(resolveTvCity({ city: "اردبیل", place: "اردبیل، خیابان عطایی" }), "اردبیل");
  assert.equal(resolveTvCity({ city: "", place: "تهران، سعادت‌آباد" }), "");
});

test("resolveTvPriceDisplay uses subPrice or derived formatToman when distinct", () => {
  assert.deepEqual(
    resolveTvPriceDisplay({
      price: "۳۸,۰۰۰,۰۰۰,۰۰۰ تومان",
      subPrice: "قیمت: ۳۸ میلیارد تومان",
      priceValue: 38_000_000_000,
    }),
    {
      primary: "۳۸,۰۰۰,۰۰۰,۰۰۰ تومان",
      secondary: "قیمت: ۳۸ میلیارد تومان",
    },
  );
  assert.deepEqual(
    resolveTvPriceDisplay({
      price: "۳۸,۰۰۰,۰۰۰,۰۰۰ تومان",
      priceValue: 38_000_000_000,
    }),
    {
      primary: "۳۸,۰۰۰,۰۰۰,۰۰۰ تومان",
      secondary: "۳۸ میلیارد تومان",
    },
  );
  assert.deepEqual(
    resolveTvPriceDisplay({
      price: "۳۸ میلیارد تومان",
      priceValue: 38_000_000_000,
    }),
    {
      primary: "۳۸ میلیارد تومان",
      secondary: undefined,
    },
  );
});

test("resolveTvListingUrl builds listing QR target and clean host", () => {
  assert.deepEqual(
    resolveTvListingUrl({
      origin: "https://palizrealestate.ir",
      website: "https://palizrealestate.ir/",
      propertyId: "pub-12",
    }),
    {
      href: "/listings/pub-12",
      qrValue: "https://palizrealestate.ir/listings/pub-12",
      displayHost: "palizrealestate.ir",
    },
  );
  assert.deepEqual(
    resolveTvListingUrl({
      origin: "",
      website: "palizrealestate.ir",
      propertyId: "",
    }),
    {
      href: "",
      qrValue: "https://palizrealestate.ir",
      displayHost: "palizrealestate.ir",
    },
  );
});

test("selectTvBottomFacts prioritizes key technical labels up to maxCount", () => {
  const input = [
    { label: "کابینت", value: "هایگلاس" },
    { label: "سال ساخت", value: "۱۴۰۰" },
    { label: "نمای ساختمان", value: "رومی" },
    { label: "جهت واحد", value: "جنوبی" },
    { label: "سبک معماری", value: "مدرن" },
    { label: "تعداد طبقات", value: "۶" },
    { label: "وضعیت ملک", value: "فول امکانات" },
  ];
  const selected = selectTvBottomFacts(input, 6);
  assert.equal(selected.length, 6);
  assert.deepEqual(
    selected.map((f) => f.label),
    ["سال ساخت", "جهت واحد", "تعداد طبقات", "نمای ساختمان", "سبک معماری", "وضعیت ملک"],
  );
});

test("formatTvClock formats HH:mm in Persian digits", () => {
  const sample = new Date(2026, 11, 14, 10, 30, 0);
  const formatted = formatTvClock(sample);
  assert.match(formatted, /^[۰-۹]{2}:[۰-۹]{2}$/);
  assert.equal(formatted, "۱۰:۳۰");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd Frontend && node --experimental-strip-types --test src/lib/tv-room.test.ts`
Expected: FAIL with module not found (`./tv-room.ts`).

- [ ] **Step 3: Implement `Frontend/src/lib/tv-room.ts`**

Implement the 5 exported functions using `landingListingPath` (note: keep imports compatible with `--experimental-strip-types`, or avoid `.tsx` / alias issues by importing from `./landing-listing.ts` or keeping `formatToman` logic pure/imported cleanly). Verify if `@/` path aliases work under `node --experimental-strip-types` — if not, use relative imports in `src/lib/tv-room.ts` (`./landing-listing.ts` and relative or inline `formatToman` helper).

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd Frontend && node --experimental-strip-types --test src/lib/tv-room.test.ts`
Expected: PASS (all 5 tests pass).

- [ ] **Step 5: Commit**

```bash
git add Frontend/src/lib/tv-room.ts Frontend/src/lib/tv-room.test.ts
git commit -m "feat(tv): add pure formatting and metadata helpers for TV Room"
```

---

### Task 2: Install `qrcode.react` & Build `TvRoomHeader` and `TvRoomQrCard`

**Files:**
- Modify: `Frontend/package.json` & `Frontend/package-lock.json`
- Create: `Frontend/src/components/tv-room/tv-room-header.tsx`
- Create: `Frontend/src/components/tv-room/tv-room-qr-card.tsx`

**Interfaces:**
- Consumes: `BrandLogo`, `formatTvClock`, `resolveTvCity`, `resolveTvListingUrl`, `resolveMediaUrl`, `toFa`
- Produces:
  - `TvRoomHeader(props: { propertyIndex: number; propertyCount: number; imageIndex: number; imageCount: number; currentThumbSrc?: string; city?: string })`
  - `TvRoomQrCard(props: { propertyId?: string; website?: string; className?: string })`

- [ ] **Step 1: Install `qrcode.react`**

Run: `cd Frontend && npm install qrcode.react`
Expected: `qrcode.react` added to `Frontend/package.json` dependencies.

- [ ] **Step 2: Implement `Frontend/src/components/tv-room/tv-room-header.tsx`**

- Right side (RTL start): `BrandLogo` (`size={44}`, `variant="light"`, `inverted`), agency name + gold-bordered/tinted `TV ROOM` badge (`border-amber-400/40 bg-amber-400/15 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.2)]`), and second line showing live clock (`useEffect` updating every 15s using `formatTvClock(new Date())`, blank until mounted to avoid hydration mismatch) + `| {city}` when `city` is non-empty.
- Center: When `imageCount > 1`, render dark pill (`bg-black/45 border border-white/10 backdrop-blur-md rounded-full px-3 py-1.5`) with gallery slide indicators (active: `w-7 h-1.5 bg-white rounded-full`, inactive: `size-1.5 bg-white/35 rounded-full`).
- Left side (RTL end): When `propertyCount > 0`, frosted dark glass pill (`rounded-full border border-white/15 bg-black/45 px-3 py-1.5 backdrop-blur-md`) displaying:
  - `ملک {toFa(propertyIndex + 1)} از {toFa(propertyCount)}` + optional mini thumbnail (`size-7 rounded-lg object-cover`)
  - When `imageCount > 1`: vertical divider + `تصویر {toFa(imageIndex + 1)} از {toFa(imageCount)}` + optional mini thumbnail.

- [ ] **Step 3: Implement `Frontend/src/components/tv-room/tv-room-qr-card.tsx`**

- Frosted glass card (`rounded-2xl border border-white/15 bg-black/50 p-4 backdrop-blur-xl`).
- Reads `window.location.origin` safely after mount (`useEffect`) and calls `resolveTvListingUrl({ origin, website, propertyId })`.
- Left/End inside card (or flex row matching mockup): crisp white container (`rounded-xl bg-white p-2 shadow-sm`) with `<QRCodeSVG value={qrValue} size={96} level="M" />` (rendered whenever `qrValue` is non-empty).
- Right/Start inside card:
  - Header line with `Smartphone` icon + `"اسکن برای جزئیات و تماس"`
  - Clean host label (`displayHost`, `dir="ltr"`)
  - If `href` is non-empty: `<Link href={href}>` styled as `pointer-events-auto` glass pill button with `"جزئیات بیشتر"` + `ArrowLeft` icon.

- [ ] **Step 4: Type-check new components**

Run: `cd Frontend && npx tsc --noEmit`
Expected: PASS with 0 TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add Frontend/package.json Frontend/package-lock.json Frontend/src/components/tv-room/tv-room-header.tsx Frontend/src/components/tv-room/tv-room-qr-card.tsx
git commit -m "feat(tv): add TV Room header and QR card components"
```

---

### Task 3: Build `TvRoomPropertyCard` and `TvRoomFactsCard`

**Files:**
- Create: `Frontend/src/components/tv-room/tv-room-property-card.tsx`
- Create: `Frontend/src/components/tv-room/tv-room-facts-card.tsx`

**Interfaces:**
- Consumes: `LandingFeaturedProperty` (`@/types`), `listingFacts`, `listingHighlights` (`@/lib/landing-listing`), `resolveTvPriceDisplay`, `selectTvBottomFacts` (`@/lib/tv-room`), `toFa`
- Produces:
  - `TvRoomPropertyCard(props: { property: LandingFeaturedProperty; className?: string })`
  - `TvRoomFactsCard(props: { property: LandingFeaturedProperty; progress: number; className?: string })`

- [ ] **Step 1: Implement `Frontend/src/components/tv-room/tv-room-property-card.tsx`**

- Floating glass card (`rounded-3xl border border-white/15 bg-neutral-950/55 p-5 sm:p-6 backdrop-blur-xl shadow-2xl`).
- Tags row:
  - `property.status` in warm gold badge (`bg-gradient-to-l from-amber-400 to-amber-500 text-neutral-950 font-bold`).
  - `property.type` / `property.usage` / `property.district` in dark outlined pills (`border-white/15 bg-white/5 text-white/85`).
- Title (`h1`, `text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-snug line-clamp-2`) and `property.place` (`MapPin` icon + `text-white/75 line-clamp-1`).
- Gold-accented price box (`rounded-2xl border border-amber-300/35 bg-gradient-to-br from-amber-400/25 via-amber-500/15 to-amber-900/20 px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]`):
  - Uses `resolveTvPriceDisplay(property)`
  - Optional `secondary` line (`text-xs sm:text-sm text-amber-100/85`)
  - Primary bold `tabular-nums` price (`text-2xl sm:text-3xl lg:text-[2rem] font-extrabold text-white tracking-tight`).
- Primary spec pills row (`flex flex-wrap gap-2`):
  - `area > 0` (`Ruler` + `{toFa(area)} متر`)
  - `landArea > 0` (`Layers` + `زمین {toFa(landArea)} متر`)
  - `rooms > 0` (`BedDouble` + `{toFa(rooms)} خوابه`)
  - `floor > 0 && !villaStructureType` (`Building2` + `طبقه {toFa(floor)}` + optional ` از {toFa(buildingFloors)}`)
- Highlight feature pills row (`listingHighlights(property).filter(h => h.on)`): dark bordered pills (`border-white/15 bg-white/5`) with icons (`Car`, `ChevronUp`, `Warehouse`, `Shield`).

- [ ] **Step 2: Implement `Frontend/src/components/tv-room/tv-room-facts-card.tsx`**

- Frosted glass card (`rounded-2xl border border-white/15 bg-black/50 px-5 pt-4 pb-3 backdrop-blur-xl`).
- Select up to 6 facts via `selectTvBottomFacts(listingFacts(property), 6)`.
- Map each fact label to an appropriate Lucide icon (`Calendar`, `Compass`, `Building2`, `Layers`, `Palette`, `ArrowLeftRight`, `Info` fallback) in a responsive grid (`grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3`).
- If both facts and amenities exist, render `h-px bg-white/10 my-3`.
- Amenities row (`property.amenities?.filter(Boolean).slice(0, 6)`): `"امکانات:"` in `text-amber-300 font-semibold` followed by bullet-separated (`•`) amenity items in `text-white/85`.
- Bottom golden progress bar (`mt-3 h-1 w-full overflow-hidden rounded-full bg-white/15`) with glowing amber bar (`bg-gradient-to-l from-amber-200 via-amber-400 to-amber-500 shadow-[0_0_12px_rgba(251,191,36,0.75)]`) scaled by `Math.min(100, progress * 100)%` (if no facts and no amenities exist, still render a minimal progress strip at the bottom so progress is always visible).

- [ ] **Step 3: Type-check components**

Run: `cd Frontend && npx tsc --noEmit`
Expected: PASS with 0 TypeScript errors.

- [ ] **Step 4: Commit**

```bash
git add Frontend/src/components/tv-room/tv-room-property-card.tsx Frontend/src/components/tv-room/tv-room-facts-card.tsx
git commit -m "feat(tv): add property summary card and bottom facts/progress card"
```

---

### Task 4: Compose New Layout in `TvRoomView` & Verify Full Suite

**Files:**
- Modify: `Frontend/src/components/tv-room/tv-room-view.tsx`

**Interfaces:**
- Consumes: `TvRoomHeader`, `TvRoomPropertyCard`, `TvRoomQrCard`, `TvRoomFactsCard`, `resolveTvCity`, `listingGallery`
- Produces: Updated `TvRoomView` preserving existing slideshow state, preloading, 5-min refresh, idle cursor hiding, and `EmptyBoard`.

- [ ] **Step 1: Refactor `Frontend/src/components/tv-room/tv-room-view.tsx`**

- Keep `PropertyGallery`, `CoverImage`, `PropertyImagePlaceholder`, `EmptyBoard`, `IMAGE_MS`, `SINGLE_IMAGE_MS`, `MAX_GALLERY_IMAGES`, `REFRESH_MS`, `CURSOR_HIDE_MS`, timer `useEffect`s, preloading `useEffect`, and `cursorHidden` logic intact.
- Replace inline overlay JSX with the new multi-panel composition:
  - Directional dark-teal/charcoal gradient scrim (`bg-gradient-to-l from-[#04151b]/95 via-[#04151b]/65 via-35% to-transparent` on `lg+`, plus `bg-gradient-to-t from-black/90 via-black/35 to-black/25`) so the left side photography stays bright while right/bottom glass panels pop cleanly.
  - Top `TvRoomHeader` with `currentThumbSrc={gallery[safeImageIndex] ?? current.img}` and `city={resolveTvCity(current)}`.
  - Main layout container (`pointer-events-none relative z-20 flex min-h-dvh flex-col justify-between p-4 sm:p-6 lg:p-8`):
    - Middle row (`my-auto flex w-full justify-start pt-16 lg:pt-12`): `TvRoomPropertyCard` (`w-full lg:max-w-[440px] xl:max-w-[490px]`).
    - Bottom row (`mt-4 grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12 lg:gap-4`):
      - RTL Start (`lg:col-span-4 xl:col-span-3`): `TvRoomQrCard` (`propertyId={current.id}`, `website={agency.website}`).
      - RTL End (`lg:col-span-8 xl:col-span-9`): `TvRoomFactsCard` (`property={current}`, `progress={progress}`).

- [ ] **Step 2: Run unit tests, TypeScript check, and ESLint**

Run:
```bash
cd Frontend && node --experimental-strip-types --test src/lib/tv-room.test.ts && npx tsc --noEmit && npm run lint
```
Expected: All unit tests pass, 0 TypeScript errors, 0 ESLint errors.

- [ ] **Step 3: Run production build check**

Run: `cd Frontend && npm run build`
Expected: Next.js production build completes cleanly without errors.

- [ ] **Step 4: Commit**

```bash
git add Frontend/src/components/tv-room/tv-room-view.tsx
git commit -m "feat(tv): redesign TV Room layout matching widescreen glassmorphism spec"
```
