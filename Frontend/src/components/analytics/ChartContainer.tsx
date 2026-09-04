"use client";

/**
 * ChartContainer (analytics-level)
 * --------------------------------
 * Composes the shadcn/ui `ChartContainer` with a Recharts `ResponsiveContainer`
 * so every chart gets identical: CSS-variable theming, LTR plot area, height,
 * and a stable responsive wrapper. This is the single wrapper used by every
 * chart component in `charts/`.
 */
import * as React from "react";
import { ResponsiveContainer } from "recharts";

import { cn } from "@/lib/utils";
import {
  ChartContainer as UIChartContainer,
  type ChartConfig,
} from "@/components/ui/chart";

export interface ChartContainerProps {
  config: ChartConfig;
  /** Tailwind height class, e.g. `h-[280px]`. Also drives the numeric SVG height. */
  height?: string;
  className?: string;
  /** Inner ResponsiveContainer width. Defaults to "100%". */
  width?: string | number;
  children: React.ReactElement;
}

/** Extract `340` from `h-[340px]` (falls back to 280). */
function heightClassToPx(height: string): number {
  const match = /h-\[(\d+)px\]/.exec(height);
  return match ? Number(match[1]) : 280;
}

export function ChartContainer({
  config,
  height = "h-[280px]",
  className,
  width = "100%",
  children,
}: ChartContainerProps) {
  // Recharts ResponsiveContainer often collapses to ~0 when height is only
  // "100%" inside a flex/percentage chain — horizontal bars then stack into
  // a single visible rectangle. Pass an explicit pixel height instead.
  const heightPx = heightClassToPx(height);

  return (
    <UIChartContainer
      config={config}
      className={cn("w-full", height, className)}
      style={{ width: "100%", height: heightPx }}
    >
      <ResponsiveContainer width={width} height={heightPx}>
        {children}
      </ResponsiveContainer>
    </UIChartContainer>
  );
}
