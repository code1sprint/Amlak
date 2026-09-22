"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { format as formatGregorian } from "date-fns";
import { CalendarClockIcon } from "lucide-react";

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

/** Single glyph: digits roll up/out, colon stays static. */
function RollingChar({ char }: { char: string }) {
  if (char === ":") {
    return (
      <span className="inline-flex w-[0.35em] shrink-0 justify-center opacity-55" aria-hidden>
        :
      </span>
    );
  }

  return (
    <span className="relative inline-flex h-[1.1em] w-[0.62em] shrink-0 items-center justify-center overflow-hidden">
      <AnimatePresence initial={false}>
        <motion.span
          key={char}
          initial={{ y: "115%", opacity: 0.35 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-115%", opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function RollingTime({ value, className }: { value: string; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center font-heading tabular-nums tracking-tight", className)}
      dir="ltr"
    >
      {Array.from(value).map((char, index) => (
        <RollingChar key={index} char={char} />
      ))}
    </span>
  );
}

/**
 * Live Shamsi + Gregorian date/time for the CRM top bar.
 * Sits in `TopNav` so it never covers page content; header z-index keeps it
 * readable above dialog overlays.
 */
export function PanelDateTime({ className }: { className?: string }) {
  const mounted = useMounted();
  const now = useLiveNow();

  if (!mounted) {
    return (
      <div
        className={cn(
          "h-9 w-[11rem] shrink-0 animate-pulse rounded-xl bg-muted/50 sm:w-[15rem]",
          className,
        )}
        aria-hidden
      />
    );
  }

  const latinTime = formatGregorian(now, "HH:mm:ss");
  const time = toPersianDigits(latinTime);
  const jalaliLong = formatJalali(now, "EEEE d MMMM yyyy");
  const jalaliCompact = formatJalali(now, "d MMMM");
  const gregorian = formatGregorian(now, "yyyy/MM/dd");

  return (
    <div
      role="status"
      aria-live="off"
      aria-atomic="true"
      aria-label={`ساعت ${time}، شمسی ${jalaliLong}، میلادی ${gregorian}`}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-xl border border-border/60",
        "bg-muted/40 px-2 py-1 ring-1 ring-foreground/5 backdrop-blur-sm",
        "sm:gap-2.5 sm:px-2.5 sm:py-1.5",
        className,
      )}
    >
      <div
        className="relative flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary sm:size-8 sm:rounded-xl"
        aria-hidden
      >
        <CalendarClockIcon className="size-3.5 sm:size-4" strokeWidth={1.75} />
        <span className="absolute top-1 end-1 size-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_2px] shadow-background">
          <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/80" />
        </span>
      </div>

      <div className="min-w-0 leading-tight">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <time dateTime={now.toISOString()} className="text-sm font-semibold text-foreground sm:text-[15px]">
            <RollingTime value={time} />
          </time>
          <span className="hidden truncate text-[11px] font-medium text-foreground/80 md:inline">
            {jalaliLong}
          </span>
          <span className="truncate text-[10px] font-medium text-foreground/80 md:hidden">
            {jalaliCompact}
          </span>
        </div>

        <p className="mt-0.5 truncate text-[10px] text-muted-foreground sm:text-[11px]" dir="ltr">
          میلادی <span className="tabular-nums text-foreground/70">{gregorian}</span>
        </p>
      </div>
    </div>
  );
}
