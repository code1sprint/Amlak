# Dashboard Audit — Recharts → Tremor Migration

> **Source of truth** for migrating the AMLAK CRM analytics dashboard from
> **Recharts `^3.9.1`** to **Tremor**.
>
> - **Project**: Next.js 16.2.10 / React 19.2.4 / TypeScript 5 / Tailwind CSS v4
> - **Current charting lib**: `recharts ^3.9.1` (installed in [`package.json`](package.json:30))
> - **Target lib**: `tremor` — **NOT yet installed** (no `@tremor` package present in [`package.json`](package.json:11))
> - **Scope**: [`src/app/(dashboard)/dashboard/page.tsx`](src/app/(dashboard)/dashboard/page.tsx:1) and everything under [`src/modules/dashboard/`](src/modules/dashboard:1)
> - **Out-of-scope but affected**: [`src/app/(dashboard)/reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:1) (also imports `recharts`)

This document is **documentation only** — no implementation code was changed.

---

## Table of Contents

1. [Current Recharts Usage Map](#1-current-recharts-usage-map)
2. [Data Shapes](#2-data-shapes)
3. [Color Palette](#3-color-palette)
4. [Shared Components](#4-shared-components)
5. [KPI / Metric Card Structure](#5-kpi--metric-card-structure)
6. [Dashboard Page Composition](#6-dashboard-page-composition)
7. [Removal Checklist](#7-removal-checklist)
8. [Migration Risk Notes](#8-migration-risk-notes)

---

## 1. Current Recharts Usage Map

The dashboard renders **four Recharts-powered charts** plus **one custom (non-Recharts) heatmap**. Each chart is a client component (`"use client"`) wrapped by the shared [`ChartCard`](src/components/shared/chart-card.tsx:1) shell and uses Recharts' [`ResponsiveContainer`](src/modules/dashboard/charts/sales-trend-chart.tsx:14) to fill its parent's height/width.

### 1.1 [`SalesTrendChart`](src/modules/dashboard/charts/sales-trend-chart.tsx:61)

| Attribute | Detail |
|---|---|
| **Chart type** | Area chart (`AreaChart`) — two overlapping gradient-filled areas |
| **Recharts imports** | `Area`, `AreaChart`, `CartesianGrid`, `Legend`, `ResponsiveContainer`, `Tooltip`, `XAxis`, `YAxis` |
| **Data shape** | `SalesTrendPoint[]` — `{ month, leads, sales }` |
| **Series / keys** | `leads` (gradient `url(#leadsGradient)`, stroke `CHART_PALETTE.blue`) and `sales` (gradient `url(#salesGradient)`, stroke `CHART_PALETTE.green`) |
| **XAxis** | `dataKey="month"`, neutral tick fill, no axis/tick lines |
| **YAxis** | `allowDecimals={false}`, neutral ticks, no lines |
| **Grid** | `CartesianGrid` dashed (`strokeDasharray="3 3"`), `AXIS_NEUTRAL` at `strokeOpacity={0.2}`, vertical hidden |
| **Gradients** | Two `<linearGradient>` defs (vertical, `stopOpacity 0.4 → 0`) for leads (blue) and sales (green) |
| **Tooltip** | **Custom** — [`SalesTooltip`](src/modules/dashboard/charts/sales-trend-chart.tsx:34): header label + per-series row (colored dot + name + value). Reads `entry.color` for swatch. |
| **Legend** | **Default** Recharts `<Legend iconType="circle">` (no custom render) |
| **Curve** | `type="monotone"`, `strokeWidth={2}` |
| **Container** | fixed-height `div` (`h-[300px]`) wrapping `ResponsiveContainer` |
| **ChartCard** | title `روند فروش و سرنخ‌ها`, subtitle `مقایسه سرنخ‌های جدید و معاملات بسته‌شده (۶ ماه اخیر)` |

### 1.2 [`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx:44)

| Attribute | Detail |
|---|---|
| **Chart type** | Donut / pie (`PieChart`) with center overlay showing the total count |
| **Recharts imports** | `Cell`, `Pie`, `PieChart`, `ResponsiveContainer`, `Tooltip` |
| **Data shape** | `CategoryDatum[]` — `{ name, value }`; `name` mapped to a localized label via [`CUSTOMER_TYPE_LABELS`](src/constants/index.ts:1) |
| **Series / keys** | `dataKey="value"`, `nameKey="name"` |
| **Pie config** | `cx="50%" cy="50%"`, `innerRadius={58}`, `outerRadius={86}`, `paddingAngle={2}`, `stroke="none"` |
| **Colors** | Per-slice via `<Cell>` using `CHART_SERIES[index % length]` |
| **Tooltip** | **Custom** — [`TypeTooltip`](src/modules/dashboard/charts/customer-type-chart.tsx:27): single payload item (`name: value`) |
| **Legend** | **Custom (manual)** — external `<ul>` with 2-column grid, colored dot per `CHART_SERIES` index, label, and value. Empties render a fallback note. |
| **Center label** | Absolutely-positioned overlay (`absolute inset-0 flex ... center`) showing total + "Total" |
| **Container** | fixed-height `div` (`h-[220px]`) + `ResponsiveContainer` |
| **ChartCard** | title `مشتریان بر اساس نوع`, subtitle `بخش‌بندی سرنخ‌ها` |

### 1.3 [`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:61)

| Attribute | Detail |
|---|---|
| **Chart type** | Vertical bar chart (`BarChart`) |
| **Recharts imports** | `Bar`, `BarChart`, `CartesianGrid`, `ResponsiveContainer`, `Tooltip`, `XAxis`, `YAxis` |
| **Data shape** | `CategoryDatum[]` — augmented in-component to add `label` (localized) and `fill` (per status color) |
| **Series / keys** | `Bar dataKey="value"` with per-bar `fill` set on each datum (status-colored) |
| **Bar config** | `radius={[6,6,0,0]}` (top-rounded), `maxBarSize={64}` |
| **Status → color map** | `STATUS_COLORS`: AVAILABLE→green, RESERVED→amber, SOLD→red, RENTED→blue (falls back to `CHART_PALETTE.slate`) |
| **XAxis** | `dataKey="label"` |
| **YAxis** | `allowDecimals={false}` |
| **Grid** | `CartesianGrid` dashed, neutral, vertical hidden |
| **Tooltip** | **Custom** — [`StatusTooltip`](src/modules/dashboard/charts/property-status-chart.tsx:42): resolves localized status label from `item.payload.name` |
| **Cursor** | `cursor={{ fill: "rgba(148,163,184,0.1)" }}` |
| **Legend** | None (single series; color semantics explained by X axis labels) |
| **Container** | `h-[260px]` + `ResponsiveContainer` |
| **ChartCard** | title `املاک بر اساس وضعیت`, subtitle `تفکیک موجودی` |

### 1.4 [`MonthlyActivityChart`](src/modules/dashboard/charts/monthly-activity-chart.tsx:65)

| Attribute | Detail |
|---|---|
| **Chart type** | Multi-series line chart (`LineChart`) — 4 series |
| **Recharts imports** | `CartesianGrid`, `Legend`, `Line`, `LineChart`, `ResponsiveContainer`, `Tooltip`, `XAxis`, `YAxis` |
| **Data shape** | `MonthlyActivityPoint[]` — `{ month, call, meeting, visit, other }` |
| **Series / keys** | `SERIES` constant maps `key → color`: `call`→blue, `meeting`→purple, `visit`→cyan, `other`→slate |
| **Line config** | `type="monotone"`, `strokeWidth={2}`, `dot={{ r:3, fill: color }}`, `activeDot={{ r:5 }}` |
| **XAxis** | `dataKey="month"` |
| **YAxis** | `allowDecimals={false}` |
| **Grid** | `CartesianGrid` dashed, neutral, vertical hidden |
| **Tooltip** | **Custom** — [`ActivityTooltip`](src/modules/dashboard/charts/monthly-activity-chart.tsx:34): label header + per-series row with colored dot |
| **Legend** | **Default** Recharts `<Legend iconType="circle">` |
| **Container** | `h-[260px]` + `ResponsiveContainer` |
| **ChartCard** | title `تفکیک فعالیت‌ها`, subtitle `تماس‌ها، جلسات و بازدیدها در هر ماه` |

### 1.5 [`HeatmapChart`](src/modules/dashboard/charts/heatmap-chart.tsx:22) — ⚠️ NOT Recharts

| Attribute | Detail |
|---|---|
| **Chart type** | Custom CSS-grid heatmap (day-of-week × hour-of-day) |
| **Recharts imports** | **None** — pure React + CSS grid |
| **Data shape** | `HeatmapCell[]` — `{ day, hour, value }` |
| **Grid** | `Sat..Fri` × hours `8..20` (13 columns); `gridTemplateColumns: 44px repeat(13, ...)` |
| **Cell color** | `backgroundColor: CHART_PALETTE.blue`; `opacity = 0.18 + (value/maxValue) * 0.82` (0-value cells at 0.08) |
| **Tooltip** | Native browser `title` attribute on each cell (`${day} ${hour}:00 — ${value} activities`) |
| **Legend** | Custom manual "Less ▢▢▢▢▢ More" opacity ramp (0.18 → 1) |
| **Risk note** | **Tremor has no native heatmap component** — this will remain custom-built. See §8. |

### 1.6 Summary Matrix

| Chart | Recharts? | Type | Custom Tooltip | Custom Legend | Animations |
|---|---|---|---|---|---|
| [`SalesTrendChart`](src/modules/dashboard/charts/sales-trend-chart.tsx:61) | ✅ | Area (2 series, gradient) | ✅ Yes | ❌ Default | Recharts default |
| [`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx:44) | ✅ | Donut/Pie | ✅ Yes | ✅ Custom | Recharts default |
| [`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:61) | ✅ | Vertical Bar | ✅ Yes | ❌ None | Recharts default |
| [`MonthlyActivityChart`](src/modules/dashboard/charts/monthly-activity-chart.tsx:65) | ✅ | Line (4 series) | ✅ Yes | ❌ Default | Recharts default |
| [`HeatmapChart`](src/modules/dashboard/charts/heatmap-chart.tsx:22) | ❌ | CSS heatmap | n/a (title attr) | ✅ Custom | CSS hover scale |

---

## 2. Data Shapes

All chart-data types are **defined locally in** [`src/hooks/use-dashboard-data.ts`](src/hooks/use-dashboard-data.ts:26) (the chart components import them from there, not from [`src/types/index.ts`](src/types/index.ts:1)).

### 2.1 Chart input types

```ts
// src/hooks/use-dashboard-data.ts
export interface SalesTrendPoint {
  month: string;   // e.g. "Jan"
  leads: number;
  sales: number;
}

export interface CategoryDatum {       // used by CustomerType + PropertyStatus charts
  name: string;   // raw enum value (e.g. "BUYER", "AVAILABLE")
  value: number;
}

export interface MonthlyActivityPoint {
  month: string;
  call: number;
  meeting: number;
  visit: number;
  other: number;
}

export interface HeatmapCell {
  day: string;   // "Sat".."Fri"
  hour: number;  // 8..20
  value: number;
}

export interface ConsultantRanking {
  id: string;
  name: string;
  avatar: string | undefined;
  registeredProperties: number;
  closedDeals: number;
  totalCustomers: number;
  conversionRate: number;     // 0..100
  trend: "up" | "down" | "flat";
}
```

### 2.2 Component prop interfaces

| Component | Prop | Type | Source |
|---|---|---|---|
| [`SalesTrendChart`](src/modules/dashboard/charts/sales-trend-chart.tsx:24) | `data` | `SalesTrendPoint[]` | hook |
| [`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx:17) | `data` | `CategoryDatum[]` | hook |
| [`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:26) | `data` | `CategoryDatum[]` | hook |
| [`MonthlyActivityChart`](src/modules/dashboard/charts/monthly-activity-chart.tsx:24) | `data` | `MonthlyActivityPoint[]` | hook |
| [`HeatmapChart`](src/modules/dashboard/charts/heatmap-chart.tsx:15) | `data` | `HeatmapCell[]` | hook |
| [`DashboardMetrics`](src/modules/dashboard/dashboard-metrics.tsx:25) | `kpis` | `DashboardKpis` | hook |
| [`ConsultantLeaderboard`](src/modules/dashboard/consultant-leaderboard.tsx:17) | `ranking` | `ConsultantRanking[]` + `loading: boolean` | hook |
| [`RecentActivity`](src/modules/dashboard/recent-activity.tsx:28) | `activities` | `Activity[]` + `loading` + `customerNameById: Record<string,string>` | types |
| [`RecentCustomers`](src/modules/dashboard/recent-customers.tsx:22) | `customers` | `Customer[]` + `loading` | types |
| [`RecentProperties`](src/modules/dashboard/recent-properties.tsx:20) | `properties` | `Property[]` + `loading` | types |

### 2.3 KPI / top-level aggregate

```ts
// src/hooks/use-dashboard-data.ts
export interface DashboardKpis {
  totalCustomers: number;
  totalProperties: number;
  todaysVisits: number;
  callsToday: number;
  meetingsThisWeek: number;
  conversionRate: number;   // 0..100
}

export interface DashboardData {        // full hook return
  loading: boolean;
  error: string | null;
  customers: Customer[];
  properties: Property[];
  activities: Activity[];
  users: User[];
  kpis: DashboardKpis;
  salesTrend: SalesTrendPoint[];
  customerTypeDistribution: CategoryDatum[];
  propertyStatusDistribution: CategoryDatum[];
  monthlyActivity: MonthlyActivityPoint[];
  heatmap: HeatmapCell[];
  leaderboard: ConsultantRanking[];
  recentActivities: Activity[];
  recentCustomers: Customer[];
  recentProperties: Property[];
  customerNameById: Record<string, string>;
}
```

> **Note on the Zustand store:** [`src/store/dashboard-store.ts`](src/store/dashboard-store.ts:1) defines a **parallel, separate** set of shapes (`DashboardMetrics`, `ChartSeriesPoint`, `DashboardChartData`). These use `{ label, value }` instead of `{ name, value }` and are **not consumed by the dashboard page** (the page uses the [`useDashboardData`](src/hooks/use-dashboard-data.ts:285) hook). The store is currently dormant for dashboard rendering but should be reviewed during migration to avoid a duplicate-aggregation conflict.

### 2.4 Underlying domain enums (used as chart series keys)

From [`src/types/index.ts`](src/types/index.ts:13):

```ts
enum CustomerType   { BUYER, SELLER, TENANT, LANDLORD, INVESTOR }
enum PropertyStatus { AVAILABLE, RESERVED, SOLD, RENTED }
enum PropertyType   { APARTMENT, HOUSE, VILLA, OFFICE, SHOP, LAND }
enum ActivityType   { CALL, MEETING, VISIT, REMINDER, NOTE, EMAIL, WHATSAPP }
enum FollowUpStatus { NEW, CONTACTED, INTERESTED, NEGOTIATION, CLOSED, LOST }
enum UserRole       { SUPER_ADMIN, MANAGER, CONSULTANT, ASSISTANT }
```

---

## 3. Color Palette

Defined in [`src/modules/dashboard/chart-palette.ts`](src/modules/dashboard/chart-palette.ts:1). **Recharts consumes these as plain hex strings** (not Tailwind/CSS variables), so they are **not theme-aware** — the same hex is used in both light and dark mode.

### 3.1 Named palette — [`CHART_PALETTE`](src/modules/dashboard/chart-palette.ts:9)

| Key | Hex | Used by |
|---|---|---|
| `blue`   | `#3b82f6` | SalesTrend leads, MonthlyActivity call, PropertyStatus RENTED, Heatmap cells |
| `green`  | `#22c55e` | SalesTrend sales, PropertyStatus AVAILABLE |
| `amber`  | `#f59e0b` | PropertyStatus RESERVED |
| `purple` | `#8b5cf6` | MonthlyActivity meeting |
| `red`    | `#ef4444` | PropertyStatus SOLD |
| `cyan`   | `#06b6d4` | MonthlyActivity visit |
| `indigo` | `#6366f1` | (available, currently unused in charts) |
| `slate`  | `#64748b` | MonthlyActivity other, PropertyStatus fallback |

### 3.2 Ordered series palette — [`CHART_SERIES`](src/modules/dashboard/chart-palette.ts:21)

`[blue, purple, green, amber, cyan, red, indigo, slate]` — applied by **index modulo length** in [`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx:68) (both slice colors and the manual legend swatches).

### 3.3 Axis/grid neutral — [`AXIS_NEUTRAL`](src/modules/dashboard/chart-palette.ts:33)

`#94a3b8` — used for `XAxis`/`YAxis` tick fills, `CartesianGrid` strokes (at `strokeOpacity 0.2`), and the empty-state text fallback in [`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx:91).

### 3.4 Status-semantic mapping — [`STATUS_COLORS`](src/modules/dashboard/charts/property-status-chart.tsx:30)

Hard-coded inside [`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:30) (not in the shared palette): AVAILABLE→green, RESERVED→amber, SOLD→red, RENTED→blue.

> **Migration note:** The design system already defines `--chart-1..--chart-5` tokens in [`src/app/globals.css`](src/app/globals.css:71) but they are **monochrome grays** and unused by the charts. A Tremor migration is a good moment to reconcile [`chart-palette.ts`](src/modules/dashboard/chart-palette.ts:1) with these tokens or to introduce a proper multi-hue theme.

---

## 4. Shared Components

Barrel: [`src/components/shared/index.ts`](src/components/shared/index.ts:1).

### 4.1 [`ChartCard`](src/components/shared/chart-card.tsx:27)

A pure server-capable wrapper (no `"use client"`) framing every chart with a header.

```ts
export interface ChartCardProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;     // header action slot (e.g. legend toggles)
  children: React.ReactNode;     // the chart (e.g. ResponsiveContainer)
  className?: string;
  contentClassName?: string;
}
```

Renders a [`Card`](src/components/ui/card.tsx:1) with `gap-0`, a header row (`CardHeader` flex-row, `border-b border-border/60`) holding `CardTitle` + optional `CardDescription` + optional `actions`, and a `CardContent` body (`pt-4`).

### 4.2 [`MetricCard`](src/components/shared/metric-card.tsx:39)

A client component with framer-motion entrance + a count-up animation.

```ts
export type MetricColor = "default" | "blue" | "green" | "amber" | "purple" | "red";

export interface MetricCardProps {
  title: string;
  value: React.ReactNode;          // number -> count-up; string -> rendered as-is
  icon: LucideIcon;                // rendered as <Icon className="size-5" />
  trend?: "up" | "down";           // direction arrow + color
  trendValue?: string;             // e.g. "+12.5%"
  color?: MetricColor;             // icon chip background (default = primary)
  className?: string;
}
```

- **Icon chip**: 40px circle colored via [`ICON_COLORS`](src/components/shared/metric-card.tsx:24) (light/dark Tailwind classes).
- **Trend**: green (`text-green-600 dark:text-green-400`) for `up`, red for `down`, with `TrendingUpIcon`/`TrendingDownIcon`. Suffix text: `"vs last period"`.
- **Count-up**: [`useCountUp`](src/components/shared/metric-card.tsx:101) animates numeric values over 700ms with `easeOutCubic`; rounded via `toLocaleString()`.

> **Note:** `MetricCard` does **not** depend on Recharts and needs no change for the Tremor migration.

---

## 5. KPI / Metric Card Structure

The top KPI row is composed in [`DashboardMetrics`](src/modules/dashboard/dashboard-metrics.tsx:50), which builds a `MetricConfig[]` array and renders six [`MetricCard`](src/components/shared/metric-card.tsx:39)s in a staggered framer-motion grid.

| # | Title (fa) | Icon | Color | Trend logic | Trend value |
|---|---|---|---|---|---|
| 1 | کل مشتریان | `UsersIcon` | `blue` | always up | `+8.2%` |
| 2 | کل املاک | `Building2Icon` | `green` | always up | `+3.1%` |
| 3 | بازدیدهای امروز | `CalendarCheckIcon` | `amber` | `up` if `todaysVisits > 0` else `down` | `+12.0%` / `0%` |
| 4 | تماس‌های امروز | `PhoneIcon` | `purple` | `up` if `callsToday > 0` else `down` | `+5.4%` / `0%` |
| 5 | جلسات این هفته | `WalletIcon` | `default` | always up | `+2.0%` |
| 6 | نرخ تبدیل | `TrendingUpIcon` | `red` | `up` if `conversionRate >= 20` else `down` | `+1.8%` / `-0.6%` |

Each metric maps to a field of [`DashboardKpis`](src/hooks/use-dashboard-data.ts:66); `conversionRate` is formatted through [`formatPercent`](src/utils/format.ts:1). Trend strings are currently **hard-coded** (not derived from real period-over-period data) except for the up/down direction.

---

## 6. Dashboard Page Composition

[`src/app/(dashboard)/dashboard/page.tsx`](src/app/(dashboard)/dashboard/page.tsx:35) is a client component. All data is fetched once via [`useDashboardData`](src/hooks/use-dashboard-data.ts:285); the page is purely layout/composition.

### 6.1 Layout (vertical `space-y-6`)

```mermaid
flowchart TD
  A[PageHeader: title د اشبورد] --> B{error?}
  B -- yes --> ERR[destructive banner]
  B --> R1
  R1["Row 1 — grid cols-2 / md:3 / lg:6<br/>DashboardMetrics OR 6x CardSkeleton"] --> R2
  R2["Row 2 — motion.div grid lg:3<br/>SalesTrendChart col-span-2 | CustomerTypeChart"] --> R3
  R3["Row 3 — grid lg:2<br/>PropertyStatusChart | MonthlyActivityChart"] --> R4
  R4["Row 4 — grid lg:3<br/>HeatmapChart col-span-2 | ConsultantLeaderboard"] --> R5
  R5["Row 5 — grid lg:3<br/>RecentActivity | RecentCustomers | RecentProperties"]
```

### 6.2 Render order & responsive classes

| Row | Wrapper class | Children |
|---|---|---|
| Header | — | [`PageHeader`](src/components/shared/page-header.tsx:1) with breadcrumbs + "نمای کلی" pill |
| Error | — | conditional destructive banner (`border-destructive/40`) |
| **Row 1** | `grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6` | [`DashboardMetrics`](src/modules/dashboard/dashboard-metrics.tsx:50) (or 6× [`CardSkeleton`](src/components/shared/loading-skeleton.tsx:1) while loading) |
| **Row 2** | `motion.div grid grid-cols-1 gap-4 lg:grid-cols-3` (opacity/y fade-in) | `div.lg:col-span-2` → [`SalesTrendChart`](src/modules/dashboard/charts/sales-trend-chart.tsx:61); [`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx:44) |
| **Row 3** | `grid grid-cols-1 gap-4 lg:grid-cols-2` | [`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:61); [`MonthlyActivityChart`](src/modules/dashboard/charts/monthly-activity-chart.tsx:65) |
| **Row 4** | `grid grid-cols-1 gap-4 lg:grid-cols-3` | `div.lg:col-span-2` → [`HeatmapChart`](src/modules/dashboard/charts/heatmap-chart.tsx:22); [`ConsultantLeaderboard`](src/modules/dashboard/consultant-leaderboard.tsx:61) |
| **Row 5** | `grid grid-cols-1 gap-4 lg:grid-cols-3` | [`RecentActivity`](src/modules/dashboard/recent-activity.tsx:44); [`RecentCustomers`](src/modules/dashboard/recent-customers.tsx:35); [`RecentProperties`](src/modules/dashboard/recent-properties.tsx:41) |

The KPI skeleton grid and the live metric grid use **identical** responsive breakpoints, ensuring layout stability during load.

---

## 7. Removal Checklist

Files that `import ... from "recharts"` and **must be modified** when migrating:

| # | File | Recharts symbols imported | In dashboard scope? |
|---|---|---|---|
| 1 | [`src/modules/dashboard/charts/sales-trend-chart.tsx`](src/modules/dashboard/charts/sales-trend-chart.tsx:9) | `Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis` | ✅ |
| 2 | [`src/modules/dashboard/charts/customer-type-chart.tsx`](src/modules/dashboard/charts/customer-type-chart.tsx:10) | `Cell, Pie, PieChart, ResponsiveContainer, Tooltip` | ✅ |
| 3 | [`src/modules/dashboard/charts/property-status-chart.tsx`](src/modules/dashboard/charts/property-status-chart.tsx:10) | `Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis` | ✅ |
| 4 | [`src/modules/dashboard/charts/monthly-activity-chart.tsx`](src/modules/dashboard/charts/monthly-activity-chart.tsx:9) | `CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis` | ✅ |
| 5 | [`src/app/(dashboard)/reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:11) | `Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis` | ⚠️ Out of stated scope but **also breaks** the moment `recharts` is uninstalled |

> [`HeatmapChart`](src/modules/dashboard/charts/heatmap-chart.tsx:9) and all other dashboard modules ([`dashboard-metrics`](src/modules/dashboard/dashboard-metrics.tsx:9), [`recent-activity`](src/modules/dashboard/recent-activity.tsx:9), [`recent-customers`](src/modules/dashboard/recent-customers.tsx:9), [`recent-properties`](src/modules/dashboard/recent-properties.tsx:9), [`consultant-leaderboard`](src/modules/dashboard/consultant-leaderboard.tsx:9)) do **not** import Recharts and need no migration changes.

**Dependency removal (last step):** remove `"recharts": "^3.9.1"` from [`package.json`](package.json:30) once all five files above are ported.

---

## 8. Migration Risk Notes

### 8.1 Custom tooltips (HIGH impact)
Four of the four Recharts charts ship **custom tooltip components** ([`SalesTooltip`](src/modules/dashboard/charts/sales-trend-chart.tsx:34), [`TypeTooltip`](src/modules/dashboard/charts/customer-type-chart.tsx:27), [`StatusTooltip`](src/modules/dashboard/charts/property-status-chart.tsx:42), [`ActivityTooltip`](src/modules/dashboard/charts/monthly-activity-chart.tsx:34)). They all rely on Recharts' `active` / `payload` / `label` callback contract and read `entry.color`, `entry.name`, `entry.value`, and `item.payload.fill`. Tremor's tooltip customization API differs significantly — these must be rewritten per Tremor's `customTooltip` prop, and the field access (`payload[0].payload.name`) for localized label resolution in [`StatusTooltip`](src/modules/dashboard/charts/property-status-chart.tsx:42) must be re-mapped.

### 8.2 Custom legends
- [`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx:79) uses a **hand-built legend** outside the chart (2-column `<ul>` with `CHART_SERIES` swatches + values). This is portable but must be re-aligned with Tremor's `DonutChart` color order, which may index categories differently.
- [`MonthlyActivityChart`](src/modules/dashboard/charts/monthly-activity-chart.tsx:85) and [`SalesTrendChart`](src/modules/dashboard/charts/sales-trend-chart.tsx:94) use Recharts' **default `<Legend iconType="circle">`**. Tremor renders legends differently (and sometimes not at all) — verify series labels and colors still match.

### 8.3 Heatmap (Tremor has none)
[`HeatmapChart`](src/modules/dashboard/charts/heatmap-chart.tsx:22) is already custom CSS — **no migration needed**, but the audit must make it explicit that this component stays hand-rolled. Verify its opacity ramp and RTL day ordering (`Sat..Fri`) survive untouched.

### 8.4 Responsive containers
Every Recharts chart is wrapped in [`ResponsiveContainer`](src/modules/dashboard/charts/sales-trend-chart.tsx:14) inside a fixed-height `div` (`h-[220px]` / `h-[260px]` / `h-[300px]`). Tremor's `AreaChart`/`BarChart`/`LineChart`/`DonutChart` are responsive by default but **require an explicit height** via the `height` prop or a styled parent — re-verify each chart's height contract to avoid layout collapse.

### 8.5 Gradient fills
[`SalesTrendChart`](src/modules/dashboard/charts/sales-trend-chart.tsx:70) defines two SVG `<linearGradient>` defs (`leadsGradient`, `salesGradient`) referenced via `fill="url(#...)"`. Tremor's `AreaChart` supports gradient fills via the `gradient` prop on each `Area` — the IDs and direction (vertical, 0.4 → 0 opacity) must be reproduced.

### 8.6 Animations
Recharts' default enter animations are implicit; Tremor uses `showAnimation` props. The page also layers **framer-motion** entrance animations on the metric row ([`DashboardMetrics`](src/modules/dashboard/dashboard-metrics.tsx:38)) and Row 2 ([`page.tsx`](src/app/(dashboard)/dashboard/page.tsx:85)). Decide whether to keep Recharts-style chart animations or let framer-motion own all motion to avoid visual double-animation.

### 8.7 Color theming (HIGH impact)
Current palette ([`chart-palette.ts`](src/modules/dashboard/chart-palette.ts:9)) is **hard-coded hex** and identical in light/dark — it does **not** react to the `dark` class or the `--chart-1..5` tokens in [`globals.css`](src/app/globals.css:71). Tremor strongly prefers theme-aware colors. Decide upfront: keep hard-coded hex (fastest port) or migrate to CSS-variable-based tokens (better long-term, more work). The `AXIS_NEUTRAL` gray and the `STATUS_COLORS` semantic map also need a theme strategy.

### 8.8 Per-cell coloring
- [`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx:67) colors slices via `<Cell fill={CHART_SERIES[i]}>`. Tremor's `DonutChart` takes a `colors` array prop — straightforward, but index alignment with the external legend must be checked.
- [`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:62) injects `fill` onto each datum and lets the `Bar` inherit. Tremor's `BarChart` colors via the `colors` prop keyed to categories; the per-status semantic colors must be remapped explicitly.

### 8.9 Tooltip `cursor` styling
[`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:86) sets `cursor={{ fill: "rgba(148,163,184,0.1)" }}`. Tremor has no equivalent cursor prop — the hover band will look different; acceptable trade-off or needs CSS override.

### 8.10 Duplicate data layer (LOW impact, HIGH confusion risk)
Two parallel aggregation paths exist: the active [`useDashboardData`](src/hooks/use-dashboard-data.ts:285) hook (used by the page) and the dormant [`useDashboardStore`](src/store/dashboard-store.ts:95) Zustand store (with different shapes: `ChartSeriesPoint { label, value }` vs `CategoryDatum { name, value }`). Do not accidentally port the store's types into the Tremor charts — keep the hook as the single source.

### 8.11 RTL / Persian locale
The page is RTL with Persian labels ([`CUSTOMER_TYPE_LABELS`](src/constants/index.ts:1), [`PROPERTY_STATUS_LABELS`](src/constants/index.ts:1)) resolved **before** data reaches the chart (in-component remapping). Tremor charts should receive already-localized category names; verify tooltip/legend text direction and number formatting (`toLocaleString`, [`formatPercent`](src/utils/format.ts:1)).

### 8.12 Reports page co-dependency
[`src/app/(dashboard)/reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:11) imports the **full Recharts surface** (Bar/Line/Pie/Cell/Legend/etc.) and also imports [`CHART_PALETTE`](src/modules/dashboard/chart-palette.ts:9) and [`CHART_SERIES`](src/modules/dashboard/chart-palette.ts:21) from the dashboard module. Uninstalling `recharts` will break the build even if only the dashboard is ported — the reports page must be migrated in the same PR (or `recharts` kept until both are done).

---

## Appendix — File Index

| Path | Role |
|---|---|
| [`src/app/(dashboard)/dashboard/page.tsx`](src/app/(dashboard)/dashboard/page.tsx:35) | Dashboard page (layout/composition) |
| [`src/modules/dashboard/charts/sales-trend-chart.tsx`](src/modules/dashboard/charts/sales-trend-chart.tsx:61) | Area chart |
| [`src/modules/dashboard/charts/customer-type-chart.tsx`](src/modules/dashboard/charts/customer-type-chart.tsx:44) | Donut chart |
| [`src/modules/dashboard/charts/property-status-chart.tsx`](src/modules/dashboard/charts/property-status-chart.tsx:61) | Bar chart |
| [`src/modules/dashboard/charts/monthly-activity-chart.tsx`](src/modules/dashboard/charts/monthly-activity-chart.tsx:65) | Line chart |
| [`src/modules/dashboard/charts/heatmap-chart.tsx`](src/modules/dashboard/charts/heatmap-chart.tsx:22) | Custom CSS heatmap |
| [`src/modules/dashboard/chart-palette.ts`](src/modules/dashboard/chart-palette.ts:9) | Color palette |
| [`src/modules/dashboard/dashboard-metrics.tsx`](src/modules/dashboard/dashboard-metrics.tsx:50) | KPI row |
| [`src/modules/dashboard/recent-activity.tsx`](src/modules/dashboard/recent-activity.tsx:44) | Activity feed |
| [`src/modules/dashboard/recent-customers.tsx`](src/modules/dashboard/recent-customers.tsx:35) | Recent customers list |
| [`src/modules/dashboard/recent-properties.tsx`](src/modules/dashboard/recent-properties.tsx:41) | Recent properties grid |
| [`src/modules/dashboard/consultant-leaderboard.tsx`](src/modules/dashboard/consultant-leaderboard.tsx:61) | Leaderboard table |
| [`src/components/shared/chart-card.tsx`](src/components/shared/chart-card.tsx:27) | ChartCard shell |
| [`src/components/shared/metric-card.tsx`](src/components/shared/metric-card.tsx:39) | MetricCard |
| [`src/components/shared/index.ts`](src/components/shared/index.ts:1) | Shared barrel |
| [`src/hooks/use-dashboard-data.ts`](src/hooks/use-dashboard-data.ts:285) | Dashboard data hook |
| [`src/store/dashboard-store.ts`](src/store/dashboard-store.ts:95) | Dormant Zustand store |
| [`src/types/index.ts`](src/types/index.ts:13) | Domain types/enums |
| [`src/app/globals.css`](src/app/globals.css:71) | Design tokens (incl. `--chart-*`) |
| [`package.json`](package.json:30) | `recharts ^3.9.1`; no `@tremor` |
| [`src/app/(dashboard)/reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:11) | Out-of-scope Recharts consumer |
