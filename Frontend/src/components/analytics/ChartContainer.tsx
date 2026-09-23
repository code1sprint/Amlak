"use client";

/**
 * ChartContainer (analytics-level)
 * --------------------------------
 * Theming wrapper + explicit pixel height so Nivo Responsive* charts
 * always get a non-zero box. Every chart in `charts/` uses this.
 */
import * as React from "react";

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
  children: React.ReactNode;
}

/** Extract `340` from `h-[340px]` (falls back to 280). */
export function heightClassToPx(height: string): number {
  const match = /h-\[(\d+)px\]/.exec(height);
  return match ? Number(match[1]) : 280;
}

export function ChartContainer({
  config,
  height = "h-[280px]",
  className,
  children,
}: ChartContainerProps) {
  const heightPx = heightClassToPx(height);

  return (
    <UIChartContainer
      config={config}
      className={cn("w-full overflow-visible", height, className)}
      style={{ width: "100%", height: heightPx }}
    >
      <div className="min-w-0 h-full w-full flex-1" style={{ height: heightPx }}>
        {children}
      </div>
    </UIChartContainer>
  );
}
