/**
 * AMLAK CRM — Formatting utilities
 * ---------------------------------
 * Locale-aware formatters for numbers, currency, percentages, and dates.
 * All functions are pure and safe to render on both server and client.
 *
 * NOTE: Every date/time formatter below renders in the Jalali (Shamsi)
 * calendar via `src/lib/jalali.ts` (`date-fns-jalali`). Internally we still
 * store/transport ISO-8601 (Gregorian) values, so the backend stays
 * calendar-agnostic.
 */
import {
  formatJalali,
  formatJalaliInZone,
  JALALI_TIME_FORMAT,
  toPersianDigits,
} from "@/lib/jalali"

/**
 * Locale used for every numeric helper below. The whole UI is Persian/RTL,
 * so all formatters render Persian digits alongside Persian unit words
 * (هزار / میلیون / میلیارد) instead of Latin abbreviations (K / M / B).
 */
const LOCALE = "fa-IR";

/** Default currency unit appended to monetary values. */
const CURRENCY_UNIT = "تومان";

/** Strip a zero-only fractional part (e.g. "۱٫۰" → "۱") without touching integer digits. */
function trimDecimal(s: string): string {
  return s
    .replace(/[.٫][0۰]+$/, "")
    .replace(/[.٫]$/, "");
}

/**
 * Compact number formatting using Persian unit words
 * (e.g. "۱٫۲ هزار", "۳٫۴ میلیون", "۲٫۳ میلیارد") for KPI tiles and badges.
 */
export function formatCompact(value: number): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const abs = Math.abs(value);
  if (abs < 1000) return Math.round(value).toLocaleString(LOCALE);

  const scaled = (divisor: number) =>
    trimDecimal((value / divisor).toLocaleString(LOCALE, { maximumFractionDigits: 1 }));

  if (abs < 1_000_000) return `${scaled(1_000)} هزار`;
  if (abs < 1_000_000_000) return `${scaled(1_000_000)} میلیون`;
  return `${scaled(1_000_000_000)} میلیارد`;
}

/** Plain integer/decimal formatting with grouping separators in Persian digits. */
export function formatNumber(value: number, maximumFractionDigits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits }).format(value);
}

/**
 * Currency formatter. Renders amounts in Persian Toman, e.g.
 * "۱٫۵ میلیارد تومان" (compact) or "۱٬۵۰۰٬۰۰۰ تومان" (full).
 */
export function formatCurrency(value: number, compact = true): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${compact ? formatCompact(value) : formatNumber(value)} ${CURRENCY_UNIT}`;
}

/** Percentage formatter with a configurable number of decimals in Persian digits. */
export function formatPercent(value: number, fractionDigits = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(safe)}٪`;
}

/** Relative "time ago" label from an ISO date string (Persian, e.g. «۲ ساعت پیش»). */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "—";
  const diffMs = now.getTime() - then;
  const seconds = Math.round(diffMs / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);

  const rtf = new Intl.RelativeTimeFormat("fa", { numeric: "auto" });
  let label: string;
  if (Math.abs(seconds) < 60) label = rtf.format(-seconds, "second");
  else if (Math.abs(minutes) < 60) label = rtf.format(-minutes, "minute");
  else if (Math.abs(hours) < 24) label = rtf.format(-hours, "hour");
  else if (Math.abs(days) < 30) label = rtf.format(-days, "day");
  else {
    const months = Math.round(days / 30);
    label = rtf.format(-months, "month");
  }
  return toPersianDigits(label);
}

/** Short Jalali date label (e.g. "۱۳ مرداد") used in charts and feeds. */
export function formatShortDate(iso: string): string {
  return formatJalali(iso, "d MMMM");
}

/** Time-only label in 24h format with Persian digits (e.g. "۱۳:۳۰"). */
export function formatTime(iso: string): string {
  return formatJalali(iso, JALALI_TIME_FORMAT);
}

/** Build initials (max 2 chars) from a display name. */
export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Full Jalali date label (e.g. "۱۴ مرداد ۱۴۰۳"). */
export function formatDate(iso: string): string {
  return formatJalali(iso, "d MMMM yyyy");
}

/** Jalali date + 24h clock in Asia/Tehran (e.g. "۱۲ مهر ۱۴۰۵ · ۱۴:۳۰"). */
export function formatDateTime(iso: string): string {
  return formatJalaliInZone(iso, `d MMMM yyyy · ${JALALI_TIME_FORMAT}`);
}

/** Human-readable file size from bytes (e.g. "2.4 MB"). */
export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

const LEAD_SOURCE_MAP: Record<string, string> = {
  PHONE: "تماس تلفنی مستقیم",
  TELEPHONE: "تماس تلفنی مستقیم",
  CALL: "تماس تلفنی مستقیم",
  WALK_IN: "مراجعه حضوری به دفتر",
  OWNER_WALK_IN: "مراجعه حضوری به دفتر",
  WALKIN: "مراجعه حضوری به دفتر",
  IN_PERSON: "مراجعه حضوری به دفتر",
  REFERRAL: "معرفی مشتریان و همکاران",
  REFERENCE: "معرفی مشتریان و همکاران",
  REF: "معرفی مشتریان و همکاران",
  ONLINE: "وب‌سایت",
  WEBSITE: "وب‌سایت",
  DIVAR: "دیوار",
  SHEEPOOR: "شیپور",
  SOCIAL: "شبکه‌های اجتماعی (اینستاگرام / تلگرام)",
  INSTAGRAM: "شبکه‌های اجتماعی (اینستاگرام / تلگرام)",
  TELEGRAM: "شبکه‌های اجتماعی (اینستاگرام / تلگرام)",
  SMS: "پیامک تبلیغاتی",
  BILLBOARD: "بیلبورد و تبلیغات محیطی",
  FIELD: "جستجوی میدانی",
  OTHER: "سایر",
};

/**
 * تبدیل منبع لید (کدهای انگلیسی سیستمی یا رشته‌های متنی) به عنوان فارسی و استاندارد
 */
export function formatLeadSource(source?: string | null): string {
  if (!source || typeof source !== "string") return "";
  const trimmed = source.trim();
  if (!trimmed) return "";
  const normalizedKey = trimmed.toUpperCase().replace(/[\s-]+/g, "_");
  if (LEAD_SOURCE_MAP[normalizedKey]) {
    return LEAD_SOURCE_MAP[normalizedKey];
  }
  return trimmed;
}
