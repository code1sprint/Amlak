"use client";

/**
 * ChartLegend
 * -----------
 * One reusable, interactive legend for every chart.
 *
 *  • Small rounded color indicators + muted label + optional value
 *  • Hover & click to toggle series visibility (controlled via `hiddenKeys`)
 *  • Responsive flex-wrap layout
 *  • Fully keyboard accessible (button elements, focus-visible ring)
 */
import * as React from "react";

import { cn } from "@/lib/utils";
import type { ChartColor } from "@/components/analytics/types/analytics";
import { resolveColorVar } from "@/components/analytics/lib/chart-colors";

export interface ChartLegendItem {
  name: string;
  color: ChartColor | string;
  value?: string | number;
  active?: boolean;
}

export interface ChartLegendProps {
  items: ChartLegendItem[];
  /** Keys of hidden series (controlled). */
  hiddenKeys?: string[];
  /** Toggle callback when a legend item is clicked. */
  onToggle?: (name: string) => void;
  className?: string;
  /** Alignment of the legend row. */
  align?: "start" | "center" | "end";
}

function resolveColor(color: ChartColor | string): string {
  // Named token → CSS var; otherwise assume it's already a CSS color.
  const KNOWN: ChartColor[] = [
    "blue", "violet", "emerald", "amber", "rose", "cyan", "indigo", "slate",
  ];
  return (KNOWN as string[]).includes(color)
    ? resolveColorVar(color as ChartColor)
    : color;
}

export function ChartLegend({
  items,
  hiddenKeys = [],
  onToggle,
  className,
  align = "center",
}: ChartLegendProps) {
  const hiddenSet = React.useMemo(() => new Set(hiddenKeys), [hiddenKeys]);
  const interactive = Boolean(onToggle);

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1.5",
        align === "start" && "justify-start",
        align === "center" && "justify-center",
        align === "end" && "justify-end",
        className,
      )}
      role={interactive ? "group" : undefined}
    >
      {items.map((item) => {
        const isHidden = hiddenSet.has(item.name);
        return (
          <button
            key={item.name}
            type="button"
            disabled={!interactive}
            aria-pressed={!isHidden}
            onClick={() => onToggle?.(item.name)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md text-xs font-medium transition-all",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
              isHidden ? "opacity-40" : "opacity-100",
              interactive ? "cursor-pointer hover:opacity-70" : "cursor-default",
            )}
          >
            <span
              className="size-2.5 shrink-0 rounded-[3px]"
              style={{ backgroundColor: resolveColor(item.color) }}
            />
            <span className="text-muted-foreground">{item.name}</span>
            {item.value != null ? (
              <span className="font-semibold tabular-nums text-foreground">
                {item.value}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
