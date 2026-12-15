# Classic Navy Agency Color Palette Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a full calibrated **Classic Navy (سرمه‌ای لاجوردی)** agency color palette (`#183354`) alongside Burgundy Premium (`#480010`), selectable from Agency Identity Settings with live preview and applied globally via `data-palette="navy"`.

**Architecture:** Extend `Frontend/src/lib/brand-color.ts` to recognize curated palette presets (`burgundy` `#480010` and `navy` `#183354`) and export a shared DOM token applicator (`applyAgencyBrandTokens`). Define calibrated light and dark OKLCH CSS tokens for `[data-palette="navy"]` and `.dark[data-palette="navy"]` in `Frontend/src/app/globals.css`. Wire `AgencyProvider` to apply `data-palette`, and add preset cards with live preview and unmount cleanup in `AgencyIdentityForm`.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 (OKLCH CSS variables), `next-themes`, Node built-in test runner (`node --experimental-strip-types --test`).

**Spec:** `docs/superpowers/specs/2026-12-15-classic-navy-palette-design.md`

## Global Constraints
- Zero Backend or MongoDB schema changes (`primaryColor` hex remains the single persisted field).
- Must work with `next-themes` (`.dark` class on `<html>`) without inline `--brand-primary` / `--primary` overrides breaking dark mode.
- Arbitrary custom hex colors (non-preset) must keep existing `--agency-brand-primary` / `--agency-brand-primary-dark` behavior.
- Semantic status tokens (`success`, `warning`, `destructive`, `info`) and chart palettes must stay intact and readable on navy light/dark surfaces.

## Review Focus
- Uppercase or whitespace-padded navy hex (`" #183354 "`, `"#183354"`) must normalize and activate `palette: "navy"` with `brandPrimaryLight: null` / `brandPrimaryDark: null`.
- Switching from Navy (`#183354`) back to Burgundy (`#480010`) or to a custom hex (`#1e3a8a`) must remove `data-palette` from `<html>` so no stale slate neutrals remain.
- Dark mode selector specificity: `.dark[data-palette="navy"]` must override both `.dark` and `[data-palette="navy"]` when both are on `<html>`.
- Live preview in `AgencyIdentityForm`: typing an incomplete/invalid hex (e.g. `"#18"`) must not break or flash the theme, and unmounting without saving must restore the saved `agency.primaryColor`.
- Disabled state when `!canUpdate`: preset buttons must be `disabled` and non-interactive for users without `SETTINGS:UPDATE` permission.

---

### Task 1: Palette Presets & Token Resolution

**Files:**
- Modify: `Frontend/src/lib/brand-color.ts`
- Test: `Frontend/src/lib/brand-color.test.ts`

**Interfaces:**
- Produces in `Frontend/src/lib/brand-color.ts`:
  - `export type AgencyColorPalette = "burgundy" | "navy";`
  - `export interface AgencyColorPreset { id: AgencyColorPalette; name: string; englishName: string; description: string; primaryHex: string; secondaryHex: string; surfaceHex: string; }`
  - `export const AGENCY_COLOR_PRESETS: readonly AgencyColorPreset[]` (entries: `burgundy` `#480010`, `navy` `#183354`)
  - `export interface AgencyBrandTokens { agencyPrimary: string; palette: AgencyColorPalette | null; brandPrimaryLight: string | null; brandPrimaryDark: string | null; }`
  - `export function resolveAgencyBrandTokens(hex: string | undefined, defaultColor?: string): AgencyBrandTokens`
  - `export function applyAgencyBrandTokens(hex: string | undefined, defaultColor?: string, root?: HTMLElement): AgencyBrandTokens`

- [ ] **Step 1: Write failing tests in `Frontend/src/lib/brand-color.test.ts`**

Add tests asserting:
1. Default/unset/`#480010` returns `palette: null`, `brandPrimaryLight: null`, `brandPrimaryDark: null`.
2. `"#183354"`, `" #183354 "`, `"#183354".toUpperCase()` return `agencyPrimary: "#183354"`, `palette: "navy"`, `brandPrimaryLight: null`, `brandPrimaryDark: null`.
3. Custom dark hex (`"#1e3a8a"`), 3-digit hex (`"#123"`), and bright hex (`"#f59e0b"`) return `palette: null` with existing light/dark lifting behavior.
4. `AGENCY_COLOR_PRESETS` contains `burgundy` (`#480010`) and `navy` (`#183354`).
5. `applyAgencyBrandTokens` sets `dataset.palette = "navy"` for `#183354`, removes `dataset.palette` when switching back to `#480010` or custom hex, and sets/removes `--agency-brand-primary` / `--agency-brand-primary-dark` using a lightweight mock `HTMLElement`.

- [ ] **Step 2: Run unit test to verify failure**

