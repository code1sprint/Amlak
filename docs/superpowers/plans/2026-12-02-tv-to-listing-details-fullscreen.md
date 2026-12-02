# TV → Listing Details + Fullscreen Gallery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a «جزئیات ملک» button on `/tv` that opens the current featured listing at `/listings/[id]`, and upgrade the public listing `ImageLightbox` to a true edge-to-edge fullscreen viewer matching CRM.

**Architecture:** TV keeps using featured CMS items; wire a same-tab `Link` via `landingListingPath(current.id)` with `pointer-events-auto` inside the bottom overlay. Listing details keep the local `ImageLightbox` API; only restyle shell/image/controls to the CRM fullscreen pattern (`bg-black`, `100dvh`/`100vw` `object-contain`). No shared extract, no new dependency.

**Tech Stack:** Next.js App Router (`Link`), React client components, Framer Motion (`AnimatePresence` already wrapping lightbox), Tailwind, Lucide icons, existing `landingListingPath` / `listingGallery`.

**Spec:** `docs/superpowers/specs/2026-12-02-tv-to-listing-details-fullscreen-design.md`

## Global Constraints

- Destination is public `/listings/[id]` only — never CRM `/properties/[id]`.
- Same-tab navigation (no `target="_blank"`).
- CTA label: «جزئیات ملک»; render only when `current.id` is non-empty.
- TV overlay stays `pointer-events-none`; the CTA uses `pointer-events-auto`.
- Fullscreen: in-place upgrade of landing `ImageLightbox` only — do not refactor CRM `PropertyGallery`.
- Hero click remains the only open trigger; no extra «تمام‌صفحه» toolbar button.
- No new lightbox library; no swipe-gesture work.
- Frontend has no React component test runner for these files — verify with `eslint` on touched files + manual checklist from the spec.
- Commit only when the user explicitly asks (user git rule overrides “frequent commits” in this skill).

---

## File map

| File | Responsibility |
| --- | --- |
| `Frontend/src/components/tv-room/tv-room-view.tsx` | Add details `Link` CTA on current slide |
| `Frontend/src/components/landing/property-detail-view.tsx` | Upgrade `ImageLightbox` to true fullscreen |
| `Frontend/src/lib/landing-listing.ts` | Unchanged consumer of `landingListingPath` (already exported) |

---

### Task 1: TV «جزئیات ملک» button

**Files:**
- Modify: `Frontend/src/components/tv-room/tv-room-view.tsx`
- Uses: `landingListingPath` from `@/lib/landing-listing`

**Interfaces:**
- Consumes: `current: LandingFeaturedProperty` (existing in `TvRoomView`), `landingListingPath(id: string): string`
- Produces: clickable CTA on the bottom overlay when `Boolean(current.id?.trim())`

- [x] **Step 1: Add imports**

At the top of `tv-room-view.tsx`, add:

```tsx
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
```

Extend the existing Lucide import instead of a second Lucide import — merge `ArrowLeft` into the current `lucide-react` import list. Add `landingListingPath` to the existing `@/lib/landing-listing` import:

```tsx
import {
  landingListingPath,
  listingFacts,
  listingGallery,
  listingHighlights,
} from "@/lib/landing-listing";
```

- [x] **Step 2: Insert the CTA after `SlideDetails`, before the progress bar**

Inside the `{current ? ( ... ) : null}` bottom overlay block, after `<SlideDetails property={current} />` and before the progress `div`, add a row that only renders when `id` is present:

```tsx
            <SlideDetails property={current} />
            {current.id?.trim() ? (
              <div className="mt-4 sm:mt-5">
                <Link
                  href={landingListingPath(current.id)}
                  className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25 sm:px-5 sm:py-3 sm:text-base"
                >
                  جزئیات ملک
                  <ArrowLeft className="size-4 sm:size-5" aria-hidden />
                </Link>
              </div>
            ) : null}
```

Keep the parent `div` as `pointer-events-none` — only the `Link` opts into clicks via `pointer-events-auto`.

- [x] **Step 3: Lint the touched file**

Run:

```bash
cd Frontend && npx eslint src/components/tv-room/tv-room-view.tsx
```

Expected: no errors.

Note: local eslint still reports pre-existing `react-hooks/set-state-in-effect` in this file (unrelated to the CTA). IDE lints clean for the new code.

