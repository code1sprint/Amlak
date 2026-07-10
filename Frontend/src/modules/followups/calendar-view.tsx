"use client";

/**
 * AMLAK CRM — Calendar View
 * -------------------------
 * A custom monthly calendar grid (built from scratch — 7 weekday columns,
 * 6 week rows). Each day cell shows activity dots/badges, a count chip, today
 * highlighting, and dimmed past days. Clicking a day opens the parent-provided
 * day detail panel. Month navigation animates with framer-motion.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import type { Activity } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { activityColor } from "./activity-visuals";
import {
  buildCalendarCells,
  formatMonthTitle,
  isSameDay,
  jalaliMonthIndex,
  jalaliYear,
  shiftMonth,
  toPersianDigits,
  WEEKDAY_LABELS,
} from "./date-utils";

export interface CalendarViewProps {
  activities: Activity[];
  /** Controlled selected day. */
  selectedDate?: Date | null;
  /** Fired when a day cell is clicked. */
  onSelectDay?: (date: Date) => void;
  className?: string;
}

const MAX_DOTS = 4;

export function CalendarView({
  activities,
  selectedDate,
  onSelectDay,
  className,
}: CalendarViewProps) {
  const [cursor, setCursor] = React.useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const now = React.useRef(new Date());
  const [direction, setDirection] = React.useState<1 | -1>(1);

  const goPrev = () => {
    setDirection(-1);
    setCursor((c) => shiftMonth(c, -1));
  };
  const goNext = () => {
    setDirection(1);
    setCursor((c) => shiftMonth(c, 1));
  };
  const goToday = () => {
    const t = new Date();
    setDirection(t >= cursor ? 1 : -1);
    setCursor(t);
  };

  const weeks = React.useMemo(
    () => buildCalendarCells(cursor, activities, now.current),
    [cursor, activities],
  );

  return (
    <div className={cn("space-y-3", className)}>
      {/* Header / navigation */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button type="button" variant="outline" size="icon" className="size-8" onClick={goPrev} aria-label="ماه قبل">
            <ChevronLeftIcon className="size-4 rtl:hidden" />
            <ChevronRightIcon className="hidden size-4 rtl:block" />
          </Button>
          <Button type="button" variant="outline" size="icon" className="size-8" onClick={goNext} aria-label="ماه بعد">
            <ChevronRightIcon className="size-4 rtl:hidden" />
            <ChevronLeftIcon className="hidden size-4 rtl:block" />
          </Button>
        </div>
        <h3 className="font-heading text-base font-semibold text-foreground">
          {formatMonthTitle(cursor)}
        </h3>
        <Button type="button" variant="ghost" size="sm" onClick={goToday}>
          امروز
        </Button>
      </div>

      {/* Grid */}
      <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        {/* Weekday header */}
        <div className="grid grid-cols-7 border-b border-border/60 bg-muted/40">
          {WEEKDAY_LABELS.map((d) => (
            <div
              key={d}
              className="px-1 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
            >
              <span className="hidden sm:inline">{d}</span>
              <span className="sm:hidden">{d.slice(0, 1)}</span>
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${jalaliYear(cursor)}-${jalaliMonthIndex(cursor)}`}
            initial={{ opacity: 0, x: direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -24 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            {weeks.map((week, rowIdx) => (
              <div
                key={rowIdx}
                className="grid grid-cols-7 border-b border-border/40 last:border-b-0"
              >
                {week.map((cell) => {
                  const selected = selectedDate && isSameDay(cell.date, selectedDate);
                  const past = cell.date.getTime() < now.current.getTime() && !cell.isToday;
                  return (
                    <button
                      key={cell.date.toISOString()}
                      type="button"
                      onClick={() => onSelectDay?.(cell.date)}
                      className={cn(
                        "relative flex min-h-[68px] flex-col items-start gap-1 border-l border-border/40 p-1.5 text-left transition-colors first:border-l-0 sm:min-h-[88px] sm:p-2",
                        cell.inMonth ? "bg-card" : "bg-muted/20",
                        cell.isToday && "bg-primary/5",
                        selected && "ring-2 ring-inset ring-primary/60",
                        !cell.inMonth && "opacity-50",
                        past && "opacity-60",
                        "hover:bg-accent/40",
                      )}
                      aria-label={`${cell.date.toDateString()}, ${cell.activities.length} activities`}
                    >
                      <span
                        className={cn(
                          "flex size-6 items-center justify-center rounded-full text-xs font-medium",
                          cell.isToday
                            ? "bg-primary text-primary-foreground"
                            : "text-foreground",
                        )}
                      >
                        {toPersianDigits(cell.day)}
                      </span>

                      {cell.activities.length > 0 ? (
                        <div className="flex w-full flex-col gap-1">
                          <div className="flex flex-wrap gap-1">
                            {cell.activities.slice(0, MAX_DOTS).map((a) => (
                              <span
                                key={a.id}
                                className={cn("size-2 rounded-full", activityColor(a.type))}
                                title={a.title}
                              />
                            ))}
                          </div>
                          {cell.activities.length > MAX_DOTS ? (
                            <span className="text-[10px] font-medium text-muted-foreground">
                              +{cell.activities.length - MAX_DOTS} more
                            </span>
                          ) : null}
                          <span className="mt-auto inline-flex w-fit items-center rounded-full bg-foreground/5 px-1.5 py-0.5 text-[10px] font-semibold text-foreground/70">
                            {cell.activities.length}
                          </span>
                        </div>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
