# Mobile Panel Responsiveness & Touch Ergonomics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the entire AMLAK CRM dashboard (`(dashboard)` route group) mobile-responsive, thumb-friendly (`40–44px` touch targets), and fast for daily consultant workflows (property creation, customer creation, lead creation, follow-ups) as well as all remaining tables, Kanban, and admin screens, without altering desktop (`md:`/`lg:`+) density or layout.

**Architecture:** Apply mobile-first sizing overrides (`< md` `40–44px`, reverting at `md:`) in shared UI primitives, introduce a permission-aware `MobileBottomNav` + `QuickCreateSheet` + compact `TopNav` for `< lg` shells, refactor the 4 core consultant flows (`PropertyWizard`, `CustomerForm`, `LeadForm`, `FollowUps`), and add responsive mobile card/tab views across `DataTable`, raw tables, Deals Kanban, and remaining dashboard/admin pages. Pure state/visibility rules live in small `.ts` helpers verified by `node --experimental-strip-types --test`, alongside TypeScript, lint, build, and responsive viewport verification.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `@base-ui/react`, Zustand 5, `@tanstack/react-table` 8, Framer Motion, Lucide React, Node built-in test runner (`node:test`).

**Spec:** `docs/superpowers/specs/2026-12-10-mobile-panel-responsiveness-design.md`

## Global Constraints

- Do not modify `Backend/`, API contracts, data schemas, or permission rules (`PermissionModule`, `UserRole`).
- Preserve desktop (`md:` >= 768px and `lg:` >= 1024px) visual density, button/input heights (`h-8`/`h-7`), and layouts (`DesktopSidebar`, `FloatingActionHub`, `DataTable` table mode, 3-column `FollowUpWorkbench`, multi-column `DealKanbanBoard`).
- Preserve RTL (`dir="rtl"`) layout, logical spacing (`ms-*`/`me-*`/`ps-*`/`pe-*`), and PWA standalone behavior (`isStandalone`, `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`).
- Touch targets under `< md` must be at least `40px–44px` (`h-10`/`h-11` for buttons/controls; `h-11` and `text-base md:text-sm` for text inputs/select triggers to prevent iOS Safari focus zoom).
- Do not silently drop permitted actions on mobile; every action available on desktop remains reachable on mobile.

## Review Focus

1. **360px `TopNav` overflow with PWA standalone back button:** On `360px` viewports when `isStandalone && isDeepRoute` is true, Back + Menu + Title + Search + Chat + Notifications + UserMenu must fit with `scrollWidth <= clientWidth` and visible truncated title.
2. **Bottom bar vs modal / drawer / wizard footer collision:** `MobileBottomNav` must auto-hide on `/chat`, `/assistant`, `/properties/new`, `/properties/*/edit`, and whenever `ChatDrawer`, `AssistantDrawer`, `QuickCreateSheet`, or any dialog/drawer is open (`data-base-ui-scroll-locked` or store open state).
3. **Permission-restricted role in `MobileBottomNav` & `QuickCreateSheet`:** Roles lacking `VIEW` on one of the 4 core modules must receive deterministic fallback tabs (`/dashboard` or `/settings`) without duplicate/empty slots, and roles with zero `CREATE` permissions must not render a broken `+` sheet.
4. **RTL & iOS keyboard / safe-area handling:** `LeadForm` and `CustomerForm` inside `ResponsiveDialog` must keep the form body scrollable (`min-h-0 flex-1 overflow-y-auto overscroll-contain`) with a fixed non-overlapping footer (`pb-[max(0.75rem,env(safe-area-inset-bottom))]`), and mobile `DropdownMenuContent` popups must stay within `calc(100vw-1.5rem)`.
5. **Desktop regression isolation:** All size increases on `Button`, `Input`, `SelectTrigger`, `TabsList`, and `DataTablePagination` must reset at `md:` so existing desktop screenshots/layouts remain unchanged.

---

### File Map (Overview)

- **Shared UI & Helpers:**
  - Modify: `Frontend/src/components/ui/button.tsx`, `input.tsx`, `textarea.tsx`, `select.tsx`, `searchable-select.tsx`, `tabs.tsx`, `dropdown-menu.tsx`
  - Modify: `Frontend/src/components/shared/data-table-pagination.tsx`, `page-header.tsx`, `responsive-dialog.tsx`, `data-table.tsx`
- **Shell & Navigation:**
  - Create: `Frontend/src/lib/mobile-nav-state.ts`, `Frontend/src/lib/mobile-nav-state.test.ts`
  - Create: `Frontend/src/components/layout/mobile-bottom-nav.tsx`, `Frontend/src/components/layout/quick-create-sheet.tsx`
  - Modify: `Frontend/src/components/layout/app-shell.tsx`, `top-nav.tsx`, `panel-datetime.tsx`, `sidebar.tsx`, `notifications-menu.tsx`
- **Core 4 Flows:**
  - Modify: `Frontend/src/modules/properties/wizard/property-wizard.tsx`, `wizard-stepper.tsx`, `Frontend/src/modules/properties/wizard/steps/*.tsx`
  - Modify: `Frontend/src/modules/customers/customer-form.tsx`, `Frontend/src/app/(dashboard)/customers/page.tsx`
  - Modify: `Frontend/src/modules/leads/lead-form.tsx`, `Frontend/src/app/(dashboard)/leads/page.tsx`
  - Create: `Frontend/src/modules/followups/workbench-mobile-state.ts`, `Frontend/src/modules/followups/workbench-mobile-state.test.ts`
  - Modify: `Frontend/src/modules/followups/workbench-board.tsx`, `activity-card.tsx`, `activity-form.tsx`, `Frontend/src/app/(dashboard)/follow-ups/page.tsx`