- [ ] **Step 4: Manual verify TV CTA**

1. Open `/tv` with at least one featured item that has an `id`.
2. Confirm «جزئیات ملک» is visible on the bottom overlay and clickable (cursor appears on hover despite idle cursor-hide after move).
3. Click → same tab navigates to `/listings/{id}` matching the current slide.
4. Browser Back returns to `/tv`.
5. If a slide somehow has empty `id`, the button is absent.

- [ ] **Step 5: Commit (only if user asked)**

```bash
git add Frontend/src/components/tv-room/tv-room-view.tsx
git commit -m "$(cat <<'EOF'
feat(tv): link current slide to public listing details

EOF
)"
```

---

### Task 2: True fullscreen `ImageLightbox` on listing details

**Files:**
- Modify: `Frontend/src/components/landing/property-detail-view.tsx` — function `ImageLightbox` (~lines 158–246)

**Interfaces:**
- Consumes: unchanged props `{ images: string[]; index: number; alt: string; onClose: () => void; onIndex: (next: number) => void }`
- Produces: same open/close/keyboard behavior; CRM-equivalent fullscreen chrome

- [x] **Step 1: Replace `ImageLightbox` shell and image classes**

Keep the keyboard `useEffect` and prop types. Replace the returned JSX so the dialog matches CRM fullscreen:

```tsx
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="نمایش تمام‌صفحه تصویر"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="بستن"
        className="absolute left-4 top-4 z-20 flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:left-5 sm:top-5"
      >
        <X className="size-4" />
      </button>

      {hasMany ? (
        <p className="absolute right-4 top-4 z-20 rounded-md bg-black/50 px-2.5 py-1 text-xs text-white sm:right-5 sm:top-5">
          {toFa(index + 1)} / {toFa(images.length)}
        </p>
      ) : null}

      {hasMany ? (
        <>
          <button
            type="button"
            aria-label="عکس بعدی"
            onClick={(e) => {
              e.stopPropagation();
              onIndex((index + 1) % images.length);
            }}
            className="absolute right-4 top-1/2 z-20 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-5"
          >
            <ChevronRight className="size-5" />
          </button>
          <button
            type="button"
            aria-label="عکس قبلی"
            onClick={(e) => {
              e.stopPropagation();
              onIndex((index - 1 + images.length) % images.length);
            }}
            className="absolute left-4 top-1/2 z-20 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:left-5"
          >
            <ChevronLeft className="size-5" />
          </button>
        </>
      ) : null}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[100dvh] max-w-[100vw] object-contain"
      />
    </motion.div>
  );
```

Do **not** change `ListingHeroImage` open wiring or `ListingBody` lightbox state (`setLightbox(true)` on hero click).

- [x] **Step 2: Lint the touched file**

Run:

```bash
cd Frontend && npx eslint src/components/landing/property-detail-view.tsx
```

Expected: no errors.

Note: same pre-existing `set-state-in-effect` findings elsewhere in the file; lightbox change itself is clean.

- [ ] **Step 3: Manual verify fullscreen gallery**

1. Open a `/listings/[id]` that has images; click the hero → solid black fullscreen, image `object-contain` edge-to-edge (no rounded card / `88vh` inset).
2. Escape, X, and backdrop click close the viewer.
3. Multi-image listing: arrow buttons and ArrowLeft/ArrowRight cycle; counter shows correctly.
4. Regression: inquiry / WhatsApp / share CTAs still work; TV slideshow still advances when you return to `/tv`.

- [ ] **Step 4: Commit (only if user asked)**

```bash
git add Frontend/src/components/landing/property-detail-view.tsx
git commit -m "$(cat <<'EOF'
feat(listings): true fullscreen image lightbox on public details

EOF
)"
```

---

## Spec coverage checklist

| Spec requirement | Task |
| --- | --- |
| TV CTA → `/listings/[id]` via `landingListingPath` | Task 1 |
| Label «جزئیات ملک»; only when `id` present | Task 1 |
| `pointer-events-auto` on CTA; same-tab Link | Task 1 |
| True fullscreen lightbox (CRM pattern) | Task 2 |
| Hero click only; no extra toolbar button | Task 2 (no hero change) |
| No CRM refactor / no new library | Both (constraints) |
| Manual test plan items | Task 1 Step 4, Task 2 Step 3 |
