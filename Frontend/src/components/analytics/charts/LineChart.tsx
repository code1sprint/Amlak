"use client";

/**
 * LineChart
 * ---------
 * Smooth multi-series line chart built on Recharts + shadcn/ui ChartContainer.
 *
 * Design:
 *  • Monotone curves, soft active point, hover crosshair
 *  • Subtle horizontal grid only, muted compact axes
 *  • Interactive legend (toggle series), rich tooltip
 *  • Loading / empty / error states
 */
import * as React from "react";
import {
  CartesianGrid,
  Line,
  LineChart as RechartsLineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { cn } from "@/lib/utils";
import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { ChartContainer } from "@/components/analytics/ChartContainer";
import { ChartLegend } from "@/components/analytics/ChartLegend";
import { ChartTooltip } from "@/components/analytics/ChartTooltip";
import { ChartFooter } from "@/components/analytics/ChartHeader";
import { useSeriesVisibility } from "@/components/analytics/hooks/useSeriesVisibility";
import { buildChartConfig } from "@/components/analytics/lib/chart-colors";
import { formatNumber } from "@/components/analytics/lib/chart-format";
import {
  ANIMATION_DURATION,
  DEFAULT_Y_AXIS_WIDTH,
  MONOTONE_CURVE,
} from "@/components/analytics/lib/chart-theme";
import { compactAxisTick, isDataEmpty } from "@/components/analytics/lib/chart-utils";
import type { AnalyticsChartProps, ChartColor } from "@/components/analytics/types/analytics";

export interface LineChartSeries {
  key: string;
  label: string;
  color: ChartColor;
}

export interface LineChartProps extends AnalyticsChartProps {
  data: Record<string, unknown>[];
  index: string;
  series: LineChartSeries[];
  valueFormatter?: (v: number) => string;
  yAxisWidth?: number;
  /** Show the legend. Defaults to true. */
  showLegend?: boolean;
  /** Show the horizontal grid lines. Defaults to true. */
  showGrid?: boolean;
}

export function LineChart({
  title,
  subtitle,
  data,
  index,
  series,
  height = "h-[280px]",
  className,
  valueFormatter = formatNumber,
  yAxisWidth = DEFAULT_Y_AXIS_WIDTH,
  actions,
  footer,
  status = "success",
  emptyMessage,
  errorMessage,
  showLegend = true,
  showGrid = true,
}: LineChartProps) {
  const { visibleSeries, hiddenKeys, toggle } = useSeriesVisibility(series);
  const config = React.useMemo(
    () => buildChartConfig(series),
    [series],
  );

  const isEmpty = isDataEmpty(data) || visibleSeries.length === 0;
  const resolvedStatus = status === "success" && isEmpty ? "empty" : status;

  return (
    <AnalyticsCard
      title={title}
      subtitle={subtitle}
      actions={actions}
      footer={
        footer ? (
          <>
            {footer}
            {showLegend ? (
              <ChartLegend
                items={series.map((s) => ({ name: s.label, color: s.color }))}
                hiddenKeys={hiddenKeys}
                onToggle={toggle}
                align="start"
              />
            ) : null}
          </>
        ) : showLegend ? (
          <ChartLegend
            items={series.map((s) => ({ name: s.label, color: s.color }))}
            hiddenKeys={hiddenKeys}
            onToggle={toggle}
            align="start"
          />
        ) : undefined
      }
      className={className}
      status={resolvedStatus}
      emptyMessage={emptyMessage}
      errorMessage={errorMessage}
      placeholderHeight={height}
    >
      <ChartContainer config={config} height={height}>
        <RechartsLineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          {showGrid ? (
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
          ) : null}
          <XAxis
            dataKey={index}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={16}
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
          <Tooltip
            cursor={{ stroke: "var(--border)", strokeWidth: 1, strokeDasharray: "3 3" }}
            content={<ChartTooltip valueFormatter={valueFormatter} />}
            isAnimationActive={false}
          />
          {visibleSeries.map((s) => (
            <Line
              key={s.key}
              type={MONOTONE_CURVE}
              dataKey={s.key}
              name={s.label}
              stroke={`var(--color-${s.key})`}
              strokeWidth={2.25}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0, fill: `var(--color-${s.key})` }}
              animationDuration={ANIMATION_DURATION}
              animationEasing="ease-out"
              isAnimationActive
            />
          ))}
        </RechartsLineChart>
      </ChartContainer>
    </AnalyticsCard>
  );
}
