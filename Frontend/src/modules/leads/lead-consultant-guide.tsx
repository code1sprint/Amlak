"use client";

/**
 * Collapsible funnel guide for consultants on /leads.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenIcon,
  ChevronDownIcon,
  CircleHelpIcon,
} from "lucide-react";

import {
  FOLLOW_UP_STATUS_COLORS,
  LEAD_STAGE_LABELS,
} from "@/constants";
import { FollowUpStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "amlak.leads.guideOpen";

/** Active funnel order (terminals listed separately in tips). */
const PIPELINE: FollowUpStatus[] = [
  FollowUpStatus.NEW,
  FollowUpStatus.CONTACTED,
  FollowUpStatus.INTERESTED,
  FollowUpStatus.NEGOTIATION,
  FollowUpStatus.CLOSED,
];

const STAGE_HELP: Record<FollowUpStatus, string> = {
  [FollowUpStatus.NEW]:
    "قصد تازه ثبت شده؛ هنوز تماسی برقرار نشده یا نتیجه تماس مشخص نیست.",
  [FollowUpStatus.CONTACTED]:
    "با مشتری تماس گرفته‌اید؛ در حال سنجش نیاز و زمان‌بندی.",
  [FollowUpStatus.INTERESTED]:
    "علاقه تأیید شده؛ بودجه/محله/نوع ملک را دقیق‌تر کنید و فایل پیشنهاد دهید.",
  [FollowUpStatus.NEGOTIATION]:
    "مذاکره جدی — معمولاً روی ملک مشخص. زمان مناسب ساخت «معامله».",
  [FollowUpStatus.CLOSED]:
    "این قصد به نتیجه رسیده (معمولاً بعد از نهایی شدن معامله).",
  [FollowUpStatus.LOST]:
    "پیگیری ناموفق یا انصراف؛ قیف این قصد تمام شده است.",
};

const STEPS = [
  "برای قصد خرید یا اجاره، لید بسازید و به مشتری وصل کنید.",
  "بعد از اولین تماس → «تماس گرفته شد»؛ با تأیید علاقه → «علاقه‌مند».",
  "وقتی مذاکره روی فایل جدی شد → «در حال مذاکره» و از همان‌جا «ایجاد معامله».",
  "پیشبرد قرارداد و مبلغ در صفحه معاملات است؛ با نهایی شدن معامله، لید «بسته شد» می‌شود.",
  "اگر مشتری منصرف شد یا پاسخ نداد → «از دست رفت».",
];

const TIPS = [
  "لید = پیگیری قصد و علاقه؛ معامله = پرونده رسمی روی ملک (قرارداد، مبلغ، کمیسیون).",
  "لازم نیست اول لید را ببندید تا معامله بسازید — معامله وسط قیف شروع می‌شود.",
  "یک مشتری می‌تواند چند لید هم‌زمان داشته باشد (مثلاً خرید + اجاره).",
];

export function LeadConsultantGuide() {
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
      aria-labelledby="lead-guide-title"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <BookOpenIcon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2
              id="lead-guide-title"
              className="text-sm font-medium leading-none"
            >
              راهنمای مشاور — قیف لید
            </h2>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              معنی مراحل، زمان ساخت معامله، تفاوت با پرونده معامله
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="lead-guide-panel"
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
            id="lead-guide-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="space-y-5 border-t border-border/60 px-4 py-4">
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  مسیر عادی
                </p>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {PIPELINE.map((stage, i) => (
                    <React.Fragment key={stage}>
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
                          FOLLOW_UP_STATUS_COLORS[stage],
                        )}
                      >
                        {LEAD_STAGE_LABELS[stage]}
                      </span>
                    </React.Fragment>
                  ))}
                  <span className="text-muted-foreground/60" aria-hidden>
                    /
                  </span>
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 font-medium",
                      FOLLOW_UP_STATUS_COLORS[FollowUpStatus.LOST],
                    )}
                  >
                    {LEAD_STAGE_LABELS[FollowUpStatus.LOST]}
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  معنی مراحل
                </p>
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {Object.values(FollowUpStatus).map((stage) => (
                    <li
                      key={stage}
                      className="rounded-lg bg-muted/40 px-3 py-2.5"
                    >
                      <span
                        className={cn(
                          "inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                          FOLLOW_UP_STATUS_COLORS[stage],
                        )}
                      >
                        {LEAD_STAGE_LABELS[stage]}
                      </span>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {STAGE_HELP[stage]}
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
