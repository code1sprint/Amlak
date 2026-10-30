/**
 * AMLAK CRM — Follow-up date helpers
 * ----------------------------------
 * Pure helpers for grouping, formatting and comparing activity dates in a
 * user-friendly way (relative labels, calendar buckets, etc.). All functions
 * are timezone-safe and free of side effects.
 */

import type { Activity, ISODateString } from "@/types";
import {
  addMonths as addMonthsJalali,
  getDate as getJalaliDay,
  getMonth as getJalaliMonth,
  getYear as getJalaliYear,
  isSameMonth as isSameJalaliMonth,
  startOfMonth as startOfJalaliMonth,
} from "date-fns-jalali";
import { formatJalali, toPersianDigits } from "@/lib/jalali";

/** Start of the local day for a given date (00:00:00). */
export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** End of the local day for a given date (23:59:59.999). */
export function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/** Difference in whole calendar days between two dates (b - a). */
export function dayDiff(a: Date, b: Date): number {
  const ms = startOfDay(b).getTime() - startOfDay(a).getTime();
  return Math.round(ms / 86_400_000);
}

/** Whether two dates fall on the same calendar day. */
export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Whether the given date is today. */
export function isToday(date: Date, now: Date = new Date()): boolean {
  return isSameDay(date, now);
}

/** Whether the given date falls inside the current calendar week (Sun–Sat). */
export function isThisWeek(date: Date, now: Date = new Date()): boolean {
  const start = startOfDay(now);
  // Move back to Sunday (local week start used by the grid).
  start.setDate(start.getDate() - start.getDay());
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const t = date.getTime();
  return t >= start.getTime() && t < end.getTime();
}

/** Whether the date belongs to the same Jalali calendar month as `ref`. */
export function isSameMonth(date: Date, ref: Date): boolean {
  return isSameJalaliMonth(date, ref);
}

/** 24-hour time label with Persian digits, e.g. "۱۴:۰۰". */
export function formatScheduleTime(iso: ISODateString): string {
  return formatJalali(iso, "HH:mm");
}

/** Short full Jalali date label, e.g. "۱۴ مرداد ۱۴۰۳". */
export function formatScheduleDate(iso: ISODateString): string {
  return formatJalali(iso, "d MMMM yyyy");
}

/**
 * Human-friendly Shamsi schedule label with relative day + time, e.g.
 * "امروز ۱۴:۰۰"، "فردا ۱۰:۳۰"، "۳ روز پیش" یا "۱۲ مرداد · ۱۶:۰۰".
 */
export function formatScheduleLabel(
  iso: ISODateString,
  now: Date = new Date(),
): string {
  const date = new Date(iso);
  const diff = dayDiff(now, date);
  if (isToday(date, now)) return `امروز ${formatScheduleTime(iso)}`;
  if (diff === 1) return `فردا ${formatScheduleTime(iso)}`;
  if (diff === -1) return `دیروز ${formatScheduleTime(iso)}`;
  // Future relative within a week
  if (diff > 1 && diff < 7)
    return `تا ${toPersianDigits(diff)} روز دیگر · ${formatScheduleTime(iso)}`;
  // Past relative within a month
  if (diff < -1 && diff > -30) return `${toPersianDigits(Math.abs(diff))} روز پیش`;
  return `${formatScheduleDate(iso)} · ${formatScheduleTime(iso)}`;
}

/** Relative "time ago" label in Persian using Jalali dates. */
export function formatCompletedAgo(iso: ISODateString, now: Date = new Date()): string {
  const date = new Date(iso);
  const diff = dayDiff(now, date);
  if (isToday(date, now)) return `امروز تکمیل شد`;
  if (diff === -1) return `دیروز تکمیل شد`;
  if (diff < 0 && diff > -30)
    return `${toPersianDigits(Math.abs(diff))} روز پیش تکمیل شد`;
  return `تکمیل در ${formatScheduleDate(iso)}`;
}

/* ----------------------------------------------------------------------------
 * Date bucketing for the "Upcoming" list
 * -------------------------------------------------------------------------- */

export type UpcomingBucketKey =
  | "overdue"
  | "today"
  | "tomorrow"
  | "week"
  | "later";

