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

export type UpcomingBucketKey = "today" | "tomorrow" | "week" | "later";

export interface UpcomingBucket {
  key: UpcomingBucketKey;
  label: string;
  items: Activity[];
}

const BUCKET_ORDER: UpcomingBucketKey[] = ["today", "tomorrow", "week", "later"];

/**
 * Group upcoming (pending, scheduled for today or later) activities into the
 * buckets used by the Upcoming tab: Today, Tomorrow, This Week, Later.
 * Items are expected to already be sorted soonest-first.
 */
export function groupUpcomingActivities(
  activities: Activity[],
  now: Date = new Date(),
): UpcomingBucket[] {
  const buckets: Record<UpcomingBucketKey, Activity[]> = {
    today: [],
    tomorrow: [],
    week: [],
    later: [],
  };

  for (const activity of activities) {
    const date = new Date(activity.scheduledAt);
    if (isToday(date, now)) buckets.today.push(activity);
    else if (dayDiff(now, date) === 1) buckets.tomorrow.push(activity);
    else if (isThisWeek(date, now)) buckets.week.push(activity);
    else buckets.later.push(activity);
  }

  return BUCKET_ORDER.map((key) => ({
    key,
    label: BUCKET_LABELS[key],
    items: buckets[key],
  })).filter((bucket) => bucket.items.length > 0);
}

const BUCKET_LABELS: Record<UpcomingBucketKey, string> = {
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

/** Persian digits helper re-export for convenience within this module's UI. */
export { toPersianDigits };
