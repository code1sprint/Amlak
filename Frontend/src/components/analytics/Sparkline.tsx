"use client";

/**
 * Sparkline
 * ---------
 * Tiny inline trend chart used inside KPI cards. Built on Recharts (no
 * external chart UI lib). Supports `line` and `area` variants with a soft,
 * low-opacity gradient fill.
 */
import * as React from "react";
import { Area, AreaChart, Line, LineChart, ResponsiveContainer, YAxis } from "recharts";

import { cn } from "@/lib/utils";
import type { ChartColor } from "@/components/analytics/types/analytics";
import { resolveColorVar, TOKEN_HEX } from "@/components/analytics/lib/chart-colors";
import { gradientId } from "@/components/analytics/lib/chart-utils";

export interface SparklineProps {
  /** Raw numeric values for the sparkline. */
  data: number[];
  /** Named color token (or raw CSS color). */
  color?: ChartColor | string;
  /** Render as area (filled) instead of line. */
  variant?: "line" | "area";
  className?: string;
  /** Show a subtle gradient fill for the area variant. */
  showGradient?: boolean;
  /** Stroke width. */
  strokeWidth?: number;
}

function resolveCss(color: ChartColor | string): string {
  const NAMED: ChartColor[] = [
    "blue", "violet", "emerald", "amber", "rose", "cyan", "indigo", "slate",
  ];
  return (NAMED as string[]).includes(color)
    ? resolveColorVar(color as ChartColor)
    : color;
}

export function Sparkline({
  data,
  color = "blue",
  variant = "line",
  className,
  showGradient = true,
  strokeWidth = 2,
}: SparklineProps) {
  const chartData = React.useMemo(
    () => data.map((value, i) => ({ index: i, value })),
    [data],
  );

  const cssColor = resolveCss(color);
  const gid = React.useMemo(() => gradientId("spark", color + variant), [color, variant]);

  if (!data || data.length < 2) {
    return <div className={cn("h-8 w-full", className)} aria-hidden />;
  }

  if (variant === "area") {
    return (
      <div className={cn("h-8 w-full", className)} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={cssColor} stopOpacity={0.28} />
                <stop offset="100%" stopColor={cssColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <YAxis domain={["dataMin", "dataMax"]} hide />
            <Area
              type="monotone"
              dataKey="value"
              stroke={cssColor}
              strokeWidth={strokeWidth}
              fill={showGradient ? `url(#${gid})` : TOKEN_HEX.slate}
              fillOpacity={showGradient ? 1 : 0.12}
              isAnimationActive={false}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className={cn("h-8 w-full", className)} aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
          <YAxis domain={["dataMin", "dataMax"]} hide />
          <Line
            type="monotone"
            dataKey="value"
            stroke={cssColor}
            strokeWidth={strokeWidth}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
