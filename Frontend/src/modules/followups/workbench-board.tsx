"use client";

/**
 * Consultant daily workbench: Overdue | Today | Tomorrow columns,
 * plus a compact «بعدتر» strip so later-this-week items stay visible.
 */

import * as React from "react";
import { CalendarClockIcon } from "lucide-react";

import type { Activity } from "@/types";
import { Badge } from "@/components/ui/badge";
import { toPersianDigits } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import {
  LATER_LABEL,
  WORKBENCH_COLUMN_META,
  type WorkbenchColumnKey,
  type WorkbenchColumns,
} from "./date-utils";
import {
  defaultMobileWorkbenchBucket,
  visibleWorkbenchColumns,
  type MobileWorkbenchBucket,
} from "./workbench-mobile-state";

export interface FollowUpWorkbenchProps {
  columns: WorkbenchColumns;
  renderCard: (activity: Activity, index: number, compact?: boolean) => React.ReactNode;
  className?: string;
}

const COLUMN_SURFACE: Record<WorkbenchColumnKey, string> = {
  overdue: "bg-destructive/[0.04] ring-destructive/20",
  today: "bg-muted/30 ring-foreground/10",
  tomorrow: "bg-muted/20 ring-foreground/10",
};

const COLUMN_TITLE: Record<WorkbenchColumnKey, string> = {
  overdue: "text-destructive",
  today: "text-foreground",
  tomorrow: "text-foreground",
};

export function FollowUpWorkbench({
  columns,
  renderCard,
  className,
}: FollowUpWorkbenchProps) {
  const [selectedBucket, setSelectedBucket] =
    React.useState<MobileWorkbenchBucket | null>(null);
  const activeBucket =
    selectedBucket ?? defaultMobileWorkbenchBucket(columns);
  const visibleMobileKeys = React.useMemo(
    () => new Set(visibleWorkbenchColumns(columns, activeBucket)),
    [columns, activeBucket],
  );
  const totalCount =
    columns.overdue.length + columns.today.length + columns.tomorrow.length;

  const bucketOptions: Array<{
    key: MobileWorkbenchBucket;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "همه", count: totalCount },
    { key: "overdue", label: "سررسید گذشته", count: columns.overdue.length },
    { key: "today", label: "امروز", count: columns.today.length },
    { key: "tomorrow", label: "فردا", count: columns.tomorrow.length },
  ];

  return (
    <div className={cn("space-y-4 lg:space-y-5", className)}>
      {/* Mobile-only bucket switcher (avoids nested scroll boxes on < lg) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden">
        {bucketOptions.map((opt) => {
          const isActive = activeBucket === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSelectedBucket(opt.key)}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                isActive
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/70 bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <span>{opt.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                  isActive
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted text-foreground",
                )}
              >
                {toPersianDigits(opt.count)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {WORKBENCH_COLUMN_META.map((col) => {
          const items = columns[col.key];
          const showOnMobile = visibleMobileKeys.has(col.key);
          return (
            <section
              key={col.key}
              className={cn(
                "min-w-0 flex-col rounded-xl ring-1",
                showOnMobile ? "flex" : "hidden lg:flex",
                "lg:h-[min(52dvh,28rem)]",
                COLUMN_SURFACE[col.key],
              )}
            >
              <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/50 px-3 py-2.5">
                <h2
                  className={cn(
                    "font-heading text-sm font-semibold",
                    COLUMN_TITLE[col.key],
                  )}
                >
                  {col.label}
                </h2>
                <Badge
                  variant={col.key === "overdue" ? "destructive" : "secondary"}
                >
                  {toPersianDigits(items.length)}
                </Badge>
              </header>
              <div className="flex min-h-0 flex-1 flex-col gap-2 p-2 lg:overflow-y-auto">
                {items.length === 0 ? (
                  <p className="flex flex-1 items-center justify-center px-2 py-8 text-center text-xs text-muted-foreground">
                    موردی نیست
                  </p>
                ) : (
                  items.map((activity, index) =>
                    renderCard(activity, index, true),
                  )
                )}
              </div>
            </section>
          );
        })}
      </div>

      {columns.later.length > 0 ? (
        <section className="space-y-3 rounded-xl bg-muted/20 p-3 ring-1 ring-foreground/10">
          <div className="flex items-center gap-2">
            <CalendarClockIcon className="size-4 text-muted-foreground" aria-hidden />
            <h2 className="font-heading text-sm font-semibold text-muted-foreground">
              {LATER_LABEL}
            </h2>
            <Badge variant="secondary">{columns.later.length}</Badge>
            <span className="text-xs text-muted-foreground">
              این هفته و بعد از آن
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {columns.later.map((activity, index) =>
              renderCard(activity, index, true),
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
