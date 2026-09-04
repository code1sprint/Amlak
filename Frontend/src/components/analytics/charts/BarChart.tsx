"use client";

/**
 * BarChart
 * --------
 * Grouped / stacked bar chart with rounded corners, balanced spacing,
 * animated entrance, soft hover state. Supports horizontal layout for long
 * category labels. Built on Recharts + shadcn/ui ChartContainer.
 */
import * as React from "react";
import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { ChartContainer } from "@/components/analytics/ChartContainer";
import { ChartLegend } from "@/components/analytics/ChartLegend";
import { ChartTooltip } from "@/components/analytics/ChartTooltip";
import { useSeriesVisibility } from "@/components/analytics/hooks/useSeriesVisibility";
import { buildChartConfig, TOKEN_HEX } from "@/components/analytics/lib/chart-colors";
import { formatNumber } from "@/components/analytics/lib/chart-format";
import {
  ANIMATION_DURATION,
  BAR_RADIUS,
  DEFAULT_Y_AXIS_WIDTH,
} from "@/components/analytics/lib/chart-theme";
import { compactAxisTick, isDataEmpty } from "@/components/analytics/lib/chart-utils";
import type { AnalyticsChartProps, ChartColor } from "@/components/analytics/types/analytics";

export interface BarChartSeries {
  key: string;
  label: string;
  color: ChartColor;
}

export interface BarChartProps extends AnalyticsChartProps {
  data: Record<string, unknown>[];
  index: string;
  series: BarChartSeries[];
  valueFormatter?: (v: number) => string;
  yAxisWidth?: number;
  /**
   * Per-bar color palette for single-series categorical charts. When provided,
   * each datum is colored individually (one colored bar per category) via
   * `<Cell>` instead of using one series color. Fixes thin grouped bars and
   * non-ASCII dataKey color resolution.
   */
  colors?: ChartColor[];
  /** Stack bars instead of grouping. */
  stacked?: boolean;
  /** Layout direction: "vertical" = vertical bars, "horizontal" = horizontal bars. */
  layout?: "vertical" | "horizontal";
  showLegend?: boolean;
  showGrid?: boolean;
}

