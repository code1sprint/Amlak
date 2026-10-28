"use client";

/**
 * Modal for «حضور حتمی مدیر ارشد»:
 * - Day tabs (امروز + آینده، بدون گذشته)
 * - Free / busy timeline per day
 * - Clickable suggested free starts ranked by proximity
 */

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import * as React from "react";
import { CalendarClockIcon, Loader2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { formatJalali, formatJalaliDateTime, JALALI_TIME_FORMAT } from "@/lib/jalali";
import type {
  SAAvailabilityResponse,
  SADaySchedule,
  SAFreeSlot,
  SATimeSegment,
} from "@/services/activity-service";

export interface SaConflictDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availability: SAAvailabilityResponse | null;
  loading?: boolean;
  onPickSlot: (slot: SAFreeSlot) => void;
  /** Resolve customer display name from id (optional). */
  resolveCustomerName?: (customerId: string) => string | undefined;
  /** Resolve consultant / creator display name from id (optional). */
  resolveConsultantName?: (consultantId: string) => string | undefined;
}

function formatHm(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return formatJalali(d, JALALI_TIME_FORMAT, false);
}

function dayTabLabel(dateKey: string, index: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  if (index === 0) {
    const today = new Date();
    if (
      today.getFullYear() === date.getFullYear() &&
      today.getMonth() === date.getMonth() &&
      today.getDate() === date.getDate()
    ) {
      return "امروز";
    }
  }
  return formatJalali(date, "d MMMM", false);
}

function BusyDetails({
  seg,
  resolveCustomerName,
  resolveConsultantName,
}: {
  seg: SATimeSegment;
  resolveCustomerName?: (id: string) => string | undefined;
  resolveConsultantName?: (id: string) => string | undefined;
}) {
  const customer =
    seg.customerId && resolveCustomerName
      ? resolveCustomerName(seg.customerId)
      : undefined;
  const consultant =
    seg.consultantId && resolveConsultantName
      ? resolveConsultantName(seg.consultantId)
      : undefined;
  return (
    <div className="mt-0.5 space-y-0.5 text-xs text-muted-foreground">
      {seg.title ? <p>{seg.title}</p> : null}
      {customer ? <p>مشتری: {customer}</p> : null}
      {consultant ? <p>ثبت‌کننده / مشاور: {consultant}</p> : null}
    </div>
  );
}