export interface UpcomingBucket {
  key: UpcomingBucketKey;
  label: string;
  items: Activity[];
}

const BUCKET_ORDER: UpcomingBucketKey[] = [
  "overdue",
  "today",
  "tomorrow",
  "week",
  "later",
];

/** Persian label for overdue status chips / sections. */
export const OVERDUE_LABEL = "سررسید گذشته";

/** Compact label for later-this-week + later workbench items. */
export const LATER_LABEL = "بعدتر";

const BUCKET_LABELS: Record<UpcomingBucketKey, string> = {
  overdue: OVERDUE_LABEL,
  today: "امروز",
  tomorrow: "فردا",
  week: "این هفته",
  later: "بعداً",
};

/** Whether an activity is overdue (past scheduled time but still pending). */
export function isOverdue(activity: Activity, now: Date = new Date()): boolean {
  if (activity.status !== "PENDING") return false;
  return new Date(activity.scheduledAt).getTime() < now.getTime();
}

function emptyUpcomingBuckets(): Record<UpcomingBucketKey, Activity[]> {
  return {
    overdue: [],
    today: [],
    tomorrow: [],
    week: [],
    later: [],
  };
}

/**
 * Same Phase 1 bucket rules used by the overdue metric:
 * overdue first (pending + scheduledAt < now), then today / tomorrow / week / later.
 */
function bucketUpcomingActivities(
  activities: Activity[],
  now: Date,
): Record<UpcomingBucketKey, Activity[]> {
  const buckets = emptyUpcomingBuckets();

  for (const activity of activities) {
    if (isOverdue(activity, now)) {
      buckets.overdue.push(activity);
      continue;
    }
    const date = new Date(activity.scheduledAt);
    if (isToday(date, now)) buckets.today.push(activity);
    else if (dayDiff(now, date) === 1) buckets.tomorrow.push(activity);
    else if (isThisWeek(date, now)) buckets.week.push(activity);
    else buckets.later.push(activity);
  }

  return buckets;
}

/**
 * Group pending activities for the Upcoming tab.
 * Overdue items (past scheduled time) land in a dedicated top section;
 * remaining items bucket into Today / Tomorrow / This Week / Later.
 * Items are expected to already be sorted soonest-first.
 */
export function groupUpcomingActivities(
  activities: Activity[],
  now: Date = new Date(),
): UpcomingBucket[] {
  const buckets = bucketUpcomingActivities(activities, now);

  return BUCKET_ORDER.map((key) => ({
    key,
    label: BUCKET_LABELS[key],
    items: buckets[key],
  })).filter((bucket) => bucket.items.length > 0);
}

export type WorkbenchColumnKey = "overdue" | "today" | "tomorrow";

export interface WorkbenchColumns {
  overdue: Activity[];
  today: Activity[];
  tomorrow: Activity[];
  /** این هفته + بعداً — never dropped from the workbench. */
  later: Activity[];
}

export const WORKBENCH_COLUMN_META: ReadonlyArray<{
  key: WorkbenchColumnKey;
  label: string;
}> = [
  { key: "overdue", label: OVERDUE_LABEL },
  { key: "today", label: "امروز" },
  { key: "tomorrow", label: "فردا" },
];

/**
 * Consultant workbench: three focus columns + a combined later list.
 * Overdue membership is identical to `isOverdue` / the dashboard overdue metric.
 */
export function groupWorkbenchColumns(
  activities: Activity[],
  now: Date = new Date(),
): WorkbenchColumns {
  const buckets = bucketUpcomingActivities(activities, now);
  return {
    overdue: buckets.overdue,
    today: buckets.today,
    tomorrow: buckets.tomorrow,
    later: [...buckets.week, ...buckets.later],
  };
}

export type ActivityHeatLevel = "overdue-hot" | "overdue" | "soon" | "today" | "none";

export interface ActivityHeat {
  level: ActivityHeatLevel;
  label: string;
}

/**
 * Visual-only urgency for pending cards. No SLA — just days overdue or
 * proximity to today's scheduled time.
 */
