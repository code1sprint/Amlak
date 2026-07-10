# Migration Plan — Recharts → Tremor (AMLAK Dashboard)

> **Implementation blueprint** for migrating the AMLAK CRM analytics surface from
> **Recharts `^3.9.1`** to **Tremor**.
>
> - **Inputs**: [`docs/DASHBOARD_AUDIT.md`](docs/DASHBOARD_AUDIT.md:1), [`docs/TREMOR_RESEARCH.md`](docs/TREMOR_RESEARCH.md:1)
> - **Stack**: Next.js `16.2.10` / React `19.2.4` / TypeScript 5 / Tailwind CSS v4
> - **Scope**: [`src/app/(dashboard)/dashboard/page.tsx`](src/app/(dashboard)/dashboard/page.tsx:1), [`src/app/(dashboard)/reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:1), all chart modules under [`src/modules/dashboard/charts/`](src/modules/dashboard/charts:1)
> - **This is a PLANNING artifact.** No code is written here.

---

## Table of Contents

1. [Package Strategy](#1-package-strategy)
2. [Target File Structure](#2-target-file-structure)
3. [Data Flow Architecture](#3-data-flow-architecture)
4. [Component-by-Component Migration Map](#4-component-by-component-migration-map)
5. [New Analytics Component APIs](#5-new-analytics-component-apis)
6. [Color System](#6-color-system)
7. [Number Formatting](#7-number-formatting)
8. [Heatmap Strategy](#8-heatmap-strategy)
9. [Migration Order (Dependency-Safe)](#9-migration-order-dependency-safe)
10. [Acceptance Criteria Checklist](#10-acceptance-criteria-checklist)

---

## 1. Package Strategy

### 1.1 Recommended install

Install the **unscoped `tremor`** package (the `tremor@4.x` line) — **not** the legacy
[`@tremor/react`](https://www.npmjs.com/package/@tremor/react) v3, which only declares React
`^17 || ^18` peers and bundles Recharts directly. See [`TREMOR_RESEARCH.md` §1](docs/TREMOR_RESEARCH.md:21).

```bash
# 1. Confirm the latest React-19-compatible build + its peer deps:
npm info tremor version peerDependencies

# 2. Install and PIN the resolved exact version (no ^) during the migration window:
npm i tremor@<resolved-exact-version>
```

**Why pin exact?** A minor Tremor bump can silently change tooltip payload shape or color
token names. Pin until the migration is verified, then relax.

### 1.2 Tailwind v4 wiring (no JS config exists in this project)

The project has **no** `tailwind.config.js` — Tailwind v4 is CSS-first. Register Tremor's
class names via [`@source`](https://tailwindcss.com) inside [`src/app/globals.css`](src/app/globals.css:1):

```css
@import "tailwindcss";
@source "../node_modules/tremor/dist";
```

The exact dist path must be confirmed post-install by inspecting
`node_modules/tremor/package.json` → `exports` / `files`.

### 1.3 Does Tremor depend on Recharts? (Clarification of "Recharts completely removed")

| Question | Answer |
|---|---|
| Does the new `tremor` package list `recharts` as a direct dependency? | **Possibly**, as an internal rendering layer (the legacy `@tremor/react` v3 definitely bundled it; the `tremor@4.x` successor may still vendor the coordinate/axis math lineage). **Verify** via `node_modules/tremor/package.json` → `dependencies` after install. |
| Does the app import from `recharts` after migration? | **No.** All five files in [audit §7](docs/DASHBOARD_AUDIT.md:372) remove their `import ... from "recharts"` lines. |
| Is the literal `"recharts": "^3.9.1"` line in [`package.json`](package.json:30) removed? | **Yes.** That is the acceptance criterion. |
| Is it acceptable that Tremor bundles Recharts internally? | **Yes — this satisfies "Recharts completely removed."** The criterion is about the **project's direct dependency graph and source imports**, not Tremor's private internals. Tremor's internals are not re-exported and cannot be imported by app code, so from the app's perspective Recharts is gone. |

**Verification commands (post-migration):**

```bash
grep -RIn "from \"recharts\"" src/                 # must return nothing
grep -RIn "@tremor/react" src/                     # must return nothing
node -e "console.log(require('./package.json').dependencies.recharts)"   # must print "undefined"
npm ls recharts                                    # should show it ONLY nested under tremor/, not at top level
```

---

## 2. Target File Structure

All new analytics code lives under a single self-contained folder:
[`src/components/analytics/`](src/components/analytics:1). It is a **leaf module** — it imports
types from the data hook but does **not** mutate the data layer.

```text
src/components/analytics/
├── index.ts                              # Barrel: re-exports all public components + types
│
├── types/
│   └── analytics.ts                      # Analytics prop/option types (ColorToken, SeriesConfig,
│                                          #   TooltipEntry, ChartBaseProps, KpiTrend, etc.)
│
├── lib/
│   ├── colors.ts                         # Tremor color token map + semantic concept → token map
│   ├── format.ts                         # valueFormatter family: fmtCount, fmtPercent,
│   │                                      #   fmtCompact, fmtCurrency (fa-IR locale)
│   └── chart-utils.ts                    # Shared helpers: localizeCategories, statusToColor,
│                                          #   donutColorsFromData, safeMaxForYAxis
│
├── hooks/
│   └── use-count-up.ts                   # (Optional) moved/duplicated count-up hook for MetricCard;
│                                          #   OR re-export from existing location — see note
│
└── charts/
    ├── analytics-card.tsx                # Card wrapper (replaces ChartCard)
    ├── chart-tooltip.tsx                 # Reusable custom tooltip (customTooltip prop target)
    ├── chart-legend.tsx                  # Reusable custom legend (external, manual)
    ├── sparkline.tsx                     # Tremor Sparkline wrapper
    ├── metric-card.tsx                   # Redesigned KPI card (Tremor-styled)
    ├── line-chart.tsx                    # Tremor LineChart wrapper
    ├── area-chart.tsx                    # Tremor AreaChart wrapper
    ├── bar-chart.tsx                     # Tremor BarChart wrapper
    ├── donut-chart.tsx                   # Tremor DonutChart wrapper
    ├── radial-chart.tsx                  # Tremor RadialChart wrapper
    └── heatmap-chart.tsx                 # CUSTOM (not Tremor) — moved + restyled
```

### 2.1 File → Responsibility map

| File | Responsibility |
|---|---|
| [`types/analytics.ts`](src/components/analytics/types/analytics.ts:1) | All shared prop interfaces, the `AnalyticsColor` union (Tremor named tokens used here), `SeriesConfig`, `TooltipEntry`, `LegendItem`, `ChartSize`. **No runtime code.** |
| [`lib/colors.ts`](src/components/analytics/lib/colors.ts:1) | Exports `ANALYTICS_COLORS` (the Tremor token list), `SERIES_COLOR_TOKENS` (ordered default series), `CONCEPT_COLOR` (Sales→blue, Revenue→emerald…), `STATUS_COLOR` (PropertyStatus→token). Pure data; consumed by charts and legend. |
| [`lib/format.ts`](src/components/analytics/lib/format.ts:1) | `fmtCount`, `fmtPercent`, `fmtCompact`, `fmtCurrency` — each returns a `string` for a `number`. Built on `Intl.NumberFormat("fa-IR", …)`. Designed to slot into Tremor's `valueFormatter`. |
| [`lib/chart-utils.ts`](src/components/analytics/lib/chart-utils.ts:1) | `localizeCategories(data, labelMap)` (maps raw enum → localized label before chart), `toDonutColors(data, palette)`, `yAxisFloor(data)` (replaces Recharts `allowDecimals={false}`). |
| [`hooks/use-count-up.ts`](src/components/analytics/hooks/use-count-up.ts:1) | Count-up animation for `MetricCard`. Prefer **re-exporting** the existing [`useCountUp`](src/components/shared/metric-card.tsx:101) to avoid duplication; this file exists only if the shared one cannot be imported cleanly from the new module. |
| [`charts/analytics-card.tsx`](src/components/analytics/charts/analytics-card.tsx:1) | Server-capable shell: title, subtitle, header actions, body slot, height control. Replaces [`ChartCard`](src/components/shared/chart-card.tsx:27). |
| [`charts/chart-tooltip.tsx`](src/components/analytics/charts/chart-tooltip.tsx:1) | Single generic `<ChartTooltip>` that accepts an optional `labelResolver` and `valueFormatter`. Replaces all four bespoke Recharts tooltip components. |
| [`charts/chart-legend.tsx`](src/components/analytics/charts/chart-legend.tsx:1) | Generic external legend: takes `LegendItem[]` (label + color token + value), renders the 2-column grid used today. Replaces the hand-built legend in [`customer-type-chart.tsx`](src/modules/dashboard/charts/customer-type-chart.tsx:79). |
| [`charts/sparkline.tsx`](src/components/analytics/charts/sparkline.tsx:1) | Thin wrapper around Tremor `Sparkline`. Props: `data: number[]`, `color`, `variant`, `className`. |
| [`charts/metric-card.tsx`](src/components/analytics/charts/metric-card.tsx:1) | Redesigned KPI card. Keeps count-up + trend; adopts Tremor token-based color chips. Replaces [`MetricCard`](src/components/shared/metric-card.tsx:39). |
| [`charts/line-chart.tsx`](src/components/analytics/charts/line-chart.tsx:1) | Wrapper around Tremor `LineChart` with sane defaults (`curveType="monotone"`, `showGridLines`, fa-IR `valueFormatter`, custom tooltip/legend slots). |
| [`charts/area-chart.tsx`](src/components/analytics/charts/area-chart.tsx:1) | Wrapper around Tremor `AreaChart` with `showGradient`, `curveType="monotone"`, default tooltip/legend. |
| [`charts/bar-chart.tsx`](src/components/analytics/charts/bar-chart.tsx:1) | Wrapper around Tremor `BarChart` with `rounded`, `layout="vertical"`, plus a **per-bar color** mode (see §4.3). |
| [`charts/donut-chart.tsx`](src/components/analytics/charts/donut-chart.tsx:1) | Wrapper around Tremor `DonutChart` + the manual center-total overlay + optional external [`ChartLegend`](src/components/analytics/charts/chart-legend.tsx:1). |
| [`charts/radial-chart.tsx`](src/components/analytics/charts/radial-chart.tsx:1) | Wrapper around Tremor `RadialChart`. Optional component for the conversion-rate gauge; not strictly required for parity. |
| [`charts/heatmap-chart.tsx`](src/components/analytics/charts/heatmap-chart.tsx:1) | **Custom** (no Tremor). Moved from [`src/modules/dashboard/charts/heatmap-chart.tsx`](src/modules/dashboard/charts/heatmap-chart.tsx:22) and refactored to consume [`lib/colors.ts`](src/components/analytics/lib/colors.ts:1) tokens (see §8). |

> **Barrel rule**: [`index.ts`](src/components/analytics/index.ts:1) exports only the public
> components and the type union. Internal helpers in `lib/` are **not** re-exported.

---

## 3. Data Flow Architecture

### 3.1 Principle: the data layer is READ-ONLY

> **DO NOT change [`src/hooks/use-dashboard-data.ts`](src/hooks/use-dashboard-data.ts:1) or the
> mock services.** The hook stays the single source of truth for chart data.

The new analytics components are **pure presentation**. They receive the same arrays the
current Recharts charts receive (`salesTrend`, `customerTypeDistribution`, etc.) and render
them with Tremor.

```mermaid
flowchart LR
  A["Mock JSON / services"] --> B["useDashboardData hook"]
  B --> C["DashboardData salesTrend, customerTypeDistribution, ..."]
  C --> D["dashboard/page.tsx"]
  D --> E["Analytics wrappers AreaChart, DonutChart, BarChart, LineChart"]
  E --> F["Tremor primitives"]
  D --> G["HeatmapChart custom"]
```

### 3.2 Import contract for the new components

Each new chart wrapper imports its **input type** from the existing hook (the audit confirms
these types live there, not in [`src/types/index.ts`](src/types/index.ts:1)):

```ts
// example: src/components/analytics/charts/area-chart.tsx
import type { SalesTrendPoint } from "@/hooks/use-dashboard-data";
```

This keeps a single type source and avoids the duplicate-aggregation trap noted in
[audit §8.10](docs/DASHBOARD_AUDIT.md:419) (the dormant [`useDashboardStore`](src/store/dashboard-store.ts:95)
is **not** consumed).

### 3.3 Type interfaces — [`types/analytics.ts`](src/components/analytics/types/analytics.ts:1)

```ts
// ---- Colors ------------------------------------------------------------
/** Tremor named color tokens this app uses (subset of Tailwind palette). */
export type AnalyticsColor =
  | "blue" | "emerald" | "amber" | "rose"
  | "violet" | "cyan" | "slate" | "indigo";

/** Default ordered series (replaces CHART_SERIES). */
export const SERIES_COLOR_TOKENS: AnalyticsColor[] = [
  "blue", "violet", "emerald", "amber", "cyan", "rose", "indigo", "slate",
];

// ---- Series metadata ---------------------------------------------------
export interface SeriesConfig {
  /** Raw data key, e.g. "leads", "call", "AVAILABLE". */
  key: string;
  /** Localized label shown in tooltip + legend. */
  label: string;
  /** Tremor color token. */
  color: AnalyticsColor;
}

// ---- Tooltip / Legend --------------------------------------------------
export interface TooltipEntry {
  key: string;
  label: string;
  value: number;
  color: AnalyticsColor | string;   // token or resolved hex
  payload?: Record<string, unknown>; // raw datum (for labelResolver)
}

export interface LegendItem {
  label: string;
  value?: number | string;
  color: AnalyticsColor;
}

// ---- Common chart props ------------------------------------------------
export interface ChartBaseProps {
  height?: string;                  // Tailwind height class, e.g. "h-[300px]"
  showGridLines?: boolean;
  showLegend?: boolean;
  showAnimation?: boolean;
  valueFormatter?: (n: number) => string;
  className?: string;
}

// ---- KPI ---------------------------------------------------------------
export type KpiTrend = "up" | "down" | "flat";
```

### 3.4 Color → dashboard palette mapping (summary; full table in §6)

The new [`lib/colors.ts`](src/components/analytics/lib/colors.ts:1) **replaces** the hex
palette in [`chart-palette.ts`](src/modules/dashboard/chart-palette.ts:9) for analytics.
Tremor resolves each token to `--color-<name>-<shade>`, so the **same** `colors={["blue"]}`
renders differently in light vs dark once we override the CSS variables (§6.4).

---

## 4. Component-by-Component Migration Map

### 4.1 [`SalesTrendChart`](src/modules/dashboard/charts/sales-trend-chart.tsx:61) → [`area-chart.tsx`](src/components/analytics/charts/area-chart.tsx:1)

| Aspect | Old (Recharts) | New (Tremor) |
|---|---|---|
| **Old path** | [`src/modules/dashboard/charts/sales-trend-chart.tsx`](src/modules/dashboard/charts/sales-trend-chart.tsx:61) | — |
| **New path** | — | [`src/components/analytics/charts/area-chart.tsx`](src/components/analytics/charts/area-chart.tsx:1) |
| **Components** | `AreaChart, Area, CartesianGrid, XAxis, YAxis, Legend, Tooltip, ResponsiveContainer` | `<AreaChart data index categories colors showGradient curveType height>` |
| **Data transform** | none — `SalesTrendPoint[]` (month, leads, sales) passes through | none; localize `month` if Persian digits desired (optional) |
| **Series** | `leads` → `CHART_PALETTE.blue`, `sales` → `CHART_PALETTE.green` | `categories=["leads","sales"]`, `colors=["blue","emerald"]` |
| **Gradients** | two hand-rolled `<linearGradient>` defs (0.4 → 0) | `showGradient` prop (verify ramp ≈ 0.4 → 0) |
| **Tooltip** | [`SalesTooltip`](src/modules/dashboard/charts/sales-trend-chart.tsx:34) (entry.color/name/value loop) | [`ChartTooltip`](src/components/analytics/charts/chart-tooltip.tsx:1) via `customTooltip` (same payload contract) |
| **Legend** | default `<Legend iconType="circle">` | `showLegend` (Tremor default) **or** external [`ChartLegend`](src/components/analytics/charts/chart-legend.tsx:1) for parity |
| **Height** | `div.h-[300px]` + `ResponsiveContainer` | `height="h-[300px]"` |

### 4.2 [`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx:44) → [`donut-chart.tsx`](src/components/analytics/charts/donut-chart.tsx:1)

