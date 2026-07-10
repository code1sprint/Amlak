"use client";

/**
 * ChartLoadingState
 * -----------------
 * Skeleton placeholder that keeps chart layout stable (prevents CLS) while
 * data is loading. Mirrors the visual structure of a rendered chart.
 */
import * as React from "react";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export interface ChartLoadingStateProps {
  className?: string;
  /** Height of the chart area being replaced. */
  height?: string;
  /** Show the legend skeleton row. */
  showLegend?: boolean;
}

export function ChartLoadingState({
  className,
  height = "h-[280px]",
  showLegend = true,
}: ChartLoadingStateProps) {
  return (
    <div className={cn("flex w-full flex-col gap-4", height, className)} role="status" aria-busy="true">
      <div className="flex flex-1 items-end gap-2">
        {/* Y-axis skeleton */}
        <div className="flex h-full flex-col justify-between pb-1">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-2.5 w-7" />
          ))}
        </div>
        {/* Plot skeleton */}
        <div className="flex h-full flex-1 items-end gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton
              key={i}
              className="flex-1 rounded-md"
              style={{ height: `${35 + ((i * 37) % 55)}%` }}
            />
          ))}
        </div>
      </div>
      {/* X-axis skeleton */}
      <div className="flex gap-2 pl-9">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-2.5 flex-1" />
        ))}
      </div>
      {showLegend ? (
        <div className="flex justify-center gap-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-3 w-16 rounded-full" />
          ))}
        </div>
      ) : null}
      <span className="sr-only">در حال بارگذاری نمودار…</span>
    </div>
  );
}
