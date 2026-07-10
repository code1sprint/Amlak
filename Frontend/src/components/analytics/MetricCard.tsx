"use client";

/**
 * MetricCard (KPI)
 * ----------------
 * Redesigned KPI card with a clear visual hierarchy:
 *
 *   emphasis="primary"  → larger, featured (most important metric)
 *   emphasis="default"  → standard card
 *   emphasis="compact"  → lighter, dense (less important)
 *
 * Includes: icon, title, primary value, comparison, % change, trend badge,
 * mini sparkline, hover animation, and dedicated skeleton / empty states.
 */
import * as React from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { TrendingDownIcon, TrendingUpIcon, MinusIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import type { ChartColor, MetricEmphasis, TrendDirection } from "@/components/analytics/types/analytics";
import { Sparkline } from "@/components/analytics/Sparkline";
import { formatNumber } from "@/components/analytics/lib/chart-format";

export type MetricColor = ChartColor | "default";

export interface MetricCardProps {
  title: string;
  value: React.ReactNode;
  icon: LucideIcon;
  trend?: TrendDirection;
  trendValue?: string;
  /** Comparison/subtitle text, e.g. "vs last month". */
  comparison?: string;
  color?: MetricColor;
  /** Optional sparkline data (array of numbers). */
  sparkline?: number[];
  sparklineColor?: ChartColor;
  /** Visual weight — establishes hierarchy among KPI cards. */
  emphasis?: MetricEmphasis;
  className?: string;
}

const ICON_BG: Record<MetricColor, string> = {
  default: "bg-primary/10 text-primary",
  blue: "bg-[color-mix(in_oklab,var(--chart-blue)_14%,transparent)] text-[var(--chart-blue)]",
  emerald:
    "bg-[color-mix(in_oklab,var(--chart-emerald)_14%,transparent)] text-[var(--chart-emerald)]",
  amber: "bg-[color-mix(in_oklab,var(--chart-amber)_16%,transparent)] text-[var(--chart-amber)]",
  rose: "bg-[color-mix(in_oklab,var(--chart-rose)_14%,transparent)] text-[var(--chart-rose)]",
  violet:
    "bg-[color-mix(in_oklab,var(--chart-violet)_14%,transparent)] text-[var(--chart-violet)]",
  slate: "bg-muted text-muted-foreground",
  cyan: "bg-[color-mix(in_oklab,var(--chart-cyan)_14%,transparent)] text-[var(--chart-cyan)]",
  indigo:
    "bg-[color-mix(in_oklab,var(--chart-indigo)_14%,transparent)] text-[var(--chart-indigo)]",
};

const TREND_ICON = {
  up: TrendingUpIcon,
  down: TrendingDownIcon,
  flat: MinusIcon,
};

const TREND_COLOR = {
  up: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  down: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  flat: "bg-muted text-muted-foreground",
};

export function MetricCard({
  title,
  value,
  icon: Icon,
  trend,
  trendValue,
  comparison,
  color = "default",
  sparkline,
  sparklineColor,
  emphasis = "default",
  className,
}: MetricCardProps) {
  const TrendIcon = trend ? TREND_ICON[trend] : null;
  const isPrimary = emphasis === "primary";
  const isCompact = emphasis === "compact";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-card transition-all duration-200",
        "hover:-translate-y-0.5 hover:shadow-md",
        isPrimary ? "border-border p-6 shadow-sm" : "border-border/60 p-5",
        isCompact && "p-4",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <p className="truncate text-xs font-medium text-muted-foreground">{title}</p>
          <p
            className={cn(
              "font-bold tracking-tight text-foreground tabular-nums",
              isPrimary ? "text-3xl" : isCompact ? "text-xl" : "text-2xl",
            )}
          >
            {value}
          </p>
        </div>
        <div
          className={cn(
            "flex shrink-0 items-center justify-center rounded-xl",
            isPrimary ? "size-11" : "size-10",
            ICON_BG[color],
          )}
        >
          <Icon className={isPrimary ? "size-5" : "size-[18px]"} />
        </div>
      </div>

      {/* Sparkline */}
      {sparkline && sparkline.length > 1 ? (
        <div className="mt-3">
          <Sparkline
            data={sparkline}
            color={sparklineColor ?? (color === "default" ? "slate" : (color as ChartColor))}
            variant="area"
            className="h-9"
          />
        </div>
      ) : null}

      {/* Trend + comparison */}
      <div className="mt-3 flex items-center gap-2">
        {trend && trendValue && TrendIcon ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold",
              TREND_COLOR[trend],
            )}
          >
            <TrendIcon className="size-3" />
            {trendValue}
          </span>
        ) : null}
        {comparison ? (
          <span className="truncate text-xs text-muted-foreground">{comparison}</span>
        ) : null}
      </div>
    </motion.div>
  );
}

/** Skeleton placeholder for a MetricCard (prevents CLS while loading). */
export function MetricCardSkeleton({ emphasis = "default" }: { emphasis?: MetricEmphasis }) {
  const isPrimary = emphasis === "primary";
  return (
    <div
      className={cn(
        "rounded-2xl border border-border/60 bg-card",
        isPrimary ? "p-6" : "p-5",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className={cn("w-24", isPrimary ? "h-8" : "h-7")} />
        </div>
        <Skeleton className="size-10 rounded-xl" />
      </div>
      <Skeleton className="mt-4 h-9 w-full" />
      <div className="mt-3 flex items-center gap-2">
        <Skeleton className="h-5 w-12 rounded-md" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

/** Empty placeholder when a KPI has no data. */
export function MetricCardEmpty({ title }: { title?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            {title ?? "داده‌ای موجود نیست"}
          </p>
          <p className="text-2xl font-bold tracking-tight text-muted-foreground">—</p>
        </div>
        <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <MinusIcon className="size-[18px]" />
        </div>
      </div>
    </div>
  );
}

export { formatNumber };