- **Remaining Dashboard & Admin Pages (Approach 3):**
  - Create: `Frontend/src/modules/deals/kanban-mobile-state.ts`, `Frontend/src/modules/deals/kanban-mobile-state.test.ts`
  - Modify: `Frontend/src/modules/deals/deal-kanban-board.tsx`, `Frontend/src/app/(dashboard)/deals/page.tsx`, `deals/[id]/page.tsx`, `customers/[id]/page.tsx`, `properties/[id]/page.tsx`, `properties/page.tsx`
  - Modify: `Frontend/src/app/(dashboard)/reports/page.tsx`, `admin/ai-usage/page.tsx`, `activity-log/page.tsx`, `notifications/page.tsx`, `users/page.tsx`, `permissions/page.tsx`
  - Modify: `Frontend/src/app/(dashboard)/marketing/page.tsx`, `marketing/campaigns/[id]/page.tsx`, `Frontend/src/modules/marketing/bulk-send-tab.tsx`, `like-to-like-tab.tsx`, `template-manager-tab.tsx`
  - Modify: `Frontend/src/app/(dashboard)/support/page.tsx`, `Frontend/src/modules/support/tickets/create-ticket-dialog.tsx`, `ticket-conversation-dialog.tsx`
  - Modify: `Frontend/src/components/chat/chat-theme-dialog.tsx`, `Frontend/src/components/chat/message-area.tsx`
  - Modify: `Frontend/src/app/(dashboard)/settings/page.tsx`, `archive/page.tsx`, `trash/page.tsx`, `admin/deletion-log/page.tsx`, `search/page.tsx`, `map/page.tsx`, `live-location/page.tsx`

---

### Task 1: Global Mobile Touch Ergonomics in Shared UI Primitives

**Files:**
- Modify: `Frontend/src/components/ui/button.tsx:6-44`
- Modify: `Frontend/src/components/ui/input.tsx:6-19`
- Modify: `Frontend/src/components/ui/textarea.tsx:5-16`
- Modify: `Frontend/src/components/ui/select.tsx:31-57`
- Modify: `Frontend/src/components/ui/searchable-select.tsx:86-105`
- Modify: `Frontend/src/components/ui/tabs.tsx:26-70`
- Modify: `Frontend/src/components/ui/dropdown-menu.tsx:79-110`
- Modify: `Frontend/src/components/shared/data-table-pagination.tsx:49-131`
- Modify: `Frontend/src/components/shared/page-header.tsx:40-93`
- Modify: `Frontend/src/components/shared/responsive-dialog.tsx:91-183`

**Interfaces:**
- Consumes: Existing props/variants of all listed primitives.
- Produces: Mobile-first `40–44px` touch sizing (`< md`) with exact `md:` desktop reset (`h-8`, `h-7`, `size-8`, `size-7`, `text-sm`) across all controls.

- [ ] **Step 1: Update `buttonVariants` in `Frontend/src/components/ui/button.tsx`**
  Apply mobile touch heights that reset at `md:`:
  - `default`: `"h-11 gap-1.5 px-3.5 md:h-8 md:px-2.5 ..."`
  - `xs`: `"h-8 gap-1 px-2.5 md:h-6 md:px-2 ..."`
  - `sm`: `"h-10 gap-1 px-3 text-sm md:h-7 md:px-2.5 md:text-[0.8rem] ..."`
  - `lg`: `"h-12 gap-1.5 px-4 md:h-9 md:px-2.5 ..."`
  - `icon`: `"size-11 md:size-8"`
  - `"icon-xs"`: `"size-8 md:size-6 ..."`
  - `"icon-sm"`: `"size-10 md:size-7 ..."`
  - `"icon-lg"`: `"size-12 md:size-9"`

- [ ] **Step 2: Update `Input`, `Textarea`, `SelectTrigger`, `SearchableSelect`, `Tabs`, and `DropdownMenuItem`**
  - `input.tsx`: change `h-8` to `h-11 md:h-8` (keep `text-base md:text-sm`).
  - `textarea.tsx`: keep `text-base md:text-sm` and `min-h-20 md:min-h-16`.
  - `select.tsx` (`SelectTrigger`): change `text-sm` to `text-base md:text-sm`, `data-[size=default]:h-11 md:data-[size=default]:h-8`, `data-[size=sm]:h-10 md:data-[size=sm]:h-7`.
  - `searchable-select.tsx`: change trigger `h-8` to `h-11 md:h-8 text-base md:text-sm`, and option item buttons inside `PopoverContent` to `min-h-10 md:min-h-8`.
  - `tabs.tsx`: update `tabsListVariants` horizontal height to `group-data-horizontal/tabs:min-h-10 md:group-data-horizontal/tabs:h-8`, and `TabsTrigger` padding/height to `min-h-9 px-2.5 py-1.5 md:min-h-0 md:h-[calc(100%-1px)] md:px-1.5 md:py-0.5`.
  - `dropdown-menu.tsx` (`DropdownMenuItem`): ensure `min-h-10 py-2 md:min-h-0 md:py-1.5` so menu rows are comfortable to tap on mobile.

- [ ] **Step 3: Update `DataTablePagination`, `PageHeader`, and `ResponsiveDialog`**
  - `data-table-pagination.tsx`: format page indicator in Persian (`صفحه {toPersianDigits(pageIndex + 1)} از {toPersianDigits(Math.max(pageCount, 1))}`) and show it on mobile as well (`inline`), wrap controls cleanly (`flex-wrap justify-center`), and keep button sizing via `size="icon-sm"` (now `40px` on mobile).
  - `page-header.tsx`: tighten mobile spacing (`gap-3 pb-4 md:gap-8 md:pb-6`), title `text-xl sm:text-2xl md:text-3xl`, and make `actions` container wrap cleanly with `w-full md:w-auto`.
  - `responsive-dialog.tsx`: ensure `ResponsiveDialogFooter` on mobile renders full-width stacked or equal-width touch buttons (`[&>button]:w-full sm:[&>button]:w-auto`) and `pb-[max(1rem,env(safe-area-inset-bottom))]`.

