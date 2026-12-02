# Listings Sticky Filter Sidebar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On `/listings`, when filters are open, show a sticky right sidebar on desktop and a right-side Sheet on mobile instead of the collapsible panel above the grid.

**Architecture:** Keep toggle + filter/URL logic in `listings-page-client.tsx`. Mount `LandingSearchForm` either in a sticky `lg` column or inside a controlled `Sheet` (`side="right"`). Add a `variant="sidebar"` layout on the form for a single-column field grid; homepage keeps the default variant.

**Tech Stack:** Next.js App Router (client component), Tailwind, Framer Motion (cards only), `@/components/ui/sheet` (Base UI Dialog), existing `LandingSearchForm`.

**Spec:** `docs/superpowers/specs/2026-12-02-listings-sticky-filter-sidebar-design.md`

## Global Constraints

- Do not change filter query-param schema or `landing-property-filter` behavior.
- Do not redesign homepage smart-search; only optional `variant` on `LandingSearchForm`.
- Desktop sidebar: right (RTL start), sticky `top-28`, `max-h-[calc(100vh-8rem)] overflow-y-auto`, width `w-80 max-w-sm`.
- Mobile: Sheet from right; Apply / clear / dismiss close filters (`showFilters = false`).
- Keep toggle button; filters are not always-visible.
- No new React test runner — Frontend unit tests are `node:test` for pure modules; verify UI with typecheck + manual checklist from the spec.
- Commit only when the user explicitly asks (user git rule overrides “frequent commits” in this skill).

---

## File map

| File | Responsibility |
| --- | --- |
| `Frontend/src/components/landing/landing-search-form.tsx` | Optional `variant`; sidebar field grid + tighter padding |
| `Frontend/src/app/listings/listings-page-client.tsx` | Dual layout: sticky column vs Sheet; remove expand animation / scrollIntoView |
| Homepage `smart-search.tsx` | No change (default variant) |

---

### Task 1: `LandingSearchForm` sidebar variant

**Files:**
- Modify: `Frontend/src/components/landing/landing-search-form.tsx`
- Verify: homepage still uses default; listings will pass `variant="sidebar"` in Task 2

**Interfaces:**
- Consumes: existing props (`search`, `initial`, `onSubmit`, `layoutId`, `className`, `includeAllTab`)
- Produces: `variant?: "default" | "sidebar"` (default `"default"`)

- [x] **Step 1: Add `variant` prop to the component signature**

Update the props destructuring and type:

```tsx
export function LandingSearchForm({
  search,
  initial,
  onSubmit,
  layoutId = "search-tab-pill",
  className,
  includeAllTab = false,
  variant = "default",
}: {
  search: LandingSmartSearch;
  initial?: LandingSearchParams;
  onSubmit: (params: LandingSearchParams) => void;
  layoutId?: string;
  className?: string;
  includeAllTab?: boolean;
  variant?: "default" | "sidebar";
}) {
```

- [x] **Step 2: Apply sidebar layout classes to the field grid and padding**

Replace the fields grid `className` and tighten facilities / footer padding when `variant === "sidebar"`:

```tsx
const isSidebar = variant === "sidebar";

{/* fields grid */}
<div
  className={cn(
    "grid gap-4",
    isSidebar ? "grid-cols-1 gap-3 p-4" : "grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3",
  )}
>
```

```tsx
{/* facilities row */}
<div className={cn("flex flex-wrap items-center gap-2 pb-2", isSidebar ? "px-4" : "px-5")}>
```

```tsx
{/* footer */}
<div
  className={cn(
    "flex flex-col items-center justify-between gap-3 border-t border-border/60 bg-muted/20 py-4 sm:flex-row",
    isSidebar ? "px-4" : "px-5",
  )}
>
```

Optionally hide the «فیلتر پیشرفته» badge in sidebar (narrow column):

```tsx
{!isSidebar ? (
  <span className="ms-auto hidden items-center gap-1.5 rounded-lg bg-card px-3 py-1.5 text-xs text-muted-foreground sm:inline-flex">
    <SlidersHorizontal className="size-3.5" /> فیلتر پیشرفته
  </span>
) : null}
```

Do **not** change `handleSubmit`, tab logic, or facility toggles.

- [x] **Step 3: Typecheck the Frontend**

Run from `Frontend/`:

```bash
npx tsc --noEmit
```

Expected: no new errors in `landing-search-form.tsx`.

