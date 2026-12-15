# PWA Installability Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the AMLAK CRM panel reliably installable as a PWA on desktop and mobile with host-aware manifest metadata, accurate online-only copy, and a persistent manual install trigger inside the panel shell.

**Architecture:** Extract pure host-aware manifest and install-state decision helpers into `Frontend/src/lib/` so they are unit-tested with Node's native test runner, wire `Frontend/src/app/manifest.ts` to read request headers just like `robots.ts`, unify standalone/install trigger state in `use-pwa-install.ts` (via shared window events so `UserMenu` in `top-nav.tsx` and `InstallPrompt` stay synchronized without duplicate listeners), and update `install-prompt.tsx` copy.

**Tech Stack:** Next.js 16 App Router (`MetadataRoute.Manifest`, `next/headers`), React 19, TypeScript 5, Tailwind CSS 4, `lucide-react`, `node:test` (`--experimental-strip-types`).

**Spec:** `docs/superpowers/specs/2026-12-10-pwa-installability-design.md`

## Global Constraints

- Scope is installability only: do NOT add offline CRUD, IndexedDB data caching, or native `.exe`/`.apk` wrappers.
- Preserve Web Push (`push` and `notificationclick` handlers) and Next.js `_rsc`/`/api/` `NetworkOnly` rules in `Frontend/public/sw.js` intact.
- Remove any promise of offline CRM functionality ("کارکرد آفلاین") from install UI copy.
- Keep `amlakepaliz.ir` / `www.amlakepaliz.ir` (when `NEXT_PUBLIC_CRM_URL` is configured) free of cross-origin 301 redirects from `manifest.webmanifest`'s `start_url`.
- Keep all UI strings in RTL Persian matching the existing codebase style.

## Review Focus

- **Public host vs CRM host `start_url` mismatch:** Requesting `/manifest.webmanifest` on `amlakepaliz.ir` when `NEXT_PUBLIC_CRM_URL` is set must return `start_url: "/"` (not `"/dashboard"` which 301-redirects cross-origin in `proxy.ts`), while `crm.amlakepaliz.ir` and local single-host dev (`NEXT_PUBLIC_CRM_URL` empty) must return `start_url: "/dashboard"`.
- **Stale `installed: true` after PWA uninstall:** If a user uninstalls the PWA and returns in Chrome, `beforeinstallprompt` fires again; `use-pwa-install.ts` must clear `installed` when `beforeinstallprompt` fires so the banner and install flow work again.
- **Persistent install access after dismissal or on Day 1:** Dismissing the floating banner (`dismissed: true`) or being below `INSTALL_PROMPT_VISIT_THRESHOLD` (3) hides only the auto-banner, never the manual "نصب اپلیکیشن" button in `UserMenu` while `!isStandalone`.
- **Running in installed standalone window:** When `isStandalone === true`, neither the floating banner nor the "نصب اپلیکیشن" menu item may render.
- **Browsers without `beforeinstallprompt` (iOS Safari, Firefox, Safari macOS):** Clicking the manual "نصب اپلیکیشن" menu item in `top-nav.tsx` must open `InstallPrompt`'s iOS guide modal (on iOS) or Desktop/Manual guide modal (on non-iOS) instead of failing silently.

---

### Task 1: Host-Aware PWA Manifest Helper & `manifest.ts`

**Files:**
- Create: `Frontend/src/lib/pwa-manifest.ts`
- Test: `Frontend/src/lib/pwa-manifest.test.ts`
- Modify: `Frontend/src/app/manifest.ts:1-43`

**Interfaces:**
- Produces in `Frontend/src/lib/pwa-manifest.ts`:
  - `export function extractHostname(hostHeader: string | null | undefined): string`
  - `export function buildPwaManifest(options: { hostname: string; hasSeparateCrmOrigin: boolean }): MetadataRoute.Manifest`

- [ ] **Step 1: Write the failing test in `Frontend/src/lib/pwa-manifest.test.ts`**