| Aspect | Old | New |
|---|---|---|
| **Components** | `PieChart, Pie, Cell, Tooltip, ResponsiveContainer` | `<DonutChart data category index colors variant="donut" height>` |
| **⚠️ Prop inversion** | `dataKey="value"`, `nameKey="name"` | `category="name"`, `index="value"` (Tremor donut foot-gun — see [`TREMOR_RESEARCH.md` §2.4](docs/TREMOR_RESEARCH.md:141)) |
| **Data transform** | localized `name` via [`CUSTOMER_TYPE_LABELS`](src/constants/index.ts:1) resolved in-component | **Resolve labels before passing data** via [`localizeCategories`](src/components/analytics/lib/chart-utils.ts:1); pass `{ name: localizedLabel, value }[]` |
| **Colors** | per-slice `<Cell fill={CHART_SERIES[i]}>` | `colors={["blue","violet","emerald","amber","cyan"]}` aligned **1:1 by data order** |
| **Tooltip** | [`TypeTooltip`](src/modules/dashboard/charts/customer-type-chart.tsx:27) (single entry) | [`ChartTooltip`](src/components/analytics/charts/chart-tooltip.tsx:1) (single-entry render) |
| **Legend** | hand-built 2-col `<ul>` with swatches | external [`ChartLegend`](src/components/analytics/charts/chart-legend.tsx:1); **swatch index must match slice index** |
| **Center overlay** | absolutely-positioned total + "Total" | keep as manual overlay (Tremor has none) |
| **Height** | `h-[220px]` | `height="h-[220px]"` |

