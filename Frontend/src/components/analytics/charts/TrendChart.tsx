"use client";

/**
 * TrendChart
 * ----------
 * A single-series area chart designed for the hero / primary KPI section.
 * Emphasises one metric's cumulative growth with a soft gradient, large value,
 * and a comparison footer. Built on Recharts + shadcn/ui ChartContainer.
 */
import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { ChartContainer } from "@/components/analytics/ChartContainer";
import { ChartTooltip } from "@/components/analytics/ChartTooltip";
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

export interface TrendChartProps extends AnalyticsChartProps {
  data: Record<string, unknown>[];
  index: string;
  /** Data key to plot. */
  key: string;
  label: string;
  color: ChartColor;
  valueFormatter?: (v: number) => string;
  yAxisWidth?: number;
  showGrid?: boolean;
}

export function TrendChart({
  title,
  subtitle,
  data,
  index,
  key: dataKey,
  label,
  color,
  height = "h-[320px]",
  className,
  valueFormatter = formatNumber,
  yAxisWidth = DEFAULT_Y_AXIS_WIDTH,
  actions,
  footer,
  status = "success",
  emptyMessage,
  errorMessage,
  showGrid = true,
}: TrendChartProps) {
  const series = React.useMemo(() => [{ key: dataKey, label, color }], [dataKey, label, color]);
  const config = React.useMemo(() => buildChartConfig(series), [series]);

  const isEmpty = isDataEmpty(data);
  const resolvedStatus = status === "success" && isEmpty ? "empty" : status;
  const gid = gradientId("trend", dataKey);

  return (
    <AnalyticsCard
      title={title}
      subtitle={subtitle}
      actions={actions}
      footer={footer}
      className={className}
      status={resolvedStatus}
      emptyMessage={emptyMessage}
      errorMessage={errorMessage}
      placeholderHeight={height}
    >
      <ChartContainer config={config} height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={`var(--color-${dataKey})`} stopOpacity={AREA_OPACITY.default + 0.06} />
              <stop offset="100%" stopColor={`var(--color-${dataKey})`} stopOpacity={0.01} />
            </linearGradient>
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
            content={<ChartTooltip valueFormatter={valueFormatter} hideLabel={false} />}
            isAnimationActive={false}
          />
          <Area
            type={MONOTONE_CURVE}
            dataKey={dataKey}
            name={label}
            stroke={`var(--color-${dataKey})`}
            strokeWidth={2.5}
            fill={`url(#${gid})`}
            fillOpacity={1}
            dot={false}
            activeDot={{ r: 5, strokeWidth: 0, fill: `var(--color-${dataKey})` }}
            animationDuration={ANIMATION_DURATION}
            animationEasing="ease-out"
            isAnimationActive
          />
        </AreaChart>
      </ChartContainer>
    </AnalyticsCard>
  );
}