Run: `cd Frontend && node --experimental-strip-types --test src/lib/brand-color.test.ts`
Expected: FAIL (`AGENCY_COLOR_PRESETS` / `applyAgencyBrandTokens` not exported, `palette` undefined).

- [ ] **Step 3: Implement presets, `palette` resolution, and `applyAgencyBrandTokens` in `Frontend/src/lib/brand-color.ts`**

- Define `AGENCY_COLOR_PRESETS` with:
  - `burgundy`: name `"زرشکی سلطنتی"`, englishName `"Burgundy Premium"`, description `"هویت اصیل، لوکس و گرم"`, primaryHex `"#480010"`, secondaryHex `"#702020"`, surfaceHex `"#FAF5F6"`
  - `navy`: name `"سرمه‌ای لاجوردی"`, englishName `"Classic Navy"`, description `"رسمی، آرام و خوانا برای کار طولانی"`, primaryHex `"#183354"`, secondaryHex `"#254B7A"`, surfaceHex `"#F2F5F9"`
- In `resolveAgencyBrandTokens`: check normalized hex against non-default presets (currently `"#183354"` → `palette: "navy"`). Return `{ agencyPrimary: preset.primaryHex, palette: preset.id, brandPrimaryLight: null, brandPrimaryDark: null }`. For default `#480010` or unset, return `palette: null` and `null` overrides. For custom hexes, return `palette: null` with existing luminance logic.
- In `applyAgencyBrandTokens(hex, defaultColor = "#480010", root = document.documentElement)`:
  - Guard `if (!root) return tokens;` (SSR-safe).
  - Remove `--brand-primary` and `--primary` inline properties.
  - Set `--agency-primary`.
  - If `tokens.palette`: set `root.dataset.palette = tokens.palette`; else `delete root.dataset.palette`.
  - Set or remove `--agency-brand-primary` and `--agency-brand-primary-dark`.

- [ ] **Step 4: Run unit test to verify pass**

Run: `cd Frontend && node --experimental-strip-types --test src/lib/brand-color.test.ts`
Expected: PASS (all tests green).

- [ ] **Step 5: Commit**

```bash
git add Frontend/src/lib/brand-color.ts Frontend/src/lib/brand-color.test.ts
git commit -m "feat(theme): add Classic Navy preset resolution and DOM token applicator"
```

---

### Task 2: Classic Navy CSS Palette & `AgencyProvider` Wiring

**Files:**
- Modify: `Frontend/src/app/globals.css:260-275`
- Modify: `Frontend/src/components/agency-provider.tsx:10-60`

**Interfaces:**
- Consumes: `applyAgencyBrandTokens` from `@/lib/brand-color`
- Produces: CSS selectors `[data-palette="navy"]` and `.dark[data-palette="navy"]` in `Frontend/src/app/globals.css`

- [ ] **Step 1: Add `[data-palette="navy"]` and `.dark[data-palette="navy"]` token blocks in `Frontend/src/app/globals.css`**

Place immediately after `.dark { ... }` (before `[data-festive="christmas"]`) so `.dark[data-palette="navy"]` has higher specificity `(0,2,0)` than both `.dark` `(0,1,0)` and `[data-palette="navy"]` `(0,1,0)`:
- `[data-palette="navy"]` (Light):
  - `--brand-primary: var(--agency-brand-primary, oklch(0.325 0.072 252));` (`#183354`)
  - `--brand-primary-hover: oklch(0.255 0.068 252);`
  - `--brand-primary-foreground: oklch(0.985 0.004 250);`
  - `--brand-secondary: oklch(0.415 0.088 252);` (`#254B7A`)
  - `--brand-secondary-hover: oklch(0.36 0.084 252);`
  - `--brand-secondary-foreground: oklch(0.985 0.004 250);`
  - `--brand-tint: oklch(0.955 0.015 248);`
  - `--brand-tint-strong: oklch(0.915 0.026 248);`
  - Cool-slate surfaces & neutrals: `--background: oklch(0.985 0.004 250)`, `--foreground: oklch(0.20 0.02 252)`, `--card` / `--popover: oklch(0.996 0.002 250)`, `--secondary: oklch(0.955 0.01 248)`, `--secondary-foreground: oklch(0.30 0.04 252)`, `--muted: oklch(0.958 0.008 248)`, `--muted-foreground: oklch(0.50 0.022 250)`, `--accent-foreground: oklch(0.28 0.05 252)`, `--border` / `--input: oklch(0.90 0.012 248)`, `--sidebar: oklch(0.976 0.007 248)`, `--sidebar-foreground: oklch(0.20 0.02 252)`, `--sidebar-accent-foreground: oklch(0.28 0.05 252)`, `--sidebar-border: oklch(0.90 0.012 248)`.