- [ ] **Step 4: Run typecheck and lint to verify zero regressions**
  Run: `cd Frontend && npx tsc --noEmit && npm run lint`
  Expected: Exits 0 with no TypeScript or ESLint errors.

- [ ] **Step 5: Commit**
  ```bash
  git add Frontend/src/components/ui/button.tsx Frontend/src/components/ui/input.tsx Frontend/src/components/ui/textarea.tsx Frontend/src/components/ui/select.tsx Frontend/src/components/ui/searchable-select.tsx Frontend/src/components/ui/tabs.tsx Frontend/src/components/ui/dropdown-menu.tsx Frontend/src/components/shared/data-table-pagination.tsx Frontend/src/components/shared/page-header.tsx Frontend/src/components/shared/responsive-dialog.tsx
  git commit -m "feat(ui): add mobile-first 40-44px touch sizing to shared UI primitives"
  ```

---

### Task 2: Mobile Bottom Navigation, Quick-Create Sheet & Shell Integration

**Files:**
- Create: `Frontend/src/lib/mobile-nav-state.ts`
- Test: `Frontend/src/lib/mobile-nav-state.test.ts`
- Create: `Frontend/src/components/layout/mobile-bottom-nav.tsx`
- Create: `Frontend/src/components/layout/quick-create-sheet.tsx`
- Modify: `Frontend/src/components/layout/app-shell.tsx:75-230`

**Interfaces:**
- Produces (`Frontend/src/lib/mobile-nav-state.ts`):
  - `type QuickCreateKind = "property" | "customer" | "lead" | "activity"`
  - `interface MobileNavSlot { id: string; label: string; href: string; icon: string }`
  - `shouldShowMobileBottomNav(params: { pathname: string; hasOpenModal: boolean; assistantOpen: boolean; chatDrawerOpen: boolean }): boolean`
  - `resolveMobileNavSlots(canView: (module: PermissionModule) => boolean): { beforeFab: MobileNavSlot[]; afterFab: MobileNavSlot[] }`
  - `resolveQuickCreateActions(canCreate: (module: PermissionModule) => boolean): Array<{ kind: QuickCreateKind; label: string; description: string; href?: string }>`
- Consumes: `PermissionModule`, `PermissionAction`, `usePermissionStore`, `useUIStore`, `useChatStore`, `CustomerForm`, `LeadForm`, `ActivityForm`, `ResponsiveDialog`.

