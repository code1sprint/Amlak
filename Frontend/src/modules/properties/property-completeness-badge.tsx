"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2Icon, AlertCircleIcon, ChevronLeftIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { toPersianDigits } from "@/lib/jalali";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  calculatePropertyCompleteness,
  type CompletenessResult,
} from "./property-completeness";
import type { Property } from "@/types";
import type { PropertyFormValues } from "./property-schema";

const MILESTONES: Array<{
  key: keyof CompletenessResult["breakdown"];
  label: string;
  max: number;
  position: number;
  step: number;
}> = [
  { key: "base", label: "پایه", max: 40, position: 40, step: 1 },
  { key: "gallery", label: "عکس", max: 20, position: 60, step: 4 },
  { key: "location", label: "آدرس/نقشه", max: 15, position: 75, step: 2 },
  { key: "specs", label: "مشخصات", max: 15, position: 90, step: 3 },
  { key: "legal", label: "سند/امکانات", max: 10, position: 100, step: 3 },
];

export interface PropertyCompletenessBadgeProps {
  property: Partial<Property> | Partial<PropertyFormValues>;
  className?: string;
  showIcon?: boolean;
}

/**
 * Compact pill for grid cards, table cells, or headers.
 */
export function PropertyCompletenessBadge({
  property,
  className,
  showIcon = true,
}: PropertyCompletenessBadgeProps) {
  const result = React.useMemo(
    () => calculatePropertyCompleteness(property),
    [property],
  );

  return (
    <div
      title={`درصد تکمیل فایل: ${toPersianDigits(result.score)}٪ (${result.tierLabel})`}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium backdrop-blur-xs transition-colors",
        result.badgeClass,
        className,
      )}
    >
      {showIcon ? (
        result.score >= 80 ? (
          <CheckCircle2Icon className="size-3 shrink-0" />
        ) : (
          <AlertCircleIcon className="size-3 shrink-0" />
        )
      ) : null}
      <span>{toPersianDigits(result.score)}٪ تکمیل</span>
    </div>
  );
}

export interface PropertyCompletenessWidgetProps {
  property: Partial<Property>;
  onEditStep?: (step: number) => void;
  editHref?: string;
  className?: string;
}

/**
 * Rich card displayed on property details page or modal showing completion status,
 * progress breakdown, and actionable suggestions to reach 100%.
 */
export function PropertyCompletenessWidget({
  property,
  onEditStep,
  editHref,
  className,
}: PropertyCompletenessWidgetProps) {
  const result = React.useMemo(
    () => calculatePropertyCompleteness(property),
    [property],
  );

  return (
    <div
      className={cn(
        "rounded-xl border border-border/70 bg-card p-4 shadow-2xs space-y-3.5",
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <p className="text-xs font-medium text-muted-foreground">
            کیفیت و تکمیل اطلاعات فایل
          </p>
          <div className="flex items-center gap-2">
            <span className="font-heading text-lg font-bold text-foreground">
              {toPersianDigits(result.score)}٪
            </span>
            <span
              className={cn(
                "rounded-md border px-2 py-0.5 text-xs font-semibold",
                result.badgeClass,
              )}
            >
              {result.tierLabel}
            </span>
          </div>
        </div>

        {result.score === 100 ? (
          <div className="flex size-9 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2Icon className="size-5" />
          </div>
        ) : null}
      </div>

      {/* Progress Bar with Interactive Milestone Points */}
      <TooltipProvider delay={50}>
        <div className="relative py-2">
          {/* Track */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/60">
            <div
              className={cn("h-full transition-all duration-500 rounded-full", result.bgClass)}
              style={{ width: `${result.score}%` }}
            />
          </div>

          {/* Interactive milestone points on the progress bar */}
          <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2">
            {MILESTONES.map((m) => {
              const achieved = result.breakdown[m.key];
              const isFull = achieved === m.max;
              const isPartial = achieved > 0 && achieved < m.max;

              // In RTL, 0% is right and 100% is left.
              const pointStyle: React.CSSProperties =
                m.position >= 100
                  ? { right: "100%", transform: "translate(100%, -50%)" }
                  : { right: `${m.position}%`, transform: "translate(50%, -50%)" };

              return (
                <div
                  key={m.key}
                  className="absolute top-1/2"
                  style={pointStyle}
                >
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          className={cn(
                            "pointer-events-auto size-2.5 rounded-full border-2 border-background shadow-xs transition-transform hover:scale-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                            isFull
                              ? "bg-primary"
                              : isPartial
                                ? "bg-primary/50"
                                : "bg-muted-foreground/30 dark:bg-muted-foreground/40",
                          )}
                          aria-label={`${m.label}: ${toPersianDigits(achieved)}/${toPersianDigits(m.max)}`}
                          onClick={() => {
                            if (onEditStep) {
                              onEditStep(m.step);
                            }
                          }}
                        />
                      }
                    />
                    <TooltipContent side="top" className="text-xs font-medium px-2.5 py-1">
                      <span>
                        {m.label}: {toPersianDigits(achieved)}/{toPersianDigits(m.max)}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                </div>
              );
            })}
          </div>
        </div>
      </TooltipProvider>

      {/* Actionable Missing Items */}
      {result.missingItems.length > 0 ? (
        <div className="border-t border-border/50 pt-3 space-y-2">
          <p className="text-xs font-medium text-foreground">
            پیشنهادات برای تکمیل ۱۰۰٪ فایل:
          </p>
          <div className="flex flex-col gap-1.5">
            {result.missingItems.map((item) => {
              const content = (
                <div
                  key={item.id}
                  className="group flex items-center justify-between rounded-lg border border-border/50 bg-muted/30 px-2.5 py-1.5 text-xs transition-colors hover:border-primary/40 hover:bg-muted/70 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 text-foreground/90">
                    <span className="text-primary font-semibold">+</span>
                    {item.title}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-medium text-muted-foreground">
                      {toPersianDigits(item.points)}+ امتیاز
                    </span>
                    <ChevronLeftIcon className="size-3 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
                  </div>
                </div>
              );

              if (onEditStep && item.targetStep !== undefined) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onEditStep(item.targetStep!)}
                    className="text-right w-full"
                  >
                    {content}
                  </button>
                );
              }

              if (editHref) {
                return (
                  <Link
                    key={item.id}
                    href={
                      item.targetStep !== undefined
                        ? `${editHref}?step=${item.targetStep}`
                        : editHref
                    }
                  >
                    {content}
                  </Link>
                );
              }

              return content;
            })}
          </div>
        </div>
      ) : (
        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium pt-1">
          ✓ تمام اطلاعات و جزییات این فایل با بالاترین استاندارد تکمیل شده است.
        </p>
      )}
    </div>
  );
}