export function getActivityHeat(
  activity: Activity,
  now: Date = new Date(),
): ActivityHeat {
  if (activity.status !== "PENDING") return { level: "none", label: "" };

  if (isOverdue(activity, now)) {
    const days = Math.max(0, -dayDiff(now, new Date(activity.scheduledAt)));
    if (days >= 2) {
      return {
        level: "overdue-hot",
        label: `${toPersianDigits(days)} روز تأخیر`,
      };
    }
    if (days === 1) {
      return { level: "overdue", label: `${toPersianDigits(1)} روز تأخیر` };
    }
    return { level: "overdue", label: "تأخیر امروز" };
  }

  const scheduled = new Date(activity.scheduledAt);
  if (!isToday(scheduled, now)) return { level: "none", label: "" };

  const ms = scheduled.getTime() - now.getTime();
  if (ms <= 60 * 60 * 1000) {
    return { level: "soon", label: "نزدیک" };
  }
  const hours = Math.max(1, Math.round(ms / 3_600_000));
  return { level: "today", label: `تا ${toPersianDigits(hours)} ساعت` };
}

/** Pending activities whose scheduled time has already passed. */
export function filterOverdueActivities(
  activities: Activity[],
  now: Date = new Date(),
): Activity[] {
  return activities.filter((a) => isOverdue(a, now));
}

const ONE_HOUR_MS = 60 * 60 * 1000;

/** Pending activity due in the next hour (not yet overdue). */
export function isUpcomingWithinHour(
  activity: Activity,
  now: Date = new Date(),
): boolean {
  if (activity.status !== "PENDING") return false;
  const delta = new Date(activity.scheduledAt).getTime() - now.getTime();
  return delta > 0 && delta <= ONE_HOUR_MS;
}

export function filterUpcomingWithinHour(
  activities: Activity[],
  now: Date = new Date(),
): Activity[] {
  return activities.filter((a) => isUpcomingWithinHour(a, now));
}

/** Whether an activity is completed within the last 7 days. */
export function isCompletedThisWeek(
  activity: Activity,
  now: Date = new Date(),
): boolean {
  if (activity.status !== "COMPLETED" || !activity.completedAt) return false;
  const completed = new Date(activity.completedAt).getTime();
  return now.getTime() - completed <= 7 * 86_400_000 && completed <= now.getTime();
}

/** Whether an activity's scheduled date is today (any status). */
export function isScheduledToday(
  activity: Activity,
  now: Date = new Date(),
): boolean {
  return isToday(new Date(activity.scheduledAt), now);
}

/* ----------------------------------------------------------------------------
 * Calendar grid generation
 * -------------------------------------------------------------------------- */

export interface CalendarCell {
  date: Date;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  activities: Activity[];
}

/** Build a 6-row × 7-column grid of calendar cells for the given Jalali month. */
export function buildCalendarCells(
  month: Date,
  activities: Activity[],
  now: Date = new Date(),
): CalendarCell[][] {
  // Start of the Jalali month (Saturday is the first day of the Persian week).
  const firstOfMonth = startOfJalaliMonth(month);
  const startOffset = (firstOfMonth.getDay() - 6 + 7) % 7; // shift so week starts on Saturday
  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(gridStart.getDate() - startOffset);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + i);
    const dayActivities = activities.filter((a) =>
      isSameDay(new Date(a.scheduledAt), date),
    );
    cells.push({
      date,
      day: getJalaliDay(date),
      inMonth: isSameMonth(date, month),
      isToday: isToday(date, now),
      activities: dayActivities,
    });
  }

  // Chunk into 6 weeks
  const weeks: CalendarCell[][] = [];
  for (let row = 0; row < 6; row++) {
    weeks.push(cells.slice(row * 7, row * 7 + 7));
  }
  return weeks;
}

/** Move a date forward/backward by a number of Jalali months. */
export function shiftMonth(date: Date, delta: number): Date {
  return addMonthsJalali(date, delta);
}

/** The first day (Date) of the Jalali month containing `date`. */
export function monthStart(date: Date): Date {
  return startOfJalaliMonth(date);
}

/** Persian weekday names, Saturday-first. */
export const WEEKDAY_LABELS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

/** Persian month names (Farvardin → Esfand). */
export const MONTH_LABELS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

/** Jalali month + year title, e.g. "مرداد ۱۴۰۳". */
export function formatMonthTitle(month: Date): string {
  return formatJalali(month, "MMMM yyyy");
}

