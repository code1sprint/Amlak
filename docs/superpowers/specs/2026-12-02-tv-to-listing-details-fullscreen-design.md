# TV → listing details + fullscreen gallery — design

Approved: public `/listings/[id]` target; fixed CTA on TV slide; upgrade public `ImageLightbox` to CRM-style true fullscreen.

## Goal

1. On `/tv`, show a clear button on the current featured slide that opens that listing’s public detail page.
2. On `/listings/[id]`, let users view gallery photos in a true edge-to-edge fullscreen viewer (CRM `PropertyGallery` pattern).

## Decisions

| Topic | Choice |
| --- | --- |
| Details destination | Public `/listings/[id]` via `landingListingPath(id)` — not CRM `/properties/[id]` |
| TV CTA | Fixed labeled button on current slide («جزئیات ملک»), not whole-slide click / keyboard-only |
| Navigation | Same-tab `Link` (Back returns to TV) |
| Fullscreen approach | In-place upgrade of landing `ImageLightbox` — no new library, no shared extract with CRM this phase |
| Lightbox trigger | Hero click only (`ListingHeroImage` / `cursor-zoom-in`) — no extra toolbar button this phase |
| Pointer events on TV | Overlay stays `pointer-events-none`; CTA uses `pointer-events-auto` |

## TV button

### Where

[`Frontend/src/components/tv-room/tv-room-view.tsx`](Frontend/src/components/tv-room/tv-room-view.tsx) — bottom slide overlay (near title / price / `SlideDetails`), above the progress bar.

### Behavior

- Render only when `current?.id` is non-empty.
- `href={landingListingPath(current.id)}` from [`Frontend/src/lib/landing-listing.ts`](Frontend/src/lib/landing-listing.ts).
- Label: «جزئیات ملک».
- Visual: glass / light-on-dark control consistent with existing TV chips (white/15 border, backdrop blur), large enough for touch on a display.
- Does not pause or alter the auto-advance timer beyond normal interaction; leaving the page stops the slideshow as today.

## Fullscreen on listing details

### Where

[`Frontend/src/components/landing/property-detail-view.tsx`](Frontend/src/components/landing/property-detail-view.tsx) — local `ImageLightbox` (+ hero open path in `ListingHeroImage` / `ListingBody`).

### Target UX (match CRM)

Reference: [`Frontend/src/modules/properties/property-gallery.tsx`](Frontend/src/modules/properties/property-gallery.tsx) fullscreen block.

- Dialog: `fixed inset-0`, solid `bg-black`, high z-index.
- Image: `max-h-[100dvh] max-w-[100vw] object-contain` (no rounded card, no `88vh` / heavy padding).
- Close: Escape, backdrop click, X control.
- Multi-image: prev/next buttons + ArrowLeft / ArrowRight; counter «n / total».
- Keep existing open-from-hero click (`cursor-zoom-in`); no extra «تمام‌صفحه» button.

### Non-goals for lightbox

- Do not refactor CRM `PropertyGallery` in this change.
- Do not add swipe gestures unless already trivial; keyboard + buttons are enough.
- Do not change listing data fetching or gallery source (`listingGallery`).

## Data flow

```mermaid
flowchart LR
  TvSlide["TV current featured item"] -->|"Link landingListingPath(id)"| ListingPage["/listings/id"]
  ListingHero["Hero image click"] --> Fullscreen["ImageLightbox fullscreen"]
  Fullscreen -->|"Escape / X / backdrop"| ListingPage
```

TV still reads featured CMS items only; no CRM property ids.

## Out of scope

- Linking TV to CRM `/properties/[id]`
- Opening details in a new tab
- Shared fullscreen component package / third-party lightbox
- Changing TV autoplay, playlist, or CMS featured selection
- Fullscreen on the TV page itself

## Manual test plan

1. `/tv` with featured items: «جزئیات ملک» visible on each slide; click opens matching `/listings/{id}`.
2. TV: button is clickable despite overlay `pointer-events-none`; empty/missing `id` hides the button.
3. `/listings/[id]`: click hero → true fullscreen (edge-to-edge black, contain); Escape / X / backdrop close.
4. Multi-image listing: arrows and keyboard cycle; counter updates.
5. Regression: TV slideshow still advances; listing inquiry/share CTAs unchanged.
