# Public listings sticky filter sidebar — design

Approved approach **1**: dual layout + mobile Sheet (reuse `LandingSearchForm`).

## Goal

On `/listings`, when filters are open, show them as a sticky right sidebar on desktop and a right-side Sheet on mobile — not a collapsible panel above the grid.

## Decisions

| Topic | Choice |
| --- | --- |
| Open/close | Keep toggle button («تغییر فیلترها» / «بستن فیلترها») |
| Desktop (`lg+`) | Sticky sidebar on the **right** (RTL start) beside results |
| Mobile (`< lg`) | `Sheet` from the **right** (`@/components/ui/sheet`) |
| Filter logic / URL | Unchanged (`LandingSearchForm`, chips, `landing-property-filter`) |
| Landing homepage search | Unchanged (default form layout) |

## Layout

### Desktop (`lg` and up)

- Filters closed: full-width results grid (`lg:grid-cols-3`), same as today.
- Filters open: two columns — right sticky filter column (`w-80` / `max-w-sm`), left results.
- Sticky: `top-28` (clears fixed `SiteNav`); `max-h-[calc(100vh-8rem)] overflow-y-auto`.
- With sidebar open, results grid uses `lg:grid-cols-2`.
- Remove the current `AnimatePresence` height expand above the grid and `scrollIntoView` on open.

### Mobile / tablet (`< lg`)

- Toggle opens/closes a controlled `Sheet` (`side="right"`).
- Sheet body hosts the same search form.
- Closing paths: Sheet dismiss (backdrop / close), Apply, clear-all — all set `showFilters` false.

### Shared chrome

- Page header, filter chips, empty state, and property cards stay in the results column / main flow.
- Empty-state «تغییر فیلترها» uses the same open path (sidebar or Sheet by breakpoint).

## Components

### `listings-page-client.tsx`

- Own layout switch: `lg` sticky column vs Sheet.
- Keep existing `showFilters`, `params`, navigate/apply/clear/chip helpers; only change where the form mounts and drop panel scroll-into-view.

### `LandingSearchForm`

- Optional `variant?: "default" | "sidebar"` (default `"default"`).
- `sidebar`: single-column fields (`grid-cols-1`), slightly tighter padding for narrow column.
- Submit / tab / facilities / URL sync behavior unchanged.
- Homepage continues to use default variant.

## Data flow

No change: local `params` ↔ `router.replace` query ↔ `filterLandingProperties` / `summarizeLandingFilters`.

## Out of scope

- Filter API or query-param schema changes
- Homepage smart-search redesign
- Always-visible sidebar (no toggle)
- Bottom drawer / left-side panel
- SEO / metadata changes

## Manual test plan

1. Desktop: open/close sidebar; sticky while scrolling results; Apply updates URL + grid; clear-all and chip removal work with panel open.
2. Mobile: Sheet slides from right; Apply / dismiss / clear close it; results update.
3. Resize across `lg` with filters open: desktop column ↔ Sheet without losing filter state.
4. Regression: homepage smart-search form still looks and submits correctly.
