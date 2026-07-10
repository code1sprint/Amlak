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
  height?: string;
  className?: string;
  /** Inner ResponsiveContainer width. Defaults to "100%". */
  width?: string | number;
  children: React.ReactElement;
}

export function ChartContainer({
  config,
  height = "h-[280px]",
  className,
  width = "100%",
  children,
}: ChartContainerProps) {
  return (
    <UIChartContainer config={config} className={cn(height, "w-full", className)}>
      <ResponsiveContainer width={width} height="100%">
        {children}
      </ResponsiveContainer>
    </UIChartContainer>
  );
}
