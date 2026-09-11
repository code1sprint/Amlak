"use client";

import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface WizardStepperProps {
  steps: readonly string[];
  current: number;
  className?: string;
}

export function WizardStepper({ steps, current, className }: WizardStepperProps) {
  return (
    <nav aria-label="مراحل فرم" className={cn("w-full", className)}>
      <ol className="flex flex-wrap items-center gap-2">
        {steps.map((label, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li key={label} className="flex min-w-0 items-center gap-2">
              <div
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  done && "bg-primary text-primary-foreground",
                  active && "bg-primary/15 text-primary ring-2 ring-primary/40",
                  !done && !active && "bg-muted text-muted-foreground",
                )}
              >
                {done ? <CheckIcon className="size-4" /> : index + 1}
              </div>
              <span
                className={cn(
                  "hidden text-sm sm:inline",
                  active ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
              {index < steps.length - 1 ? (
                <span className="mx-1 hidden h-px w-6 bg-border sm:block" aria-hidden />
              ) : null}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm font-medium text-foreground sm:hidden">
        مرحله {current + 1}: {steps[current]}
      </p>
    </nav>
  );
}
