"use client";

/**
 * AreaChart
 * ---------
 * Multi-series area chart emphasising cumulative growth.
 * Soft, very low-opacity gradients (8–12%), smooth monotone curves,
 * hover crosshair, interactive legend, rich tooltip, lifecycle states.
 */
import * as React from "react";
import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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
  AREA_OPACITY,
  DEFAULT_Y_AXIS_WIDTH,
  MONOTONE_CURVE,
} from "@/components/analytics/lib/chart-theme";
import { compactAxisTick, gradientId, isDataEmpty } from "@/components/analytics/lib/chart-utils";
import type { AnalyticsChartProps, ChartColor } from "@/components/analytics/types/analytics";

export interface AreaChartSeries {
  key: string;
  label: string;
  color: ChartColor;
}

export interface AreaChartProps extends AnalyticsChartProps {
  data: Record<string, unknown>[];
  index: string;
  series: AreaChartSeries[];
  valueFormatter?: (v: number) => string;
  yAxisWidth?: number;
  showLegend?: boolean;
  showGrid?: boolean;
  /** Stack areas. Defaults to false. */
  stacked?: boolean;
}

export function AreaChart({
  title,
  subtitle,
  data,
  index,
  series,
  height = "h-[320px]",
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
  stacked = false,
}: AreaChartProps) {
  const { visibleSeries, hiddenKeys, toggle } = useSeriesVisibility(series);
  const config = React.useMemo(() => buildChartConfig(series), [series]);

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
        <RechartsAreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={gradientId("area", s.key)} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={`var(--color-${s.key})`} stopOpacity={AREA_OPACITY.default + 0.04} />
                <stop offset="100%" stopColor={`var(--color-${s.key})`} stopOpacity={0.01} />
              </linearGradient>
            ))}
          </defs>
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
            <Area
              key={s.key}
              type={MONOTONE_CURVE}
              dataKey={s.key}
              name={s.label}
              stackId={stacked ? "stack" : undefined}
              stroke={`var(--color-${s.key})`}
              strokeWidth={2.25}
              fill={`url(#${gradientId("area", s.key)})`}
              fillOpacity={1}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0, fill: `var(--color-${s.key})` }}
              animationDuration={ANIMATION_DURATION}
              animationEasing="ease-out"
              isAnimationActive
            />
          ))}
        </RechartsAreaChart>
      </ChartContainer>
    </AnalyticsCard>
  );
}
