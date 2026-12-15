# Christmas Panel Theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a lightweight, toggleable Christmas/winter seasonal layer (subtle snowfall, header micro-light garland, logo holiday accent, and pine/gold CSS accents) to the AMLAK CRM dashboard shell without disturbing the Burgundy Premium brand or daily workflow readability.

**Architecture:** Persist a `christmasTheme` boolean in `useUIStore` (`amlak-ui`), exposed via a one-click `ChristmasThemeToggle` next to `ThemeSwitcher` in `TopNav`. When active and mounted, `AppShell` sets `data-festive="christmas"` to activate scoped CSS tokens in `globals.css` (supporting both light and dark modes) and renders non-interactive `ChristmasSnow`, `ChristmasHeaderGarland`, and `ChristmasLogoAccent` components that respect `prefers-reduced-motion` and tab visibility.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Zustand (`persist`), `lucide-react`, `next-themes`, Node built-in test runner (`node --experimental-strip-types --test`).

**Spec:** [2026-12-15-christmas-panel-theme-design.md](../../specs/2026-12-15-christmas-panel-theme-design.md)

## Global Constraints

- Scope is strictly the authenticated `(dashboard)` `AppShell`; do not modify public pages (`/`, `/listings`, `/tv`), `(print)` layouts, or the Go backend / MongoDB.
- Preserve existing Burgundy Premium brand tokens (`--brand-primary`, `--brand-secondary`) and semantic status colors (`--success`, `--warning`, `--destructive`, `--info`) in `Frontend/src/app/globals.css`.
- All decorative overlays (`ChristmasSnow`, `ChristmasHeaderGarland`, `ChristmasLogoAccent`) must be `pointer-events-none` and `aria-hidden="true"`.
- Guard persisted client state reads with `useMounted()` (`Frontend/src/hooks/use-mounted.ts`) to prevent SSR/client hydration mismatches.
- Animation must respect `prefers-reduced-motion: reduce` and pause when `document.hidden` is `true`.

## Review Focus

- **Persisted opt-out vs SSR hydration:** Returning users who disabled `christmasTheme` in `localStorage` must not hit React hydration mismatches on reload; the active festive attribute and toggle state must resolve only after mount.
- **Reduced motion & background tab CPU:** Enabling `prefers-reduced-motion: reduce` or switching away from the tab must prevent `requestAnimationFrame` work in `ChristmasSnow`.
- **Pointer/scroll/dropdown safety in `TopNav` and `AppShell`:** Decorative layers must never intercept clicks, cause horizontal overflow, or clip `TopNav` controls.
- **Collapsed sidebar & mobile viewport bounds:** `ChristmasLogoAccent` must remain aligned on the `36px` logo in both collapsed (`76px`) and expanded (`264px`) sidebar states, and particle density must scale down on narrow mobile viewports.
- **Light & dark mode particle/token contrast:** Snowflakes and festive accents must stay subtle yet visible on both light warm-cream surfaces and dark burgundy-charcoal surfaces without reducing text contrast.

---

### Task 1: Add `christmasTheme` Preference to `useUIStore`

**Files:**
- Modify: `Frontend/src/store/ui-store.ts:27-81`
- Test: `Frontend/src/store/ui-store.test.ts`

**Interfaces:**
- Consumes: existing `useUIStore` (`zustand` + `persist` under `"amlak-ui"`)
- Produces:
  - `UIState.christmasTheme: boolean` (default `true`, included in `partialize`)
  - `UIState.setChristmasTheme: (christmasTheme: boolean) => void`
  - `UIState.toggleChristmasTheme: () => void`
  - `resolveEffectiveFestiveMode(mounted: boolean, christmasTheme: boolean): boolean` (exported pure helper from `Frontend/src/store/ui-store.ts`)

- [ ] **Step 1: Write the failing test**

Create `Frontend/src/store/ui-store.test.ts`:

