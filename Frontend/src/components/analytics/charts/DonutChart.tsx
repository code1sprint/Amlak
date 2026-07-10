"use client";

/**
 * DonutChart
 * ----------
 * Replaces pie charts with a calm donut: large center hole, summary value in
 * the middle, hover-expands the active segment, and a value-rich legend
 * rendered outside the plot. Built on Recharts + shadcn/ui ChartContainer.
 */
import * as React from "react";
import { Cell, Pie, PieChart, Tooltip } from "recharts";

import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { ChartContainer } from "@/components/analytics/ChartContainer";
import { ChartTooltip } from "@/components/analytics/ChartTooltip";
import { resolveColorVar } from "@/components/analytics/lib/chart-colors";
import { formatNumber, formatPercent } from "@/components/analytics/lib/chart-format";
import { DONUT, ANIMATION_DURATION } from "@/components/analytics/lib/chart-theme";
import { isDataEmpty } from "@/components/analytics/lib/chart-utils";
import type { AnalyticsChartProps, ChartColor } from "@/components/analytics/types/analytics";

export interface DonutChartProps extends AnalyticsChartProps {
  data: Array<{ name: string; value: number }>;
  /** Named color tokens, one per data point. */
  colors?: ChartColor[];
  valueFormatter?: (v: number) => string;
  /** Center label text (defaults to total count). */
  centerLabel?: string;
  centerValue?: string | number;
  /** Show the outside legend. Defaults to true. */
  showLegend?: boolean;
}

const DEFAULT_COLORS: ChartColor[] = ["blue", "violet", "emerald", "amber", "rose", "cyan"];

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
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  const total = React.useMemo(() => data.reduce((sum, d) => sum + d.value, 0), [data]);
  // Resolve each slice's color directly to a CSS value. We deliberately do NOT
  // derive a CSS custom property from the category `name`, because multi-word /
  // non-ASCII names (e.g. Persian property types) would produce invalid var names.
  const resolvedColors = React.useMemo(
    () => data.map((_, i) => resolveColorVar(colors[i % colors.length])),
    [data, colors],
  );

  const isEmpty = isDataEmpty(data) || total === 0;
  const resolvedStatus = status === "success" && isEmpty ? "empty" : status;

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
          <PieChart>
            <Tooltip
              content={<ChartTooltip valueFormatter={valueFormatter} />}
              isAnimationActive={false}
            />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={DONUT.innerRadius}
              outerRadius={DONUT.outerRadius}
              paddingAngle={DONUT.paddingAngle}
              cornerRadius={DONUT.cornerRadius}
              stroke="var(--background)"
              strokeWidth={2}
              onMouseLeave={() => setActiveIndex(null)}
              animationDuration={ANIMATION_DURATION}
              animationEasing="ease-out"
              isAnimationActive
            >
              {data.map((entry, i) => (
                <Cell
                  key={entry.name}
                  fill={resolvedColors[i]}
                  fillOpacity={activeIndex === null || activeIndex === i ? 1 : 0.4}
                  onMouseEnter={() => setActiveIndex(i)}
                  style={{ transition: "fill-opacity 0.18s ease" }}
                />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        {/* Center summary overlay */}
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
