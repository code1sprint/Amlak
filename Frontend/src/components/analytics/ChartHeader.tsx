"use client";

/**
 * ChartHeader / ChartFooter / ChartActions
 * ----------------------------------------
 * Presentational sub-components used inside {@link AnalyticsCard}.
 * Kept separate so chart cards compose a consistent, typed layout.
 */
import * as React from "react";

import { cn } from "@/lib/utils";
import { CardDescription, CardTitle } from "@/components/ui/card";

export interface ChartHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  actions?: React.ReactNode;
  className?: string;
}

export function ChartHeader({ title, subtitle, icon: Icon, actions, className }: ChartHeaderProps) {
  return (
    <div className={cn("flex items-start justify-between gap-3", className)}>
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon ? (
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Icon className="size-4" />
          </span>
        ) : null}
        <div className="min-w-0 space-y-0.5">
          <CardTitle className="truncate text-sm font-semibold text-foreground">
            {title}
          </CardTitle>
          {subtitle ? (
            <CardDescription className="truncate text-xs text-muted-foreground">
              {subtitle}
            </CardDescription>
          ) : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
    </div>
  );
}

export interface ChartFooterProps {
  children?: React.ReactNode;
  className?: string;
}

export function ChartFooter({ children, className }: ChartFooterProps) {
  if (!children) return null;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface ChartActionsProps {
  children?: React.ReactNode;
  className?: string;
}

export function ChartActions({ children, className }: ChartActionsProps) {
  return <div className={cn("flex items-center gap-1", className)}>{children}</div>;
}
