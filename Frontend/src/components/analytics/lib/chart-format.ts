/**
 * AMLAK CRM — Chart Number Formatting
 * ------------------------------------
 * Persian-locale number formatting utilities optimized for charts.
 * Supports compact notation (هزار / میلیون / میلیارد), percentages, and currency.
 */

const LOCALE = "fa-IR";

/** Format a number with thousands separators in Persian locale. */
export function formatNumber(value: number): string {
  if (value === null || value === undefined || isNaN(value)) return "—";
  return Math.round(value).toLocaleString(LOCALE);
}

/**
 * Format a number in compact notation.
 * Examples: 950 → "۹۵۰", 1200 → "۱٫۲هزار", 1500000 → "۱٫۵هزار", 2300000 → "۲٫۳میلیون"
 */
export function formatCompact(value: number): string {
  if (value === null || value === undefined || isNaN(value)) return "—";
  const abs = Math.abs(value);

  if (abs < 1000) return Math.round(value).toLocaleString(LOCALE);
  if (abs < 1_000_000) {
    const v = value / 1000;
    return `${trimDecimal(v.toLocaleString(LOCALE, { maximumFractionDigits: 1 }))} هزار`;
  }
  if (abs < 1_000_000_000) {
    const v = value / 1_000_000;
    return `${trimDecimal(v.toLocaleString(LOCALE, { maximumFractionDigits: 1 }))} میلیون`;
  }
  const v = value / 1_000_000_000;
  return `${trimDecimal(v.toLocaleString(LOCALE, { maximumFractionDigits: 1 }))} میلیارد`;
}

/** Format a percentage value. Input is a number like 24.5 (meaning 24.5%). */
export function formatPercent(value: number): string {
  if (value === null || value === undefined || isNaN(value)) return "—";
  return `${value.toLocaleString(LOCALE, { maximumFractionDigits: 1 })}٪`;
}

/** Format a money amount. UI unit is Toman (same number the user typed). */
export function formatCurrency(value: number): string {
  if (value === null || value === undefined || isNaN(value)) return "—";
  return `${formatCompact(value)} تومان`;
}

/** Trim trailing ".۰" or ".0" from a formatted decimal string. */
function trimDecimal(s: string): string {
  return s.replace(/\.?0+$/, "").replace(/٬?۰+$/, "");
}

/** A number formatter matching the standard chart value contract. */
export const chartValueFormatter = (value: number): string => formatNumber(value);
export const chartCompactFormatter = (value: number): string => formatCompact(value);
