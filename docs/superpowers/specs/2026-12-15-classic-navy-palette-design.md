# Classic Navy Agency Color Palette — Short Design

## Intent & Why
Add a second full, calibrated color palette (**Classic Navy / سرمه‌ای لاجوردی**) alongside the existing **Burgundy Premium** (`#480010`) palette so agency admins can switch the entire CRM panel and public brand identity to a calm, formal, high-contrast navy theme without losing visual cohesion across surfaces, neutrals, sidebar, and dark mode.

## Goals
- Provide a complete OKLCH token set for **Classic Navy** (`[data-palette="navy"]` and `.dark[data-palette="navy"]`) covering brand primary/secondary/hover/tint, cool-slate neutrals (`background`, `card`, `popover`, `secondary`, `muted`, `accent`, `border`, `input`, `ring`), and sidebar tokens.
- Keep semantic status tokens (`success`, `warning`, `destructive`, `info`) and chart palettes intact and legible against both light and dark navy surfaces.
- Expose visual palette preset cards (**زرشکی سلطنتی `#480010`** and **سرمه‌ای لاجوردی `#183354`**) in **Agency Identity Settings** (`AgencyIdentityForm`) right beside the existing custom hex picker.
- Support live preview when clicking a preset or changing the color in the form, reverting cleanly if the user navigates away without saving.
- Automatically apply the active palette on page load via `AgencyProvider` (and keep printed sheets + activity log automatically aligned via `primaryColor`).

## Non-Goals & Anti-Goals
- **Non-goal:** Adding a per-user personal theme switcher in the top navbar or changing Backend schema/API.
- **Anti-goal:** Breaking custom arbitrary hex colors in `primaryColor` — non-preset hex values must continue working via `--agency-brand-primary` / `--agency-brand-primary-dark`.
- **Anti-goal:** Leaving warm burgundy tints (`hue ~18°`) on backgrounds, borders, or sidebar when Classic Navy is active.

## Constraints
- No Backend or MongoDB schema changes (`primaryColor` hex field remains the single source of truth).
- Must work seamlessly with `next-themes` (`.dark` class on `<html>`) and existing `brand-color.test.ts` unit tests.

## Approaches Considered
1. **Preset-mapped `primaryColor` + `data-palette` attribute (Selected):** Map known preset hexes (`#480010` → default `burgundy`, `#183354` → `navy`) in `brand-color.ts` to set `document.documentElement.dataset.palette` in `AgencyProvider`. Zero backend changes, 100% backwards-compatible, print templates & activity logs automatically inherit `#183354`. Trade-off: full calibrated neutrals activate only when the exact preset hex is selected.
2. **Dedicated `colorPalette` field in Backend + Frontend (Rejected):** Adds a new field across Go entity/DTO/mapper/repo/service and API contract for a small two-preset addition; unnecessary overhead right now.

## Key Decisions
- **Palette:** Classic Navy (`#183354` primary, `#254B7A` secondary in light; lifted sky-navy `#6EA4DF` / `#85B5EB` in dark; subtle slate neutrals around hue `250°`).
- **Control location:** Agency Identity Settings form (`Frontend/src/modules/settings/agency-identity-form.tsx`).
- **Mechanism:** Approach 1 — `brand-color.ts` exports `AGENCY_COLOR_PRESETS` and extends `AgencyBrandTokens` with `palette: AgencyColorPalette | null`; `AgencyProvider` sets/removes `data-palette` on `<html>`; `globals.css` defines `[data-palette="navy"]` and `.dark[data-palette="navy"]`.

## Left to Builder
- Exact OKLCH lightness/chroma calibration for WCAG AA contrast on light and dark navy surfaces.
- Unit tests in `Frontend/src/lib/brand-color.test.ts` covering `#183354` (case-insensitive / whitespace) preset resolution alongside existing default and custom hex cases.
- Live-preview cleanup on unmount in `AgencyIdentityForm`.