### 4.3 [`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:61) → [`bar-chart.tsx`](src/components/analytics/charts/bar-chart.tsx:1)

| Aspect | Old | New |
|---|---|---|
| **Components** | `BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer` | `<BarChart data index categories colors layout="vertical" rounded height>` |
| **Per-bar color (trickiest)** | `fill` injected on each datum (AVAILABLE→green, RESERVED→amber, SOLD→red, RENTED→blue) | **Pivot to multi-category**: reshape `CategoryDatum[]` → one record per status with the status as a series key, then `categories=[status keys]` + `colors=[tokens]`. **OR** accept single color. Recommended: pivot (preserves semantics). See §6 + [`TREMOR_RESEARCH.md` §7.4](docs/TREMOR_RESEARCH.md:384). |
| **Data transform** | localize + add `fill` | [`localizeCategories`](src/components/analytics/lib/chart-utils.ts:1) + pivot via [`statusToColor`](src/components/analytics/lib/colors.ts:1) |
| **Tooltip** | [`StatusTooltip`](src/modules/dashboard/charts/property-status-chart.tsx:42) (reads `payload.name` for localized label) | [`ChartTooltip`](src/components/analytics/charts/chart-tooltip.tsx:1) with `labelResolver` reading `entry.payload.name` |
| **Cursor** | `cursor={{ fill: "rgba(148,163,184,0.1)" }}` | **dropped** — Tremor has no `cursor` prop (accept default) |
| **Legend** | none | none |
| **Height** | `h-[260px]` | `height="h-[260px]"` |

