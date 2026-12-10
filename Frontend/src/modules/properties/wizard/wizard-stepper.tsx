"use client";

import { CheckIcon } from "lucide-react";
import { toPersianDigits } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export interface WizardStepperProps {
  steps: readonly string[];
  current: number;
  /** When set, steps become clickable (used in edit mode). */
  onStepSelect?: (index: number) => void;
  className?: string;
}

export function WizardStepper({
  steps,
  current,
  onStepSelect,
  className,
}: WizardStepperProps) {
  const clickable = typeof onStepSelect === "function";
  const progressPercent =
    steps.length > 0 ? Math.round(((current + 1) / steps.length) * 100) : 0;

  return (
    <nav aria-label="مراحل فرم" className={cn("w-full", className)}>
      <ol className="flex flex-wrap items-center gap-2">
        {steps.map((label, index) => {
          const done = index < current;
          const active = index === current;
          const content = (
            <>
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors sm:size-8",
                  done && "bg-primary text-primary-foreground",
                  active &&
                    "bg-primary text-primary-foreground ring-2 ring-primary/50 ring-offset-2 ring-offset-background",
                  !done &&
                    !active &&
                    "border border-border bg-muted text-foreground",
                )}
              >
                {done ? <CheckIcon className="size-4" /> : toPersianDigits(index + 1)}
              </span>
              <span
                className={cn(
                  "hidden text-sm sm:inline",
                  active
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground",
                )}
              >
                {label}
              </span>
            </>
          );

          return (
            <li key={label} className="flex min-w-0 items-center gap-2">
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onStepSelect(index)}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex min-w-0 items-center gap-2 rounded-lg px-1 py-0.5 text-start transition-colors",
                    "hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    active && "cursor-default",
                  )}
                >
                  {content}
                </button>
              ) : (
                <div className="flex min-w-0 items-center gap-2">{content}</div>
              )}
              {index < steps.length - 1 ? (
                <span
                  className="mx-1 hidden h-px w-6 bg-border sm:block"
                  aria-hidden
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className="mt-3 space-y-2 sm:hidden">
        <div className="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
          <span className="truncate">
            مرحله {toPersianDigits(current + 1)} از{" "}
            {toPersianDigits(steps.length)}: {steps[current]}
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">
            {toPersianDigits(progressPercent)}٪
          </span>
        </div>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        {clickable ? (
          <p className="text-xs font-normal text-muted-foreground">
            برای پرش مستقیم، روی مراحل بالا بزنید
          </p>
        ) : null}
      </div>
    </nav>
  );
}
