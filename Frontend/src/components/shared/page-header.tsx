import * as React from "react";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** A single breadcrumb entry. */
export interface Breadcrumb {
  /** Visible label for the crumb. */
  label: string;
  /** Optional destination; when omitted the crumb renders as plain text. */
  href?: string;
}

export interface PageHeaderProps {
  /** Main page title. */
  title: string;
  /** Optional supporting description shown beneath the title. */
  description?: string;
  /** Optional breadcrumb trail rendered above the title. */
  breadcrumbs?: Breadcrumb[];
  /** Optional action area (buttons, filters, etc.) aligned to the right. */
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Consistent page-level header used across every CRM screen.
 *
 * Renders an optional breadcrumb trail, a large title, a muted description,
 * and a flexible actions slot (right-aligned).
 */
export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-border/60 pb-4 md:flex-row md:items-center md:justify-between md:gap-8 md:pb-6",
        className,
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav aria-label="مسیر راهنما">
            <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <li key={`${crumb.label}-${index}`} className="flex items-center gap-1">
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="transition-colors hover:text-foreground"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className={isLast ? "font-medium text-foreground" : undefined}>
                        {crumb.label}
                      </span>
                    )}
                    {!isLast && (
                      <ChevronRightIcon className="size-3 opacity-50 rtl:rotate-180" />
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}

        <h1 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl md:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm font-normal leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex w-full min-w-0 shrink-0 flex-wrap items-center gap-2 md:w-auto">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
