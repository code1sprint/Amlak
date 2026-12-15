"use client";

import * as React from "react";
import { format as formatGregorian } from "date-fns";

import { formatJalali, toPersianDigits } from "@/lib/jalali";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

/** Live clock synced to the next whole second, then every 1s. */
function useLiveNow(): Date {
  const [now, setNow] = React.useState(() => new Date());

  React.useEffect(() => {
    let intervalId = 0;
    const delay = 1000 - (Date.now() % 1000);
    const timeoutId = window.setTimeout(() => {
      setNow(new Date());
      intervalId = window.setInterval(() => setNow(new Date()), 1_000);
    }, delay);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, []);

  return now;
}

/** Lightweight tabular clock display without per-second DOM node churn. */
function StaticTime({ value, className }: { value: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-heading text-[13px] font-medium tabular-nums tracking-wide text-foreground sm:text-sm",
        className,
      )}
      dir="ltr"
    >
      {value}
    </span>
  );
}

/**
 * Live Shamsi + Gregorian date/time for the CRM top bar.
 * Typographic, borderless — sits in `TopNav` without competing with actions.
 */
export function PanelDateTime({ className }: { className?: string }) {
  const mounted = useMounted();
  const now = useLiveNow();

  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const dateLabels = React.useMemo(
    () => ({
      weekday: formatJalali(now, "EEEE"),
      jalaliDay: formatJalali(now, "d MMMM"),
      jalaliYear: formatJalali(now, "yyyy"),
      jalaliLong: formatJalali(now, "EEEE d MMMM yyyy"),
      gregorian: formatGregorian(now, "yyyy/MM/dd"),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayKey],
  );

  if (!mounted) {
    return (
      <div
        className={cn("hidden h-8 shrink-0 items-center gap-2.5 sm:flex", className)}
        aria-hidden
      >
        <div className="h-3.5 w-14 animate-pulse rounded-full bg-muted/60" />
        <div className="hidden h-3 w-px bg-border/60 sm:block" />
        <div className="hidden h-3 w-24 animate-pulse rounded-full bg-muted/50 sm:block" />
      </div>
    );
  }

  const latinTime = formatGregorian(now, "HH:mm:ss");
  const time = toPersianDigits(latinTime);
  const { weekday, jalaliDay, jalaliYear, jalaliLong, gregorian } = dateLabels;

  return (
    <div
      role="status"
      aria-live="off"
      aria-atomic="true"
      aria-label={`ساعت ${time}، شمسی ${jalaliLong}، میلادی ${gregorian}`}
      className={cn(
        "hidden shrink-0 items-center gap-2 sm:flex sm:gap-2.5",
        className,
      )}
    >
      <time dateTime={now.toISOString()} className="leading-none">
        <StaticTime value={time} />
      </time>

      <span
        className="hidden h-3 w-px shrink-0 bg-border/70 sm:block"
        aria-hidden
      />

      <div className="hidden min-w-0 flex-col justify-center leading-none sm:flex">
        <span className="truncate text-[11px] text-muted-foreground">
          <span className="text-foreground/80">{weekday}</span>
          <span className="mx-1 text-border">·</span>
          <span>{jalaliDay}</span>
          <span className="ms-1 hidden text-muted-foreground/70 lg:inline">
            {jalaliYear}
          </span>
        </span>
        <span
          className="mt-0.5 hidden text-[10px] tabular-nums tracking-wide text-muted-foreground/55 md:inline"
          dir="ltr"
        >
          {gregorian}
        </span>
      </div>
    </div>
  );
}