- [x] **Step 4: Sanity-check homepage call site**

Confirm `Frontend/src/components/landing/sections/smart-search.tsx` still calls `<LandingSearchForm …>` without `variant` (defaults to `"default"`). No edit required unless a type error appears.

- [ ] **Step 5: Commit (only if user asked)**

```bash
git add Frontend/src/components/landing/landing-search-form.tsx
git commit -m "$(cat <<'EOF'
feat(listings): add sidebar variant to landing search form

EOF
)"
```

---

### Task 2: Dual layout in `listings-page-client` (sticky + Sheet)

**Files:**
- Modify: `Frontend/src/app/listings/listings-page-client.tsx`

**Interfaces:**
- Consumes: `LandingSearchForm` with `variant="sidebar"`; `Sheet`, `SheetContent`, `SheetHeader`, `SheetTitle`, `SheetDescription` from `@/components/ui/sheet`
- Produces: same page behavior with new mount points for the form

- [x] **Step 1: Update imports**

Remove `AnimatePresence` (keep `motion` for property cards). Add Sheet imports. Drop unused `filterPanelRef` later.

```tsx
import { motion } from "framer-motion";
import { ArrowRight, Building2, Search, SlidersHorizontal, X } from "lucide-react";
// …
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
```

- [x] **Step 2: Simplify open/close helpers**

Remove `filterPanelRef` and `scrollIntoView`. Keep `showFilters` state.

```tsx
const [showFilters, setShowFilters] = React.useState(false);

function applyFilters(next: LandingSearchParams) {
  navigateWithParams(next);
  setShowFilters(false);
}

function clearFilters() {
  navigateWithParams({});
  setShowFilters(false);
}

function openFilters() {
  setShowFilters(true);
}
```

Toggle button stays:

```tsx
onClick={() => (showFilters ? setShowFilters(false) : openFilters())}
```

- [x] **Step 3: Extract a shared form element (inside `ListingsResults`)**

Avoid duplicating props:

```tsx
const filterForm = (
  <LandingSearchForm
    search={content.smartSearch}
    initial={params}
    includeAllTab
    variant="sidebar"
    layoutId="listings-search-tab-pill"
    onSubmit={applyFilters}
  />
);
```

- [x] **Step 4: Replace the collapsible panel with desktop sticky column + mobile Sheet**

Delete the block that wraps `LandingSearchForm` in `AnimatePresence` / `motion.div` / `filterPanelRef`.

After the header `Reveal` (and before chips), structure the main body as:

```tsx
<div
  className={cn(
    "mt-8",
    showFilters && "lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-8",
  )}
>
  {/* Results column — order so in RTL visual right is the sidebar */}
  <div className={cn(showFilters && "lg:order-2")}>
    {/* chips + skeleton / empty / grid — move existing blocks here */}
  </div>

  {/* Desktop sticky sidebar */}
  {showFilters ? (
    <aside
      className={cn(
        "sticky top-28 hidden max-h-[calc(100vh-8rem)] w-full max-w-sm overflow-y-auto lg:order-1 lg:block",
      )}
    >
      {filterForm}
    </aside>
  ) : null}
</div>

{/* Mobile sheet — only meaningful below lg; keep mounted for controlled open state */}
<Sheet open={showFilters} onOpenChange={setShowFilters}>
  <SheetContent
    side="right"
    className="flex w-[88vw] max-w-sm flex-col gap-0 overflow-y-auto p-0 lg:hidden"
  >
    <SheetHeader className="border-b border-border/60 p-4 pe-12">
      <SheetTitle>فیلتر املاک</SheetTitle>
      <SheetDescription>شهر، محله، نوع ملک و بودجه را تنظیم کنید.</SheetDescription>
    </SheetHeader>
    <div className="p-3">{filterForm}</div>
  </SheetContent>
</Sheet>
```

**Important details:**

1. **Do not mount two live forms at once with the same uncontrolled-ish state.** `LandingSearchForm` holds local state. Prefer **one** form instance:
   - Option A (recommended): render `{filterForm}` only in the sticky aside when `showFilters &&` desktop — but Sheet needs content on mobile.
   - Option B (required for correctness): use a single mount via CSS visibility, **or** accept remount on breakpoint and rely on `initial={params}` sync (already implemented in the form).

**Use Option B (simpler, matches existing sync):** render form in sticky aside for `lg+` and separately inside Sheet for `<lg`. Both receive `initial={params}`. On Apply, both close. Remount when switching breakpoints re-syncs from `params`.

