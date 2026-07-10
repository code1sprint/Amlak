"use client";

/**
 * ChartFilters
 * ------------
 * Compact, reusable filter bar for analytics sections.
 * Renders an inline list of labeled filter slots; pass any control (Select,
 * DatePicker, Tabs…) as `children` pairs via the `filters` prop.
 */
import * as React from "react";
import { SlidersHorizontalIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export interface ChartFilterItem {
  id: string;
  label?: string;
  /** The control element (Select, DatePicker, etc.). */
  control: React.ReactNode;
}

export interface ChartFiltersProps {
  filters: ChartFilterItem[];
  className?: string;
  /** Optional trailing actions (e.g. export buttons). */
  actions?: React.ReactNode;
}

export function ChartFilters({ filters, className, actions }: ChartFiltersProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-card/60 px-3 py-2.5",
        className,
      )}
    >
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <SlidersHorizontalIcon className="size-3.5" />
        فیلترها
      </span>
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {filters.map((f) => (
          <div key={f.id} className="flex items-center gap-1.5">
            {f.label ? (
              <span className="text-xs text-muted-foreground">{f.label}</span>
            ) : null}
            {f.control}
          </div>
        ))}
      </div>
      {actions ? <div className="flex items-center gap-1">{actions}</div> : null}
    </div>
  );
}
