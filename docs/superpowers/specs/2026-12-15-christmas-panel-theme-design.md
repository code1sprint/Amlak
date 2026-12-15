# Christmas Panel Theme — Design

**Date:** 2026-12-15  
**Scope:** Small change (client-side festive overlay & accent layer for the CRM dashboard shell)

## Intent & Goal

Bring a warm, joyful seasonal Christmas/winter atmosphere to the AMLAK CRM panel (`(dashboard)`) while preserving the brand's Burgundy Premium visual identity, readability across dense tables/forms/maps, and smooth performance in both light and dark modes.

## Non-Goals & Anti-Goals

- **No backend or database changes:** Do not add agency-level settings to the Go backend or MongoDB.
- **No public site redesign:** Scope stays inside the authenticated `(dashboard)` `AppShell` (not public `/`, `/listings`, or `/tv`, and not `(print)` layouts).
- **Anti-goals:** Heavy full-screen snow blocking clicks or text contrast; garish neon red/green replacing the Burgundy brand; breaking `prefers-reduced-motion` or draining battery on hidden tabs.

## Constraints & Approaches Considered

1. **Client-side toggleable festive layer on top of Light/Dark + Burgundy (Chosen):** Persists a `festiveTheme` (`boolean`, default `true`) in `useUIStore` (`amlak-ui`), applies a `data-festive="christmas"` attribute on the `AppShell` container, layers subtle pine-green and warm-gold CSS accents in `globals.css`, and renders lightweight `pointer-events-none` seasonal components (`ChristmasOverlay` + header garland/logo accent). Each user can toggle it off in one click without losing their light/dark mode preference.
2. **Admin-controlled agency setting in Go backend + `Settings` (Rejected):** Unnecessary backend/API churn for a seasonal visual vibe and removes per-user opt-out.
3. **Third `next-themes` mode (`theme="christmas"`) (Rejected):** Forces a single light or dark palette and breaks the simple two-state `ThemeSwitcher` flow.

## Design Summary

- **State & Toggle (`Frontend/src/store/ui-store.ts`, `Frontend/src/components/layout/top-nav.tsx`):**
  - Add `christmasTheme: boolean` (default `true`, persisted in `amlak-ui`) and `toggleChristmasTheme` / `setChristmasTheme` to `useUIStore`.
  - Add a compact snowflake toggle button (`ChristmasThemeToggle`) in `TopNav` right next to `ThemeSwitcher` with accessible `aria-label` / `aria-pressed` and tooltip/title.
- **Festive Color Accents (`Frontend/src/app/globals.css`):**
  - Scope seasonal CSS variables (`--festive-pine`, `--festive-gold`, `--festive-frost`, subtle shell card border/glow accents) under `[data-festive="christmas"]` (with `.dark` variants) while keeping `--brand-primary` (`#480010` / dark rose) and core semantic status tokens intact.
- **Subtle Visual Components (`Frontend/src/components/layout/`):**
  - **Gentle Snowfall (`ChristmasSnow`):** Lightweight HTML5 `<canvas>` (or low-count CSS particles) mounted inside `AppShell` when `christmasTheme` is active; `pointer-events-none`, low opacity, pauses when `document.hidden` is true, and disables motion automatically when `prefers-reduced-motion: reduce` is set.
  - **Header Garland / Twinkle (`TopNav`):** A thin, non-intrusive SVG/CSS string of warm-gold, pine, and burgundy/crimson micro-lights along the top edge of `TopNav` (`pointer-events-none`, `aria-hidden`), fitting cleanly inside the floating shell radius without shifting layout height.
  - **Sidebar Brand Accent (`Sidebar` `Brand`):** A minimal festive SVG badge (e.g., tiny Santa hat or holly sprig) positioned on the corner of `BrandLogo` in the sidebar header, plus subtle pine/gold accent styling on the active nav indicator/border.

## Builder Notes

- Guard hydration with `useMounted()` so SSR and first client paint match cleanly without hydration mismatch warnings.
- Ensure `ChristmasSnow` respects `(print)` and mobile viewports (lower particle density on narrow screens, zero horizontal overflow).
- Verify `npm run lint` and `npm run build` in `Frontend/` after implementation.
