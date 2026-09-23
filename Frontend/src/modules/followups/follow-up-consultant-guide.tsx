"use client";

/**
 * Collapsible workbench guide for consultants on /follow-ups.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenIcon,
  ChevronDownIcon,
  CircleHelpIcon,
} from "lucide-react";

import {
  ACTIVITY_STATUS_COLORS,
  ACTIVITY_STATUS_LABELS,
} from "@/constants";
import { ActivityStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LATER_LABEL, OVERDUE_LABEL } from "./date-utils";

const STORAGE_KEY = "amlak.followups.guideOpen";

const WORKBENCH_PATH = [
  { key: "overdue", label: OVERDUE_LABEL, className: "badge-destructive" },
  { key: "today", label: "امروز", className: "badge-info" },
  { key: "tomorrow", label: "فردا", className: "badge-cyan" },
] as const;

const COLUMN_HELP: ReadonlyArray<{ label: string; className: string; text: string }> =
  [
    {
      label: OVERDUE_LABEL,
      className: "badge-destructive",
      text: "زمان قرار گذشته و هنوز «در انتظار» است — اول این‌ها را جمع کنید.",
    },
    {
      label: "امروز",
      className: "badge-info",
      text: "قرارهای امروز؛ کار اصلی روزانه همین جاست.",
    },
    {
      label: "فردا",
      className: "badge-cyan",
      text: "برای فردا زمان‌بندی شده؛ از امروز برای آماده‌سازی ببینید.",
    },
    {
      label: LATER_LABEL,
      className: "badge-neutral",
      text: "این هفته و بعد از آن — نوار پایین تب «پیش‌رو» تا از دید نرود.",
    },
  ];

const STEPS = [
  "در تب «پیش‌رو» از ستون «سررسید گذشته» و «امروز» شروع کنید؛ «فردا» و نوار «بعدتر» ادامهٔ هفته است.",
  "با «فعالیت جدید» پیگیری بسازید — قالب عنوان («تماس اول»، «هماهنگی بازدید»، «پیگیری بعد از بازدید»، «تماس پیگیری بودجه») نوع را هم تنظیم می‌کند. از صفحهٔ لید «زمان‌بندی پیگیری» یا پروندهٔ مشتری «ثبت پیگیری» هم می‌توانید؛ مشتری و لید از قبل پر می‌شود.",
  "بعد از انجام کار، تیک سبز «تکمیل شد» را بزنید. اول «نتیجهٔ همین تماس / جلسه / بازدید» را انتخاب کنید؛ اگر لید وصل باشد، اثر روی قیف بعد از نتیجه ظاهر می‌شود — منوی جداگانهٔ مرحله در شروع نیست.",
  "در صورت نیاز «زمان‌بندی پیگیری بعدی» را بزنید. بعد از بازدید، تماس حدود ۴۸ ساعت بعد پیشنهاد می‌شود؛ می‌توانید زمان را عوض کنید یا تیک را بردارید.",
  "برای تماس، جلسه و بازدید پس از ذخیره می‌توانید پیامک تأیید فوری و یادآوری یک ساعت قبل بفرستید.",
];

const TIPS = [
  "از فرم ویرایش نمی‌توانید تکمیل کنید؛ آنجا فقط «در انتظار» یا «لغو شده» است. تکمیل فقط از تیک سبز و گفتگوی نتیجه است.",
  "بنر زرد «یادآوری پیگیری» اگر باشد یعنی سررسید گذشته یا قرار نزدیک ۱ ساعت دارید.",
  "نتیجه برای تماس، جلسه و بازدید الزامی است؛ برای یادآور و یادداشت اختیاری.",
];

export function FollowUpConsultantGuide() {
  const [open, setOpen] = React.useState(false);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      setOpen(raw === null ? true : raw === "1");
    } catch {
      setOpen(true);
    }
    setHydrated(true);
  }, []);

  function toggle() {
    setOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  return (
    <section
      className="rounded-xl bg-card ring-1 ring-foreground/10"
      aria-labelledby="follow-up-guide-title"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <BookOpenIcon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2
              id="follow-up-guide-title"
              className="text-sm font-medium leading-none"
            >
              راهنمای مشاور — میزکار پیگیری
            </h2>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              ستون‌های روزانه، ثبت نتیجه تماس، پیگیری بعدی و پیامک
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="follow-up-guide-panel"
          className="shrink-0 gap-1"
        >
          {open ? "بستن" : "مشاهده"}
          <ChevronDownIcon
            className={cn(
              "size-4 transition-transform",
              open && "rotate-180",
            )}
          />
        </Button>
      </div>

      <AnimatePresence initial={false}>
        {hydrated && open ? (
          <motion.div
            id="follow-up-guide-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="space-y-5 border-t border-border/60 px-4 py-4">
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  مسیر روزانه
                </p>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {WORKBENCH_PATH.map((col, i) => (
                    <React.Fragment key={col.key}>
                      {i > 0 ? (
                        <span
                          className="text-muted-foreground/60"
                          aria-hidden
                        >
                          ←
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 font-medium",
                          col.className,
                        )}
                      >
                        {col.label}
                      </span>
                    </React.Fragment>
                  ))}
                  <span className="text-muted-foreground/60" aria-hidden>
                    /
                  </span>
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 font-medium",
                      "badge-neutral",
                    )}
                  >
                    {LATER_LABEL}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 font-medium",
                      ACTIVITY_STATUS_COLORS[ActivityStatus.PENDING],
                    )}
                  >
                    {ACTIVITY_STATUS_LABELS[ActivityStatus.PENDING]}
                  </span>
                  <span className="text-muted-foreground/60" aria-hidden>
                    →
                  </span>
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 font-medium",
                      ACTIVITY_STATUS_COLORS[ActivityStatus.COMPLETED],
                    )}
                  >
                    {ACTIVITY_STATUS_LABELS[ActivityStatus.COMPLETED]}
                  </span>
                  <span className="text-muted-foreground/60" aria-hidden>
                    /
                  </span>
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 font-medium",
                      ACTIVITY_STATUS_COLORS[ActivityStatus.CANCELLED],
                    )}
                  >
                    {ACTIVITY_STATUS_LABELS[ActivityStatus.CANCELLED]}
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  معنی ستون‌ها
                </p>
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                  {COLUMN_HELP.map((col) => (
                    <li
                      key={col.label}
                      className="rounded-lg bg-muted/40 px-3 py-2.5"
                    >
                      <span
                        className={cn(
                          "inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                          col.className,
                        )}
                      >
                        {col.label}
                      </span>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {col.text}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <CircleHelpIcon className="size-3.5" aria-hidden />
                    گام‌به‌گام کار کنید
                  </p>
                  <ol className="space-y-1.5 text-xs leading-relaxed text-foreground/90">
                    {STEPS.map((step, i) => (
                      <li key={step} className="flex gap-2">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold tabular-nums">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    نکات مهم
                  </p>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                    {TIPS.map((tip) => (
                      <li key={tip} className="flex gap-2">
                        <span
                          className="mt-1.5 size-1 shrink-0 rounded-full bg-foreground/30"
                          aria-hidden
                        />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