export function BarChart({
  title,
  subtitle,
  data,
  index,
  series,
  height = "h-[280px]",
  className,
  valueFormatter = formatNumber,
  yAxisWidth = DEFAULT_Y_AXIS_WIDTH,
  stacked = false,
  layout = "vertical",
  colors,
  actions,
  footer,
  status = "success",
  emptyMessage,
  errorMessage,
  showLegend = true,
  showGrid = true,
}: BarChartProps) {
  const { visibleSeries, hiddenKeys, toggle } = useSeriesVisibility(series);
  const config = React.useMemo(() => buildChartConfig(series), [series]);

  // Categorical mode: a single value series where every bar gets its own color.
  // This avoids the "thin grouped bar" artifact and keeps color keys ASCII-safe.
  const isCategorical = Boolean(colors && colors.length > 0);

  const legendItems = React.useMemo(() => {
    if (isCategorical && colors) {
      return data.map((d, i) => ({
        name: String(d[index] ?? ""),
        color: colors[i % colors.length],
      }));
    }
    return series.map((s) => ({ name: s.label, color: s.color }));
  }, [isCategorical, colors, data, index, series]);

  const isEmpty = isDataEmpty(data) || visibleSeries.length === 0;
  const resolvedStatus = status === "success" && isEmpty ? "empty" : status;

  const isHorizontal = layout === "horizontal";

  // #region agent log
  const chartWrapRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    if (title !== "املاک بر اساس نوع") return;

    fetch("http://127.0.0.1:7724/ingest/6ce7667d-ebc5-4364-8266-14e146ebe6a1", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "baea77",
      },
      body: JSON.stringify({
        sessionId: "baea77",
        runId: "post-fix-3",
        hypothesisId: "J",
        location: "BarChart.tsx:property-type",
        message: "BarChart props (vertical + explicit height)",
        data: {
          title,
          layout,
          isHorizontal,
          isCategorical,
          isEmpty,
          dataLength: data.length,
          values: data.map((d) => d.value),
          colorsProvided: Boolean(colors?.length),
          height,
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});

    const t = window.setTimeout(() => {
      const root = chartWrapRef.current;
      const nodes = root
        ? root.querySelectorAll(
            ".recharts-rectangle, path.recharts-rectangle, .recharts-bar-rectangle",
          )
        : [];
      const ticks = root ? root.querySelectorAll(".recharts-cartesian-axis-tick") : [];
      const svg = root ? root.querySelector("svg") : null;
      const bars = Array.from(nodes).slice(0, 12).map((el) => {
        const path = el as SVGPathElement;
        let bbox: { x: number; y: number; w: number; h: number } | null = null;
        if (typeof path.getBBox === "function") {
          try {
            const b = path.getBBox();
            bbox = { x: b.x, y: b.y, w: b.width, h: b.height };
          } catch {
            bbox = null;
          }
        }
        return { fill: path.getAttribute("fill"), bbox };
      });
      fetch("http://127.0.0.1:7724/ingest/6ce7667d-ebc5-4364-8266-14e146ebe6a1", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Debug-Session-Id": "baea77",
        },
        body: JSON.stringify({
          sessionId: "baea77",
          runId: "post-fix-3",
          hypothesisId: "J",
          location: "BarChart.tsx:dom-probe",
          message: "DOM bar/tick probe after vertical+height fix",
          data: {
            barCount: nodes.length,
            tickCount: ticks.length,
            bars,
            wrapSize: root
              ? { w: root.clientWidth, h: root.clientHeight }
              : null,
            svgSize: svg
              ? {
                  w: Number(svg.getAttribute("width")),
                  h: Number(svg.getAttribute("height")),
                }
              : null,
          },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
    }, 900);
    return () => window.clearTimeout(t);
    // Probe once per mount for this chart title.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // #endregion

  return (
    <AnalyticsCard
      title={title}
      subtitle={subtitle}
      actions={actions}
      footer={
        showLegend ? (
          <ChartLegend
            items={legendItems}
            hiddenKeys={isCategorical ? undefined : hiddenKeys}
            onToggle={isCategorical ? undefined : toggle}
            align="start"
          />
        ) : (
          footer
        )
      }
      className={className}
      status={resolvedStatus}
      emptyMessage={emptyMessage}
      errorMessage={errorMessage}
      placeholderHeight={height}
    >
      <div ref={chartWrapRef} className="w-full">
        <ChartContainer config={config} height={height}>
          <RechartsBarChart
            data={data}
            layout={isHorizontal ? "vertical" : "horizontal"}
            barCategoryGap="22%"
            margin={
              isHorizontal
                ? { top: 8, right: 16, bottom: 8, left: 12 }
                : { top: 8, right: 8, bottom: 0, left: -8 }
            }
          >
            {showGrid ? (
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={isHorizontal}
                horizontal={!isHorizontal}
                stroke="var(--border)"
                opacity={0.5}
              />
            ) : null}

            {isHorizontal ? (
              <>
                <XAxis
                  type="number"
                  tickFormatter={compactAxisTick}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <YAxis
                  type="category"
                  dataKey={index}
                  tickLine={false}
                  axisLine={false}
                  width={Math.max(yAxisWidth + 40, 96)}
                  tickMargin={8}
                  interval={0}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
              </>
            ) : (
              <>
                <XAxis
                  dataKey={index}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={8}
                  interval={0}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <YAxis
                  tickFormatter={compactAxisTick}
                  tickLine={false}
                  axisLine={false}
                  width={yAxisWidth}
                  tickMargin={4}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
              </>
            )}

            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.3, radius: 6 }}
              content={<ChartTooltip valueFormatter={valueFormatter} />}
              isAnimationActive={false}
            />
            {visibleSeries.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId={stacked ? "stack" : undefined}
                fill={isCategorical ? undefined : "var(--color-" + s.key + ")"}
                radius={
                  isHorizontal
                    ? [0, BAR_RADIUS, BAR_RADIUS, 0]
                    : [BAR_RADIUS, BAR_RADIUS, 0, 0]
                }
                maxBarSize={isHorizontal ? 28 : 64}
                animationDuration={ANIMATION_DURATION}
                animationEasing="ease-out"
                isAnimationActive
              >
                {isCategorical && colors
                  ? data.map((_, i) => (
                      <Cell
                        key={"cell-" + i}
                        fill={TOKEN_HEX[colors[i % colors.length]]}
                      />
                    ))
                  : null}
              </Bar>
            ))}
          </RechartsBarChart>
        </ChartContainer>
      </div>
    </AnalyticsCard>
  );
}
