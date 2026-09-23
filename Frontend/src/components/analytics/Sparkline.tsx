"use client";

/**
 * Sparkline
 * ---------
 * Tiny inline trend used inside KPI cards. Plain SVG — no chart engine.
 */
import * as React from "react";

import { cn } from "@/lib/utils";
import type { ChartColor } from "@/components/analytics/types/analytics";
import { resolveColorVar } from "@/components/analytics/lib/chart-colors";

export interface SparklineProps {
  data: number[];
  color?: ChartColor | string;
  variant?: "line" | "area";
  className?: string;
  showGradient?: boolean;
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

function buildPath(values: number[], w: number, h: number, pad = 2) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const step = values.length > 1 ? (w - pad * 2) / (values.length - 1) : 0;
  const pts = values.map((v, i) => [
    pad + i * step,
    h - pad - ((v - min) / range) * (h - pad * 2),
  ]);
  const line = pts.reduce((acc, [x, y], i) => (i === 0 ? `M ${x},${y}` : `${acc} L ${x},${y}`), "");
  const area = `${line} L ${pts[pts.length - 1][0]},${h - pad} L ${pts[0][0]},${h - pad} Z`;
  return { line, area };
}

export function Sparkline({
  data,
  color = "blue",
  variant = "line",
  className,
  showGradient = true,
  strokeWidth = 2,
}: SparklineProps) {
  const cssColor = resolveCss(color);
  const gid = React.useId().replace(/:/g, "");

  if (!data || data.length < 2) {
    return <div className={cn("h-8 w-full", className)} aria-hidden />;
  }

  const { line, area } = buildPath(data, 120, 32);

  return (
    <div className={cn("h-8 w-full", className)} aria-hidden>
      <svg viewBox="0 0 120 32" preserveAspectRatio="none" className="h-full w-full">
        {variant === "area" && showGradient ? (
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cssColor} stopOpacity={0.28} />
              <stop offset="100%" stopColor={cssColor} stopOpacity={0} />
            </linearGradient>
          </defs>
        ) : null}
        {variant === "area" ? (
          <path d={area} fill={showGradient ? `url(#${gid})` : cssColor} fillOpacity={showGradient ? 1 : 0.12} />
        ) : null}
        <path d={line} fill="none" stroke={cssColor} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
}