function DayTimeline({
  day,
  resolveCustomerName,
  resolveConsultantName,
  onPickFreeStart,
  durationMin,
}: {
  day: SADaySchedule;
  resolveCustomerName?: (id: string) => string | undefined;
  resolveConsultantName?: (id: string) => string | undefined;
  onPickFreeStart?: (startIso: string, endIso: string) => void;
  durationMin: number;
}) {
  if (!day.segments?.length) {
    return (
      <p className="py-3 text-center text-sm text-muted-foreground">
        برای این روز بازه‌ای ثبت نشده است.
      </p>
    );
  }

  return (
    <ul className="max-h-[36vh] space-y-1.5 overflow-y-auto">
      {day.segments.map((seg) => {
        const isBusy = seg.kind === "busy";
        const start = new Date(seg.start).getTime();
        const end = new Date(seg.end).getTime();
        const spanMin =
          Number.isFinite(start) && Number.isFinite(end)
            ? (end - start) / 60000
            : 0;
        const canPickFree =
          !isBusy &&
          Boolean(onPickFreeStart) &&
          spanMin >= durationMin &&
          durationMin > 0;

        return (
          <li key={`${seg.kind}-${seg.start}-${seg.end}`}>
            {canPickFree ? (
              <button
                type="button"
                className="flex w-full flex-col rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-right text-sm hover:bg-emerald-500/10"
                onClick={() => {
                  const pickEnd = new Date(
                    new Date(seg.start).getTime() + durationMin * 60_000,
                  ).toISOString();
                  onPickFreeStart?.(seg.start, pickEnd);
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">
                    {formatHm(seg.start)}
                    <span className="mx-1 text-muted-foreground">←</span>
                    {formatHm(seg.end)}
                  </span>
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    آزاد — انتخاب شروع
                  </span>
                </div>
              </button>
            ) : (
              <div
                className={cn(
                  "rounded-lg border px-3 py-2 text-sm",
                  isBusy
                    ? "border-destructive/30 bg-destructive/5"
                    : "border-muted bg-muted/30",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">
                    {formatHm(seg.start)}
                    <span className="mx-1 text-muted-foreground">←</span>
                    {formatHm(seg.end)}
                  </span>
                  <span
                    className={cn(
                      "text-xs font-medium",
                      isBusy
                        ? "text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {isBusy ? "رزرو شده" : "آزاد"}
                  </span>
                </div>
                {isBusy ? (
                  <BusyDetails
                    seg={seg}
                    resolveCustomerName={resolveCustomerName}
                    resolveConsultantName={resolveConsultantName}
                  />
                ) : null}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function SaConflictDialog({
  open,
  onOpenChange,
  availability,
  loading,
  onPickSlot,
  resolveCustomerName,
  resolveConsultantName,
}: SaConflictDialogProps) {
  const days = availability?.days ?? [];
  const slots = availability?.freeSlots ?? [];
  const durationMin = availability?.durationMin ?? 60;
  const hasConflict = Boolean(availability?.conflict);

  const defaultDay = days[0]?.date ?? "";
  const [activeDay, setActiveDay] = React.useState(defaultDay);

  React.useEffect(() => {
    if (!open) return;
    if (days.length === 0) {
      setActiveDay("");
      return;
    }
    // Prefer the proposed day's tab when present.
    const proposed = availability?.proposedStart
      ? new Date(availability.proposedStart)
      : null;
    if (proposed && !Number.isNaN(proposed.getTime())) {
      const key = `${proposed.getFullYear()}-${String(proposed.getMonth() + 1).padStart(2, "0")}-${String(proposed.getDate()).padStart(2, "0")}`;
      if (days.some((d) => d.date === key)) {
        setActiveDay(key);
        return;
      }
    }
    setActiveDay(days[0].date);
  }, [open, days, availability?.proposedStart]);

  const daySlots = React.useMemo(() => {
    if (!activeDay) return slots;
    return slots.filter((s) => {
      const d = new Date(s.start);
      if (Number.isNaN(d.getTime())) return false;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return key === activeDay;
    });
  }, [slots, activeDay]);

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="max-h-[min(76vh,calc(100dvh-7.5rem))] overflow-y-auto sm:max-w-lg">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="flex items-center gap-2">
            <CalendarClockIcon
              className={cn(
                "size-5",
                hasConflict ? "text-amber-600" : "text-primary",
              )}
            />
            {hasConflict ? "تداخل زمان مدیر ارشد" : "برنامه زمانی مدیر ارشد"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {availability?.message ||
              (hasConflict
                ? "زمان انتخاب‌شده با حضور حتمی مدیر ارشد تداخل دارد. بازه‌های مشغول را ببینید و یک زمان شروع آزاد انتخاب کنید."
                : "جلسات رزروشده و بازه‌های آزاد مدیر ارشد را ببینید. در صورت نیاز یک زمان آزاد انتخاب کنید.")}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        {loading || !availability ? (
          <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
            <Loader2Icon className="size-5 animate-spin" />
            در حال بارگذاری برنامه مدیر ارشد…
          </div>
        ) : (
          <div className="space-y-4">
            {availability.proposedStart ? (
              <p
                className={cn(
                  "rounded-lg border px-3 py-2 text-xs",
                  hasConflict
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-100"
                    : "border-emerald-500/30 bg-emerald-500/5 text-emerald-900 dark:text-emerald-100",
                )}
              >
                بازه درخواستی: {formatJalaliDateTime(availability.proposedStart)}
                {" ← "}
                {formatJalaliDateTime(availability.proposedEnd)}
                {durationMin ? ` (حدود ${durationMin} دقیقه)` : null}
                {hasConflict ? " — تداخل دارد" : " — آزاد است"}
              </p>
            ) : null}

            {days.length > 0 ? (
              <Tabs
                value={activeDay || days[0].date}
                onValueChange={setActiveDay}
                className="w-full"
              >
                <TabsList
                  variant="line"
                  className="h-auto w-full flex-wrap justify-start gap-1"
                >
                  {days.map((day, i) => (
                    <TabsTrigger key={day.date} value={day.date} className="text-xs">
                      {dayTabLabel(day.date, i)}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {days.map((day) => (
                  <TabsContent key={day.date} value={day.date} className="mt-3">
                    <p className="mb-2 text-sm font-medium">
                      تایم‌های آزاد و رزرو شده
                    </p>
                    <DayTimeline
                      day={day}
                      durationMin={durationMin}
                      resolveCustomerName={resolveCustomerName}
                      resolveConsultantName={resolveConsultantName}
                      onPickFreeStart={(start, end) =>
                        onPickSlot({ start, end })
                      }
                    />
                  </TabsContent>
                ))}
              </Tabs>
            ) : null}

            <div className="space-y-2">
              <p className="text-sm font-medium">زمان‌های پیشنهادی برای شروع</p>
              {(activeDay ? daySlots : slots).length === 0 ? (
                <p className="py-2 text-center text-sm text-muted-foreground">
                  بازهٔ آزادی با این مدت در روز انتخاب‌شده پیدا نشد. روز دیگری را
                  امتحان کنید.
                </p>
              ) : (
                <ul className="max-h-[28vh] space-y-1.5 overflow-y-auto">
                  {(activeDay ? daySlots : slots).map((slot) => (
                    <li key={slot.start}>
                      <button
                        type="button"
                        className="flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-right text-sm hover:bg-muted/50"
                        onClick={() => onPickSlot(slot)}
                      >
                        <span className="font-medium">
                          {formatJalaliDateTime(slot.start)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          تا {formatJalaliDateTime(slot.end)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <ResponsiveDialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {hasConflict ? "بستن" : "ادامه با همین زمان"}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
