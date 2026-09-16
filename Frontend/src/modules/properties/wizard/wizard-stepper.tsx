"use client";

import { CheckIcon } from "lucide-react";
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
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  done && "bg-primary text-primary-foreground",
                  active &&
                    "bg-primary text-primary-foreground ring-2 ring-primary/50 ring-offset-2 ring-offset-background",
                  !done &&
                    !active &&
                    "border border-border bg-muted text-foreground",
                )}
              >
                {done ? <CheckIcon className="size-4" /> : index + 1}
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
      <p className="mt-3 text-sm font-medium text-foreground sm:hidden">
        مرحله {current + 1}: {steps[current]}
        {clickable ? (
          <span className="mt-1 block text-xs font-normal text-muted-foreground">
            برای پرش مستقیم، روی مراحل بالا بزنید
          </span>
        ) : null}
      </p>
    </nav>
  );
}
