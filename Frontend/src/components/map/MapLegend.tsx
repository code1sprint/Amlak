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
 */
export function MapLegend({ statuses, className }: MapLegendProps) {
  if (!statuses || statuses.length === 0) return null;

  return (
    <div
      className={cn(
        "absolute bottom-3 left-3 z-10",
        "rounded-xl border border-border bg-background/80 px-3 py-2.5 shadow-sm backdrop-blur-md",
        className,
      )}
      role="region"
      aria-label="راهنمای وضعیت‌ها"
    >
      <ul className="flex flex-col gap-1.5">
        {statuses.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span
              className="inline-block size-2 shrink-0 rounded-full"
              style={{ backgroundColor: s.color }}
              aria-hidden
            />
            <span className="text-xs font-medium text-foreground/80">
              {s.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default MapLegend;
