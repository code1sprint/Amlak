"use client";

/**
 * AreaChart
 * ---------
 * Multi-series area chart emphasising cumulative growth. Built on Nivo.
 */
import * as React from "react";
import { ResponsiveLine, type DefaultSeries, type SliceTooltipProps } from "@nivo/line";

import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { ChartContainer } from "@/components/analytics/ChartContainer";
import { ChartLegend } from "@/components/analytics/ChartLegend";
import { ChartTooltip } from "@/components/analytics/ChartTooltip";
import { useSeriesVisibility } from "@/components/analytics/hooks/useSeriesVisibility";
import { buildChartConfig, TOKEN_HEX } from "@/components/analytics/lib/chart-colors";
import { formatNumber } from "@/components/analytics/lib/chart-format";
import { AREA_OPACITY } from "@/components/analytics/lib/chart-theme";
import { isDataEmpty } from "@/components/analytics/lib/chart-utils";
import {
  NIVO_THEME,
  nivoCategoryAxis,
  nivoMargins,
  nivoValueAxis,
} from "@/components/analytics/lib/nivo-theme";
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
  yAxisLabel?: string;
  xAxisLabel?: string;
  showLegend?: boolean;
  showGrid?: boolean;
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
  yAxisLabel = "تعداد",
  xAxisLabel,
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

  const lineData = React.useMemo(
    () =>
      visibleSeries.map((s) => ({
        id: s.key,
        color: TOKEN_HEX[s.color],
        data: data.map((row) => ({
          x: String(row[index] ?? ""),
          y: Number(row[s.key] ?? 0),
        })),
      })),
    [visibleSeries, data, index],
  );

  const labelByKey = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const s of series) map.set(s.key, s.label);
    return map;
  }, [series]);

  const sliceTooltip = React.useCallback(
    ({ slice }: SliceTooltipProps<DefaultSeries>) => (
      <ChartTooltip
        active
        label={String(slice.points[0]?.data.x ?? "")}
        payload={slice.points.map((p) => ({
          name: labelByKey.get(String(p.seriesId)) ?? String(p.seriesId),
          value: Number(p.data.y ?? 0),
          color: p.seriesColor,
        }))}
        valueFormatter={valueFormatter}
      />
    ),
    [labelByKey, valueFormatter],
  );

  const legend = showLegend ? (
    <ChartLegend
      items={series.map((s) => ({ name: s.label, color: s.color }))}
      hiddenKeys={hiddenKeys}
      onToggle={toggle}
      align="start"
    />
  ) : null;

  return (
    <AnalyticsCard
      title={title}
      subtitle={subtitle}
      actions={actions}
      footer={
        footer ? (
          <>
            {footer}
            {legend}
          </>
        ) : legend ?? undefined
      }
      className={className}
      status={resolvedStatus}
      emptyMessage={emptyMessage}
      errorMessage={errorMessage}
      placeholderHeight={height}
    >
      <ChartContainer config={config} height={height}>
        <ResponsiveLine
          data={lineData}
          margin={nivoMargins({ hasValueLegend: Boolean(yAxisLabel) })}
          xScale={{ type: "point" }}
          yScale={{ type: "linear", min: 0, max: "auto", stacked }}
          curve="monotoneX"
          colors={visibleSeries.map((s) => TOKEN_HEX[s.color])}
          theme={NIVO_THEME}
          lineWidth={2.25}
          enableArea
          areaOpacity={AREA_OPACITY.default}
          areaBaselineValue={0}
          enablePoints={false}
          enableGridX={false}
          enableGridY={showGrid}
          useMesh
          enableSlices="x"
          axisBottom={nivoCategoryAxis(xAxisLabel)}
          axisLeft={nivoValueAxis(yAxisLabel || undefined)}
          axisTop={null}
          axisRight={null}
          sliceTooltip={sliceTooltip}
          animate
          motionConfig="gentle"
          role="img"
        />
      </ChartContainer>
    </AnalyticsCard>
  );
}