```ts
import test from "node:test";
import assert from "node:assert/strict";

import { buildPwaManifest, extractHostname } from "./pwa-manifest.ts";

test("extractHostname strips port and normalizes case", () => {
  assert.equal(extractHostname("CRM.AmlakEPaliz.ir:443"), "crm.amlakepaliz.ir");
  assert.equal(extractHostname("localhost:3000"), "localhost");
  assert.equal(extractHostname(""), "");
});

test("returns CRM manifest on crm host with dashboard start_url and shortcuts", () => {
  const m = buildPwaManifest({
    hostname: "crm.amlakepaliz.ir",
    hasSeparateCrmOrigin: true,
  });
  assert.equal(m.start_url, "/dashboard");
  assert.equal(m.id, "/dashboard");
  assert.equal(m.orientation, "any");
  assert.equal(m.display, "standalone");
  assert.ok(Array.isArray(m.shortcuts) && m.shortcuts.length >= 3);
  assert.equal(m.shortcuts[0]?.url, "/properties/new");
});

test("returns CRM manifest on localhost when single-host dev", () => {
  const m = buildPwaManifest({
    hostname: "localhost",
    hasSeparateCrmOrigin: false,
  });
  assert.equal(m.start_url, "/dashboard");
  assert.equal(m.id, "/dashboard");
});

test("avoids cross-origin /dashboard start_url on public marketing host when CRM origin is separate", () => {
  const m = buildPwaManifest({
    hostname: "amlakepaliz.ir",
    hasSeparateCrmOrigin: true,
  });
  assert.equal(m.start_url, "/");
  assert.equal(m.id, "/");
  assert.equal(m.orientation, "any");
  assert.ok(Array.isArray(m.shortcuts) && m.shortcuts.some((s) => s.url === "/listings"));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run (from `Frontend/`): `node --experimental-strip-types --test src/lib/pwa-manifest.test.ts`
Expected: FAIL with module not found error for `./pwa-manifest.ts`.

- [ ] **Step 3: Implement `extractHostname` and `buildPwaManifest` in `Frontend/src/lib/pwa-manifest.ts`**

Create `Frontend/src/lib/pwa-manifest.ts`:
- `PUBLIC_HOSTS = new Set(["amlakepaliz.ir", "www.amlakepaliz.ir"])` (matching `Frontend/src/proxy.ts`).
- `extractHostname(hostHeader)` splits on `:` and lowercases/trims.
- `buildPwaManifest({ hostname, hasSeparateCrmOrigin })`:
  - Shared fields: `scope: "/"`, `display: "standalone"`, `orientation: "any"`, `theme_color: "#480010"`, `background_color: "#1C1214"`, `lang: "fa"`, `dir: "rtl"`, and the 4 existing icon entries from `Frontend/src/app/manifest.ts` (`/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/icon-maskable-192.png`, `/icons/icon-maskable-512.png`).
  - Public host branch (`hasSeparateCrmOrigin && PUBLIC_HOSTS.has(hostname)`): `name: "املاک پالیز | خرید، فروش و اجاره املاک"`, `short_name: "املاک پالیز"`, `description: "جستجو و معرفی فایل‌های تأییدشده املاک پالیز"`, `id: "/"`, `start_url: "/"`, `shortcuts` pointing to `/listings` ("فایل‌های ملک") and `/about` ("درباره پالیز").
  - CRM / single-host branch: `name: "املاک پالیز | پنل مدیریت و مشاورین"`, `short_name: "پالیز"`, `description: "سامانه هوشمند مدیریت املاک و معاملات پالیز"`, `id: "/dashboard"`, `start_url: "/dashboard"`, `shortcuts` pointing to `/properties/new` ("ثبت ملک جدید"), `/leads` ("سرنخ‌ها"), and `/customers` ("مشتریان").

- [ ] **Step 4: Wire `Frontend/src/app/manifest.ts` to `buildPwaManifest`**

Make `manifest()` `async function manifest(): Promise<MetadataRoute.Manifest>`, read `x-forwarded-host ?? host` via `await headers()` from `next/headers`, check `Boolean(process.env.NEXT_PUBLIC_CRM_URL?.trim())`, and return `buildPwaManifest({ hostname, hasSeparateCrmOrigin })`.

- [ ] **Step 5: Run unit test to verify it passes**

Run (from `Frontend/`): `node --experimental-strip-types --test src/lib/pwa-manifest.test.ts`
Expected: PASS (4 tests passed).

- [ ] **Step 6: Commit**

```bash
git add Frontend/src/lib/pwa-manifest.ts Frontend/src/lib/pwa-manifest.test.ts Frontend/src/app/manifest.ts
git commit -m "feat(pwa): make web manifest host-aware with desktop orientation and CRM shortcuts"
```

---

### Task 2: PWA Install State, Uninstall Recovery, and Shared Manual Trigger

**Files:**
- Create: `Frontend/src/lib/pwa-install-state.ts`
- Test: `Frontend/src/lib/pwa-install-state.test.ts`
- Modify: `Frontend/src/hooks/use-pwa-install.ts:1-219`

**Interfaces:**
- Consumes in `Frontend/src/hooks/use-pwa-install.ts`:
  - `canTriggerManualInstall`, `shouldShowAutoInstallBanner` from `Frontend/src/lib/pwa-install-state.ts`
- Produces in `Frontend/src/lib/pwa-install-state.ts`:
  - `export interface PwaInstallDecisionInput { isUserEligible: boolean; isStandalone: boolean; isDismissed: boolean; isMarkedInstalled: boolean; hasNativePrompt: boolean; isForcedByUrl: boolean; visitCount: number; threshold: number; }`
  - `export function shouldShowAutoInstallBanner(input: PwaInstallDecisionInput): boolean`
  - `export function canTriggerManualInstall(isStandalone: boolean): boolean`
- Produces in `Frontend/src/hooks/use-pwa-install.ts`:
  - `usePwaInstall(options?: { trackBanner?: boolean })` returning `{ canShow, isStandalone, isIOS, showIosGuide, setShowIosGuide, showDesktopGuide, setShowDesktopGuide, install, dismiss, hasNativePrompt: boolean }`
  - Custom window event `"pwa-open-guide"` carrying `{ detail: "ios" | "desktop" }` so any consumer (`TopNav` `UserMenu`) triggers the guide modal owned by `InstallPrompt` (`trackBanner: true`) without duplicate visit-counting or duplicate modals.

- [ ] **Step 1: Write the failing test in `Frontend/src/lib/pwa-install-state.test.ts`**

```ts
import test from "node:test";
import assert from "node:assert/strict";

