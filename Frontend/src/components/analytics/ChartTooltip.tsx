"use client";

/**
 * ChartTooltip
 * ------------
 * One reusable, premium tooltip for every chart. Rendered inside a Recharts
 * `<Tooltip content={<ChartTooltip .../>} />`.
 *
 * Features:
 *  • Series color dot + label + formatted value
 *  • Optional comparison row (previous period, delta, %)
 *  • Soft border + shadow, fade/zoom entrance
 *  • Persian-locale number formatting by default
 */
import * as React from "react";
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatNumber } from "@/components/analytics/lib/chart-format";

export interface ChartTooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

export interface ChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipEntry[];
  label?: string | number;
  /** Formatter for the value column. Defaults to {@link formatNumber}. */
  valueFormatter?: (value: number) => string;
  /** Formatter for the header label (e.g. translate month names). */
  labelFormatter?: (label: string | number) => string;
  /**
   * Resolve a comparison for a given entry. Returns previous value and an
   * optional signed delta. Used to render the "vs previous period" row.
   */
  comparisonFor?: (entry: ChartTooltipEntry) =>
    | { previous: number; delta: number }
    | undefined;
  /** Hide the header label entirely. */
  hideLabel?: boolean;
  className?: string;
}

export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter = formatNumber,
  labelFormatter,
  comparisonFor,
  hideLabel,
  className,
}: ChartTooltipProps) {
  if (!active || !payload?.length) return null;

  const formattedLabel =
    label != null && labelFormatter ? labelFormatter(String(label)) : label;
  const showLabel = !hideLabel && formattedLabel != null;

  return (
    <div
      className={cn(
        "min-w-[180px] overflow-hidden rounded-xl border border-border/70 bg-popover/95 text-xs shadow-lg",
        "animate-in fade-in-0 zoom-in-95 duration-150",
        className,
      )}
      dir="rtl"
    >
      {showLabel ? (
        <div className="border-b border-border/50 bg-muted/40 px-3 py-1.5">
          <p className="font-medium text-foreground">{formattedLabel}</p>
        </div>
      ) : null}
      <div className="space-y-1 px-3 py-2">
        {payload.map((entry, i) => {
          const value =
            typeof entry.value === "number" ? valueFormatter(entry.value) : entry.value;
          const cmp = comparisonFor?.(entry);
          const delta = cmp?.delta;
          const trend = typeof delta === "number" && delta !== 0 ? (delta > 0 ? "up" : "down") : null;
          const pct =
            cmp && typeof delta === "number" && cmp.previous !== 0
              ? (delta / Math.abs(cmp.previous)) * 100
              : null;

          return (
            <div key={`${entry.name ?? entry.dataKey ?? i}-${i}`} className="space-y-0.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {entry.color ? (
                    <span
                      className="size-2.5 shrink-0 rounded-full ring-2 ring-inset ring-black/0"
                      style={{ backgroundColor: entry.color }}
                    />
                  ) : null}
                  <span className="text-muted-foreground">{entry.name}</span>
                </div>
                <span className="font-semibold tabular-nums text-foreground">{value}</span>
              </div>

              {cmp ? (
                <div className="flex items-center justify-between gap-3 ps-4 text-[11px]">
                  <span className="text-muted-foreground">
                    دوره قبل:{" "}
                    <span className="font-medium tabular-nums text-foreground/80">
                      {valueFormatter(cmp.previous)}
                    </span>
                  </span>
                  {trend ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 font-medium tabular-nums",
                        trend === "up"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {trend === "up" ? (
                        <TrendingUpIcon className="size-3" />
                      ) : (
                        <TrendingDownIcon className="size-3" />
                      )}
                      {pct != null
                        ? `${pct > 0 ? "+" : ""}${pct.toLocaleString("fa-IR", { maximumFractionDigits: 1 })}٪`
                        : null}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
