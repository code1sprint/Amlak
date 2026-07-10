"use client";

/**
 * RadialChart
 * -----------
 * A single-value radial gauge for rates / progress (e.g. conversion rate).
 * Built on Recharts RadialBarChart with a center value. Calm track + accent arc.
 */
import * as React from "react";
import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts";

import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { ChartContainer } from "@/components/analytics/ChartContainer";
import { buildChartConfig } from "@/components/analytics/lib/chart-colors";
import { formatPercent } from "@/components/analytics/lib/chart-format";
import { ANIMATION_DURATION } from "@/components/analytics/lib/chart-theme";
import type { AnalyticsChartProps, ChartColor } from "@/components/analytics/types/analytics";

export interface RadialChartProps extends AnalyticsChartProps {
  /** Value 0-100 (percentage). */
  value: number;
  label?: string;
  color?: ChartColor;
}

export function RadialChart({
  title,
  subtitle,
  value,
  label,
  color = "blue",
  className,
  height = "h-[260px]",
  footer,
  status = "success",
}: RadialChartProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const data = [{ name: label ?? "value", value: clamped, fill: `var(--color-value)` }];
  const config = React.useMemo(
    () => buildChartConfig([{ key: "value", label, color }]),
    [label, color],
  );

  return (
    <AnalyticsCard
      title={title}
      subtitle={subtitle}
      footer={footer}
      className={className}
      status={status}
      placeholderHeight={height}
    >
      <div className="relative">
        <ChartContainer config={config} height={height}>
          <RadialBarChart
            data={data}
            innerRadius="72%"
            outerRadius="100%"
            startAngle={90}
            endAngle={-270}
            barSize={12}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
            <RadialBar
              dataKey="value"
              background={{ fill: "var(--muted)" }}
              cornerRadius={8}
              animationDuration={ANIMATION_DURATION}
              animationEasing="ease-out"
              isAnimationActive
            />
          </RadialBarChart>
        </ChartContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold tabular-nums text-foreground">
            {formatPercent(clamped)}
          </span>
          {label ? (
            <span className="mt-1 text-xs text-muted-foreground">{label}</span>
          ) : null}
        </div>
      </div>
    </AnalyticsCard>
  );
}