import {
  canTriggerManualInstall,
  shouldShowAutoInstallBanner,
} from "./pwa-install-state.ts";

test("hides auto-banner and manual trigger when already standalone", () => {
  assert.equal(canTriggerManualInstall(true), false);
  assert.equal(
    shouldShowAutoInstallBanner({
      isUserEligible: true,
      isStandalone: true,
      isDismissed: false,
      isMarkedInstalled: false,
      hasNativePrompt: true,
      isForcedByUrl: true,
      visitCount: 5,
      threshold: 3,
    }),
    false,
  );
});

test("allows manual install whenever not standalone", () => {
  assert.equal(canTriggerManualInstall(false), true);
});

test("re-enables auto-banner when browser fires beforeinstallprompt despite stale installed flag", () => {
  assert.equal(
    shouldShowAutoInstallBanner({
      isUserEligible: true,
      isStandalone: false,
      isDismissed: false,
      isMarkedInstalled: true,
      hasNativePrompt: true,
      isForcedByUrl: false,
      visitCount: 3,
      threshold: 3,
    }),
    true,
  );
});

test("suppresses auto-banner when dismissed unless forced by URL", () => {
  assert.equal(
    shouldShowAutoInstallBanner({
      isUserEligible: true,
      isStandalone: false,
      isDismissed: true,
      isMarkedInstalled: false,
      hasNativePrompt: true,
      isForcedByUrl: false,
      visitCount: 4,
      threshold: 3,
    }),
    false,
  );
  assert.equal(
    shouldShowAutoInstallBanner({
      isUserEligible: true,
      isStandalone: false,
      isDismissed: true,
      isMarkedInstalled: false,
      hasNativePrompt: false,
      isForcedByUrl: true,
      visitCount: 1,
      threshold: 1,
    }),
    true,
  );
});
```

- [ ] **Step 2: Run test to verify it fails**

Run (from `Frontend/`): `node --experimental-strip-types --test src/lib/pwa-install-state.test.ts`
Expected: FAIL with module not found error for `./pwa-install-state.ts`.

- [ ] **Step 3: Implement `Frontend/src/lib/pwa-install-state.ts`**

Implement `canTriggerManualInstall(isStandalone: boolean): boolean` returning `!isStandalone`, and `shouldShowAutoInstallBanner(input: PwaInstallDecisionInput): boolean`:
- Return `false` if `!input.isUserEligible || input.isStandalone`.
- Effective installed state: `input.isMarkedInstalled && !input.hasNativePrompt && !input.isForcedByUrl` (so a fresh `beforeinstallprompt` overrides stale `installed: true`).
- Effective dismissed state: `!input.isForcedByUrl && input.isDismissed`.
- Return `!effectiveInstalled && !effectiveDismissed && input.visitCount >= input.threshold`.

- [ ] **Step 4: Update `Frontend/src/hooks/use-pwa-install.ts` to use `pwa-install-state.ts` and coordinate manual triggers**

Update `use-pwa-install.ts`:
- Accept optional `{ trackBanner = true }` parameter; only consumers with `trackBanner: true` (i.e. `InstallPrompt`) increment `visitCount`, evaluate `canShow`, and listen for `"pwa-open-guide"` to open modals, avoiding duplicate visit increments or duplicate modals when `TopNav` calls `usePwaInstall({ trackBanner: false })`.
- In `handleBeforeInstall`: clear `data.installed = false` in `localStorage` when `beforeinstallprompt` fires, store prompt on `window.__PWA_DEFERRED_PROMPT__`, and dispatch `"pwa-prompt-available"`.
- Evaluate `shouldShowAutoInstallBanner(...)` inside the effect (also re-evaluate when `deferredPrompt` changes so a late `beforeinstallprompt` unblocks a stale `installed` flag).
- In `install()`:
  - If `deferredPrompt` exists: call `prompt()`, await `userChoice`, update `localStorage` on `"accepted"`, clear prompt and dispatch `"pwa-prompt-available"`.
  - Else dispatch `window.dispatchEvent(new CustomEvent("pwa-open-guide", { detail: isIOS ? "ios" : "desktop" }))` so `InstallPrompt` opens the modal cleanly regardless of where `install()` was called.
- Return `isStandalone` alongside existing fields.

- [ ] **Step 5: Run unit test to verify it passes**

Run (from `Frontend/`): `node --experimental-strip-types --test src/lib/pwa-install-state.test.ts`
Expected: PASS (4 tests passed).

- [ ] **Step 6: Commit**

```bash
git add Frontend/src/lib/pwa-install-state.ts Frontend/src/lib/pwa-install-state.test.ts Frontend/src/hooks/use-pwa-install.ts
git commit -m "feat(pwa): separate manual install availability from banner dismissal and handle reinstall"
```

---

### Task 3: Update Install Banner Copy & Add Persistent Install Action in TopNav

**Files:**
- Modify: `Frontend/src/components/pwa/install-prompt.tsx:32-76`
- Modify: `Frontend/src/components/layout/top-nav.tsx:7-48,260-361`

**Interfaces:**
- Consumes from Task 2 (`Frontend/src/hooks/use-pwa-install.ts`):
  - `usePwaInstall({ trackBanner: true })` in `InstallPrompt`
  - `usePwaInstall({ trackBanner: false })` in `TopNav` (`isStandalone`, `install`)

- [ ] **Step 1: Update `Frontend/src/components/pwa/install-prompt.tsx` copy and modal gating**

1. Keep rendering the iOS/Desktop guide modals even when `canShow === false`! Currently lines 32-34 do `if (!mounted || !canShow) return null;`, which would block the guide modals when triggered from `TopNav` after the user dismissed the banner or on Day 1. Change that guard to `if (!mounted) return null;` and conditionally render the floating `<aside>` only when `canShow` is true, while keeping `{showIosGuide ? ... : null}` and `{showDesktopGuide ? ... : null}` rendered whenever their modal state is true!
2. Update line 72-75 description copy to:
   `"برای دسترسی سریع از دسکتاپ یا صفحه اصلی گوشی و استفاده در پنجره مستقل، اپلیکیشن را نصب کنید."` (removing "و کارکرد آفلاین").

- [ ] **Step 2: Add persistent "نصب اپلیکیشن" menu item in `Frontend/src/components/layout/top-nav.tsx`**

In `Frontend/src/components/layout/top-nav.tsx`:
1. Import `DownloadIcon` from `lucide-react` and `usePwaInstall` from `@/hooks/use-pwa-install`.
2. Reuse `isStandalone` and `install` from `usePwaInstall({ trackBanner: false })` inside `UserMenu` and `TopNav` (replacing the duplicate `subscribeToStandalone` / `getStandaloneSnapshot` / `useIsStandalone` block in `top-nav.tsx`).
3. Inside `UserMenu` (right above `"تغییرات جدید و بروزرسانی‌ها"` around line 264): when `!isStandalone`, render a `DropdownMenuItem` with `onClick={() => void install()}` showing `<DownloadIcon className="size-4 text-primary" />` and `"نصب اپلیکیشن"` (with subtle `"وب‌اپ"` label).

- [ ] **Step 3: Run lint, unit tests, and production build**

Run (from `Frontend/`):
- `node --experimental-strip-types --test src/lib/pwa-manifest.test.ts src/lib/pwa-install-state.test.ts src/lib/public-href.test.ts`
- `npm run lint`
- `npm run build`
Expected: All unit tests pass, `eslint` exits 0 with no new errors, and `next build` succeeds cleanly.

- [ ] **Step 4: Commit**

```bash
git add Frontend/src/components/pwa/install-prompt.tsx Frontend/src/components/layout/top-nav.tsx
git commit -m "feat(pwa): add persistent install action in user menu and update install prompt copy"
```
