"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface MapLegendProps {
  statuses: { label: string; color: string }[];
  className?: string;
}

/**
 * A floating glass-effect legend listing property status colors.
 * Anchored to the bottom-left of the map.
 * On narrow screens it switches to a compact horizontal wrap to save vertical space.
 */
export function MapLegend({ statuses, className }: MapLegendProps) {
  if (!statuses || statuses.length === 0) return null;

  return (
    <div
      className={cn(
        "absolute bottom-3 left-3 z-10 max-w-[calc(100%-5.5rem)]",
        "rounded-xl border border-border bg-background/80 px-2.5 py-2 shadow-sm backdrop-blur-md sm:px-3 sm:py-2.5",
        className,
      )}
      role="region"
      aria-label="راهنمای وضعیت‌ها"
    >
      <ul className="flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:flex-col sm:items-stretch sm:gap-1.5">
        {statuses.map((s) => (
          <li key={s.label} className="flex items-center gap-1.5 sm:gap-2">
            <span
              className="inline-block size-2 shrink-0 rounded-full"
              style={{ backgroundColor: s.color }}
              aria-hidden
            />
            <span className="text-[11px] font-medium text-foreground/80 sm:text-xs">
              {s.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default MapLegend;
