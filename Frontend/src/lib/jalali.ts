/**
 * AMLAK CRM — Jalali (Shamsi) date integration
 * ---------------------------------------------
 * Central, single source of truth for everything related to the Solar Hijri
 * (Jalali) calendar.
 *
 * `date-fns-jalali` is a drop-in replacement for `date-fns` whose calendar math
 * (month boundaries, year arithmetic, formatting, …) operates on the Jalali
 * calendar while still working with native `Date` objects. This module exposes:
 *
 *  - `faIR`            : the Persian locale (full month/weekday names).
 *  - `jalaliDateLib`   : a `react-day-picker` `dateLib` adapter so the
 *                        `<Calendar />` component renders a true Shamsi grid.
 *  - formatting/parsing helpers used across the whole project.
 *
 * Every date that leaves the UI is formatted in Shamsi; internally we still
 * store/transport ISO-8601 (Gregorian) `Date` values so the backend stays
 * calendar-agnostic.
 */

import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  eachMonthOfInterval,
  eachYearOfInterval,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  getMonth,
  getWeek,
  getYear,
  isAfter,
  isBefore,
  isDate,
  isSameDay,
  isSameMonth,
  isSameYear,
  max,
  min,
  newDate,
  setMonth,
  setYear,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns-jalali"
import { faIR } from "date-fns-jalali/locale"

import type { DateLib } from "react-day-picker"

export { faIR }

/**
 * Week configuration for the Persian locale: weeks start on Saturday (6) and
 * the first week containing the 1st of the year counts as week #1.
 */
export const JALALI_WEEK_OPTIONS = {
  weekStartsOn: 6 as const,
  firstWeekContainsDate: 1 as const,
}

/**
 * `react-day-picker` (v9/v10) date-library overrides. By swapping the
 * month/year math and the formatter for their Jalali equivalents, the whole
 * calendar grid — caption, weekday headers, month/year dropdowns, navigation —
 * becomes fully Shamsi. Day-based helpers are calendar-agnostic but are wired
 * through `date-fns-jalali` for consistency.
 */
export const jalaliDateLib: Partial<typeof DateLib.prototype> = {
  today: () => new Date(),

  // Construct a date from Jalali calendar values (year, monthIndex 0-11, day).
  newDate: (year, monthIndex, day) => newDate(year, monthIndex, day),

  addDays: (date, amount) => addDays(date, amount),
  addWeeks: (date, amount) => addWeeks(date, amount),
  addMonths: (date, amount) => addMonths(date, amount),
  addYears: (date, amount) => addYears(date, amount),

  differenceInCalendarDays: (left, right) =>
    differenceInCalendarDays(left, right),
  differenceInCalendarMonths: (left, right) =>
    differenceInCalendarMonths(left, right),

  eachMonthOfInterval: (interval) => eachMonthOfInterval(interval),
  eachYearOfInterval: (interval) => eachYearOfInterval(interval),

  endOfMonth: (date) => endOfMonth(date),
  endOfWeek: (date, options) =>
    endOfWeek(date, { ...JALALI_WEEK_OPTIONS, ...options }),
  endOfYear: (date) => endOfYear(date),

  // `format` MUST point at the Jalali implementation — the base `DateLib` uses
  // Gregorian `date-fns` format under the hood.
  format: (date, formatStr, options) =>
    format(date, formatStr, { locale: faIR, ...options }),

  getMonth: (date) => getMonth(date),
  getYear: (date) => getYear(date),
  getWeek: (date, options) => getWeek(date, { ...JALALI_WEEK_OPTIONS, ...options }),

  isAfter: (date, comparing) => isAfter(date, comparing),
  isBefore: (date, comparing) => isBefore(date, comparing),
  isDate: (value) => isDate(value),
  isSameDay: (left, right) => isSameDay(left, right),
  isSameMonth: (left, right) => isSameMonth(left, right),
  isSameYear: (left, right) => isSameYear(left, right),

  max: (dates) => max(dates),
  min: (dates) => min(dates),

  setMonth: (date, month) => setMonth(date, month),
  setYear: (date, year) => setYear(date, year),

  startOfDay: (date) => startOfDay(date),
  startOfMonth: (date) => startOfMonth(date),
  startOfWeek: (date, options) =>
    startOfWeek(date, { ...JALALI_WEEK_OPTIONS, ...options }),
  startOfYear: (date) => startOfYear(date),
}

/* -------------------------------------------------------------------------- */
/*  Project-wide Shamsi formatting / parsing helpers                          */
/* -------------------------------------------------------------------------- */

/** Default Shamsi numeric pattern, e.g. `1403/05/14`. */
export const JALALI_DATE_FORMAT = "yyyy/MM/dd"

/** Long human-readable pattern, e.g. `چهارشنبه ۱۴ مرداد ۱۴۰۳`. */
export const JALALI_DATE_LONG_FORMAT = "EEEE d MMMM yyyy"

