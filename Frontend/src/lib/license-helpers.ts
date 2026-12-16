import type {
  AmlakFeatureFlag,
  LicenseStatusSnapshot,
} from "../types/license.ts";

export type QuotaWarningLevel = "none" | "warning" | "exceeded";

export const PLAN_LABELS_FA: Record<string, string> = {
  core: "پایه (Core)",
  professional: "حرفه‌ای (Professional)",
  enterprise: "سازمانی (Enterprise)",
};

export const STATUS_LABELS_FA: Record<string, string> = {
  trialing: "دوره آزمایشی",
  active: "فعال",
  past_due: "مهلت تمدید",
  read_only: "فقط‌خواندنی",
  canceled: "لغوشده",
  suspended: "معلق",
};

export const FEATURE_CATALOG: ReadonlyArray<{
  key: AmlakFeatureFlag;
  tier: "core" | "professional" | "enterprise";
  label: string;
}> = [
  { key: "trash", tier: "core", label: "سطل زباله امن و لاگ حذف" },
  { key: "divar_scraper", tier: "professional", label: "استخراج آگهی دیوار" },
  { key: "smart_matching", tier: "professional", label: "تطبیق هوشمند فایل و مشتری" },
  { key: "lead_followup", tier: "professional", label: "پیگیری سرنخ‌ها" },
  { key: "deals_commission", tier: "professional", label: "معاملات و کمیسیون" },
  { key: "contracts", tier: "professional", label: "مدیریت قراردادها" },
  { key: "activity_log", tier: "professional", label: "گزارش فعالیت‌ها" },
  { key: "live_location", tier: "professional", label: "موقعیت زنده مشاوران" },
  { key: "vip_files", tier: "professional", label: "فایل‌های شخصی و VIP" },
  { key: "sms_automation", tier: "professional", label: "اتوماسیون پیامک" },
  { key: "sms_marketing_basic", tier: "professional", label: "بازاریابی پیامکی پایه" },
  { key: "push_notifications", tier: "professional", label: "اعلان‌های پوش لحظه‌ای" },
  { key: "divar_publish", tier: "enterprise", label: "آماده‌سازی و انتشار دیوار" },
  { key: "ai_chatbot", tier: "enterprise", label: "چت‌بات هوش مصنوعی" },
  { key: "sms_marketing_advanced", tier: "enterprise", label: "بازاریابی پیامکی پیشرفته" },
  { key: "landing_site", tier: "enterprise", label: "سایت اختصاصی آژانس" },
  { key: "tv_display", tier: "enterprise", label: "نمایشگر تلویزیونی فایل‌ها" },
];

export function hasLicenseFeature(
  status: LicenseStatusSnapshot | null | undefined,
  flag: AmlakFeatureFlag | string,
): boolean {
  if (!status || !status.configured) return true;
  if (status.status === "suspended") return false;
  return status.features.includes(flag);
}

export function isSubscriptionReadOnlyOrSuspended(
  status: Pick<LicenseStatusSnapshot, "configured" | "status"> | null | undefined,
): boolean {
  if (!status || !status.configured) return false;
  return (
    status.status === "read_only" ||
    status.status === "canceled" ||
    status.status === "suspended"
  );
}

export function getQuotaWarningLevel(
  used: number,
  limit: number,
  credits = 0,
): QuotaWarningLevel {
  if (limit < 0) return "none";
  const total = Math.max(0, limit) + Math.max(0, credits);
  if (total <= 0) return used > 0 ? "exceeded" : "none";
  if (used >= total) return "exceeded";
  if (used * 100 >= total * 80) return "warning";
  return "none";
}

export function daysUntilIso(iso?: string): number | null {
  if (!iso) return null;
  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) return null;
  const diff = target - Date.now();
  return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
}