### 4.4 [`MonthlyActivityChart`](src/modules/dashboard/charts/monthly-activity-chart.tsx:65) → [`line-chart.tsx`](src/components/analytics/charts/line-chart.tsx:1)

| Aspect | Old | New |
|---|---|---|
| **Components** | `LineChart, Line, CartesianGrid, XAxis, YAxis, Legend, Tooltip, ResponsiveContainer` | `<LineChart data index categories colors curveType height>` |
| **Data transform** | none — `MonthlyActivityPoint[]` passes through | none |
| **Series** | `SERIES`: call→blue, meeting→purple, visit→cyan, other→slate | `categories=["call","meeting","visit","other"]`, `colors=["blue","violet","cyan","slate"]` |
| **Curve** | `type="monotone"` | `curveType="monotone"` |
| **Tooltip** | [`ActivityTooltip`](src/modules/dashboard/charts/monthly-activity-chart.tsx:34) | [`ChartTooltip`](src/components/analytics/charts/chart-tooltip.tsx:1) |
| **Legend** | default `<Legend iconType="circle">` | `showLegend` or external [`ChartLegend`](src/components/analytics/charts/chart-legend.tsx:1) |
| **Height** | `h-[260px]` | `height="h-[260px]"` |

### 4.5 [`HeatmapChart`](src/modules/dashboard/charts/heatmap-chart.tsx:22) → [`heatmap-chart.tsx`](src/components/analytics/charts/heatmap-chart.tsx:1)

See **§8**. It is **not** Tremor. It is moved into the analytics folder and recolored via the
new token system, but its CSS-grid logic is preserved verbatim.

### 4.6 Reports page — [`src/app/(dashboard)/reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:11) → rewritten in place

| Aspect | Old | New |
|---|---|---|
| **Imports** | full Recharts surface + [`CHART_PALETTE`](src/modules/dashboard/chart-palette.ts:9)/[`CHART_SERIES`](src/modules/dashboard/chart-palette.ts:21) | new analytics wrappers + [`lib/colors.ts`](src/components/analytics/lib/colors.ts:1) tokens |
| **Charts in page** | `monthlyData` Line, `customerTypeData` Pie, `propertyTypeData` Bar, plus a possible consultant Bar | `<LineChartWrapper>`, `<DonutChartWrapper>`, `<BarChartWrapper>` from [`charts/`](src/components/analytics/charts:1) |
| **Data** | mock generated in-component (Persian month names) | stays in-component; just swap renderer |
| **Risk** | this page **also breaks** the moment `recharts` is uninstalled ([audit §8.12](docs/DASHBOARD_AUDIT.md:425)) — must migrate in the same PR |

---

## 5. New Analytics Component APIs

> All components are default-exported from their file and re-exported via
> [`index.ts`](src/components/analytics/index.ts:1). Props marked **★** are required.

### 5.1 `AnalyticsCard`

```ts
export interface AnalyticsCardProps {
  title: string;                   // ★ card heading (Persian)
  subtitle?: string;               // secondary description
  actions?: React.ReactNode;       // header-right slot (e.g. legend toggles, range select)
  children: React.ReactNode;       // ★ the chart body
  className?: string;              // outer Card
  contentClassName?: string;       // body wrapper (e.g. to enforce height)
}
```

Replaces [`ChartCard`](src/components/shared/chart-card.tsx:27). No `"use client"` needed
(server-capable), same `Card`/`CardHeader`/`CardContent` layout.

### 5.2 `ChartTooltip`

```ts
export interface ChartTooltipProps {
  // Tremor passes { payload, active, label } — we extend with resolvers:
  payload?: TooltipEntry[];
  active?: boolean;
  label?: string | number;
  // App-level customization:
  labelResolver?: (rawPayload: Record<string, unknown>) => string;
  valueFormatter?: (n: number) => string;   // default: fmtCount
}
```

