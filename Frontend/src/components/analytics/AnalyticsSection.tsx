"use client";

/**
 * AnalyticsSection
 * ----------------
 * Groups a labelled analytics region with an optional section header and
 * description. Provides vertical rhythm and a scannable information hierarchy
 * across the dashboard / reports pages.
 */
import * as React from "react";

import { cn } from "@/lib/utils";

export interface AnalyticsSectionProps {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

export function AnalyticsSection({
  title,
  description,
  actions,
  className,
  contentClassName,
  children,
}: AnalyticsSectionProps) {
  return (
    <section className={cn("space-y-3", className)}>
      {(title || actions) && (
        <div className="flex items-end justify-between gap-3">
          <div className="space-y-0.5">
            {title ? (
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            ) : null}
            {description ? (
              <p className="text-xs text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      )}
      <div className={cn(contentClassName)}>{children}</div>
    </section>
  );
}
