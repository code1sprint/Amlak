import type { ChangelogRelease } from "@/types/changelog";

export const CHANGELOG_STORAGE_KEY = "amlak_crm_last_seen_changelog_version";

/**
 * All changelog releases ordered from newest to oldest.
 * Whenever a new feature or update is deployed, add a new release entry to the top of this array.
 */
export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: "1.2.0",
    date: "۱۴۰۵/۰۷/۲۶",
    title: "سیستم اطلاع‌رسانی آخرین تغییرات و بهینه‌سازی پنل",
    badge: "جدید",
    summary:
      "از این پس تمامی قابلیت‌ها، بهبودها و تغییرات نسخه جدید پنل کاربری مستقیماً در این بخش به اطلاع شما خواهد رسید.",
    items: [
      {
        type: "feature",
        title: "سیستم هوشمند «آخرین تغییرات» (What's New)",
        description:
          "اضافه شدن پنجره اختصاصی برای مشاهده آخرین آپدیت‌ها و تغییرات سامانه همراه با آرشیو نسخه‌های قبلی.",
      },
      {
        type: "feature",
        title: "اعلان خودکار آپدیت جدید",
        description:
          "نمایش خودکار و یک‌باره پنجره تغییرات در اولین ورود پس از هر به‌روزرسانی سامانه جهت آگاهی سریع کاربران.",
      },
      {
        type: "improvement",
        title: "بهینه‌سازی نوار ابزار بالای پنل (TopNav)",
        description:
          "دسترسی سریع به دفترچه تغییرات با آیکون اختصاصی و نشانگر نسخه‌های ناخوانده.",
      },
      {
        type: "fix",
        title: "بهبود هماهنگی با حالت تیره (Dark Mode)",
        description:
          "رفع برخی عدم یکنواختی‌های رنگی و خوانایی بهتر متون در تم تیره.",
      },
    ],
  },
  {
    version: "1.1.0",
    date: "۱۴۰۵/۰۷/۱۹",
    title: "دستیار هوشمند املاک و ردیابی زنده مشاوران",
    badge: "مهم",
    summary:
      "یکپارچه‌سازی مدل‌های هوش مصنوعی و امکان مشاهده موقعیت لحظه‌ای همکاران روی نقشه.",
    items: [
      {
        type: "feature",
        title: "دستیار هوش مصنوعی (AI Assistant) — به زودی",
        description:
          "قابلیت گفتگوی زنده با دستیار هوشمند برای تحلیل فایل‌های ملکی و پاسخگویی سریع (در حال توسعه).",
      },
      {
        type: "feature",
        title: "ردیابی موقعیت مکانی زنده (Live Location)",
        description:
          "امکان اشتراک‌گذاری موقعیت مکانی لحظه‌ای مشاوران هنگام بازدید ملک با حفظ حریم خصوصی.",
      },
      {
        type: "improvement",
        title: "پالت جستجوی سراسری (Ctrl + K)",
        description:
          "بهبود سرعت و دقت فیلتر املاک، مشتریان و پرونده‌ها در نوار جستجو.",
      },
    ],
  },
];

/** Return the most recent release */
export function getLatestRelease(): ChangelogRelease | undefined {
  return CHANGELOG_RELEASES[0];
}
