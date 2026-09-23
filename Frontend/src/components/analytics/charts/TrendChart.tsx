"use client";

/**
 * TrendChart
 * ----------
 * Single-series area chart for a hero KPI. Built on Nivo.
 */
import * as React from "react";
import { ResponsiveLine, type DefaultSeries, type SliceTooltipProps } from "@nivo/line";

import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { ChartContainer } from "@/components/analytics/ChartContainer";
import { ChartTooltip } from "@/components/analytics/ChartTooltip";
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

export interface TrendChartProps extends AnalyticsChartProps {
  data: Record<string, unknown>[];
  index: string;
  key: string;
  label: string;
  color: ChartColor;
  valueFormatter?: (v: number) => string;
  yAxisWidth?: number;
  yAxisLabel?: string;
  xAxisLabel?: string;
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
  yAxisLabel = "تعداد",
  xAxisLabel,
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

  const lineData = React.useMemo(
    () => [
      {
        id: dataKey,
        color: TOKEN_HEX[color],
        data: data.map((row) => ({
          x: String(row[index] ?? ""),
          y: Number(row[dataKey] ?? 0),
        })),
      },
    ],
    [data, dataKey, index, color],
  );

  const sliceTooltip = React.useCallback(
    ({ slice }: SliceTooltipProps<DefaultSeries>) => (
      <ChartTooltip
        active
        label={String(slice.points[0]?.data.x ?? "")}
        payload={slice.points.map((p) => ({
          name: label,
          value: Number(p.data.y ?? 0),
          color: p.seriesColor,
        }))}
        valueFormatter={valueFormatter}
      />
    ),
    [label, valueFormatter],
  );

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
        <ResponsiveLine
          data={lineData}
          margin={nivoMargins({ hasValueLegend: Boolean(yAxisLabel) })}
          xScale={{ type: "point" }}
          yScale={{ type: "linear", min: 0, max: "auto" }}
          curve="monotoneX"
          colors={[TOKEN_HEX[color]]}
          theme={NIVO_THEME}
          lineWidth={2.5}
          enableArea
          areaOpacity={AREA_OPACITY.default + 0.06}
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
