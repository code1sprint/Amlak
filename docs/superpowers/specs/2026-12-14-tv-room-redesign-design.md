# TV Room Redesign — Design

Approved: in-place redesign of `/tv` (`TvRoomView`) matching the widescreen dark-glassmorphism office display layout.

## Intent & Goal

Transform the `/tv` digital-signage display into a luxury widescreen dark-glassmorphism board tailored for 16:9 office TVs (while stacking cleanly on smaller viewports), showcasing featured properties with high contrast, clear hierarchy, live clock, gallery thumbnails, and scannable QR codes linking to each listing's public detail page.

## Non-Goals & Anti-Goals

- Do not alter CMS data fetching, playlist auto-advance logic, idle cursor hide, or `/listings/[id]` routing.
- Do not expose CRM property IDs or exact private addresses.
- Anti-goal: cluttered overlays covering the left-side hero photography or unreadable text on bright property photos.

## Constraints & Approaches Considered

1. **In-place redesign of `TvRoomView` + lightweight QR library (Chosen)**: Reuses existing `useLandingContent`, `useAgency`, `listingFacts`, `listingHighlights`, `listingGallery`, and `landingListingPath`. Keeps timer, preloading, and refresh behavior intact while restructuring the visual layout and adding QR generation (`qrcode.react`).
2. **New route or CMS schema changes (Rejected)**: Unnecessary — `LandingFeaturedProperty` already provides all required fields (`status`, `type`, `usage`, `district`, `title`, `place`, `price`, `subPrice`, `priceValue`, `area`, `rooms`, `floor`, `buildingFloors`, `parking`, `elevator`, `warehouse`, `hasGuard`, `amenities`, `city`, and `listingFacts`).

## Design Summary

- **Backdrop & Scrim**: Full-bleed `PropertyGallery` with a directional dark-teal/charcoal gradient scrim from the right (RTL start) and bottom so the right and bottom glass panels remain crisp over any photo.
- **Top Header**:
  - **Right (RTL start)**: Agency logo (`BrandLogo`), agency name, gold-tinted `TV ROOM` badge, and a second line showing live local `HH:mm` clock (Persian numerals) + city (`current.city` or fallback).
  - **Center**: Gallery slide pagination dots inside a dark translucent pill (active dot elongated white pill).
  - **Left (RTL end)**: Frosted glass pill showing `ملک X از Y` and `تصویر X از Y` separated by a divider, each accompanied by a small rounded thumbnail of the current property image.
- **Right Floating Glass Card**:
  - Tags row: highlighted amber `status` pill (`فروش ویژه` / etc.) + outlined glass pills (`type` / `usage`, `district`).
  - Title (`h1`) and `place` with `MapPin` icon.
  - Gold-accented price box showing `subPrice` (or `formatToman(priceValue)` when distinct) above bold tabular `price`.
  - Spec pills (`area`, `rooms`, `floor` / `buildingFloors`) and highlight pills (`parking`, `elevator`, `warehouse`, `guard`) with icons.
- **Bottom Row**:
  - **Right (RTL start)**: QR card with crisp scannable QR code (`qrcode.react`) pointing to the listing's public URL (`/listings/[id]`), `"اسکن برای جزئیات و تماس"`, site host label, and `"جزئیات بیشتر ←"` button (`Link` with `pointer-events-auto`).
  - **Left (RTL end)**: Technical facts & amenities glass card displaying up to 6 key `listingFacts` with icons in a 3×2 grid, a divider, `"امکانات:"` bullet list, and the golden-glow progress bar along the bottom.
- **Responsive**: Full multi-panel composition on `lg+` widescreen displays; graceful vertical stacking on smaller screens without horizontal overflow.