A single generic tooltip that replaces [`SalesTooltip`](src/modules/dashboard/charts/sales-trend-chart.tsx:34),
[`TypeTooltip`](src/modules/dashboard/charts/customer-type-chart.tsx:27),
[`StatusTooltip`](src/modules/dashboard/charts/property-status-chart.tsx:42), and
[`ActivityTooltip`](src/modules/dashboard/charts/monthly-activity-chart.tsx:34). Passed via
Tremor's `customTooltip` prop.

### 5.3 `ChartLegend`

```ts
export interface ChartLegendProps {
  items: LegendItem[];              // ★ label + color token + optional value
  columns?: 1 | 2 | 3;              // grid columns (default 2, parity with today)
  emptyText?: string;               // shown when items.length === 0
  className?: string;
  onToggle?: (key: string) => void; // future: series visibility toggles
}
```

Replaces the hand-built 2-column `<ul>` in [`customer-type-chart.tsx`](src/modules/dashboard/charts/customer-type-chart.tsx:79)
and optionally the default legends in SalesTrend / MonthlyActivity.

### 5.4 `Sparkline`

```ts
export interface SparklineProps {
  data: number[];                   // ★ raw values (no index key)
  color?: AnalyticsColor;           // default "blue"
  variant?: "line" | "bar";         // default "line"
  showGradient?: boolean;
  className?: string;               // e.g. "h-8 w-20"
}
```

Thin wrapper around Tremor `Sparkline`. Used (optionally) inside `MetricCard` for the trend
strip — today the card uses a static `trendValue` string.

### 5.5 `MetricCard` (redesigned)

```ts
export interface MetricCardProps {
  title: string;                              // ★
  value: number | string;                     // ★ number → count-up; string → as-is
  icon: React.ComponentType<{ className?: string }>;   // ★ lucide icon
  color?: AnalyticsColor;                     // icon chip color (default "blue")
  trend?: KpiTrend;                           // "up" | "down" | "flat"
  trendValue?: string;                        // e.g. "+12.5%"
  trendLabel?: string;                        // default "vs last period"
  sparkline?: number[];                       // optional mini-trend strip
  loading?: boolean;                          // skeleton state
  className?: string;
}
```

Keeps the count-up behavior from [`useCountUp`](src/components/shared/metric-card.tsx:101) and
framer-motion entrance, but adopts the token-based color system. The existing
[`MetricCard`](src/components/shared/metric-card.tsx:39) does not import Recharts, so this is
a **style/consistency** redesign rather than a forced migration.

### 5.6 Chart wrappers

All wrappers share the [`ChartBaseProps`](src/components/analytics/types/analytics.ts:1) base.

```ts
// AreaChart
export interface AreaChartWrapperProps<T> extends ChartBaseProps {
  data: T[];                       // ★ e.g. SalesTrendPoint[]
  index: keyof T & string;         // ★ "month"
  categories: (keyof T & string)[];// ★ ["leads","sales"]
  colors?: AnalyticsColor[];       // default derived from categories order
  series?: SeriesConfig[];         // ★ alternative: full metadata (label + color)
  showGradient?: boolean;          // default true
  curveType?: "linear" | "monotone" | "step";   // default "monotone"
  customTooltip?: React.ComponentType<ChartTooltipProps>;
}

// LineChart  — identical shape (no showGradient)
export interface LineChartWrapperProps<T> extends ChartBaseProps { /* data, index, categories, colors, series, curveType, customTooltip */ }

// BarChart
export interface BarChartWrapperProps<T> extends ChartBaseProps {
  data: T[];
  index: keyof T & string;
  categories: (keyof T & string)[];
  colors?: AnalyticsColor[];
  series?: SeriesConfig[];
  layout?: "vertical" | "horizontal";   // default "vertical"
  rounded?: boolean;                     // default true (top corners)
  relative?: boolean;                    // 100% stack
  stack?: boolean;
  customTooltip?: React.ComponentType<ChartTooltipProps>;
}

// DonutChart
export interface DonutChartWrapperProps<T> extends ChartBaseProps {
  data: T[];
  category: keyof T & string;     // ★ label key (Tremor inversion)
  index: keyof T & string;        // ★ value key
  colors?: AnalyticsColor[];      // per-slice, by data order
  variant?: "donut" | "pie";      // default "donut"
  showLabel?: boolean;
  centerLabel?: { value: string | number; caption?: string };  // manual overlay
  legend?: boolean | "external";  // default "external" (uses ChartLegend)
  customTooltip?: React.ComponentType<ChartTooltipProps>;
}

// RadialChart (optional, gauge-style)
export interface RadialChartWrapperProps<T> extends ChartBaseProps {
  data: T[];
  category: keyof T & string;
  index: keyof T & string;
  colors?: AnalyticsColor[];      // single token typical
  showLabel?: boolean;
}
```

---

## 6. Color System

### 6.1 Concept → Tremor token

| Dashboard concept | Old hex ([`chart-palette.ts`](src/modules/dashboard/chart-palette.ts:9)) | New Tremor token |
|---|---|---|
| Sales / leads / call / RENTED / heatmap base | `#3b82f6` blue | `blue` |
| Revenue / deals / AVAILABLE | `#22c55e` green | `emerald` |
| Rent / RESERVED | `#f59e0b` amber | `amber` |
| Sold / SOLD | `#ef4444` red | `rose` |
| Customers / meeting | `#8b5cf6` purple | `violet` |
| Visit | `#06b6d4` cyan | `cyan` |
| Inactive / other / fallback | `#64748b` slate | `slate` |
| (accent) | `#6366f1` indigo | `indigo` |

> Note: the task brief specifies `rose` for **Sold** and `violet` for **Customers**. The old
> code used `red`/`purple`; we adopt the brief's tokens (`rose`/`violet`) as the canonical
> post-migration values.

### 6.2 Status semantic map (PropertyStatus)

```ts
// src/components/analytics/lib/colors.ts
export const STATUS_COLOR: Record<PropertyStatus, AnalyticsColor> = {
  AVAILABLE: "emerald",
  RESERVED:  "amber",
  SOLD:      "rose",
  RENTED:    "blue",
};
```