- [ ] **Step 1: Write failing unit tests in `Frontend/src/lib/mobile-nav-state.test.ts`**
  ```ts
  import test from "node:test";
  import assert from "node:assert/strict";
  import {
    resolveMobileNavSlots,
    resolveQuickCreateActions,
    shouldShowMobileBottomNav,
  } from "./mobile-nav-state.ts";
  import { PermissionModule } from "../types/index.ts";

  test("hides MobileBottomNav on full-bleed, wizard, and modal/drawer states", () => {
    assert.equal(shouldShowMobileBottomNav({ pathname: "/properties", hasOpenModal: false, assistantOpen: false, chatDrawerOpen: false }), true);
    assert.equal(shouldShowMobileBottomNav({ pathname: "/chat", hasOpenModal: false, assistantOpen: false, chatDrawerOpen: false }), false);
    assert.equal(shouldShowMobileBottomNav({ pathname: "/assistant", hasOpenModal: false, assistantOpen: false, chatDrawerOpen: false }), false);
    assert.equal(shouldShowMobileBottomNav({ pathname: "/properties/new", hasOpenModal: false, assistantOpen: false, chatDrawerOpen: false }), false);
    assert.equal(shouldShowMobileBottomNav({ pathname: "/properties/123/edit", hasOpenModal: false, assistantOpen: false, chatDrawerOpen: false }), false);
    assert.equal(shouldShowMobileBottomNav({ pathname: "/leads", hasOpenModal: true, assistantOpen: false, chatDrawerOpen: false }), false);
    assert.equal(shouldShowMobileBottomNav({ pathname: "/leads", hasOpenModal: false, assistantOpen: true, chatDrawerOpen: false }), false);
    assert.equal(shouldShowMobileBottomNav({ pathname: "/leads", hasOpenModal: false, assistantOpen: false, chatDrawerOpen: true }), false);
  });

  test("builds 2+2 mobile nav slots with deterministic fallback when a core module is restricted", () => {
    const allAllowed = resolveMobileNavSlots(() => true);
    assert.deepEqual(allAllowed.beforeFab.map((s) => s.href), ["/properties", "/follow-ups"]);
    assert.deepEqual(allAllowed.afterFab.map((s) => s.href), ["/leads", "/customers"]);

    const noLeads = resolveMobileNavSlots((m) => m !== PermissionModule.LEADS);
    assert.equal(noLeads.beforeFab.length, 2);
    assert.equal(noLeads.afterFab.length, 2);
    assert.equal(noLeads.afterFab.some((s) => s.href === "/leads"), false);
    assert.equal(new Set([...noLeads.beforeFab, ...noLeads.afterFab].map((s) => s.href)).size, 4);
  });

  test("filters quick-create actions by create permission", () => {
    const onlyLead = resolveQuickCreateActions((m) => m === PermissionModule.LEADS);
    assert.deepEqual(onlyLead.map((a) => a.kind), ["lead"]);
    const none = resolveQuickCreateActions(() => false);
    assert.equal(none.length, 0);
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `cd Frontend && node --experimental-strip-types --test src/lib/mobile-nav-state.test.ts`
  Expected: FAIL (`Cannot find module './mobile-nav-state.ts'`).

- [ ] **Step 3: Implement `Frontend/src/lib/mobile-nav-state.ts`**
  Implement `shouldShowMobileBottomNav`, `resolveMobileNavSlots` (primary pool: `/properties`, `/follow-ups`, `/leads`, `/customers`; fallback pool: `/dashboard`, `/settings`, `/support` so 4 unique slots always fill 2+2 when permitted, or fewer if user has fewer accessible routes), and `resolveQuickCreateActions` (for `property`, `customer`, `lead`, `activity`).
  Note: Ensure `mobile-nav-state.ts` imports types/enums via `../types/index.ts` or `@/types` cleanly for both Next.js and `node --experimental-strip-types` (verify relative import compatibility like `pwa-install-state.ts`).

- [ ] **Step 4: Run unit test to verify it passes**
  Run: `cd Frontend && node --experimental-strip-types --test src/lib/mobile-nav-state.test.ts`
  Expected: PASS (3/3 tests pass).

- [ ] **Step 5: Implement `QuickCreateSheet` (`Frontend/src/components/layout/quick-create-sheet.tsx`) and `MobileBottomNav` (`Frontend/src/components/layout/mobile-bottom-nav.tsx`)**
  - `QuickCreateSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void })`:
    - Uses `Drawer`/`ResponsiveDialog` to list permitted quick actions with large `min-h-14` touch cards (`ثبت فایل جدید` navigates to `/properties/new`; `ثبت مشتری جدید`, `ثبت لید جدید`, `ثبت پیگیری جدید` switch the sheet directly into a modal `ResponsiveDialog` hosting `CustomerForm` / `LeadForm` / `ActivityForm`).
    - Lazily loads `customerService.listCustomers({ limit: 100 })` and `useUserStore((s) => s.fetchAssignees)` when `lead` or `activity` form opens.
  - `MobileBottomNav`:
    - Renders `lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]`.
    - Tracks open modals via `MutationObserver` on `data-base-ui-scroll-locked` / `[data-slot="dialog-portal"]` / `[data-slot="drawer-portal"]` plus `assistantOpen` and `isChatDrawerOpen`, returning `null` when `!shouldShowMobileBottomNav(...)`.
    - Renders the 2+2 nav links (`min-h-12`) flanking the raised center `+` button (`size-12 rounded-2xl`) that opens `QuickCreateSheet` (hidden if `quickCreateActions.length === 0`).

- [ ] **Step 6: Wire `MobileBottomNav` and bottom content clearance into `Frontend/src/components/layout/app-shell.tsx`**
  - Render `{currentUser ? <MobileBottomNav /> : null}` alongside `FloatingActionHub`.
  - On the main scroll wrapper (`<main>` inner div in `app-shell.tsx:212-218`), add `pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-8` when `!isFullBleedPage` and not on `/properties/new` or `/properties/*/edit` so content never hides behind `MobileBottomNav`.

- [ ] **Step 7: Run unit tests, typecheck, and lint**
  Run: `cd Frontend && node --experimental-strip-types --test src/lib/mobile-nav-state.test.ts && npx tsc --noEmit && npm run lint`
  Expected: PASS.

- [ ] **Step 8: Commit**
  ```bash
  git add Frontend/src/lib/mobile-nav-state.ts Frontend/src/lib/mobile-nav-state.test.ts Frontend/src/components/layout/quick-create-sheet.tsx Frontend/src/components/layout/mobile-bottom-nav.tsx Frontend/src/components/layout/app-shell.tsx
  git commit -m "feat(nav): add MobileBottomNav and QuickCreateSheet for mobile CRM shell"
  ```

---

### Task 3: `TopNav` & `MobileSidebar` Mobile Redesign (`360px`-Safe)

**Files:**
- Modify: `Frontend/src/components/layout/top-nav.tsx:143-435`
- Modify: `Frontend/src/components/layout/panel-datetime.tsx:80-143`
- Modify: `Frontend/src/components/layout/notifications-menu.tsx` (dropdown popup width)
- Modify: `Frontend/src/components/layout/sidebar.tsx:157-353,678-697`

**Interfaces:**
- Consumes: `useChatStore((s) => s.totalUnread)`, `useChatStore((s) => s.setChatDrawerOpen)`, `useUIStore((s) => s.setAssistantOpen)`, `usePermissionStore((s) => s.hasPermission)`, `useTheme()` in `UserMenu` on `< sm`.
- Produces: Zero-overflow `360px` header showing page title, Chat button with unread badge (`< lg`), and `UserMenu` containing `ThemeSwitcher` (`sm:hidden`) + Assistant trigger (`lg:hidden`).

- [ ] **Step 1: Hide `PanelDateTime` on `< sm` (`hidden sm:flex`) in `Frontend/src/components/layout/panel-datetime.tsx`**
  Update the skeleton wrapper (`line 87`) and main wrapper (`line 112`) from `"flex ..."` to `"hidden sm:flex ..."`.

- [ ] **Step 2: Update `TopNav` and `UserMenu` in `Frontend/src/components/layout/top-nav.tsx`**
  - In `TopNav`:
    - On `< sm`, replace `<div className="min-w-0 flex-1 sm:hidden" />` (`line 420`) with `<div className="min-w-0 flex-1 sm:hidden"><p className="truncate text-sm font-semibold text-foreground">{breadcrumbs[breadcrumbs.length - 1]?.label ?? "داشبورد"}</p></div>`.
    - Add a `lg:hidden` Chat icon button (`MessageSquareIcon`, `size="icon-sm"`, gated by `PermissionModule.CHAT:VIEW`) next to `NotificationsMenu` with live `totalUnread` badge, calling `setAssistantOpen(false); setChatDrawerOpen(true)`.
    - Wrap `ThemeSwitcher` with `<div className="hidden sm:block"><ThemeSwitcher /></div>`.
    - Tighten divider (`hidden sm:block mx-1 h-6 w-px bg-border`) to save `9px` on `360px` screens.
  - In `UserMenu`:
    - Constrain `DropdownMenuContent` width to `"w-[min(20rem,calc(100vw-1.5rem))] p-0"`.
    - Add a `lg:hidden` `DropdownMenuItem` for «دستیار هوشمند» that closes the menu and calls `setChatDrawerOpen(false); setAssistantOpen(true)`.
    - Add a `sm:hidden` `DropdownMenuItem` to toggle Light/Dark theme (`useTheme()`).

- [ ] **Step 3: Constrain `NotificationsMenu` width & enlarge `MobileSidebar` tap targets**
  - Read `notifications-menu.tsx` lines 101-206 and update `DropdownMenuContent` width class to `"w-[min(22rem,calc(100vw-1.5rem))]"` so it never overflows `360px`.
  - In `sidebar.tsx`: increase mobile nav row vertical comfort (`min-h-11 md:min-h-0 py-2.5 md:py-2` on `NavItemSingle`, `SidebarMenuButton` in `NavItemCollapsible`, and `SidebarMenuSubItem` links `min-h-10 md:min-h-0 py-2 md:py-1.5`).

- [ ] **Step 4: Run typecheck and lint**
  Run: `cd Frontend && npx tsc --noEmit && npm run lint`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add Frontend/src/components/layout/top-nav.tsx Frontend/src/components/layout/panel-datetime.tsx Frontend/src/components/layout/notifications-menu.tsx Frontend/src/components/layout/sidebar.tsx
  git commit -m "feat(nav): optimize TopNav and MobileSidebar for 360px mobile viewports"
  ```

---

### Task 4: Property Wizard Sticky Mobile Footer, Stepper & Step Grids (`ثبت فایل`)

**Files:**
- Modify: `Frontend/src/modules/properties/wizard/property-wizard.tsx:1210-1327`
- Modify: `Frontend/src/modules/properties/wizard/wizard-stepper.tsx:14-94`
- Inspect & Modify if needed: `Frontend/src/modules/properties/wizard/steps/*.tsx`

**Interfaces:**
- Consumes: Existing `WizardStepperProps` and `PropertyWizard` form handlers (`goPrev`, `goNext`, `busy`, `isLast`, `draftSaveState`).
- Produces: Sticky mobile bottom navigation bar (`pb-[max(0.75rem,env(safe-area-inset-bottom))]`), linear mobile progress bar in `WizardStepper`, and overflow-free `360px` step layouts.

- [ ] **Step 1: Enhance `WizardStepper` in `Frontend/src/modules/properties/wizard/wizard-stepper.tsx`**
  - Add a linear progress bar on `< sm` (`sm:hidden`) showing `(current + 1) / steps.length` percentage plus clear «مرحله X از Y: {steps[current]}» typography, and enlarge clickable step circles to `size-9 sm:size-8`.

- [ ] **Step 2: Convert `PropertyWizard` footer to sticky bottom bar on mobile (`property-wizard.tsx`)**
  - Change the form footer (`lines 1282-1323`) to:
    - `sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-border/60 bg-card/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:static sm:mx-0 sm:mt-8 sm:bg-transparent sm:px-0 sm:py-0 sm:pt-4 sm:backdrop-blur-none`
    - Give «قبلی» and «بعدی / ثبت ملک» buttons `flex-1 sm:flex-initial` inside a clean full-width row on `< sm` (keeping `draftSaveState` compact above or inline on `sm:`).

- [ ] **Step 3: Audit all wizard step files for mobile grid/input overflow**
  - Run `rg -n "grid-cols-|min-w-\[|w-\[" Frontend/src/modules/properties/wizard/steps/` and update any rigid multi-column grids (`grid-cols-2`/`grid-cols-3` without `grid-cols-1 sm:` / `md:`) or fixed pixel widths that overflow `360px`.

- [ ] **Step 4: Run existing property unit tests, typecheck, and lint**
  Run: `cd Frontend && npm run test:unit && npx tsc --noEmit && npm run lint`
  Expected: All existing tests pass, zero TS/ESLint errors.

- [ ] **Step 5: Commit**
  ```bash
  git add Frontend/src/modules/properties/wizard/
  git commit -m "feat(properties): make PropertyWizard footer sticky and mobile-friendly"
  ```

---

### Task 5: `DataTable` Mobile Card Engine + `CustomerForm` / `LeadForm` Parity (`ثبت مشتری` & `ثبت لید`)

**Files:**
- Modify: `Frontend/src/components/shared/data-table.tsx:47-198`
- Modify: `Frontend/src/modules/customers/customer-form.tsx:850-915`
- Modify: `Frontend/src/modules/leads/lead-form.tsx:72-86,151-220,925-950`
- Modify: `Frontend/src/app/(dashboard)/customers/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/leads/page.tsx`

**Interfaces:**
- Produces (`DataTableProps<TData, TValue>`): optional `renderMobileCard?: (row: TData) => React.ReactNode`
- Produces (`LeadFormProps`): optional `isDialogLayout?: boolean` + `bodyClassName?: string` + `footerClassName?: string` (matching `CustomerFormProps`).

- [ ] **Step 1: Add `renderMobileCard` support to `DataTable` (`Frontend/src/components/shared/data-table.tsx`)**
  - When `renderMobileCard` is provided:
    - Render `<div className="divide-y divide-border/60 md:hidden">` displaying skeleton cards when `loading`, `EmptyState` when empty, or `table.getRowModel().rows.map((row) => <div key={row.id} onClick={() => onRowClick?.(row.original)} className={cn("p-3.5", onRowClick && "cursor-pointer active:bg-muted/50")}>{renderMobileCard(row.original)}</div>)`.
    - Wrap the `<Table>` block in `<div className="hidden md:block">...</div>` so desktop behavior is identical.

- [ ] **Step 2: Align `CustomerForm` and `LeadForm` mobile dialog layouts**
  - In `customer-form.tsx`: update `footerClassName` / dialog footer buttons to `grid grid-cols-2 sm:flex sm:justify-end` (or `flex-1 sm:flex-initial` when cancel exists; single submit `w-full sm:w-auto`).
  - In `lead-form.tsx`: read lines 151-230 and 700-950, add `isDialogLayout?: boolean` matching `CustomerForm` (`flex min-h-0 flex-1 flex-col overflow-hidden` + scrollable `min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6` + fixed `shrink-0 border-t bg-popover px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]`), replacing `sticky -bottom-px`.

- [ ] **Step 3: Add mobile card view to `customers/page.tsx` and mobile filter sheet/collapsible to `leads/page.tsx`**
  - In `customers/page.tsx`: pass `renderMobileCard={(customer) => ...}` to `DataTable` showing name, role badges, clickable `tel:` phone link (respecting `contactRestricted`), assigned consultant, and `40px` touch action buttons (View, Edit, Delete). Pass `isDialogLayout` where `CustomerForm` is inside `ResponsiveDialog` (verify all call sites).
  - In `leads/page.tsx`: pass `isDialogLayout` to `<LeadForm>` inside `ResponsiveDialog`; collapse multi-select filters on `< md` behind a toggleable «فیلترها» button with active count badge (keeping inline filters on `md:`); ensure lead cards wrap action buttons cleanly at `360px` without horizontal overflow.

- [ ] **Step 4: Run typecheck and lint**
  Run: `cd Frontend && npx tsc --noEmit && npm run lint`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add Frontend/src/components/shared/data-table.tsx Frontend/src/modules/customers/customer-form.tsx Frontend/src/modules/leads/lead-form.tsx Frontend/src/app/\(dashboard\)/customers/page.tsx Frontend/src/app/\(dashboard\)/leads/page.tsx
  git commit -m "feat(crm): add DataTable mobile cards, LeadForm dialog layout, and mobile customers/leads UX"
  ```

---

### Task 6: Follow-Ups Mobile Workbench & Card Ergonomics (`پیگیری‌ها`)

**Files:**
- Create: `Frontend/src/modules/followups/workbench-mobile-state.ts`
- Test: `Frontend/src/modules/followups/workbench-mobile-state.test.ts`
- Modify: `Frontend/src/modules/followups/workbench-board.tsx:1-110`
- Modify: `Frontend/src/modules/followups/activity-card.tsx`
- Modify: `Frontend/src/modules/followups/activity-form.tsx`
- Modify: `Frontend/src/app/(dashboard)/follow-ups/page.tsx`

**Interfaces:**
- Produces (`Frontend/src/modules/followups/workbench-mobile-state.ts`):
  - `type MobileWorkbenchBucket = "all" | "overdue" | "today" | "tomorrow"`
  - `defaultMobileWorkbenchBucket(columns: Pick<WorkbenchColumns, "overdue" | "today" | "tomorrow">): MobileWorkbenchBucket`
  - `visibleWorkbenchColumns(columns: WorkbenchColumns, bucket: MobileWorkbenchBucket): WorkbenchColumnKey[]`

- [ ] **Step 1: Write failing unit tests in `Frontend/src/modules/followups/workbench-mobile-state.test.ts`**
  ```ts
  import test from "node:test";
  import assert from "node:assert/strict";
  import {
    defaultMobileWorkbenchBucket,
    visibleWorkbenchColumns,
  } from "./workbench-mobile-state.ts";

  test("defaults mobile workbench to overdue when overdue items exist, else today, else all", () => {
    assert.equal(defaultMobileWorkbenchBucket({ overdue: [{} as never], today: [{} as never], tomorrow: [] }), "overdue");
    assert.equal(defaultMobileWorkbenchBucket({ overdue: [], today: [{} as never], tomorrow: [] }), "today");
    assert.equal(defaultMobileWorkbenchBucket({ overdue: [], today: [], tomorrow: [{} as never] }), "all");
  });

  test("filters visible columns on mobile according to selected bucket", () => {
    const cols = { overdue: [], today: [], tomorrow: [], later: [] };
    assert.deepEqual(visibleWorkbenchColumns(cols, "all"), ["overdue", "today", "tomorrow"]);
    assert.deepEqual(visibleWorkbenchColumns(cols, "today"), ["today"]);
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `cd Frontend && node --experimental-strip-types --test src/modules/followups/workbench-mobile-state.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `Frontend/src/modules/followups/workbench-mobile-state.ts` and run test**
  Run: `cd Frontend && node --experimental-strip-types --test src/modules/followups/workbench-mobile-state.test.ts`
  Expected: PASS.

- [ ] **Step 4: Update `FollowUpWorkbench`, `ActivityCard`, `ActivityForm`, and `follow-ups/page.tsx`**
  - `workbench-board.tsx`: add `< lg` segmented switcher (`همه` / `سررسید گذشته` / `امروز` / `فردا` with badge counts), remove `max-lg:max-h-[min(50dvh,24rem)]` nested scroll limit so cards scroll naturally with the page on mobile, and keep `lg:grid-cols-3` unchanged on desktop.
  - `activity-card.tsx`: ensure phone (`tel:`), Complete, Edit, Delete, and Pre-Call Briefing buttons use comfortable touch sizes (`size="sm"`/`icon-sm`, >= 40px on mobile) with wrap-safe footer action row.
  - `activity-form.tsx`: ensure dialog layout body/footer uses `overscroll-contain` and safe-area sticky footer (`pb-[max(0.75rem,env(safe-area-inset-bottom))]`).
  - `follow-ups/page.tsx`: use `grid-cols-2 lg:grid-cols-4` for mobile `MetricCard`s, scrollable `TabsList` (`overflow-x-auto flex-nowrap w-full sm:w-fit`), and pass `renderMobileCard` to the «همه» `DataTable`.

- [ ] **Step 5: Run unit tests, typecheck, and lint**
  Run: `cd Frontend && node --experimental-strip-types --test src/modules/followups/workbench-mobile-state.test.ts && npx tsc --noEmit && npm run lint`
  Expected: PASS.

- [ ] **Step 6: Commit**
  ```bash
  git add Frontend/src/modules/followups/ Frontend/src/app/\(dashboard\)/follow-ups/page.tsx
  git commit -m "feat(followups): replace mobile nested workbench scroll with bucket switcher and card views"
  ```

---

### Task 7: Deals Kanban Mobile Stage Tabs & Detail Views (`معاملات` + `properties` / `customers/[id]`)

**Files:**
- Create: `Frontend/src/modules/deals/kanban-mobile-state.ts`
- Test: `Frontend/src/modules/deals/kanban-mobile-state.test.ts`
- Modify: `Frontend/src/modules/deals/deal-kanban-board.tsx`
- Modify: `Frontend/src/app/(dashboard)/deals/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/deals/[id]/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/customers/[id]/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/properties/[id]/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/properties/page.tsx`

**Interfaces:**
- Produces (`Frontend/src/modules/deals/kanban-mobile-state.ts`):
  - `resolveActiveKanbanStage(current: DealStatus, stages: readonly DealStatus[]): DealStatus`
  - `countDealsByStage(items: ReadonlyArray<{ status: string }>, stages: readonly DealStatus[]): Record<string, number>`

- [ ] **Step 1: Write failing unit tests in `Frontend/src/modules/deals/kanban-mobile-state.test.ts`**
  ```ts
  import test from "node:test";
  import assert from "node:assert/strict";
  import { countDealsByStage, resolveActiveKanbanStage } from "./kanban-mobile-state.ts";
  import { DealStatus } from "../../types/index.ts";

  test("falls back to first stage when selected stage is hidden (e.g. CANCELLED toggled off)", () => {
    const active = resolveActiveKanbanStage(DealStatus.CANCELLED, [DealStatus.DRAFT, DealStatus.CLOSED]);
    assert.equal(active, DealStatus.DRAFT);
  });

  test("counts deals per stage deterministically", () => {
    const counts = countDealsByStage([{ status: DealStatus.DRAFT }, { status: DealStatus.DRAFT }], [DealStatus.DRAFT, DealStatus.CLOSED]);
    assert.equal(counts[DealStatus.DRAFT], 2);
    assert.equal(counts[DealStatus.CLOSED], 0);
  });
  ```

- [ ] **Step 2: Run test to verify it fails, implement `kanban-mobile-state.ts`, and re-run to pass**
  Run: `cd Frontend && node --experimental-strip-types --test src/modules/deals/kanban-mobile-state.test.ts`
  Expected: PASS.

- [ ] **Step 3: Add mobile stage-tab view to `DealKanbanBoard` and responsive polish to Deals, Properties & Detail pages**
  - `deal-kanban-board.tsx`: on `< md` (`md:hidden`), render a horizontal scrollable stage pill strip (`min-h-10`) with per-stage counts + full-width cards for the active stage only; keep `hidden md:flex` / desktop grid for `md:`+.
  - `deals/page.tsx`: fold multi-select filters cleanly on `< md` and ensure view toggle + create button wrap cleanly.
  - `properties/page.tsx`: move `PropertyFilters` / dense secondary toolbar actions into a mobile `Sheet` on `< md`, add `renderMobileCard` to `DataTable` for table-mode fallback, and verify `PropertyCard` action buttons on `360px`.
  - `deals/[id]/page.tsx`, `customers/[id]/page.tsx`, `properties/[id]/page.tsx`: make `TabsList` horizontally scrollable (`overflow-x-auto max-w-full flex-nowrap justify-start`), ensure action headers wrap cleanly, and eliminate any `min-w-[...]` causing horizontal overflow at `360px`.

- [ ] **Step 4: Run unit tests, typecheck, and lint**
  Run: `cd Frontend && node --experimental-strip-types --test src/modules/deals/kanban-mobile-state.test.ts && npx tsc --noEmit && npm run lint`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add Frontend/src/modules/deals/ Frontend/src/app/\(dashboard\)/deals/ Frontend/src/app/\(dashboard\)/properties/ Frontend/src/app/\(dashboard\)/customers/\[id\]/page.tsx
  git commit -m "feat(deals,properties): add mobile kanban stage tabs and detail view responsiveness"
  ```

---

### Task 8: Remaining Table, Admin & Analytics Pages (`reports`, `ai-usage`, `activity-log`, `notifications`, `users`, `permissions`)

**Files:**
- Modify: `Frontend/src/app/(dashboard)/reports/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/admin/ai-usage/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/activity-log/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/notifications/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/users/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/permissions/page.tsx`

- [ ] **Step 1: Add mobile card views to `reports/page.tsx` and `admin/ai-usage/page.tsx`**
  - Wrap raw `<Table>` sections in `<div className="hidden md:block">...</div>` and render paired `<div className="space-y-2.5 md:hidden">` summary cards for each KPI breakdown row / AI model & transaction row.
  - Make date-range / export controls wrap cleanly at `360px`.

- [ ] **Step 2: Add `renderMobileCard` to `activity-log/page.tsx` and optimize `notifications/page.tsx`**
  - `activity-log/page.tsx`: pass `renderMobileCard` to `DataTable` displaying actor, action badge, entity label, Jalali timestamp, and «جزئیات» trigger button; make filter bar collapsible on `< md`.
  - `notifications/page.tsx`: ensure notification rows stack cleanly on `< sm` with full-tap target and wrap-safe «همه خوانده شد» / filter bar.

- [ ] **Step 3: Optimize `users/page.tsx` and `permissions/page.tsx` for mobile**
  - `users/page.tsx`: ensure staff cards stack phone/email/role badges and touch action buttons cleanly at `360px` without clipping.
  - `permissions/page.tsx`: read lines 115-403, keep role tabs horizontally scrollable (`min-h-10`), and render permission matrix rows on `< sm` as cards (module title + 2-column grid of action `Switch` controls with `min-h-11` label tap rows).

- [ ] **Step 4: Run typecheck and lint**
  Run: `cd Frontend && npx tsc --noEmit && npm run lint`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add Frontend/src/app/\(dashboard\)/reports/page.tsx Frontend/src/app/\(dashboard\)/admin/ai-usage/page.tsx Frontend/src/app/\(dashboard\)/activity-log/page.tsx Frontend/src/app/\(dashboard\)/notifications/page.tsx Frontend/src/app/\(dashboard\)/users/page.tsx Frontend/src/app/\(dashboard\)/permissions/page.tsx
  git commit -m "feat(admin): make reports, ai-usage, logs, notifications, users, and permissions mobile-friendly"
  ```

---

### Task 9: Legacy `Dialog` → `ResponsiveDialog`, Remaining Operational Pages & Full Verification

**Files:**
- Modify: `Frontend/src/app/(dashboard)/marketing/page.tsx`, `marketing/campaigns/[id]/page.tsx`
- Modify: `Frontend/src/modules/marketing/bulk-send-tab.tsx`, `like-to-like-tab.tsx`, `template-manager-tab.tsx`
- Modify: `Frontend/src/app/(dashboard)/support/page.tsx`
- Modify: `Frontend/src/modules/support/tickets/create-ticket-dialog.tsx`, `ticket-conversation-dialog.tsx`
- Modify: `Frontend/src/components/chat/chat-theme-dialog.tsx`, `message-area.tsx`
- Modify: `Frontend/src/app/(dashboard)/settings/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/archive/page.tsx`, `trash/page.tsx`, `admin/deletion-log/page.tsx`, `search/page.tsx`, `map/page.tsx`, `live-location/page.tsx`

- [ ] **Step 1: Migrate remaining non-command `Dialog` usages to `ResponsiveDialog`**
  - Replace `Dialog` / `DialogContent` / `DialogHeader` / `DialogTitle` / `DialogDescription` / `DialogFooter` with `ResponsiveDialog*` in:
    - `marketing/campaigns/[id]/page.tsx`
    - `modules/marketing/bulk-send-tab.tsx`, `like-to-like-tab.tsx`, `template-manager-tab.tsx`
    - `modules/support/tickets/create-ticket-dialog.tsx`, `ticket-conversation-dialog.tsx`
    - `components/chat/chat-theme-dialog.tsx`, `components/chat/message-area.tsx`
  - Keep `components/ui/command.tsx` untouched (command palette dialog is intentionally centered).

- [ ] **Step 2: Optimize remaining operational pages (`settings`, `marketing`, `support`, `archive`, `trash`, `deletion-log`, `search`, `map`, `live-location`)**
  - `settings/page.tsx`, `marketing/page.tsx`, `support/page.tsx`: make `TabsList` horizontally scrollable (`overflow-x-auto max-w-full flex-nowrap justify-start`) with `snap-x` and touch-friendly tab triggers.
  - `archive/page.tsx`, `trash/page.tsx`, `admin/deletion-log/page.tsx`, `search/page.tsx`: ensure cards, filter inputs, and restore/delete actions wrap cleanly at `360px` without horizontal overflow.
  - `map/page.tsx` and `live-location/page.tsx`: ensure map containers account for mobile header + `MobileBottomNav` height (`h-[calc(100dvh-10rem)] lg:h-[calc(100dvh-8rem)]`) and map filter/control buttons fit without crowding.

- [ ] **Step 3: Full verification suite (Unit tests + TypeScript + Lint + Production Build)**
  Run:
  ```bash
  cd Frontend && \
    node --experimental-strip-types --test src/lib/*.test.ts src/modules/properties/*.test.ts src/modules/followups/*.test.ts src/modules/deals/*.test.ts && \
    npx tsc --noEmit && \
    npm run lint && \
    npm run build
  ```
  Expected: All unit tests pass, 0 TypeScript errors, 0 ESLint errors, and `next build` succeeds cleanly.

- [ ] **Step 4: Responsive Browser / Playwright Viewport Audit (`360×800`, `390×844`, `768×1024`, `1280×800`)**
  Verify across key routes (`/dashboard`, `/properties`, `/properties/new`, `/customers`, `/leads`, `/follow-ups`, `/deals`, `/reports`, `/settings`, `/permissions`) that:
  - `document.documentElement.scrollWidth <= document.documentElement.clientWidth` at `360px` and `390px`
  - All primary buttons/inputs under `< md` render with computed height `>= 40px`
  - `MobileBottomNav` & `QuickCreateSheet` appear on `< lg`, hide on `/properties/new`, `/chat`, `/assistant`, and open modals, and desktop `1280×800` matches pre-change layout.

- [ ] **Step 5: Final Commit**
  ```bash
  git add Frontend/src/
  git commit -m "feat(mobile): complete full-panel mobile responsiveness and ResponsiveDialog migration"
  ```

---

## Self-Review Check (Completed)

1. **Spec coverage:** Every section in `2026-12-10-mobile-panel-responsiveness-design.md` maps directly to Tasks 1–9 (Section 5.1 → Task 1; Section 5.2 → Tasks 2–3; Section 5.3 → Tasks 4–6; Section 5.4 → Tasks 5, 7, 8, 9; Section 6 → Task 9 Steps 3–4).
2. **Type & interface consistency:** `shouldShowMobileBottomNav`, `resolveMobileNavSlots`, `resolveQuickCreateActions` (Task 2), `renderMobileCard` on `DataTableProps` and `isDialogLayout` on `LeadFormProps` (Task 5), `defaultMobileWorkbenchBucket`/`visibleWorkbenchColumns` (Task 6), and `resolveActiveKanbanStage`/`countDealsByStage` (Task 7) match across definitions and consumers.
3. **Scope & cleanliness:** Every task produces an independently testable deliverable with explicit verification commands and no hand-wavy steps.
