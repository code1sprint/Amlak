export interface ShortcutItem {
  id: string;
  title: string;
  description: string;
  keys: string[];
  macKeys?: string[];
  category: "general" | "quick-actions" | "navigation" | "forms";
  href?: string;
  actionId?: string;
}

export interface ShortcutCategory {
  id: "general" | "quick-actions" | "navigation" | "forms";
  label: string;
}

export const SHORTCUT_CATEGORIES: ShortcutCategory[] = [
  { id: "general", label: "عمومی و سیستم" },
  { id: "quick-actions", label: "ثبت و ایجاد سریع" },
  { id: "navigation", label: "ناوبری سریع" },
  { id: "forms", label: "فرم‌ها و پنجره‌ها" },
];

export const SHORTCUTS: ShortcutItem[] = [
  // General
  {
    id: "search",
    title: "جستجوی سراسری",
    description: "جستجوی هوشمند بین املاک، متقاضیان، مشتریان و معاملات",
    keys: ["Ctrl", "K"],
    macKeys: ["⌘", "K"],
    category: "general",
    actionId: "search",
  },
  {
    id: "sidebar",
    title: "باز/بستن منوی کناری",
    description: "تغییر وضعیت نوار ناوبری جانبی و گسترش محیط کاربری",
    keys: ["Ctrl", "B"],
    macKeys: ["⌘", "B"],
    category: "general",
    actionId: "toggle-sidebar",
  },
  {
    id: "assistant",
    title: "دستیار هوشمند پالیز",
    description: "باز و بسته کردن پنجره چت هوش مصنوعی",
    keys: ["Alt", "A"],
    macKeys: ["⌥", "A"],
    category: "general",
    actionId: "toggle-assistant",
  },
  {
    id: "theme",
    title: "تغییر حالت شب و روز",
    description: "سوییچ سریع میان تم روشن (Light) و تیره (Dark)",
    keys: ["Alt", "T"],
    macKeys: ["⌥", "T"],
    category: "general",
    actionId: "toggle-theme",
  },
  {
    id: "shortcuts-help",
    title: "راهنمای کلیدهای میانبر",
    description: "نمایش این راهنما در هر جای سامانه",
    keys: ["?"],
    category: "general",
    actionId: "open-shortcuts-help",
  },

  // Quick Actions
  {
    id: "new-property",
    title: "ثبت ملک جدید",
    description: "انتقال به صفحه ثبت ملک و فایلینگ",
    keys: ["Alt", "P"],
    macKeys: ["⌥", "P"],
    category: "quick-actions",
    href: "/properties/new",
  },
  {
    id: "new-customer",
    title: "افزودن مشتری جدید",
    description: "انتقال به بخش مشتریان و باز کردن مدال ثبت مشتری",
    keys: ["Alt", "C"],
    macKeys: ["⌥", "C"],
    category: "quick-actions",
    actionId: "new-customer",
  },
  {
    id: "new-lead",
    title: "افزودن لید جدید",
    description: "انتقال به قیف فروش و باز کردن مستقیم مدال ثبت لید",
    keys: ["Alt", "L"],
    macKeys: ["⌥", "L"],
    category: "quick-actions",
    actionId: "new-lead",
  },
  {
    id: "new-followup",
    title: "ثبت پیگیری جدید",
    description: "انتقال به صفحه پیگیری‌ها و باز کردن مدال ثبت فعالیت",
    keys: ["Alt", "F"],
    macKeys: ["⌥", "F"],
    category: "quick-actions",
    actionId: "new-followup",
  },
  {
    id: "new-deal",
    title: "ثبت معامله / قرارداد جدید",
    description: "انتقال به بخش معاملات و باز کردن مدال ایجاد قرارداد",
    keys: ["Alt", "D"],
    macKeys: ["⌥", "D"],
    category: "quick-actions",
    actionId: "new-deal",
  },

  // Navigation
  {
    id: "nav-dashboard",
    title: "داشبورد اصلی",
    description: "بازگشت به صفحه داشبورد و آمار سامانه",
    keys: ["Alt", "H"],
    macKeys: ["⌥", "H"],
    category: "navigation",
    href: "/dashboard",
  },
  {
    id: "nav-customers",
    title: "صفحه مشتری‌ها",
    description: "مشاهده فهرست خریداران، مالکین و کارفرمایان",
    keys: ["Alt", "1"],
    macKeys: ["⌥", "1"],
    category: "navigation",
    href: "/customers",
  },
  {
    id: "nav-properties",
    title: "صفحه املاک",
    description: "مشاهده فهرست کلیه فایل‌ها و املاک ثبت‌شده",
    keys: ["Alt", "2"],
    macKeys: ["⌥", "2"],
    category: "navigation",
    href: "/properties",
  },
  {
    id: "nav-leads",
    title: "صفحه قیف لید",
    description: "مشاهده سرنخ‌ها و تقاضاهای متقاضیان",
    keys: ["Alt", "3"],
    macKeys: ["⌥", "3"],
    category: "navigation",
    href: "/leads",
  },
  {
    id: "nav-followups",
    title: "صفحه پیگیری‌ها",
    description: "بررسی وظایف، تماس‌ها و قرارهای روزانه",
    keys: ["Alt", "4"],
    macKeys: ["⌥", "4"],
    category: "navigation",
    href: "/follow-ups",
  },
  {
    id: "nav-deals",
    title: "صفحه معاملات",
    description: "فهرست قراردادها، مبایعه‌نامه‌ها و اجاره‌نامه‌ها",
    keys: ["Alt", "5"],
    macKeys: ["⌥", "5"],
    category: "navigation",
    href: "/deals",
  },
  {
    id: "nav-map",
    title: "نقشه املاک",
    description: "مشاهده پراکندگی املاک روی نقشه زنده",
    keys: ["Alt", "M"],
    macKeys: ["⌥", "M"],
    category: "navigation",
    href: "/map",
  },

  // Forms
  {
    id: "save-form",
    title: "ذخیره سریع فرم",
    description: "ثبت و ارسال فرم فعال بدون نیاز به کلیک روی دکمه ذخیره",
    keys: ["Ctrl", "S"],
    macKeys: ["⌘", "S"],
    category: "forms",
    actionId: "save-form",
  },
  {
    id: "close-modal",
    title: "بستن پنجره / انصراف",
    description: "بستن پنجره‌های باز، دراور یا لغو عملیات جاری",
    keys: ["Esc"],
    category: "forms",
    actionId: "close-modal",
  },
];