### 6.3 Ordered series (replaces [`CHART_SERIES`](src/modules/dashboard/chart-palette.ts:21))

```ts
export const SERIES_COLOR_TOKENS: AnalyticsColor[] = [
  "blue", "violet", "emerald", "amber", "cyan", "rose", "indigo", "slate",
];
```

### 6.4 CSS custom properties for dark mode

Tremor resolves each named token to `--color-<name>-<shade>`. Override in
[`src/app/globals.css`](src/app/globals.css:1) for both themes:

```css
:root {
  --color-blue-500:   oklch(0.62 0.19 255);   /* sales / leads   */
  --color-emerald-500:oklch(0.70 0.17 160);   /* revenue         */
  --color-amber-500:  oklch(0.77 0.16 70);    /* rent / reserved */
  --color-rose-500:   oklch(0.65 0.22 16);    /* sold            */
  --color-violet-500: oklch(0.62 0.19 300);   /* customers       */
  --color-cyan-500:   oklch(0.70 0.13 200);   /* visit           */
  --color-slate-500:  oklch(0.63 0.01 250);   /* inactive        */
}

.dark {
  /* Slightly brighter/lower-saturation variants for dark bg */
  --color-blue-500:   oklch(0.70 0.18 255);
  --color-emerald-500:oklch(0.76 0.16 160);
  --color-amber-500:  oklch(0.80 0.15 70);
  --color-rose-500:   oklch(0.70 0.20 16);
  --color-violet-500: oklch(0.70 0.18 300);
  --color-cyan-500:   oklch(0.74 0.12 200);
  --color-slate-500:  oklch(0.70 0.01 250);
}
```

This retires the monochrome `--chart-1..--chart-5` placeholders at
[`globals.css:71`](src/app/globals.css:71) (or keeps them for non-analytics uses) and makes
the analytics surface **theme-aware** — closing [audit §8.7](docs/DASHBOARD_AUDIT.md:409).

### 6.5 Axis / grid neutral

Replaces [`AXIS_NEUTRAL`](src/modules/dashboard/chart-palette.ts:33). Tremor's gridlines use
`--color-slate-*` by default; the `showGridLines` toggle is enough. No custom hex needed.

---

## 7. Number Formatting

A new [`lib/format.ts`](src/components/analytics/lib/format.ts:1) provides the
`valueFormatter` family for Tremor (which expects `(n: number) => string`). All use the
**`fa-IR`** locale for Persian digits, matching the RTL page.