/** Jalali year of a date (e.g. 1403). */
export function jalaliYear(date: Date): number {
  return getJalaliYear(date);
}

/** Jalali month index (0-11) of a date. */
export function jalaliMonthIndex(date: Date): number {
  return getJalaliMonth(date);
}

/**
 * Resolves a valid future RFC3339 ISO string for rescheduling an activity.
 *
 * 1. If `suggestedIso` is valid and strictly in the future, returns it directly.
 * 2. If `suggestedTimeSlot` is provided (e.g. "۱۰:۰۰ - ۱۱:۰۰" or "صبح شنبه: ۱۰:۰۰" or "۱۹:۳۰"):
 *    - Parses start hour and minute (supporting Persian & Latin digits).
 *    - Respects weekday mentions (e.g., Saturday "شنبه").
 *    - Automatically skips Friday (Iranian official weekend/closure).
 * 3. Default fallback: next working day (tomorrow or Saturday) at 10:30 AM.
 */
export function resolveTargetRescheduleIso(
  suggestedIso?: string | null,
  suggestedTimeSlot?: string | null,
  now: Date = new Date(),
): string {
  if (suggestedIso) {
    const parsed = new Date(suggestedIso);
    if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > now.getTime() + 60 * 1000) {
      return parsed.toISOString();
    }
  }

  // Convert Persian digits to ASCII: ۰-۹ -> 0-9
  const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  const cleanSlot = (suggestedTimeSlot || "").replace(/[۰-۹]/g, (ch) => {
    const idx = persianDigits.indexOf(ch);
    return idx !== -1 ? String(idx) : ch;
  });

  // Extract start hour and minute: e.g. "10:00", "19:30"
  const timeMatch = cleanSlot.match(/(\d{1,2}):(\d{2})/);
  let hour = 10;
  let minute = 30;
  if (timeMatch) {
    const h = parseInt(timeMatch[1], 10);
    const m = parseInt(timeMatch[2], 10);
    if (!Number.isNaN(h) && h >= 8 && h <= 21) {
      hour = h;
    }
    if (!Number.isNaN(m) && m >= 0 && m < 60) {
      minute = m;
    }
  }

  // Check if specifically mentions days of week
  // JS getDay(): 0 = Sun, 1 = Mon, 2 = Tue, 3 = Wed, 4 = Thu, 5 = Fri, 6 = Sat
  const currentDay = now.getDay();
  const target = new Date(now);

  const isExplicitSaturday =
    cleanSlot.includes("شنبه") &&
    !cleanSlot.includes("یک‌شنبه") &&
    !cleanSlot.includes("یکشنبه") &&
    !cleanSlot.includes("دوشنبه") &&
    !cleanSlot.includes("سه‌شنبه") &&
    !cleanSlot.includes("چهارشنبه") &&
    !cleanSlot.includes("پنج‌شنبه") &&
    !cleanSlot.includes("پنجشنبه");

  if (isExplicitSaturday) {
    const daysUntilSaturday = (6 - currentDay + 7) % 7 || 7;
    target.setDate(target.getDate() + daysUntilSaturday);
  } else if (cleanSlot.includes("امروز")) {
    const todayCandidate = new Date(now);
    todayCandidate.setHours(hour, minute, 0, 0);
    if (todayCandidate.getTime() > now.getTime() + 15 * 60 * 1000) {
      return todayCandidate.toISOString();
    }
    // Already passed today, roll over to tomorrow
    target.setDate(target.getDate() + 1);
    if (target.getDay() === 5) {
      target.setDate(target.getDate() + 1); // skip Friday to Saturday
    }
  } else {
    // Default: tomorrow
    target.setDate(target.getDate() + 1);
    if (target.getDay() === 5) {
      target.setDate(target.getDate() + 1); // skip Friday to Saturday
    }
  }

  target.setHours(hour, minute, 0, 0);

  // Guarantee strictly in the future
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
    if (target.getDay() === 5) {
      target.setDate(target.getDate() + 1);
    }
  }

  return target.toISOString();
}

/** Persian digits helper re-export for convenience within this module's UI. */
export { toPersianDigits };
