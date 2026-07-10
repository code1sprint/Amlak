"use client";

/**
 * ChartEmptyState
 * ---------------
 * Calm, friendly empty state for charts with no data.
 * Keeps layout consistent (matches chart height) instead of collapsing.
 */
import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { BarChart3Icon } from "lucide-react";

import { cn } from "@/lib/utils";

export interface ChartEmptyStateProps {
  /** Title shown under the icon. */
  title?: string;
  description?: string;
  icon?: LucideIcon;
  className?: string;
  /** Height to occupy (matches the chart it replaces). */
  height?: string;
}

export function ChartEmptyState({
  title = "داده‌ای برای نمایش وجود ندارد",
  description = "با تغییر فیلترها یا بازه زمانی، داده‌های بیشتری نمایش داده می‌شود.",
  icon: Icon = BarChart3Icon,
  className,
  height = "h-[280px]",
}: ChartEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center gap-3 text-center",
        height,
        className,
      )}
      role="status"
    >
      <div className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden />
      </div>
      <div className="max-w-[16rem] space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

/** Compact error state mirroring the empty state layout. */
export function ChartErrorState({
  title = "بارگذاری نمودار ناموفق بود",
  description = "لطفاً کمی بعد دوباره تلاش کنید.",
  className,
  height = "h-[280px]",
}: {
  title?: string;
  description?: string;
  className?: string;
  height?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center gap-3 text-center",
        height,
        className,
      )}
      role="alert"
    >
      <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <BarChart3Icon className="size-5" aria-hidden />
      </div>
      <div className="max-w-[16rem] space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