Concrete structure:

```tsx
{/* Desktop sidebar form */}
{showFilters ? (
  <aside className="sticky top-28 hidden max-h-[calc(100vh-8rem)] w-full max-w-sm overflow-y-auto lg:order-1 lg:block">
    <LandingSearchForm
      search={content.smartSearch}
      initial={params}
      includeAllTab
      variant="sidebar"
      layoutId="listings-search-tab-pill"
      onSubmit={applyFilters}
    />
  </aside>
) : null}

{/* Mobile sheet form */}
<Sheet open={showFilters} onOpenChange={setShowFilters}>
  <SheetContent
    side="right"
    className="flex w-[88vw] max-w-sm flex-col gap-0 overflow-y-auto p-0 lg:hidden"
  >
    <SheetHeader className="border-b border-border/60 p-4 pe-12">
      <SheetTitle>فیلتر املاک</SheetTitle>
      <SheetDescription>شهر، محله، نوع ملک و بودجه را تنظیم کنید.</SheetDescription>
    </SheetHeader>
    <div className="p-3">
      <LandingSearchForm
        search={content.smartSearch}
        initial={params}
        includeAllTab
        variant="sidebar"
        layoutId="listings-search-tab-pill-mobile"
        onSubmit={applyFilters}
      />
    </div>
  </SheetContent>
</Sheet>
```

Use distinct `layoutId` values so Framer Motion tab pills do not fight across two trees if both briefly exist during resize.

2. **Grid columns when filters open:** inside the results column, change the results grid / skeleton from always `lg:grid-cols-3` to:

```tsx
className={cn(
  "mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2",
  showFilters ? "lg:grid-cols-2" : "lg:grid-cols-3",
)}
```

Apply the same `cn(...)` to both skeleton and results grids.

3. **RTL column order:** with `dir=rtl` on the document, `lg:grid-cols-[minmax(0,1fr)_20rem]` places the second track on the visual left. Put the **sidebar as the first grid child** (or use `order`) so it lands on the **visual right**. Prefer:

```tsx
<div
  className={cn(
    "mt-8",
    showFilters && "lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-8",
  )}
>
  {showFilters ? (
    <aside className="sticky top-28 hidden max-h-[calc(100vh-8rem)] overflow-y-auto lg:block">
      {/* desktop form */}
    </aside>
  ) : null}
  <div>{/* chips + results */}</div>
</div>
```

In RTL, first column is on the right → sidebar on the right. Confirm in browser; if inverted, swap template to `minmax(0,1fr)_20rem` or use logical `ms`/`order`.

4. Keep chips **inside** the results column (above the grid), not in the sidebar.

5. Empty-state «تغییر فیلترها» continues to call `openFilters()`.

- [x] **Step 5: Typecheck**

```bash
cd Frontend && npx tsc --noEmit
```

Expected: clean for touched files; no unused imports (`AnimatePresence`, `filterPanelRef`).

- [x] **Step 6: Manual test (spec checklist)**

1. Desktop `lg+`: toggle opens sticky right sidebar; scroll results → sidebar stays; Apply updates URL + grid and closes; clear-all / chips work with sidebar open.
2. Mobile `<lg`: Sheet from right; Apply / backdrop / X close it; results update.
3. Resize across `lg` with filters open: desktop aside ↔ Sheet; filters from URL/`params` still apply.
4. Homepage smart-search: still multi-column default; submit still navigates as before.

- [ ] **Step 7: Commit (only if user asked)**

```bash
git add Frontend/src/app/listings/listings-page-client.tsx Frontend/src/components/landing/landing-search-form.tsx
git commit -m "$(cat <<'EOF'
feat(listings): sticky filter sidebar and mobile sheet

EOF
)"
```

---

## Spec coverage (self-review)

| Spec requirement | Task |
| --- | --- |
| Toggle kept | Task 2 |
| Desktop sticky right sidebar | Task 2 |
| Mobile Sheet from right | Task 2 |
| `top-28` / `max-h-[calc(100vh-8rem)]` | Task 2 |
| Results `lg:grid-cols-2` when open | Task 2 |
| Remove expand animation + scrollIntoView | Task 2 |
| `variant="sidebar"` single-column form | Task 1 |
| URL / filter logic unchanged | Tasks 1–2 (no filter lib edits) |
| Homepage unchanged | Task 1 default variant |
| Manual test plan | Task 2 Step 6 |
