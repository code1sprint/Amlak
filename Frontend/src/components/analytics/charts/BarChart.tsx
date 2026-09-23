"use client";

/**
 * BarChart
 * --------
 * Grouped / stacked bar chart with rounded corners and optional horizontal
 * layout. Built on Nivo + the analytics ChartContainer.
 */
import * as React from "react";
import { ResponsiveBar, type BarDatum, type BarTooltipProps } from "@nivo/bar";

import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { ChartContainer } from "@/components/analytics/ChartContainer";
import { ChartLegend } from "@/components/analytics/ChartLegend";
import { ChartTooltip } from "@/components/analytics/ChartTooltip";
import { useSeriesVisibility } from "@/components/analytics/hooks/useSeriesVisibility";
import { buildChartConfig, TOKEN_HEX } from "@/components/analytics/lib/chart-colors";
import { formatNumber } from "@/components/analytics/lib/chart-format";
import { BAR_RADIUS } from "@/components/analytics/lib/chart-theme";
import { isDataEmpty } from "@/components/analytics/lib/chart-utils";
import {
  NIVO_THEME,
  nivoCategoryAxis,
  nivoMargins,
  nivoValueAxis,
} from "@/components/analytics/lib/nivo-theme";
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
  /** Value-axis title. Defaults to «تعداد». Pass an empty string to hide. */
  yAxisLabel?: string;
  /** Category-axis title. Hidden when omitted. */
  xAxisLabel?: string;
  /**
   * Per-bar color palette for single-series categorical charts. When provided,
   * each datum is colored individually (one colored bar per category).
   */
  colors?: ChartColor[];
  stacked?: boolean;
  /** "vertical" = vertical bars, "horizontal" = horizontal bars. */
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
  yAxisLabel = "تعداد",
  xAxisLabel,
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
  const angleCategories = !isHorizontal && data.length > 8;
  const keys = visibleSeries.map((s) => s.key);

  const nivoData = React.useMemo<BarDatum[]>(
    () =>
      data.map((row) => {
        const next: BarDatum = { [index]: String(row[index] ?? "") };
        for (const s of series) {
          next[s.key] = Number(row[s.key] ?? 0);
        }
        return next;
      }),
    [data, index, series],
  );

  const colorByKey = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const s of series) map.set(s.key, TOKEN_HEX[s.color]);
    return map;
  }, [series]);

  const labelByKey = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const s of series) map.set(s.key, s.label);
    return map;
  }, [series]);

  const barColor = React.useCallback(
    (bar: { id: string | number; indexValue: string | number }) => {
      if (isCategorical && colors) {
        const i = nivoData.findIndex((d) => String(d[index]) === String(bar.indexValue));
        return TOKEN_HEX[colors[Math.max(0, i) % colors.length]];
      }
      return colorByKey.get(String(bar.id)) ?? TOKEN_HEX.blue;
    },
    [isCategorical, colors, nivoData, index, colorByKey],
  );

  const tooltip = React.useCallback(
    (bar: BarTooltipProps<BarDatum>) => (
      <ChartTooltip
        active
        label={String(bar.indexValue)}
        payload={[
          {
            name: labelByKey.get(String(bar.id)) ?? String(bar.id),
            value: Number(bar.value ?? 0),
            color: bar.color,
          },
        ]}
        valueFormatter={valueFormatter}
      />
    ),
    [labelByKey, valueFormatter],
  );

  const valueAxis = nivoValueAxis(yAxisLabel || undefined);
  const categoryAxis = nivoCategoryAxis(xAxisLabel, angleCategories ? -32 : 0);
  const margins = nivoMargins({
    hasValueLegend: Boolean(yAxisLabel),
    categoryRotation: angleCategories,
    horizontal: isHorizontal,
  });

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
      <ChartContainer config={config} height={height}>
        <ResponsiveBar
          data={nivoData}
          keys={keys}
          indexBy={index}
          layout={isHorizontal ? "horizontal" : "vertical"}
          groupMode={stacked ? "stacked" : "grouped"}
          margin={margins}
          padding={0.22}
          innerPadding={isCategorical || keys.length === 1 ? 0 : 4}
          borderRadius={BAR_RADIUS}
          colors={barColor}
          theme={NIVO_THEME}
          enableLabel={false}
          enableGridX={showGrid && isHorizontal}
          enableGridY={showGrid && !isHorizontal}
          valueScale={{ type: "linear", min: 0, max: "auto", clamp: true }}
          indexScale={{ type: "band", round: true }}
          axisBottom={isHorizontal ? valueAxis : categoryAxis}
          axisLeft={isHorizontal ? categoryAxis : valueAxis}
          axisTop={null}
          axisRight={null}
          tooltip={tooltip}
          animate
          motionConfig="gentle"
          role="img"
        />
      </ChartContainer>
    </AnalyticsCard>
  );
}