```ts
import test from "node:test";
import assert from "node:assert/strict";
import { resolveEffectiveFestiveMode, useUIStore } from "./ui-store.ts";

test("useUIStore defaults christmasTheme to true and toggles cleanly", () => {
  useUIStore.setState({ christmasTheme: true });
  assert.equal(useUIStore.getState().christmasTheme, true);

  useUIStore.getState().toggleChristmasTheme();
  assert.equal(useUIStore.getState().christmasTheme, false);

  useUIStore.getState().setChristmasTheme(true);
  assert.equal(useUIStore.getState().christmasTheme, true);
});

test("resolveEffectiveFestiveMode returns false before mount to prevent hydration mismatch", () => {
  assert.equal(resolveEffectiveFestiveMode(false, true), false);
  assert.equal(resolveEffectiveFestiveMode(false, false), false);
  assert.equal(resolveEffectiveFestiveMode(true, false), false);
  assert.equal(resolveEffectiveFestiveMode(true, true), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd Frontend && node --experimental-strip-types --test src/store/ui-store.test.ts`  
Expected: FAIL because `resolveEffectiveFestiveMode` and `christmasTheme` are not defined on `ui-store.ts`.

- [ ] **Step 3: Implement `christmasTheme` state, actions, `partialize`, and `resolveEffectiveFestiveMode` in `Frontend/src/store/ui-store.ts`**

Add `christmasTheme: true`, `setChristmasTheme`, `toggleChristmasTheme`, include `christmasTheme` in `partialize`, and export `resolveEffectiveFestiveMode(mounted: boolean, christmasTheme: boolean): boolean => mounted && christmasTheme`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd Frontend && node --experimental-strip-types --test src/store/ui-store.test.ts`  
Expected: PASS (2/2 tests).

- [ ] **Step 5: Commit**

```bash
git add Frontend/src/store/ui-store.ts Frontend/src/store/ui-store.test.ts
git commit -m "feat(ui): add persisted christmasTheme preference to ui-store"
```

---

### Task 2: Snowfall Physics & Viewport Particle Helper + `ChristmasSnow` Component

**Files:**
- Create: `Frontend/src/components/layout/christmas-snow-utils.ts`
- Create: `Frontend/src/components/layout/christmas-snow.tsx`
- Test: `Frontend/src/components/layout/christmas-snow-utils.test.ts`

**Interfaces:**
- Consumes: `useMounted` (`@/hooks/use-mounted`), `useTheme` (`next-themes`)
- Produces:
  - `Snowflake` type `{ x: number; y: number; radius: number; speedY: number; driftAmp: number; driftFreq: number; phase: number; opacity: number }`
  - `getSnowflakeCount(viewportWidth: number): number`
  - `shouldAnimateSnow(reducedMotion: boolean, isHidden: boolean): boolean`
  - `getSnowflakeFillStyle(isDark: boolean, opacity: number): string`
  - `createSnowflakes(count: number, width: number, height: number, rng?: () => number): Snowflake[]`
  - `stepSnowflakes(flakes: Snowflake[], width: number, height: number, dtSeconds: number, elapsedSeconds: number): void`
  - `ChristmasSnow()` React client component (`Frontend/src/components/layout/christmas-snow.tsx`)

- [ ] **Step 1: Write the failing test**

Create `Frontend/src/components/layout/christmas-snow-utils.test.ts`:

```ts
import test from "node:test";
import assert from "node:assert/strict";
import {
  createSnowflakes,
  getSnowflakeCount,
  getSnowflakeFillStyle,
  shouldAnimateSnow,
  stepSnowflakes,
} from "./christmas-snow-utils.ts";

test("getSnowflakeCount scales down on mobile viewports and caps desktop density", () => {
  assert.equal(getSnowflakeCount(375), 18);
  assert.equal(getSnowflakeCount(767), 18);
  assert.equal(getSnowflakeCount(1280), 34);
  assert.equal(getSnowflakeCount(1920), 42);
});