```ts
// src/components/analytics/lib/format.ts
const FA = "fa-IR";

/** Integer counts: 1,234 → "۱٬۲۳۴" */
export const fmtCount = (n: number): string =>
  new Intl.NumberFormat(FA, { maximumFractionDigits: 0 }).format(n);

/** Compact: 1,200,000 → "۱٫۲ میلیون" / "1.2M" fallback */
export const fmtCompact = (n: number): string =>
  new Intl.NumberFormat(FA, { notation: "compact", maximumFractionDigits: 1 }).format(n);

/** Percentage: 12.5 → "۱۲٫۵٪" */
export const fmtPercent = (n: number, fractionDigits = 1): string =>
  `${new Intl.NumberFormat(FA, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(n)}٪`;

/** Currency (Toman / IRR). compact by default for large real-estate figures. */
export const fmtCurrency = (n: number, compact = true): string =>
  new Intl.NumberFormat(FA, {
    style: "currency",
    currency: "IRR",
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  }).format(n);
```

### 7.1 Relationship to existing [`src/utils/format.ts`](src/utils/format.ts:1)

| Existing | New analytics formatter | Notes |
|---|---|---|
| [`formatPercent`](src/utils/format.ts:41) (`en-US`, `%`) | `fmtPercent` (`fa-IR`, `٪`) | Locale upgrade for charts |
| [`formatCompact`](src/utils/format.ts:15) (`en-US`) | `fmtCompact` (`fa-IR`) | Persian digits on charts |
| [`formatNumber`](src/utils/format.ts:23) | `fmtCount` | fa-IR variant for charts |
| [`formatCurrency`](src/utils/format.ts:31) | `fmtCurrency` | fa-IR variant |

> **Do not delete** [`src/utils/format.ts`](src/utils/format.ts:1) — other modules (KPI tiles,
> tables) may still depend on its `en-US` output. The new file is **analytics-scoped**. The two
> can be reconciled later by parameterizing the locale.

### 7.2 Usage

```tsx
<LineChartWrapper data={monthlyActivity} valueFormatter={fmtCount} ... />
<RadialChartWrapper data={conversion}     valueFormatter={(n) => fmtPercent(n, 1)} ... />
```

---

## 8. Heatmap Strategy

> **Tremor has no heatmap.** ([`TREMOR_RESEARCH.md` §8.8](docs/TREMOR_RESEARCH.md:407),
> [audit §1.5](docs/DASHBOARD_AUDIT.md:103)). The heatmap stays custom.

### 8.1 What changes vs. what stays

| Aspect | Decision |
|---|---|
| Component type | **Custom CSS grid** — no Tremor primitive |
| Location | **Moved** from [`src/modules/dashboard/charts/heatmap-chart.tsx`](src/modules/dashboard/charts/heatmap-chart.tsx:22) → [`src/components/analytics/charts/heatmap-chart.tsx`](src/components/analytics/charts/heatmap-chart.tsx:1) |
| Grid layout (Sat..Fri × hours 8..20) | **Preserved verbatim** — RTL day order must survive |
| Cell opacity ramp (`0.18 + (v/max)*0.82`) | **Preserved** |
| Cell color source | **Re-colored**: instead of hard-coded `CHART_PALETTE.blue`, read the resolved `--color-blue-500` CSS variable (so it becomes theme-aware, matching the new system) |
| Tooltip | Keep native `title` attribute (simple, accessible, no extra deps). Optional future: replace with a lightweight popover. |
| Legend | "Less ▢▢▢▢▢ More" ramp — **refactored** to use the same CSS-variable color, rendered via [`ChartLegend`](src/components/analytics/charts/chart-legend.tsx:1)-compatible styling |
| Data shape | `HeatmapCell[]` from [`use-dashboard-data.ts`](src/hooks/use-dashboard-data.ts:1) — **unchanged** |

### 8.2 Refactor scope

1. Move file into the analytics folder.
2. Replace `import { CHART_PALETTE } from "@/modules/dashboard/chart-palette"` with
   `import { heatmapCellColor } from "../lib/colors"` (reads CSS var).
3. Wrap in [`AnalyticsCard`](src/components/analytics/charts/analytics-card.tsx:1) for header
   consistency.
4. No behavioral change to grid math or RTL ordering.

---

## 9. Migration Order (Dependency-Safe)

The build must never break between steps. Each step compiles independently.

```mermaid
flowchart TD
  S1["1. Install tremor + wire @source"] --> S2
  S2["2. Foundation: types, lib/colors, lib/format, lib/chart-utils"] --> S3
  S3["3. Reusable wrappers: AnalyticsCard, ChartTooltip, ChartLegend, Sparkline, MetricCard"] --> S4
  S4["4. Chart wrappers: AreaChart, DonutChart, BarChart, LineChart, RadialChart"] --> S5
  S5["5. HeatmapChart move + recolor"] --> S6
  S6["6. Wire dashboard page to new components"] --> S7
  S7["7. Wire reports page to new components"] --> S8
  S8["8. Delete old chart files under src/modules/dashboard/charts/"] --> S9
  S9["9. Remove recharts from package.json"] --> S10
  S10["10. Verify build, lint, grep for recharts"] --> S11["DONE"]
```

### 9.1 Step detail

| # | Step | Files touched | Build state after |
|---|---|---|---|
| 1 | Install `tremor`, pin exact version; add `@source` to [`globals.css`](src/app/globals.css:1); add `--color-*-500` overrides | [`package.json`](package.json:1), [`src/app/globals.css`](src/app/globals.css:1) | ✅ green (old charts still render via recharts) |
| 2 | Create [`types/analytics.ts`](src/components/analytics/types/analytics.ts:1), [`lib/colors.ts`](src/components/analytics/lib/colors.ts:1), [`lib/format.ts`](src/components/analytics/lib/format.ts:1), [`lib/chart-utils.ts`](src/components/analytics/lib/chart-utils.ts:1) | new files | ✅ green (nothing imports them yet) |
| 3 | Create [`analytics-card.tsx`](src/components/analytics/charts/analytics-card.tsx:1), [`chart-tooltip.tsx`](src/components/analytics/charts/chart-tooltip.tsx:1), [`chart-legend.tsx`](src/components/analytics/charts/chart-legend.tsx:1), [`sparkline.tsx`](src/components/analytics/charts/sparkline.tsx:1), [`metric-card.tsx`](src/components/analytics/charts/metric-card.tsx:1) + [`index.ts`](src/components/analytics/index.ts:1) barrel | new files | ✅ green |
| 4 | Create [`area-chart.tsx`](src/components/analytics/charts/area-chart.tsx:1), [`line-chart.tsx`](src/components/analytics/charts/line-chart.tsx:1), [`bar-chart.tsx`](src/components/analytics/charts/bar-chart.tsx:1), [`donut-chart.tsx`](src/components/analytics/charts/donut-chart.tsx:1), [`radial-chart.tsx`](src/components/analytics/charts/radial-chart.tsx:1) | new files | ✅ green |
| 5 | Move + recolor [`heatmap-chart.tsx`](src/components/analytics/charts/heatmap-chart.tsx:1) | new + (temporarily) both old and new coexist | ✅ green |
| 6 | Update [`src/app/(dashboard)/dashboard/page.tsx`](src/app/(dashboard)/dashboard/page.tsx:1): swap `<SalesTrendChart>` etc. for new wrappers; keep old files in place until reports page is done | dashboard page | ✅ green |
| 7 | Update [`src/app/(dashboard)/reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:11): replace Recharts JSX with new wrappers | reports page | ✅ green — **no file now imports recharts** |
| 8 | Delete [`sales-trend-chart.tsx`](src/modules/dashboard/charts/sales-trend-chart.tsx:1), [`customer-type-chart.tsx`](src/modules/dashboard/charts/customer-type-chart.tsx:1), [`property-status-chart.tsx`](src/modules/dashboard/charts/property-status-chart.tsx:1), [`monthly-activity-chart.tsx`](src/modules/dashboard/charts/monthly-activity-chart.tsx:1), (old) [`heatmap-chart.tsx`](src/modules/dashboard/charts/heatmap-chart.tsx:1). Optionally retire [`chart-palette.ts`](src/modules/dashboard/chart-palette.ts:1) once reports page stops importing it. | deletions | ✅ green |
| 9 | Remove `"recharts": "^3.9.1"` from [`package.json`](package.json:30); run `npm install` to update lockfile | [`package.json`](package.json:1) | ✅ green |
| 10 | Verify: `npm run build`, `npm run lint`, `grep -RIn "recharts" src/` empty, visual QA in light + dark | — | ✅ DONE |

### 9.2 Why this order

- **Reports page migration (step 7) must precede the recharts removal (step 9)** — otherwise
  the build breaks the moment `recharts` is uninstalled ([audit §8.12](docs/DASHBOARD_AUDIT.md:425)).
- **Old chart files are kept until step 8** so the dashboard can compile during steps 6–7 even
  if a wrapper needs a quick fix.
- **Each new file is self-contained**, so steps 2–5 are purely additive (no risk to existing
  build).

---

## 10. Acceptance Criteria Checklist

Maps the user's acceptance criteria to concrete deliverables.

| # | Criterion | Deliverable / Verification |
|---|---|---|
| ✅ AC-1 | **Tremor installed** | `npm i tremor@<pinned>`; `npm ls tremor` shows it; [`package.json`](package.json:1) contains `"tremor"` |
| ✅ AC-2 | **Recharts completely removed** | `"recharts"` line absent from [`package.json`](package.json:30); `grep -RIn "from \"recharts\"" src/` returns nothing; `node_modules/recharts` exists only nested under `tremor/` (if at all) |
| ✅ AC-3 | **All 5 existing charts migrated to Tremor** | [`area-chart.tsx`](src/components/analytics/charts/area-chart.tsx:1), [`donut-chart.tsx`](src/components/analytics/charts/donut-chart.tsx:1), [`bar-chart.tsx`](src/components/analytics/charts/bar-chart.tsx:1), [`line-chart.tsx`](src/components/analytics/charts/line-chart.tsx:1) replace the 4 Recharts files; [`heatmap-chart.tsx`](src/components/analytics/charts/heatmap-chart.tsx:1) stays custom (Tremor has none) |
| ✅ AC-4 | **Reports page migrated** | [`src/app/(dashboard)/reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:1) imports only from [`@/components/analytics`](src/components/analytics/index.ts:1), no Recharts |
| ✅ AC-5 | **Custom tooltips preserved** | [`ChartTooltip`](src/components/analytics/charts/chart-tooltip.tsx:1) covers all 4 tooltip variants via `labelResolver` + `valueFormatter`; passed through Tremor `customTooltip` |
| ✅ AC-6 | **Custom legends preserved** | [`ChartLegend`](src/components/analytics/charts/chart-legend.tsx:1) renders the donut 2-col legend; default legends via `showLegend` where parity is acceptable |
| ✅ AC-7 | **Color system theme-aware** | [`lib/colors.ts`](src/components/analytics/lib/colors.ts:1) tokens + `--color-*-500` overrides in [`globals.css`](src/app/globals.css:1) for `:root` and `.dark` (Sales→blue, Revenue→emerald, Rent→amber, Sold→rose, Customers→violet, Inactive→slate) |
| ✅ AC-8 | **fa-IR number formatting** | [`lib/format.ts`](src/components/analytics/lib/format.ts:1): `fmtCount`, `fmtCompact`, `fmtPercent`, `fmtCurrency` all `fa-IR` |
| ✅ AC-9 | **Heatmap preserved** | [`heatmap-chart.tsx`](src/components/analytics/charts/heatmap-chart.tsx:1) custom, RTL Sat..Fri, opacity ramp intact, recolored via CSS var |
| ✅ AC-10 | **Data layer unchanged** | [`src/hooks/use-dashboard-data.ts`](src/hooks/use-dashboard-data.ts:1) and services untouched; new components import types from the hook only |
| ✅ AC-11 | **Build green** | `npm run build` + `npm run lint` pass; no Recharts imports remain |
| ✅ AC-12 | **Dependency-safe migration order** | Steps 1→10 in §9; build compiles after every step |

---

### Appendix A — Quick reference: old → new file paths

| Old | New |
|---|---|
| [`src/components/shared/chart-card.tsx`](src/components/shared/chart-card.tsx:27) | [`src/components/analytics/charts/analytics-card.tsx`](src/components/analytics/charts/analytics-card.tsx:1) |
| [`src/components/shared/metric-card.tsx`](src/components/shared/metric-card.tsx:39) | [`src/components/analytics/charts/metric-card.tsx`](src/components/analytics/charts/metric-card.tsx:1) |
| [`src/modules/dashboard/chart-palette.ts`](src/modules/dashboard/chart-palette.ts:9) | [`src/components/analytics/lib/colors.ts`](src/components/analytics/lib/colors.ts:1) |
| [`src/modules/dashboard/charts/sales-trend-chart.tsx`](src/modules/dashboard/charts/sales-trend-chart.tsx:61) | [`src/components/analytics/charts/area-chart.tsx`](src/components/analytics/charts/area-chart.tsx:1) (instance) |
| [`src/modules/dashboard/charts/customer-type-chart.tsx`](src/modules/dashboard/charts/customer-type-chart.tsx:44) | [`src/components/analytics/charts/donut-chart.tsx`](src/components/analytics/charts/donut-chart.tsx:1) (instance) |
| [`src/modules/dashboard/charts/property-status-chart.tsx`](src/modules/dashboard/charts/property-status-chart.tsx:61) | [`src/components/analytics/charts/bar-chart.tsx`](src/components/analytics/charts/bar-chart.tsx:1) (instance) |
| [`src/modules/dashboard/charts/monthly-activity-chart.tsx`](src/modules/dashboard/charts/monthly-activity-chart.tsx:65) | [`src/components/analytics/charts/line-chart.tsx`](src/components/analytics/charts/line-chart.tsx:1) (instance) |
| [`src/modules/dashboard/charts/heatmap-chart.tsx`](src/modules/dashboard/charts/heatmap-chart.tsx:22) | [`src/components/analytics/charts/heatmap-chart.tsx`](src/components/analytics/charts/heatmap-chart.tsx:1) (moved) |
| bespoke tooltip fns (×4) | [`src/components/analytics/charts/chart-tooltip.tsx`](src/components/analytics/charts/chart-tooltip.tsx:1) (single) |
| bespoke legend (×1) | [`src/components/analytics/charts/chart-legend.tsx`](src/components/analytics/charts/chart-legend.tsx:1) (single) |
| — (new) | [`src/components/analytics/charts/sparkline.tsx`](src/components/analytics/charts/sparkline.tsx:1) |
| — (new) | [`src/components/analytics/charts/radial-chart.tsx`](src/components/analytics/charts/radial-chart.tsx:1) |

### Appendix B — Open items to confirm before implementation

1. **Exact `tremor` version** that resolves cleanly under React `19.2.4` (run `npm info tremor version peerDependencies`).
2. **Tremor dist path** for the Tailwind v4 `@source` directive (inspect `node_modules/tremor/package.json` post-install).
3. **Whether `recharts` appears in `tremor`'s `dependencies`** (cosmetic; does not block the migration — see §1.3).
4. **Per-bar coloring strategy** for PropertyStatus — confirm pivot-to-multi-category is preferred over single-color (§4.3).
