"use client";

/**
 * AnalyticsCard
 * -------------
 * The single reusable shell for every chart / analytics block.
 *
 * Layout (top → bottom):
 *   Header  ── ChartHeader (icon, title, subtitle, actions)
 *   Divider ── soft border separating chrome from data
 *   Body    ── the chart (or its loading / empty / error state)
 *   Footer  ── ChartFooter (summary, insights, comparison)
 *
 * Charts never touch card edges — generous internal spacing is enforced via
 * `bodyPadding`. Lifecycle states (loading/empty/error) keep layout stable.
 */
import * as React from "react";

import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ChartHeader, type ChartHeaderProps } from "@/components/analytics/ChartHeader";
import type { ChartStatus } from "@/components/analytics/types/analytics";
import { ChartLoadingState } from "@/components/analytics/ChartLoadingState";
import { ChartEmptyState } from "@/components/analytics/ChartEmptyState";

export interface AnalyticsCardProps {
  title: string;
  subtitle?: string;
  icon?: ChartHeaderProps["icon"];
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  contentClassName?: string;
  /** Padding around the chart. Charts should breathe. */
  bodyPadding?: string;
  /** Lifecycle status of the chart area. */
  status?: ChartStatus;
  /** Message for the empty / error states. */
  emptyMessage?: string;
  errorMessage?: string;
  /** Height used by the loading/empty/error placeholder. */
  placeholderHeight?: string;
  /** Hide the header divider for a more minimal look. */
  flush?: boolean;
}

export function AnalyticsCard({
  title,
  subtitle,
  icon,
  actions,
  footer,
  children,
  className,
  contentClassName,
  bodyPadding = "px-5 pb-5 pt-4",
  status = "success",
  emptyMessage,
  errorMessage,
  placeholderHeight = "h-[280px]",
  flush = false,
}: AnalyticsCardProps) {
  return (
    <Card
      className={cn(
        // Match the flat, ring-only outline used by SectionCard / other cards
        // (ring-1 ring-foreground/10). No extra border or shadow → consistent
        // with the rest of the dashboard (e.g. "فعالیت‌های اخیر").
        "gap-0 overflow-hidden rounded-2xl py-0",
        className,
      )}
    >
      <div className={cn("flex flex-col gap-3 px-5 pt-5", actions ? "" : "")}>
        <ChartHeader title={title} subtitle={subtitle} icon={icon} actions={actions} />
      </div>
      {!flush ? <Separator className="mt-4 bg-border/50" /> : null}

      <CardContent className={cn(bodyPadding, contentClassName)}>
        {status === "loading" ? (
          <ChartLoadingState height={placeholderHeight} />
        ) : status === "empty" ? (
          <ChartEmptyState height={placeholderHeight} description={emptyMessage} />
        ) : status === "error" ? (
          <ChartEmptyState
            height={placeholderHeight}
            title="بارگذاری ناموفق بود"
            description={errorMessage}
          />
        ) : (
          children
        )}
      </CardContent>

      {footer ? (
        <>
          <Separator className="bg-border/50" />
          <div className="px-5 py-3">{footer}</div>
        </>
      ) : null}
    </Card>
  );
}