test("shouldAnimateSnow stops animation on reduced-motion or hidden tab", () => {
  assert.equal(shouldAnimateSnow(false, false), true);
  assert.equal(shouldAnimateSnow(true, false), false);
  assert.equal(shouldAnimateSnow(false, true), false);
  assert.equal(shouldAnimateSnow(true, true), false);
});

test("getSnowflakeFillStyle provides subtle visible contrast in both light and dark modes", () => {
  const light = getSnowflakeFillStyle(false, 0.5);
  const dark = getSnowflakeFillStyle(true, 0.5);
  assert.notEqual(light, dark);
  assert.match(light, /rgba\(/);
  assert.match(dark, /rgba\(/);
});

test("stepSnowflakes advances flakes downward and wraps at bottom edge", () => {
  const flakes = createSnowflakes(5, 800, 600, () => 0.5);
  assert.equal(flakes.length, 5);
  flakes[0]!.y = 605;
  stepSnowflakes(flakes, 800, 600, 0.1, 1.0);
  assert.ok(flakes[0]!.y < 20, "flake past bottom edge should wrap back to top");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd Frontend && node --experimental-strip-types --test src/components/layout/christmas-snow-utils.test.ts`  
Expected: FAIL because `christmas-snow-utils.ts` does not exist.

- [ ] **Step 3: Implement `christmas-snow-utils.ts` and `christmas-snow.tsx`**

- In `Frontend/src/components/layout/christmas-snow-utils.ts`:
  - `getSnowflakeCount(viewportWidth)`: returns `18` when `< 768`, `34` when `< 1440`, `42` when `>= 1440`.
  - `shouldAnimateSnow(reducedMotion, isHidden)`: returns `!reducedMotion && !isHidden`.
  - `getSnowflakeFillStyle(isDark, opacity)`: in dark mode uses soft snow-white `rgba(248, 250, 252, ${opacity})`, in light mode uses cool frost-slate/ice `rgba(148, 163, 184, ${Math.min(0.62, opacity * 1.15)})` so flakes remain softly visible over `#FAF8F8` cards without washing out text.
  - `createSnowflakes` and `stepSnowflakes`: gentle vertical fall (`16`–`38 px/s`), sinusoidal horizontal sway, clean top/side wrapping.
- In `Frontend/src/components/layout/christmas-snow.tsx`:
  - Render `<canvas aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 h-full w-full" />` only when `mounted && shouldAnimateSnow(reducedMotion, isHidden)`.
  - Listen to `window` `resize`, `matchMedia("(prefers-reduced-motion: reduce)")`, and `document` `visibilitychange`. Clamp frame `dt` to `0.05s` so tab-resume never causes particle jumps.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd Frontend && node --experimental-strip-types --test src/components/layout/christmas-snow-utils.test.ts`  
Expected: PASS (4/4 tests).

- [ ] **Step 5: Commit**

```bash
git add Frontend/src/components/layout/christmas-snow-utils.ts Frontend/src/components/layout/christmas-snow-utils.test.ts Frontend/src/components/layout/christmas-snow.tsx
git commit -m "feat(ui): add lightweight canvas Christmas snowfall component"
```

---

### Task 3: Festive CSS Tokens, Garland Twinkle, and `ChristmasDecor` Components

**Files:**
- Modify: `Frontend/src/app/globals.css:180-270,1035-1072`
- Create: `Frontend/src/components/layout/christmas-decor.tsx`
- Test: `Frontend/src/components/layout/christmas-decor.test.ts`

**Interfaces:**
- Consumes: `useUIStore`, `resolveEffectiveFestiveMode` (`@/store/ui-store`), `useMounted` (`@/hooks/use-mounted`), `Button` (`@/components/ui/button`)
- Produces:
  - CSS scope `[data-festive="christmas"]` and `.dark[data-festive="christmas"]` in `Frontend/src/app/globals.css` defining `--festive-pine`, `--festive-gold`, `--festive-frost`, `.festive-shell-panel`, `.festive-nav-active`, and `@keyframes festive-twinkle` (disabled under `@media (prefers-reduced-motion: reduce)`)
  - `GARLAND_BULB_COLORS` constant & `getChristmasToggleA11y(isFestive: boolean)` helper in `Frontend/src/components/layout/christmas-decor.tsx` (or `christmas-decor-utils` if JSX import in Node test needs isolation — keep pure helpers in `christmas-decor.tsx` ONLY if no JSX/path-alias issues, or better: put `getChristmasToggleA11y` and `GARLAND_BULB_SPECS` in `Frontend/src/components/layout/christmas-decor-utils.ts` so `node --experimental-strip-types --test` imports cleanly without JSX loader!)
  - `ChristmasThemeToggle()`, `ChristmasHeaderGarland()`, `ChristmasLogoAccent()` exported from `Frontend/src/components/layout/christmas-decor.tsx`

- [ ] **Step 1: Write the failing test**

Create `Frontend/src/components/layout/christmas-decor.test.ts` importing from `./christmas-decor-utils.ts`:

```ts
import test from "node:test";
import assert from "node:assert/strict";
import {
  GARLAND_BULBS,
  getChristmasToggleA11y,
} from "./christmas-decor-utils.ts";

test("getChristmasToggleA11y returns accurate Persian labels and aria-pressed", () => {
  const on = getChristmasToggleA11y(true);
  assert.equal(on.ariaPressed, true);
  assert.equal(on.label, "خاموش کردن تم کریسمسی");

  const off = getChristmasToggleA11y(false);
  assert.equal(off.ariaPressed, false);
  assert.equal(off.label, "روشن کردن تم کریسمسی");
});

test("GARLAND_BULBS uses balanced pine, warm-gold, and burgundy palette", () => {
  assert.ok(GARLAND_BULBS.length >= 9);
  const tones = new Set(GARLAND_BULBS.map((b) => b.tone));
  assert.deepEqual([...tones].sort(), ["crimson", "gold", "pine"]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd Frontend && node --experimental-strip-types --test src/components/layout/christmas-decor.test.ts`  
Expected: FAIL because `christmas-decor-utils.ts` does not exist.

- [ ] **Step 3: Implement `christmas-decor-utils.ts`, `christmas-decor.tsx`, and festive CSS in `globals.css`**

- Create `Frontend/src/components/layout/christmas-decor-utils.ts` with `GARLAND_BULBS` (evenly spaced `%` positions along `x`, alternating `crimson` / `gold` / `pine` tones with staggered twinkle delays) and `getChristmasToggleA11y(isFestive: boolean)`.
- Create `Frontend/src/components/layout/christmas-decor.tsx`:
  - `ChristmasThemeToggle`: `Button` (`variant="ghost"`, `size="icon-sm"`) with `SnowflakeIcon` (`lucide-react`), guarded with `useMounted()`, showing a subtle pine/gold indicator dot when active, toggling `toggleChristmasTheme()`.
  - `ChristmasHeaderGarland`: `pointer-events-none select-none absolute inset-x-0 top-0 h-4 overflow-hidden rounded-t-[inherit]` (`aria-hidden="true"`) rendering a delicate curved wire SVG + glowing micro-bulbs (`festive-bulb` CSS twinkle).
  - `ChristmasLogoAccent`: `pointer-events-none absolute -top-2 -start-1.5 z-10` (`aria-hidden="true"`) crisp miniature Santa hat / holly SVG sitting cleanly on the `36px` `BrandLogo` corner in both collapsed and expanded sidebar modes.
- Update `Frontend/src/app/globals.css`:
  - Add `[data-festive="christmas"]` and `.dark[data-festive="christmas"]` tokens (`--festive-pine`, `--festive-gold`, `--festive-frost`, `--festive-crimson`), subtle `.festive-shell-panel` border/top-frost glow, `[data-festive="christmas"] .festive-nav-active` subtle warm-gold ring (`box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--festive-gold) 45%, transparent)`), and `@keyframes festive-twinkle` disabled under `prefers-reduced-motion: reduce`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd Frontend && node --experimental-strip-types --test src/components/layout/christmas-decor.test.ts`  
Expected: PASS (2/2 tests).

- [ ] **Step 5: Commit**

```bash
git add Frontend/src/app/globals.css Frontend/src/components/layout/christmas-decor-utils.ts Frontend/src/components/layout/christmas-decor.tsx Frontend/src/components/layout/christmas-decor.test.ts
git commit -m "feat(ui): add festive CSS tokens and Christmas decor components"
```

---

### Task 4: Wire Festive Layer into `AppShell`, `TopNav`, and `Sidebar` & Run Full Verification

**Files:**
- Modify: `Frontend/src/components/layout/app-shell.tsx:75-229`
- Modify: `Frontend/src/components/layout/top-nav.tsx:365-434`
- Modify: `Frontend/src/components/layout/sidebar.tsx:61-85,116-123,642-697`

**Interfaces:**
- Consumes: `useUIStore`, `resolveEffectiveFestiveMode` (Task 1), `ChristmasSnow` (Task 2), `ChristmasThemeToggle`, `ChristmasHeaderGarland`, `ChristmasLogoAccent` (Task 3), `useMounted`
- Produces: Integrated dashboard shell festive mode

- [ ] **Step 1: Wire `AppShell` (`Frontend/src/components/layout/app-shell.tsx`)**

Read `christmasTheme = useUIStore((s) => s.christmasTheme)` and `mounted = useMounted()`, compute `const isFestive = resolveEffectiveFestiveMode(mounted, christmasTheme)`. Set `data-festive={isFestive ? "christmas" : undefined}` on the root `AppShell` wrapper `<div>`, add `"festive-shell-panel"` on `<main>` when `isFestive`, and render `{isFestive ? <ChristmasSnow /> : null}` inside `AppShell`.

- [ ] **Step 2: Wire `TopNav` (`Frontend/src/components/layout/top-nav.tsx`)**

Compute `isFestive` via `resolveEffectiveFestiveMode(useMounted(), useUIStore((s) => s.christmasTheme))`. Add `"relative festive-shell-panel"` to `<header>` when `isFestive` (keeping `<header>` without `overflow-hidden` so nothing inside clips), render `{isFestive ? <ChristmasHeaderGarland /> : null}` inside `<header>`, and place `<ChristmasThemeToggle />` immediately beside `<ThemeSwitcher />`.

- [ ] **Step 3: Wire `Sidebar` (`Frontend/src/components/layout/sidebar.tsx`)**

In `Brand`, wrap `<BrandLogo size={36} />` in `<span className="relative inline-flex shrink-0">` and render `{isFestive ? <ChristmasLogoAccent /> : null}` on the corner so it fits identically in both collapsed (`76px`) and expanded (`264px`) sidebar states. In `NavLinkBody`, add `festive-nav-active` to the `layoutId="sidebar-active"` highlight pill, and add `festive-shell-panel` to `DesktopSidebar`'s `<motion.aside>`.

- [ ] **Step 4: Run unit tests, ESLint, and Next.js production build**

Run:
```bash
cd Frontend && node --experimental-strip-types --test src/store/ui-store.test.ts src/components/layout/christmas-snow-utils.test.ts src/components/layout/christmas-decor.test.ts && npm run lint && npm run build
```
Expected: All unit tests pass, `eslint` exits 0 with no errors, and `next build` succeeds cleanly.

- [ ] **Step 5: Commit**

```bash
git add Frontend/src/components/layout/app-shell.tsx Frontend/src/components/layout/top-nav.tsx Frontend/src/components/layout/sidebar.tsx
git commit -m "feat(ui): wire toggleable Christmas theme into dashboard shell"
```
