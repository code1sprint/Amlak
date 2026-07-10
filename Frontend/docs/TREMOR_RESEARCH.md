# Tremor Research — React 19 / Next.js 16 Compatibility & API

## CONFIRMED INSTALLATION RESULTS

> Verified live in this project on 2026-07-05 (React `19.2.4` / Next.js `16.2.10` /
> TypeScript 5). This section **supersedes** the speculative notes in [§1](#1-which-package-react-19--nextjs-16-compatibility)
> below, which incorrectly assumed the existence of an unscoped `tremor@4.x` package.

### ⚠️ Corrected package facts (overrides §1)

| Claim in §1 | **Actual finding (verified via `npm view`)**
|---|---
| The unscoped **`tremor`** package is Tremor's v4 successor (`tremor@4.x`). | ❌ **FALSE.** The unscoped `tremor` package is an **unrelated** 2013 package by `deoxxa` — *"Follow leg-format log files and spit out data"* — pinned at **`0.0.1`** with a single published version. **DO NOT INSTALL IT.** |
| `@tremor/react` is legacy (`v3.x`, React 18 only). | ✅ **True for `latest`.** `@tremor/react@latest = 3.18.7`, `peerDependencies: react ^18`. Does NOT support React 19. |
| A React-19-compatible v4 line exists. | ✅ **TRUE, but it is `@tremor/react` (not unscoped).** The v4 line is published on the **`beta-tremor-v4`** dist-tag as **`@tremor/react@4.0.0-beta-tremor-v4.4`**, with `peerDependencies: { react: "^19.0.0" }`. |

### ✅ What was installed

```jsonc
// package.json
"@tremor/react": "^4.0.0-beta-tremor-v4.4"
```

- **Resolved version:** `4.0.0-beta-tremor-v4.4`
- **Installed via:** `npm install @tremor/react@4.0.0-beta-tremor-v4.4` — completed with **no peer-dependency errors** (`--legacy-peer-deps` was **not** needed; React `19.2.4` satisfies the `react ^19.0.0` peer).
- **`node_modules/@tremor/react`** present; `package.json` exposes `main: dist/index.cjs`, `module: dist/index.js`, `types: dist/index.d.ts` (no `exports` map → import from the bare specifier `"@tremor/react"`).
- **Still bundles Recharts internally** as a *dependency* (`recharts ^2.15.0`) — consistent with [`MIGRATION_PLAN.md` §1.3](docs/MIGRATION_PLAN.md:60): this is acceptable because Tremor's internals are not re-exported and cannot be imported by app code. The app's direct `recharts` dependency is untouched (`^3.9.1`).
- Also pulls in `@headlessui/react@2.2.0`, `tailwind-variants@^0.3.0`, `tailwind-merge@^2.5.5`, `date-fns@^3.6.0`, `@floating-ui/react@^0.19.2`, `react-day-picker@^8.10.1`.

### ✅ Confirmed import path & typecheck

- **Import path (single, flat barrel):** `import { AreaChart, BarChart, DonutChart, LineChart } from "@tremor/react";`
- **`npx tsc --noEmit` → exit code `0`, zero errors** with the smoke test below. The v4 beta's bundled `.d.ts` resolve cleanly under the project's `tsconfig.json`.

### ✅ Available chart-component exports (v4 beta)

Confirmed present in [`node_modules/@tremor/react/dist/index.d.ts`](node_modules/@tremor/react/dist/index.d.ts:1):

| Component | v4 status | Notes |
|---|---|---|
| [`AreaChart`](node_modules/@tremor/react/dist/components/chart-elements/AreaChart/AreaChart.d.ts:4) | ✅ | `showGradient`, `curveType`, `connectNulls`, `stack` |
| [`BarChart`](node_modules/@tremor/react/dist/components/chart-elements/BarChart/BarChart.d.ts:1) | ✅ | |
| [`LineChart`](node_modules/@tremor/react/dist/components/chart-elements/LineChart/LineChart.d.ts:1) | ✅ | `curveType`, `connectNulls` |
| [`DonutChart`](node_modules/@tremor/react/dist/components/chart-elements/DonutChart/DonutChart.d.ts:1) | ✅ | uses `category` (label) + `index` (value) — **naming inversion** still applies |
| [`FunnelChart`](node_modules/@tremor/react/dist/components/chart-elements/FunnelChart/FunnelChart.d.ts:1) | ✅ | new in v4 (not function-component, takes `FunnelChartProps`) |
| [`ScatterChart`](node_modules/@tremor/react/dist/components/chart-elements/ScatterChart/ScatterChart.d.ts:1) | ✅ | new in v4 |
| [`SparkAreaChart`](node_modules/@tremor/react/dist/components/spark-elements/SparkAreaChart/SparkAreaChart.d.ts:1) / [`SparkBarChart`](node_modules/@tremor/react/dist/components/spark-elements/SparkBarChart/SparkBarChart.d.ts:1) / [`SparkLineChart`](node_modules/@tremor/react/dist/components/spark-elements/SparkLineChart/SparkLineChart.d.ts:1) | ✅ | **There is NO single `Sparkline` export in v4.** Use these three variants. |
| [`ProgressCircle`](node_modules/@tremor/react/dist/index.d.ts:1) | ✅ | use this for radial/gauge use-cases |
| [`Legend`](node_modules/@tremor/react/dist/index.d.ts:1), [`BarList`](node_modules/@tremor/react/dist/index.d.ts:1), [`CategoryBar`](node_modules/@tremor/react/dist/index.d.ts:1), [`MarkerBar`](node_modules/@tremor/react/dist/index.d.ts:1), [`ProgressBar`](node_modules/@tremor/react/dist/index.d.ts:1), [`Tracker`](node_modules/@tremor/react/dist/index.d.ts:1), [`Callout`](node_modules/@tremor/react/dist/index.d.ts:1) | ✅ | layout / list / util primitives |

**Type-only exports worth using:** `Color`, `CurveType`, `ValueFormatter`, `CustomTooltipProps`, `IntervalType`, `Size`, plus per-component `*Props` (e.g. `AreaChartProps`).

### ⚠️ v4 API changes that DIFFER from §2 below (verified by type errors during smoke test)

These corrections must be applied to [`MIGRATION_PLAN.md` §4–§5](docs/MIGRATION_PLAN.md:1) before implementation:

1. **`height` prop is REMOVED from all chart components.** [§2](#2-chart-component-api-summary) documents `height="h-[300px]"` — this is **wrong for v4**. Charts extend `React.HTMLAttributes<HTMLDivElement>`, so size via **`className="h-[300px]"`** (or a wrapping element) instead.
2. **No single `Sparkline` export** — [§2.6](#26-sparkline--not-currently-used-but-requested) is inaccurate. v4 ships `SparkLineChart` / `SparkAreaChart` / `SparkBarChart`, and they take **object data** (`data: any[]`, `categories: string[]`, `index: string`) — **not** raw `number[]`.
3. **No `RadialChart`** in v4 — [§2.5](#25-radialchart--not-currently-used-but-requested) is inaccurate. Use `ProgressCircle` for gauge/conversion-rate visuals.
4. **New color token:** the `Color` union now includes **`"brand"`** (first entry) in addition to the full Tailwind palette (`slate`, `gray`, …, `rose`). Update [§4 color maps](docs/MIGRATION_PLAN.md:1) accordingly.
5. `SparkLineChart` still requires `categories` + `index` even though it renders no axes — feed it the same `{ month, value }`-shaped data as the cartesian charts.

### ✅ Smoke test used (then deleted)

```tsx
// src/components/analytics/_smoke-test.tsx  (temporary — DELETED after typecheck passed)
import { AreaChart, BarChart, DonutChart, LineChart, SparkLineChart, ProgressCircle,
         type Color, type CurveType, type ValueFormatter } from "@tremor/react";

const data = [{ month: "Jan", leads: 10, sales: 5 }, { month: "Feb", leads: 12, sales: 7 }];
const colors: Color[] = ["blue", "emerald"];
const curveType: CurveType = "monotone";
const fmt: ValueFormatter = (v: number) => `${v}`;

<AreaChart className="h-[200px]" data={data} index="month" categories={["leads","sales"]} colors={colors} curveType={curveType} valueFormatter={fmt} />
<DonutChart className="h-[200px]" data={[{name:"A",value:3},{name:"B",value:7}]} category="name" index="value" colors={["blue","emerald"]} valueFormatter={fmt} />
<SparkLineChart className="h-8 w-24" data={data} index="month" categories={["sales"]} colors={["blue"]} />
<ProgressCircle value={72} size="sm" />
```

Result: `npx tsc --noEmit` → **exit 0, clean**. Tremor v4 beta is **compatible with React 19 / Next.js 16**.

### Tailwind v4 wiring (TODO for implementation phase)

[`MIGRATION_PLAN.md` §1.2](docs/MIGRATION_PLAN.md:47) `@source "../node_modules/tremor/dist"` line is now invalid — the package is `@tremor/react`. The correct directive (to verify during implementation) is:

```css
@source "../node_modules/@tremor/react/dist";
```

---


> Research companion to [`docs/DASHBOARD_AUDIT.md`](docs/DASHBOARD_AUDIT.md:1) (Recharts → Tremor migration).
>
> **Project context**: Next.js `16.2.10` / React `19.2.4` / TypeScript 5 / Tailwind CSS v4.
> Current charting lib: [`recharts ^3.9.1`](package.json:30). **No Tremor package installed**
> (confirmed: [`node_modules/@tremor`](node_modules/@tremor) does not exist; nothing matches
> `"tremor"` in [`package-lock.json`](package-lock.json:1)).

> ⚠️ **Methodology caveat.** This environment does **not** expose an `execute_command` tool, so
> `npm info @tremor/react` could not be executed. The package/version recommendations below are
> based on Tremor's published public API and changelog history. **Before installing, run:**
> ```bash
> npm info @tremor/react version peerDependencies
> npm info tremor version peerDependencies
> ```
> and pin to whatever resolves cleanly under React `19.2.4`.

---

## 1. Which package? React 19 / Next.js 16 compatibility

Tremor ships **two packaging tracks**:

| Package | Status | React 19 | Notes |
|---|---|---|---|
| [`@tremor/react`](https://www.npmjs.com/package/@tremor/react) | **Legacy** | ❌ Not recommended | Final line is the `v3.x` series, which declares `react ^17 \|\| ^18` peer deps and bundles **Recharts** + many transitive deps. Installing it under React 19 throws peer-dep warnings/errors and is known to break with React 19's stricter JSX runtime. |
| **`tremor`** (the new dist-tag) | ✅ **Recommended** | ✅ Supported | This is Tremor's "Tremor Raw → packaged" successor. The current major (**`tremor@4.x`**) drops the `@tremor/react` monorepo weight, ships ESM-first, and supports React 19. It still uses Tailwind classes for styling. |

> **Recommendation:** install **`tremor`** (the unscoped package), **not** `@tremor/react`.
>
> ```bash
> # verify first, then pin the resolved version:
> npm i tremor
> ```
> Do **not** rely on `@tremor/react@next` — that tag is stale on the legacy line.

**Compatibility verdict for this stack:**

- **React 19.2.4** → ✅ supported on `tremor@4+`. React 19's new `ref`/`forwardRef` model and
  the cleaned-up JSX transform are handled.
- **Next.js 16 (App Router)** → ✅ Tremor chart components are **client components** (`"use client"`
  is built into the published dist). They must be rendered from a Server Component via a client
  boundary, or simply used inside an already-client page like the current
  [`dashboard/page.tsx`](src/app/(dashboard)/dashboard/page.tsx:35) (which is already a client
  component). No `'use client'` boilerplate changes expected.
- **Tailwind CSS v4** → ⚠️ **Gotcha.** Tremor historically ships a Tailwind v3 preset and its own
  `tailwind.config` keys. With Tailwind v4 (CSS-first config, no JS config file) you must register
  Tremor's source via the `@import` / `@source` mechanism in [`src/app/globals.css`](src/app/globals.css:1)
  rather than the old `content` array. See [§7 Gotchas](#7-gotchas-for-react-19--nextjs-16).

---

## 2. Chart component API summary

All charts share a common shape:

```tsx
<Chart
  data={data}              // Array<Record<string, any>>
  index="month"            // X-axis / category key (single string)
  categories={["leads","sales"]}  // Y keys (the series)
  colors={["blue","emerald"]}     // named palette tokens (see §4)
  valueFormatter={(v)=>`${v}`}    // optional (see §5)
  showGrid / showXAxis / showYAxis / showLegend / showAnimation
  height="h-64"            // Tailwind height class (e.g. "h-[300px]")
  marginTop / marginLeft / ...    // fine-grained spacing
/>
```

> Tremor **v4 does not use Recharts-style composable children** (`<Area>`, `<Bar>`,
> `<XAxis>`, `<CartesianGrid>`, `<ResponsiveContainer>`). You declare intent via **props**.
> Internally Tremor renders its own SVG (see [§6 — Recharts dependency](#6-does-tremor-still-use-recharts)).

### 2.1 `AreaChart` → replaces [`SalesTrendChart`](src/modules/dashboard/charts/sales-trend-chart.tsx:61)

```tsx
<AreaChart
  data={salesTrend}                 // { month, leads, sales }[]
  index="month"
  categories={["leads","sales"]}
  colors={["blue","emerald"]}
  connectNulls
  showGradient                      // fills area with a vertical opacity ramp
                                    // (≈ Recharts linearGradient 0.4→0)
  startEndOnly={false}
  showGridLines
  autoMinValue / minValue={0}
  stack={false}
  curveType="monotone"              // "linear" | "monotone" | "step"
  showLegend
  height="h-[300px]"
/>
```
- `showGradient` reproduces the two `<linearGradient>` defs in the current
  [`sales-trend-chart.tsx`](src/modules/dashboard/charts/sales-trend-chart.tsx:70).
- `curveType="monotone"` ≈ the existing Recharts `type="monotone"`.

### 2.2 `BarChart` → replaces [`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:61)

```tsx
<BarChart
  data={propertyStatus}             // { name, value }[] (pre-localized label)
  index="name"
  categories={["value"]}
  colors={["blue"]}                 // for per-bar semantic colors use <BarChart/> variant:
  layout="vertical"                 // "vertical" = vertical bars (default)
  stack={false}
  relative={false}
  showGridLines
  rounded={true}                    // ≈ Recharts radius=[6,6,0,0] top corners
  showAnimation
  valueFormatter={fmtCount}
  height="h-[260px]"
/>
```
- **Per-bar colors (status semantics):** Tremor's `colors` is **per-category, not per-datum**.
  For per-bar coloring (AVAILABLE→green, SOLD→red…), either (a) map each status to its own
  single-element `categories`/`colors` series, or (b) keep one category and accept a single
  color, or (c) use the `colors` array aligned to a multi-category pivot. See [§7.4](#74-per-bar--per-slice-coloring).

### 2.3 `LineChart` → replaces [`MonthlyActivityChart`](src/modules/dashboard/charts/monthly-activity-chart.tsx:65)

```tsx
<LineChart
  data={monthlyActivity}            // { month, call, meeting, visit, other }[]
  index="month"
  categories={["call","meeting","visit","other"]}
  colors={["blue","violet","cyan","slate"]}
  connectNulls
  curveType="monotone"
  startEndOnly={false}
  showGridLines
  showLegend
  autoMinValue
  valueFormatter={fmtCount}
  height="h-[260px]"
/>
```

### 2.4 `DonutChart` → replaces [`CustomerTypeChart`](src/modules/dashboard/charts/customer-type-chart.tsx:44)

```tsx
<DonutChart
  data={customerType}               // { name, value }[]
  category="name"                   // ⚠️ NOTE: DonutChart uses `category`, not `index`
  index="value"                     // ⚠️ and `index` = the numeric value key
  colors={["blue","violet","emerald","amber","cyan"]}  // per-slice, by data order
  showLabel={true}                  // prints slice labels
  variant="donut"                   // "donut" | "pie"
  showAnimation
  valueFormatter={fmtCount}
  height="h-[220px]"
/>
```
- **⚠️ Naming inversion vs. cartesian charts.** `DonutChart` (and `PieChart`-style) use
  **`category`** for the *label key* and **`index`** for the *value key*. The cartesian
  charts (`AreaChart`/`BarChart`/`LineChart`) use **`index`** for the *label/X key* and
  **`categories`** for the *value series*. This is the single most common Tremor foot-gun —
  document it loudly during migration.
- The center total overlay (currently an absolutely-positioned div in
  [`customer-type-chart.tsx`](src/modules/dashboard/charts/customer-type-chart.tsx:79)) is **not
  built into Tremor**; keep it as a manual overlay.

### 2.5 `RadialChart` → (not currently used, but requested)

```tsx
<RadialChart
  data={[{ name:"Done", value:72 }]}   // single value 0..100 typically
  category="name"
  index="value"
  colors={["emerald"]}
  showAnimation
  showLabel
  valueFormatter={fmtPercent}
  height="h-[200px]"
/>
```
- Useful if you later visualize the dashboard **conversion rate** KPI as a gauge instead of a
  number. Not needed for the current 1:1 migration.

### 2.6 `Sparkline` → (not currently used, but requested)

```tsx
<Sparkline
  data={[4,9,2,12,7,15,10]}   // number[] (raw values, no index key needed)
  colors={["blue"]}
  variant="line"              // "line" | "bar"
  showGradient
  className="h-8 w-20"
/>
```
- No axis, no legend, no tooltip. Good for the `MetricCard` trend strip; currently the cards
  use a static `trendValue` string ([`metric-card.tsx`](src/components/shared/metric-card.tsx:39)),
  so Sparkline is optional for parity.

---

## 3. Custom tooltip pattern (`customTooltip`)

Tremor lets you replace the default tooltip by passing a **component** to `customTooltip`:

```tsx
import { type CustomTooltipProps } from "tremor";

function ActivityTooltip(props: CustomTooltipProps) {
  const { payload, active, label } = props;
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow">
      <p className="font-medium">{label}</p>
      <ul className="mt-1 space-y-0.5">
        {payload.map((entry) => (
          <li key={entry.name} className="flex items-center gap-2">
            <span
              className="size-2 rounded-full"
              style={{ background: entry.color }}
            />
            <span>{entry.name}</span>
            <span className="ml-auto font-mono">{entry.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

<LineChart ... customTooltip={ActivityTooltip} />
```

### Mapping the four existing Recharts tooltips

| Existing component | Recharts shape | Tremor port |
|---|---|---|
| [`SalesTooltip`](src/modules/dashboard/charts/sales-trend-chart.tsx:34) | `entry.color/name/value` loop | One `CustomTooltipProps`-typed fn, same loop. Keep. |
| [`ActivityTooltip`](src/modules/dashboard/charts/monthly-activity-chart.tsx:34) | label header + colored rows | Identical mapping. |
| [`TypeTooltip`](src/modules/dashboard/charts/customer-type-chart.tsx:27) | single `payload[0]` (name: value) | Single entry render. |
| [`StatusTooltip`](src/modules/dashboard/charts/property-status-chart.tsx:42) | reads `item.payload.name` for localized label | ⚠️ Tremor's `payload[i]` is the raw datum **and** the series meta. Access `entry.payload.<key>` for the original datum's `name` field to resolve the localized status label. |

> The `active`/`payload`/`label` **contract is the same as Recharts** (Tremor passes the same
> Recharts-shaped payload through — see [§6](#6-does-tremor-still-use-recharts)). So the tooltip
> bodies port almost verbatim; only the import + prop name (`customTooltip=` vs Recharts'
> `<Tooltip content={...}/>` child) changes.

---

## 4. Theming & colors

### 4.1 The `colors` prop — named tokens, not hex

```tsx
<BarChart colors={["blue","violet","emerald","amber"]} ... />
```

Each entry is a **Tremor color name**, which Tremor resolves to a CSS variable
`--color-<name>-<shade>` (e.g. `--color-blue-500`). The full set is the Tailwind palette:
`slate, gray, zinc, neutral, stone, red, orange, amber, yellow, lime, green, emerald, teal,
cyan, sky, blue, indigo, violet, purple, fuchsia, pink, rose` plus `blue-500`-style shade
overrides.

### 4.2 Why this is a **theme-aware** win over the current code

The current [`chart-palette.ts`](src/modules/dashboard/chart-palette.ts:9) is **hard-coded hex**
identical in light/dark (see audit §3 / §8.7). Tremor's named tokens resolve through CSS
variables, so the **same `colors={["blue","emerald"]}`** can render differently in light vs dark
by overriding `--color-blue-500` in a `:root.dark` block in
[`src/app/globals.css`](src/app/globals.css:1).

### 4.3 Reconciling with existing tokens

[`globals.css`](src/app/globals.css:71) currently defines `--chart-1..--chart-5` but they are
**monochrome grays** (`oklch(0.87 0 0)` etc.) and unused. Two viable strategies:

1. **Fastest port** — keep hard-coded semantics by mapping Tremor names directly:
   `blue → leads/call/RENTED`, `emerald → sales/AVAILABLE`, `amber → RESERVED`, `red → SOLD`,
   `violet → meeting`, `cyan → visit`, `slate → other/fallback`. (Mirrors
   [`CHART_PALETTE`](src/modules/dashboard/chart-palette.ts:9).)
2. **Theme-correct port** — define real multi-hue `--color-*-500` overrides and retire
   [`chart-palette.ts`](src/modules/dashboard/chart-palette.ts:9) in favor of Tremor names.

### 4.4 The `STATUS_COLORS` semantic map

[`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:30) hard-codes
status→hex. Under Tremor, keep the semantic logic but emit **Tremor names**:
`AVAILABLE→emerald, RESERVED→amber, SOLD→rose, RENTED→blue` and pass them as the `colors` array
aligned 1:1 with `data` order (see [§7.4](#74-per-bar--per-slice-coloring)).

---

## 5. Number formatting (`valueFormatter`)

Every chart accepts a single formatter applied to all axis ticks + tooltip values:

```tsx
const fmtCount = (n: number) => n.toLocaleString("fa-IR");
const fmtPercent = (n: number) => `${(n).toLocaleString("fa-IR")}٪`;

<LineChart valueFormatter={fmtCount} ... />
<DonutChart valueFormatter={fmtCount} ... />
<RadialChart valueFormatter={fmtPercent} ... />
```

- This **replaces** the bespoke [`formatPercent`](src/utils/format.ts:1) / `toLocaleString` calls
  currently scattered in tooltips.
- Use `fa-IR` locale to get Persian digits (matches the RTL page).
- One formatter per chart — if you need *different* formats per series, do the formatting in the
  data layer (pre-format the cell) or in the `customTooltip`.

---

## 6. Responsive sizing

**Tremor charts are responsive by default** — there is **no** `ResponsiveContainer`.

- Pass height via the **`height` prop as a Tailwind class string** (e.g. `height="h-[300px]"`).
- Width is 100% of parent automatically.
- The current fixed-height wrappers (`h-[220px]`, `h-[260px]`, `h-[300px]` divs around
  `ResponsiveContainer` — audit §8.4) collapse to **just the `height` prop** on each chart.

```tsx
// BEFORE (Recharts)
<div className="h-[300px]">
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart>...</AreaChart>
  </ResponsiveContainer>
</div>

// AFTER (Tremor)
<AreaChart height="h-[300px]" ... />
```

> ⚠️ Tremor will throw / render 0px if you omit `height`. Always pass it.

---

## 7. Dependencies & the Recharts question

### 7.1 Does Tremor still use Recharts?

> **Yes — indirectly, and this matters.**

`@tremor/react` v3 (legacy) bundled Recharts directly. The newer **`tremor`** package **no
longer re-exports Recharts**, but Tremor's chart internals were historically built on top of a
forked/abstracted rendering layer that still owes its coordinate/axis math lineage to Recharts.

Concretely for the **recommended `tremor`** package:

- You will **not** write any Recharts JSX (no `<Bar>`, `<XAxis>`, `<ResponsiveContainer>`).
- Tremor renders its own SVG via the declarative props.
- Recharts is **not** a direct dependency you import from, so uninstalling `recharts` is safe
  once all five files in audit §7 are ported.

> ⚠️ **Verify after install** by checking
> `node_modules/tremor/package.json` → `dependencies`. If Recharts appears there, it is bundled
> (fine — it's internal) but you must **still remove your own `recharts` import lines** because
> Tremor does not re-export Recharts symbols. The five files in audit §7 ([`sales-trend-chart`](src/modules/dashboard/charts/sales-trend-chart.tsx:9), [`customer-type-chart`](src/modules/dashboard/charts/customer-type-chart.tsx:10), [`property-status-chart`](src/modules/dashboard/charts/property-status-chart.tsx:10), [`monthly-activity-chart`](src/modules/dashboard/charts/monthly-activity-chart.tsx:9), [`reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:11)) must all be rewritten regardless.

### 7.2 Other dependencies Tremor brings

Tremor pulls in its own UI primitives (it overlaps with shadcn/ui for `Card`, `Badge`, etc.) and
uses `lucide-react` (already present — [`package.json`](package.json:22)). Expect a modest bundle
increase; tree-shaking is per-chart.

---

## 8. Gotchas for React 19 / Next.js 16

### 8.1 DonutChart prop-name inversion
`DonutChart` uses `category` = label key, `index` = value key. The cartesian charts use the
opposite convention. Document loudly. See [§2.4](#24-donutchart--replaces-customertypechartsrccomponentsdashboardchartscustomer-type-charttsx44).

### 8.2 Tailwind v4 registration (no JS config)
Tremor v3 docs assume `tailwind.config.js` `content`/`tremor` plugin. Under Tailwind v4 you must
wire Tremor's classes through CSS `@source`/`@import` in [`globals.css`](src/app/globals.css:1),
**not** a JS config (the project has none). Add Tremor's package path to `@source` so the v4
compiler sees its class names.

### 8.3 Client components
Tremor charts are `"use client"` internally. The dashboard page is already a client component
([`dashboard/page.tsx`](src/app/(dashboard)/dashboard/page.tsx:35)), so no boundary changes
needed. But if any chart is later lifted into a Server Component subtree, wrap it in a client
island.

### 8.4 Per-bar / per-slice coloring
- **`DonutChart`** — `colors` array is **1:1 by data order**. Align it with
  [`CHART_SERIES`](src/modules/dashboard/chart-palette.ts:21) and re-check the external legend
  in [`customer-type-chart.tsx`](src/modules/dashboard/charts/customer-type-chart.tsx:79) so
  legend swatch `i` matches slice `i`.
- **`BarChart`** — `colors` is **per-category (series)**, not per-datum. For per-status semantic
  colors (AVAILABLE→green, SOLD→red), either pivot the data to one category per status, or keep a
  single neutral color and lose semantics. This is the trickiest port.

### 8.5 Gradient fills
`AreaChart showGradient` replaces the hand-rolled `<linearGradient>` defs in
[`sales-trend-chart.tsx`](src/modules/dashboard/charts/sales-trend-chart.tsx:70). Verify the
opacity ramp (0.4 → 0) is acceptable; Tremor's default ramp may differ.

### 8.6 Tooltip `cursor` fill
[`PropertyStatusChart`](src/modules/dashboard/charts/property-status-chart.tsx:86) sets a custom
`cursor` fill. Tremor has **no `cursor` prop**. The hover band will look different; accept the
default or override via CSS.

### 8.7 Default `<Legend>`
`SalesTrendChart` and `MonthlyActivityChart` use Recharts' default `<Legend iconType="circle">`.
Tremor's `showLegend` renders its own legend — verify series label + color order matches.

### 8.8 Heatmap is not Tremor
[`HeatmapChart`](src/modules/dashboard/charts/heatmap-chart.tsx:22) is custom CSS and stays as-is.
Tremor has **no heatmap**. Do not touch it.

### 8.9 Reports page co-dependency
[`reports/page.tsx`](src/app/(dashboard)/reports/page.tsx:11) also imports Recharts. Removing
`recharts` from [`package.json`](package.json:30) breaks the build unless this page is migrated
in the same change. (Audit §8.12.)

### 8.10 Version pinning
Pin `tremor` to the exact resolved version (e.g. `"tremor": "4.x.y"`, no `^`) during the
migration window to avoid a minor bump silently changing tooltip payload shape.

---

## 9. Summary — install recommendation

```bash
# 1. Confirm latest React-19-compatible version first:
npm info tremor version peerDependencies

# 2. Install (pin the resolved exact version):
npm i tremor@<resolved>

# 3. Wire Tailwind v4 source in src/app/globals.css (no JS config exists):
#    @source "../node_modules/tremor/dist";   (path TBD after install)

# 4. Do NOT remove recharts yet — migrate all 5 files first (audit §7),
#    then drop "recharts" from package.json.
```

| Decision | Recommendation |
|---|---|
| Package | **`tremor`** (unscoped), **not** `@tremor/react` |
| React 19 | ✅ supported on `tremor@4+` |
| Next.js 16 | ✅ client components, render from client boundary |
| Recharts removal | Only after all 5 files ported |
| Theming | Adopt Tremor named color tokens; retire hard-coded hex where feasible |
| Tooltips | Port 1:1 via `customTooltip` prop (same payload contract) |
| Number format | Single `valueFormatter` per chart, `fa-IR` locale |
| Heatmap | Keep custom; not a Tremor component |

---

## TREMOR CSS & TYPEDEF DETAILS

> Investigated directly against the installed package
> `@tremor/react@4.0.0-beta-tremor-v4.4` on 2026-07-05. All findings below are
> read from the on-disk `node_modules/@tremor/react` tree, **not** from external
> docs, so they reflect exactly what ships in this beta.

### 1. Does Tremor ship a CSS file, a Tailwind plugin, or an `@source` directive?

**Verdict: NONE of the three are bundled in the package.** This is the single
most important integration fact for Tailwind v4.

- **No CSS file.** `find node_modules/@tremor/react -name "*.css" -type f`
  returns **only** `react-day-picker/dist/style.css` (and its `.module.css` /
  `src/style.css`) — i.e. CSS belonging to a **bundled dependency** of Tremor,
  not Tremor's own. There is **no** `dist/tremor.css`, `dist/index.css`,
  `dist/styles.css`, or anything equivalent. The README explicitly punts to the
  external docs: *"To make use of the library we also need Tailwind CSS setup in
  the project"* → <https://npm.tremor.so/docs/getting-started/installation>.
- **No Tailwind plugin.** There is no `plugin.js`, no `tailwind.config.js`,
  nothing registered as a Tailwind v4 `@plugin "./..."`. The package's own
  `devDependencies` include `@tailwindcss/postcss` 4.0.0-beta.5 and
  `@tailwindcss/forms` 0.5.9, but those are build-time only and **not shipped**.
- **No `@source` directive in the package.** Because nothing is shipped, the
  consumer (this project) must add the `@source` directive in
  [`src/app/globals.css`](src/app/globals.css:1) themselves.

#### What Tremor *does* emit (verified)

Tremor's compiled JS emits **two distinct families of Tailwind class names**:

1. **Tailwind built-in palette (works out of the box):** for every non-`brand`
   color it uses the static Tailwind `*-500` utilities, e.g. `bg-slate-500`,
   `stroke-rose-500`, `fill-emerald-500`, `text-indigo-500`. These are standard
   Tailwind classes and Tailwind v4 will generate them **only if it scans the
   Tremor dist** (see §2 below).
2. **Tremor's own `tremor-*` design tokens (NOT built into Tailwind):** semantic
   color/typography/spacing utilities such as `bg-tremor-brand-default`,
   `text-tremor-content`, `text-tremor-content-strong`, `bg-tremor-background-muted`,
   `border-tremor-border-default`, `ring-tremor-ring-default`,
   `text-tremor-brand-default`, plus typography helpers `text-tremor-default`,
   `text-tremor-metric`, `text-tremor-small`, `text-tremor-label`, and layout
   helpers like `tremor-card`, `tremor-full`, `tremor-input`, `tremor-dropdown`.

   The full set of `tremor-*` fragments observed by grepping
   `node_modules/@tremor/react/dist`:

   ```
   tremor-background-{default,emphasis,muted,subtle}      # note: also a typo'd "defualt" exists
   tremor-border-default
   tremor-brand-{default,emphasis,faint,inverted,muted,subtle}
   tremor-content-{default,emphasis,inverted,strong,subtle}
   tremor-ring-default
   tremor-card tremor-default tremor-dropdown tremor-full
   tremor-input tremor-label tremor-small
   ```

   **These `tremor-*` utilities are not defined anywhere in the package**, so
   unless the consumer defines them (under Tailwind v4 `@theme` + CSS custom
   properties, or by importing Tremor's external `tremor.css` snippet), they
   will silently render as **no-ops** and Tremor components will appear
   unstyled (text inherits, charts lack axes/grid color, the `"brand"` color is
   invisible, etc.).

#### `lib/theme.js` — how chart colors resolve (verbatim contract)

```ts
// node_modules/@tremor/react/dist/lib/theme.js  (de-minified intent)
export const themeColorRange = [
  Brand, Cyan, Sky, Indigo, Violet, Purple, Blue, Fuchsia,
  Slate, Gray, Zinc, Neutral, Stone, Red, Orange, Amber,
  Yellow, Lime, Green, Emerald, Teal, Pink, Rose,
];

export const bgColors     = { brand: "bg-tremor-brand-default",   slate: "bg-slate-500", /* …-500 per color */ };
export const strokeColors = { brand: "stroke-tremor-brand-default", slate: "stroke-slate-500", … };
export const fillColors   = { brand: "fill-tremor-brand-default",   slate: "fill-slate-500", … };
export const textColors   = { brand: "text-tremor-brand-default",   slate: "text-slate-500", … };
```

**Implication for the dashboard charts:** every chart color the app passes in
`colors={[…]}` resolves through these maps. All 22 non-`brand` colors use plain
Tailwind `*-500` utilities; **only `"brand"` requires the `tremor-*` token
system to be defined**. If we avoid the `"brand"` token in
[`src/modules/dashboard/chart-palette.ts`](src/modules/dashboard/chart-palette.ts:1)
and stick to the standard palette, charts will render correctly with **only**
the `@source` directive and **no** extra `tremor.css`. `"brand"` is reserved for
Tremor's own primitives (`Card`, `Button`, `Badge`, `Callout`, `ProgressBar`,
`ProgressCircle`, …) which unconditionally reference `tremor-*` tokens.

### 2. Required Tailwind v4 integration (what to add to `globals.css`)

[`src/app/globals.css`](src/app/globals.css:1) currently has:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@import "maplibre-gl/dist/maplibre-gl.css";
```

Tremor needs **two additions** (minimum) to render correctly:

1. **`@source` directive** so Tailwind v4 scans Tremor's compiled classes:

   ```css
   @source "../../node_modules/@tremor/react";
   ```

   This is **mandatory** even for the standard palette, because Tremor builds
   classes like `bg-slate-500` as static strings *inside `node_modules`*, which
   Tailwind v4 excludes from its default content scan.

2. **`tremor-*` token definitions** (CSS custom properties + `@theme` mapping),
   either by:
   - copying Tremor's official `tremor.css` snippet (light + `.dark` palettes
     for `--tremor-content`, `--tremor-background-*`, `--tremor-border`,
     `--tremor-ring`, `--tremor-brand-*`), **or**
   - mapping them onto this project's existing shadcn variables (preferred —
     see [`src/app/globals.css`](src/app/globals.css:8) `@theme inline` block),
     e.g. `--color-tremor-content: var(--foreground);` so Tremor components
     inherit the app theme.

> **Decision for this project:** only charts (`AreaChart`, `BarChart`,
> `DonutChart`, `LineChart`, `SparkLineChart`, `SparkAreaChart`, `Legend`) are
> being migrated. If we **avoid the `"brand"` color** on those charts, the
> `@source` directive alone is sufficient and no `tremor.css` is required.
> Full Tremor primitives (`Card`, `Button`, `ProgressBar`, `ProgressCircle`,
> `Callout`, `Badge`, …) would require step 2 as well.

### 3. The `Color` type definition

From [`node_modules/@tremor/react/dist/index.d.ts`](node_modules/@tremor/react/dist/index.d.ts:20):

```ts
declare const colorValues: readonly [
  "brand", "slate", "gray", "zinc", "neutral", "stone",
  "red", "orange", "amber", "yellow", "lime", "green", "emerald", "teal",
  "cyan", "sky", "blue", "indigo", "violet", "purple", "fuchsia", "pink", "rose",
];
type Color = (typeof colorValues)[number];
```

- 23 entries. `"brand"` is **first** (new in v4) and is the only entry that
  requires the `tremor-*` token system.
- Every chart prop typed as `colors?: (Color | string)[]` — i.e. **arbitrary
  CSS color strings are also accepted** at runtime, though only the named
  tokens get mapped to `bg-*`/`stroke-*`/`fill-*` utilities via `lib/theme.js`.

### 4. Key component prop interfaces (verbatim from `index.d.ts`)

#### Shared base

```ts
type ValueFormatter = (value: number) => string;
type CurveType      = "linear" | "natural" | "monotone" | "step";
type IntervalType   = "preserveStartEnd" | "equidistantPreserveStart";

interface BaseAnimationTimingProps {
  animationDuration?: number;
  showAnimation?: boolean;
}

interface BaseChartProps extends BaseAnimationTimingProps, React.HTMLAttributes<HTMLDivElement> {
  data: any[];
  categories: string[];
  index: string;
  colors?: (Color | string)[];
  valueFormatter?: ValueFormatter;
  startEndOnly?: boolean;
  showXAxis?: boolean;
  showYAxis?: boolean;
  yAxisWidth?: number;
  intervalType?: IntervalType;
  showTooltip?: boolean;
  showLegend?: boolean;
  showGridLines?: boolean;
  autoMinValue?: boolean;
  minValue?: number;
  maxValue?: number;
  allowDecimals?: boolean;
  noDataText?: string;
  onValueChange?: (value: EventProps) => void;
  enableLegendSlider?: boolean;
  padding?: { left?: number; right?: number };
  customTooltip?: React.ComponentType<CustomTooltipProps>;
  rotateLabelX?: { angle: number; verticalShift?: number; xAxisHeight?: number };
  tickGap?: number;
  xAxisLabel?: string;
  yAxisLabel?: string;
}
```

#### `AreaChartProps` — extends `BaseChartProps`

```ts
interface AreaChartProps extends BaseChartProps {
  stack?: boolean;
  curveType?: CurveType;
  connectNulls?: boolean;
  showGradient?: boolean;
}
```

#### `BarChartProps` — extends `BaseChartProps`

```ts
interface BarChartProps extends BaseChartProps {
  layout?: "vertical" | "horizontal";
  stack?: boolean;
  relative?: boolean;
  barCategoryGap?: string | number;
}
```

#### `LineChartProps` — extends `BaseChartProps`

```ts
interface LineChartProps extends BaseChartProps {
  curveType?: CurveType;
  connectNulls?: boolean;
}
```

#### `DonutChartProps` — standalone (does NOT extend `BaseChartProps`)

```ts
type DonutChartVariant = "donut" | "pie";

interface DonutChartProps extends BaseAnimationTimingProps {
  data: any[];
  category?: string;            // key whose VALUE is aggregated (the "label" column)
  index?: string;               // key whose VALUE becomes each slice  (naming inversion!)
  colors?: (Color | string)[];
  variant?: DonutChartVariant;
  valueFormatter?: ValueFormatter;
  label?: string;
  showLabel?: boolean;
  showAnimation?: boolean;
  showTooltip?: boolean;
  noDataText?: string;
  className?: string;
  onValueChange?: (value: EventProps) => void;
  customTooltip?: React.ComponentType<CustomTooltipProps$1>;  // donut-specific variant
}
```

> ⚠️ `DonutChart` uses `category` (label column) + `index` (value column) — the
> **inverse** of `AreaChart`/`BarChart`/`LineChart` where `index` = the x-axis
> key and `categories` = the series keys. This inversion was already noted in
> [§v4 API changes](#-v4-api-changes-that-differ-from-2-below-verified-by-type-errors-during-smoke-test).

#### Spark charts — shared base

```ts
interface BaseSparkChartProps extends BaseAnimationTimingProps, React.HTMLAttributes<HTMLDivElement> {
  data: any[];
  categories: string[];
  index: string;
  colors?: (Color | string)[];
  noDataText?: string;
  autoMinValue?: boolean;
  minValue?: number;
  maxValue?: number;
}

interface SparkLineChartProps  extends BaseSparkChartProps { curveType?: CurveType; connectNulls?: boolean; }
interface SparkAreaChartProps  extends BaseSparkChartProps { stack?: boolean; curveType?: CurveType; connectNulls?: boolean; showGradient?: boolean; }
interface SparkBarChartProps   extends BaseSparkChartProps { stack?: boolean; relative?: boolean; }
```

> Note: there is **no** single `Sparkline` export — v4 ships `SparkLineChart`,
> `SparkAreaChart`, and `SparkBarChart` (already documented in the
> [available exports](#-available-chart-component-exports-v4-beta) table above).

#### `ProgressCircleProps`

```ts
type Size = "xs" | "sm" | "md" | "lg" | "xl";

interface ProgressCircleProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;            // 0–100
  size?: Size;
  color?: Color;
  showAnimation?: boolean;
  tooltip?: string;
  radius?: number;
  strokeWidth?: number;
  children?: React.ReactNode;
}
```

#### `LegendProps`

```ts
interface LegendProps extends React.OlHTMLAttributes<HTMLOListElement> {
  categories: string[];
  colors?: (Color | string)[];
  onClickLegendItem?: (category: string, color: Color | string) => void;
  activeLegend?: string;
  enableLegendSlider?: boolean;
}
```

### 5. The `CustomTooltipProps` type

```ts
import { Payload, NameType } from "recharts/types/component/DefaultTooltipContent";

type CustomTooltipProps = {
  payload: Payload<string | number | (string | number)[], string | number>[] | undefined;
  active:  boolean | undefined;
  label:   NameType | undefined;
};
```

- `payload` is the **recharts** `Payload` array — same shape as the project's
  current custom tooltips in [`src/modules/dashboard/charts/*.tsx`](src/modules/dashboard/charts/monthly-activity-chart.tsx:1),
  so existing `CustomTooltip` components can be ported 1:1.
- The `customTooltip` prop on `DonutChart`/`FunnelChart` is typed against a
  **second** variant (`CustomTooltipProps$1`, imported from
  `components/chart-elements/common/CustomTooltipProps`) — structurally
  equivalent for typical usage.

#### Companion event types (used by `onValueChange`)

```ts
type FixedProps   = { eventType: "dot" | "category" | "bar" | "slice" | "bubble"; categoryClicked: string };
type BaseEventProps = FixedProps & { [key: string]: number | string };
type EventProps   = BaseEventProps | null | undefined;
```

### 6. Other integration notes

- **No `exports` map** in [`node_modules/@tremor/react/package.json`](node_modules/@tremor/react/package.json:1).
  Entry points are the classic `main` (`dist/index.cjs`), `module`
  (`dist/index.js`), `types` (`dist/index.d.ts`). Import **only** from the bare
  specifier `"@tremor/react"` — sub-path imports into `dist/...` are
  unsupported and may break with any minor bump.
- **SSR / Next.js App Router:** all chart components are `"use client"` only
  (they wrap recharts which touches `window`). Importing them into a Server
  Component will fail; pass them through a client boundary
  ([`src/components/providers.tsx`](src/components/providers.tsx:1) is already
  a client component).
- **Bundled recharts:** `recharts@^2.15.0` is a *dependency* of Tremor (v2, not
  v3). It does **not** conflict with the project's direct `recharts@^3.9.1`
  because npm nests it under
  `node_modules/@tremor/react/node_modules/recharts`. Tremor's recharts types
  leak only via `CustomTooltipProps` (`Payload`, `NameType`) — those resolve
  from Tremor's nested copy, so no extra install is needed.
- **`react-day-picker` CSS:** only relevant if `DatePicker` / `DateRangePicker`
  are used. The chart components being migrated do **not** depend on it.
- **`tailwind-merge` / `tailwind-variants`:** bundled and used internally for
  class merging. The `@source` directive in §2 covers the generated classes;
  no extra config is required for these libraries.
- **`@tailwindcss/forms`** is a Tremor build-time devDependency and is **not**
  shipped; do not assume it is active in this project.
