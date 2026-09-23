"use client";

/**
 * RadialChart
 * -----------
 * Single-value radial gauge for rates / progress. Plain SVG + center label.
 */
import * as React from "react";

import { AnalyticsCard } from "@/components/analytics/AnalyticsCard";
import { ChartContainer } from "@/components/analytics/ChartContainer";
import { buildChartConfig, TOKEN_HEX } from "@/components/analytics/lib/chart-colors";
import { formatPercent } from "@/components/analytics/lib/chart-format";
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
  const config = React.useMemo(
    () => buildChartConfig([{ key: "value", label, color }]),
    [label, color],
  );

  const r = 70;
  const c = 2 * Math.PI * r;
  const filled = (clamped / 100) * c;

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
          <svg viewBox="0 0 180 180" className="mx-auto h-full max-h-full w-auto">
            <g transform="translate(90 90) rotate(-90)">
              <circle
                r={r}
                fill="none"
                stroke="var(--muted)"
                strokeWidth={12}
              />
              <circle
                r={r}
                fill="none"
                stroke={TOKEN_HEX[color]}
                strokeWidth={12}
                strokeLinecap="round"
                strokeDasharray={`${filled} ${c}`}
              />
            </g>
          </svg>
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
