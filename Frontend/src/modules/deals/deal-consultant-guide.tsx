"use client";

/**
 * Collapsible pipeline guide for consultants on /deals.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenIcon,
  ChevronDownIcon,
  CircleHelpIcon,
} from "lucide-react";

import {
  DEAL_STATUS_COLORS,
  DEAL_STATUS_LABELS,
  DEAL_STATUS_PIPELINE,
} from "@/constants";
import { DealStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "amlak.deals.guideOpen";

const STATUS_HELP: Record<DealStatus, string> = {
  [DealStatus.DRAFT]:
    "پرونده ناقص؛ ملک یا طرفین هنوز کامل نیست. از اینجا شروع کنید.",
  [DealStatus.ACTIVE_NEGOTIATION]:
    "مذاکره جدی روی یک ملک با طرف تقاضا (خریدار / مستأجر).",
  [DealStatus.AGREED]:
    "مبلغ و شرایط اصلی توافق شده؛ هنوز قرارداد رسمی نیست.",
  [DealStatus.CONTRACT_PENDING]:
    "در حال تنظیم یا امضای قرارداد — سند هنوز کامل نشده.",
  [DealStatus.UNDER_CONTRACT]:
    "قرارداد امضا/پیوست شده و معامله در حال اجراست.",
  [DealStatus.CLOSED]: "معامله با موفقیت بسته شده؛ وضعیت پایانی.",
  [DealStatus.CANCELLED]: "لغو قبل از موفقیت؛ ثبت دلیل الزامی است.",
};

const STEPS = [
  "معامله جدید بسازید (یا از لید / ملک وارد شوید).",
  "ملک و طرف تقاضا را پر کنید تا به «مذاکره فعال» بروید.",
  "طرف عرضه (مالک) و مبلغ توافقی را تکمیل کنید → «توافق‌شده».",
  "قرارداد را تنظیم کنید → «در حال قرارداد»؛ بعد از امضا/پیوست → «قرارداد در جریان».",
  "پس از تحویل و تسویه → «نهایی‌شده». اگر مذاکره شکست خورد → «لغوشده» با دلیل.",
];

const TIPS = [
  "از توافق به بعد، ملک معمولاً رزرو می‌شود؛ با نهایی شدن فروش/اجاره وضعیت فایل عوض می‌شود.",
  "در کانبان کارت را بکشید یا از «انتقال به…» استفاده کنید؛ سیستم پیش‌نیازها را چک می‌کند.",
  "«در حال قرارداد» هنوز در مرحله تنظیم است؛ «قرارداد در جریان» یعنی سند امضا شده.",
];

export function DealConsultantGuide() {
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
      aria-labelledby="deal-guide-title"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <BookOpenIcon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2
              id="deal-guide-title"
              className="text-sm font-medium leading-none"
            >
              راهنمای مشاور — قیف معاملات
            </h2>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              معنی وضعیت‌ها، مسیر کار و نکات انتقال
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="deal-guide-panel"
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
            id="deal-guide-panel"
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
                  {DEAL_STATUS_PIPELINE.map((status, i) => (
                    <React.Fragment key={status}>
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
                          DEAL_STATUS_COLORS[status],
                        )}
                      >
                        {DEAL_STATUS_LABELS[status]}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  معنی وضعیت‌ها
                </p>
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {[...DEAL_STATUS_PIPELINE, DealStatus.CANCELLED].map(
                    (status) => (
                      <li
                        key={status}
                        className="rounded-lg bg-muted/40 px-3 py-2.5"
                      >
                        <span
                          className={cn(
                            "inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                            DEAL_STATUS_COLORS[status],
                          )}
                        >
                          {DEAL_STATUS_LABELS[status]}
                        </span>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {STATUS_HELP[status]}
                        </p>
                      </li>
                    ),
                  )}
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