/** Short datetime pattern, e.g. `1403/05/14 14:30`. */
export const JALALI_DATETIME_FORMAT = "yyyy/MM/dd HH:mm"

/** Time-only 24h pattern, e.g. `14:30`. */
export const JALALI_TIME_FORMAT = "HH:mm"

/** CRM business clock — quiet hours, inbox, and staff timestamps. */
export const CRM_TIMEZONE = "Asia/Tehran"

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"]

/** Convert Latin digits in a string to Persian digits (۰-۹). */
export function toPersianDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!)
}

/**
 * Build a Date whose *local* Y/M/D/H/M/S match the civil wall clock in
 * `timeZone`. `date-fns-jalali` format() reads those local fields, so this
 * is how we print Asia/Tehran time regardless of the browser timezone.
 */
function wallClockInZone(date: Date, timeZone: string): Date {
  if (Number.isNaN(date.getTime())) return date
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    hourCycle: "h23",
  }).formatToParts(date)
  const n = (type: Intl.DateTimeFormatPartTypes) => {
    const v = parts.find((p) => p.type === type)?.value
    return v ? Number.parseInt(v, 10) : 0
  }
  return new Date(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"))
}

/**
 * Format a date in the Jalali calendar.
 *
 * @param date    Any date value (Date, ISO string, or epoch ms).
 * @param pattern date-fns-jalali pattern. Defaults to `yyyy/MM/dd`.
 * @param persian When true (default), digits are rendered in Persian numerals.
 */
export function formatJalali(
  date: Date | string | number,
  pattern: string = JALALI_DATE_FORMAT,
  persian = true,
): string {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return "—"
  const out = format(d, pattern, { locale: faIR })
  return persian ? toPersianDigits(out) : out
}

/** Jalali format using a specific IANA zone (default Asia/Tehran). */
export function formatJalaliInZone(
  date: Date | string | number,
  pattern: string = JALALI_DATE_FORMAT,
  timeZone = CRM_TIMEZONE,
  persian = true,
): string {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return "—"
  return formatJalali(wallClockInZone(d, timeZone), pattern, persian)
}

/** Shorthand for a full Shamsi date, e.g. `۱۴ مرداد ۱۴۰۳`. */
export function formatJalaliLong(
  date: Date | string | number,
  persian = true,
): string {
  return formatJalali(date, "d MMMM yyyy", persian)
}

/** Shorthand for a Shamsi date + time, e.g. `۱۴۰۳/۰۵/۱۴ - ۱۴:۳۰`. */
export function formatJalaliDateTime(
  date: Date | string | number,
  persian = true,
): string {
  return formatJalali(date, `yyyy/MM/dd - ${JALALI_TIME_FORMAT}`, persian)
}

/**
 * Parse a Shamsi `yyyy/MM/dd` (with optional Persian digits / separators) into
 * a native `Date`. Returns `null` when the input is not a valid Jalali date.
 */
export function parseJalaliDate(input: string): Date | null {
  if (!input) return null
  const normalized = input
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[.\- ]/g, "/")
    .trim()
  const parts = normalized.split("/")
  if (parts.length < 3) return null
  const [y, m, dd] = parts.map((p) => Number.parseInt(p, 10))
  if (!y || !m || !dd) return null
  try {
    const d = newDate(y, m - 1, dd)
    // `date-fns-jalali` returns an Invalid Date for impossible day combos.
    return Number.isNaN(d.getTime()) ? null : d
  } catch {
    return null
  }
}

/** Current Solar Hijri (Jalali) calendar year, e.g. `1405`. */
export function currentJalaliYear(date: Date = new Date()): number {
  return getYear(date)
}

/**
 * Construction-year options for property forms: current Jalali year down to
 * `span` years earlier (inclusive). Default span is 20 years.
 */
export function buildingYearOptions(span = 20, date: Date = new Date()): string[] {
  const current = currentJalaliYear(date)
  return Array.from({ length: span + 1 }, (_, i) => String(current - i))
}

/**
 * Pre-sale expected-delivery years: current Jalali year through current+horizon
 * (inclusive), plus previous year for near-term slippage.
 */
export function deliveryYearOptions(horizon = 15, date: Date = new Date()): string[] {
  const current = currentJalaliYear(date)
  const years: string[] = []
  for (let y = current - 1; y <= current + horizon; y++) {
    years.push(String(y))
  }
  return years
}

/** True when `value` is a 4-digit Jalali year within the allowed span. */
export function isValidBuildingYear(
  value: string,
  span = 20,
  date: Date = new Date(),
): boolean {
  if (!/^\d{4}$/.test(value)) return false
  const year = Number(value)
  const current = currentJalaliYear(date)
  return year >= current - span && year <= current
}

/** True when value is a Jalali year in the pre-sale delivery window. */
export function isValidDeliveryYear(
  value: string,
  horizon = 15,
  date: Date = new Date(),
): boolean {
  if (!/^\d{4}$/.test(value)) return false
  const year = Number(value)
  const current = currentJalaliYear(date)
  return year >= current - 1 && year <= current + horizon
}
