import { endOfMonth, startOfMonth, subDays, subMonths } from "date-fns-jalali";

export const REPORT_DATE_RANGES = [
  { value: "month", label: "ماه جاری" },
  { value: "prev_month", label: "ماه گذشته" },
  { value: "7", label: "۷ روز اخیر" },
  { value: "30", label: "۳۰ روز اخیر" },
  { value: "90", label: "۳ ماه اخیر" },
  { value: "all", label: "کل سوابق (تاکنون)" },
] as const;

export type ReportDateRange = (typeof REPORT_DATE_RANGES)[number]["value"];

export function isReportDateRange(value: string | null | undefined): value is ReportDateRange {
  return REPORT_DATE_RANGES.some((row) => row.value === value);
}

export function reportRangeLabel(preset: string): string {
  return REPORT_DATE_RANGES.find((row) => row.value === preset)?.label ?? "۳۰ روز اخیر";
}

/** Same bounds the reports page sends to the KPI endpoint. */
export function reportRangeBounds(preset: string): { from: string; to: string } {
  const now = new Date();
  if (preset === "month") {
    return {
      from: startOfMonth(now).toISOString(),
      to: endOfMonth(now).toISOString(),
    };
  }
  if (preset === "prev_month") {
    const prev = subMonths(now, 1);
    return {
      from: startOfMonth(prev).toISOString(),
      to: endOfMonth(prev).toISOString(),
    };
  }
  if (preset === "all") {
    return {
      from: "all",
      to: now.toISOString(),
    };
  }
  const days = Number(preset);
  const safeDays = Number.isFinite(days) && days > 0 ? days : 30;
  return {
    from: subDays(now, safeDays).toISOString(),
    to: now.toISOString(),
  };
}
