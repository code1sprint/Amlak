import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { PackageOpenIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  /** Icon to display. Defaults to an open-package illustration. */
  icon?: LucideIcon;
  title: string;
  description?: string;
  /** Optional call-to-action (button, link, etc.). */
  action?: React.ReactNode;
  className?: string;
}

/**
 * Centered "nothing to show" placeholder used inside tables, lists, and
 * cards when there is no data to render.
 */
export function EmptyState({
  icon: Icon = PackageOpenIcon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-6" />
      </div>
      <div className="space-y-1">
        <p className="font-heading text-sm font-medium text-foreground">{title}</p>
        {description ? (
          <p className="mx-auto max-w-sm text-sm font-normal leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