- `.dark[data-palette="navy"]` (Dark):
  - `--brand-primary: var(--agency-brand-primary-dark, oklch(0.71 0.105 248));` (`#6EA4DF`)
  - `--brand-primary-hover: oklch(0.63 0.105 248);`
  - `--brand-primary-foreground: oklch(0.16 0.022 252);` (high-contrast dark text on bright sky-navy primary button)
  - `--brand-secondary: oklch(0.77 0.088 246);` (`#85B5EB`)
  - `--brand-secondary-hover: oklch(0.69 0.09 246);`
  - `--brand-secondary-foreground: oklch(0.16 0.022 252);`
  - `--brand-tint: oklch(0.25 0.032 252);`
  - `--brand-tint-strong: oklch(0.30 0.042 252);`
  - Cool-slate dark surfaces: `--background: oklch(0.16 0.018 252)`, `--foreground: oklch(0.97 0.006 248)`, `--card` / `--popover: oklch(0.20 0.022 252)`, `--secondary` / `--muted: oklch(0.25 0.022 252)`, `--secondary-foreground` / `--accent-foreground: oklch(0.95 0.008 248)`, `--muted-foreground: oklch(0.70 0.022 248)`, `--border: oklch(1 0.012 248 / 12%)`, `--input: oklch(1 0.012 248 / 15%)`, `--ring: oklch(0.66 0.09 248)`, `--sidebar: oklch(0.18 0.02 252)`, `--sidebar-foreground: oklch(0.97 0.006 248)`, `--sidebar-accent-foreground: oklch(0.95 0.008 248)`, `--sidebar-border: oklch(1 0.012 248 / 12%)`, `--sidebar-ring: oklch(0.66 0.09 248)`.

- [ ] **Step 2: Simplify `applyPrimaryColor` in `Frontend/src/components/agency-provider.tsx`**

Replace the inline DOM manipulation in `applyPrimaryColor` with a call to `applyAgencyBrandTokens(hex, DEFAULT_AGENCY.primaryColor)`.

- [ ] **Step 3: Verify TypeScript compilation**

Run: `cd Frontend && npx tsc --noEmit`
Expected: Exit code 0 with no errors.

- [ ] **Step 4: Commit**

```bash
git add Frontend/src/app/globals.css Frontend/src/components/agency-provider.tsx
git commit -m "feat(theme): add Classic Navy OKLCH palette CSS and wire AgencyProvider"
```

---

### Task 3: Agency Identity Form Preset Picker & Live Preview

**Files:**
- Modify: `Frontend/src/modules/settings/agency-identity-form.tsx`

**Interfaces:**
- Consumes: `AGENCY_COLOR_PRESETS`, `applyAgencyBrandTokens` from `@/lib/brand-color`; `DEFAULT_AGENCY` from `@/lib/default-agency`.

- [ ] **Step 1: Add preset swatch selector UI in `Frontend/src/modules/settings/agency-identity-form.tsx`**

In the "اطلاعات برند" card, expand the color section to `sm:col-span-2` and render:
- A 2-column grid of preset cards (`AGENCY_COLOR_PRESETS`) above the existing hex `<input type="color">` + `<Input>` row.
- Each preset button (`type="button"`, `aria-pressed={isSelected}`, `disabled={!canUpdate}`) displays:
  - Color swatch preview (primary + secondary + surface dots)
  - Persian name (`preset.name`) and short description (`preset.description`)
  - Monospace hex code (`preset.primaryHex`) and active `CheckIcon` badge when `form.primaryColor.trim().toLowerCase() === preset.primaryHex.toLowerCase()`
- Clicking a preset calls `setField("primaryColor", preset.primaryHex)`.

- [ ] **Step 2: Add live preview with safe unmount cleanup in `Frontend/src/modules/settings/agency-identity-form.tsx`**

- Add a `useEffect` that watches `form.primaryColor`: when `HEX_RE.test(form.primaryColor.trim())` is true, call `applyAgencyBrandTokens(form.primaryColor.trim(), DEFAULT_AGENCY.primaryColor)`.
- Keep a ref to `agency.primaryColor` and add an unmount cleanup `useEffect` (`return () => { applyAgencyBrandTokens(savedPrimaryColorRef.current, DEFAULT_AGENCY.primaryColor); }`) so leaving the settings page without saving restores the persisted agency palette.

- [ ] **Step 3: Run full Frontend verification**

Run:
```bash
cd Frontend && node --experimental-strip-types --test src/lib/brand-color.test.ts && npx tsc --noEmit && npm run lint
```
Expected: All tests PASS, `tsc --noEmit` exits 0, `npm run lint` reports no errors on modified files.

- [ ] **Step 4: Commit**

```bash
git add Frontend/src/modules/settings/agency-identity-form.tsx
git commit -m "feat(settings): add agency color palette presets with live preview"
```
