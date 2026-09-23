"use client";

/**
 * Consultant daily workbench: Overdue | Today | Tomorrow columns,
 * plus a compact «بعدتر» strip so later-this-week items stay visible.
 */

import * as React from "react";
import { CalendarClockIcon } from "lucide-react";

import type { Activity } from "@/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  LATER_LABEL,
  WORKBENCH_COLUMN_META,
  type WorkbenchColumnKey,
  type WorkbenchColumns,
} from "./date-utils";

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
  return (
    <div className={cn("space-y-5", className)}>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {WORKBENCH_COLUMN_META.map((col) => {
          const items = columns[col.key];
          return (
            <section
              key={col.key}
              className={cn(
                "flex min-w-0 flex-col rounded-xl ring-1",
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
                  {items.length}
                </Badge>
              </header>
              <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2 max-lg:max-h-[min(50dvh,24rem)]">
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
