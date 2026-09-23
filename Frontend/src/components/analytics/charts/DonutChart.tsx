"use client";

/**
 * DonutChart
 * ----------
 * Calm donut with a center summary and an outside legend. Built on Nivo.
 */
import * as React from "react";
import { ResponsivePie, type PieTooltipProps } from "@nivo/pie";

import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { ChartContainer } from "@/components/analytics/ChartContainer";
import { ChartTooltip } from "@/components/analytics/ChartTooltip";
import { resolveColorVar, TOKEN_HEX } from "@/components/analytics/lib/chart-colors";
import { formatNumber, formatPercent } from "@/components/analytics/lib/chart-format";
import { DONUT } from "@/components/analytics/lib/chart-theme";
import { isDataEmpty } from "@/components/analytics/lib/chart-utils";
import { NIVO_THEME } from "@/components/analytics/lib/nivo-theme";
import type { AnalyticsChartProps, ChartColor } from "@/components/analytics/types/analytics";

export interface DonutChartProps extends AnalyticsChartProps {
  data: Array<{ name: string; value: number }>;
  colors?: ChartColor[];
  valueFormatter?: (v: number) => string;
  centerLabel?: string;
  centerValue?: string | number;
  showLegend?: boolean;
}

const DEFAULT_COLORS: ChartColor[] = ["blue", "violet", "emerald", "amber", "rose", "cyan"];

function parseRadius(value: string | number, fallback: number): number {
  if (typeof value === "number") return value;
  const match = /(\d+(?:\.\d+)?)/.exec(value);
  return match ? Number(match[1]) / 100 : fallback;
}

export function DonutChart({
  title,
  subtitle,
  data,
  colors = DEFAULT_COLORS,
  height = "h-[280px]",
  className,
  valueFormatter = formatNumber,
  centerLabel = "مجموع",
  centerValue,
  actions,
  footer,
  status = "success",
  emptyMessage,
  errorMessage,
  showLegend = true,
}: DonutChartProps) {
  const total = React.useMemo(() => data.reduce((sum, d) => sum + d.value, 0), [data]);
  const resolvedColors = React.useMemo(
    () => data.map((_, i) => resolveColorVar(colors[i % colors.length])),
    [data, colors],
  );

  const pieData = React.useMemo(
    () =>
      data.map((d, i) => ({
        id: d.name,
        label: d.name,
        value: d.value,
        color: TOKEN_HEX[colors[i % colors.length]],
      })),
    [data, colors],
  );

  const isEmpty = isDataEmpty(data) || total === 0;
  const resolvedStatus = status === "success" && isEmpty ? "empty" : status;

  const tooltip = React.useCallback(
    ({ datum }: PieTooltipProps<(typeof pieData)[number]>) => (
      <ChartTooltip
        active
        hideLabel
        payload={[
          {
            name: String(datum.label ?? datum.id),
            value: Number(datum.value ?? 0),
            color: datum.color,
          },
        ]}
        valueFormatter={valueFormatter}
      />
    ),
    [valueFormatter],
  );

  const legend = showLegend ? (
    <div className="flex flex-col gap-1.5">
      {data.map((d, i) => {
        const pct = total > 0 ? (d.value / total) * 100 : 0;
        return (
          <div key={d.name} className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ backgroundColor: resolvedColors[i] }}
              />
              <span className="text-muted-foreground">{d.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold tabular-nums text-foreground">
                {valueFormatter(d.value)}
              </span>
              <span className="w-10 text-left text-muted-foreground tabular-nums">
                {formatPercent(pct)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  ) : undefined;

  return (
    <AnalyticsCard
      title={title}
      subtitle={subtitle}
      actions={actions}
      footer={footer ?? legend}
      className={className}
      status={resolvedStatus}
      emptyMessage={emptyMessage}
      errorMessage={errorMessage}
      placeholderHeight={height}
    >
      <div className="relative">
        <ChartContainer config={{}} height={height}>
          <ResponsivePie
            data={pieData}
            margin={{ top: 12, right: 12, bottom: 12, left: 12 }}
            innerRadius={parseRadius(DONUT.innerRadius, 0.62)}
            padAngle={DONUT.paddingAngle}
            cornerRadius={DONUT.cornerRadius}
            colors={{ datum: "data.color" }}
            theme={NIVO_THEME}
            enableArcLabels={false}
            enableArcLinkLabels={false}
            borderWidth={2}
            borderColor="var(--background)"
            tooltip={tooltip}
            animate
            motionConfig="gentle"
            role="img"
          />
        </ChartContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-foreground">
            {centerValue != null ? centerValue : valueFormatter(total)}
          </span>
          <span className="text-xs text-muted-foreground">{centerLabel}</span>
        </div>
      </div>
    </AnalyticsCard>
  );
}
