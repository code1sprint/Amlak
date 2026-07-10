/**
 * AMLAK CRM — Constants & Configuration
 * -------------------------------------
 * Re-exports the domain enums for convenient consumption and provides
 * UI-facing configuration arrays (navigation, colors, reference data).
 */

import {
  ActivityStatus,
  ActivityType,
  CustomerType,
  FollowUpStatus,
  PermissionAction,
  PermissionModule,
  PropertyStatus,
  PropertyType,
  SettingCategory,
  SettingType,
  UserRole,
} from "@/types";

export {
  ActivityStatus,
  ActivityType,
  CustomerType,
  FollowUpStatus,
  PermissionAction,
  PermissionModule,
  PropertyStatus,
  PropertyType,
  SettingCategory,
  SettingType,
  UserRole,
};

/* ============================================================================
 * Navigation
 * ========================================================================== */

/** A single item in the application sidebar. */
export interface NavItem {
  label: string;
  href: string;
  /** Lucide icon component name (imported by name in the UI layer). */
  icon: string;
  /** Module this route belongs to (used for permission checks). */
  module: PermissionModule;
}

/** Primary sidebar navigation entries. */
export const NAV_ITEMS: NavItem[] = [
  { label: "داشبورد", href: "/dashboard", icon: "LayoutDashboard", module: PermissionModule.CUSTOMERS },
  { label: "مشتریان", href: "/customers", icon: "Users", module: PermissionModule.CUSTOMERS },
  { label: "املاک", href: "/properties", icon: "Building2", module: PermissionModule.PROPERTIES },
  { label: "نقشه املاک", href: "/map", icon: "MapPin", module: PermissionModule.PROPERTIES },
  { label: "جستجوی هوشمند", href: "/search", icon: "Search", module: PermissionModule.PROPERTIES },
  { label: "پیگیری‌ها", href: "/follow-ups", icon: "BellRing", module: PermissionModule.ACTIVITIES },
  { label: "آرشیو", href: "/archive", icon: "FolderArchive", module: PermissionModule.ACTIVITIES },
  { label: "گزارش‌ها", href: "/reports", icon: "BarChart3", module: PermissionModule.REPORTS },
  { label: "کاربران", href: "/users", icon: "UserCog", module: PermissionModule.USERS },
  { label: "مجوزها", href: "/permissions", icon: "ShieldCheck", module: PermissionModule.USERS },
  { label: "پشتیبانی", href: "/support", icon: "LifeBuoy", module: PermissionModule.SETTINGS },
  { label: "تنظیمات", href: "/settings", icon: "Settings", module: PermissionModule.SETTINGS },
];

/* ============================================================================
 * Status → badge color mappings (Tailwind classes)
 * ========================================================================== */

export const FOLLOW_UP_STATUS_COLORS: Record<FollowUpStatus, string> = {
  [FollowUpStatus.NEW]: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  [FollowUpStatus.CONTACTED]: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  [FollowUpStatus.INTERESTED]: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  [FollowUpStatus.NEGOTIATION]: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  [FollowUpStatus.CLOSED]: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  [FollowUpStatus.LOST]: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

export const PROPERTY_STATUS_COLORS: Record<PropertyStatus, string> = {
  [PropertyStatus.AVAILABLE]: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  [PropertyStatus.RESERVED]: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  [PropertyStatus.SOLD]: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  [PropertyStatus.RENTED]: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
};

export const ACTIVITY_STATUS_COLORS: Record<ActivityStatus, string> = {
  [ActivityStatus.PENDING]: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  [ActivityStatus.COMPLETED]: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  [ActivityStatus.CANCELLED]: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

export const ACTIVITY_TYPE_COLORS: Record<ActivityType, string> = {
  [ActivityType.CALL]: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  [ActivityType.MEETING]: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  [ActivityType.VISIT]: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  [ActivityType.REMINDER]: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  [ActivityType.NOTE]: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  [ActivityType.EMAIL]: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  [ActivityType.WHATSAPP]: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
};

export const USER_ROLE_COLORS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  [UserRole.MANAGER]: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  [UserRole.CONSULTANT]: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  [UserRole.ASSISTANT]: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

/* ============================================================================
 * Label dictionaries (Persian) for display
 * ========================================================================== */

export const FOLLOW_UP_STATUS_LABELS: Record<FollowUpStatus, string> = {
  [FollowUpStatus.NEW]: "جدید",
  [FollowUpStatus.CONTACTED]: "تماس گرفته شد",
  [FollowUpStatus.INTERESTED]: "علاقه‌مند",
  [FollowUpStatus.NEGOTIATION]: "در حال مذاکره",
  [FollowUpStatus.CLOSED]: "بسته شد",
  [FollowUpStatus.LOST]: "از دست رفت",
};

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  [PropertyStatus.AVAILABLE]: "موجود",
  [PropertyStatus.RESERVED]: "رزرو شده",
  [PropertyStatus.SOLD]: "فروخته شده",
  [PropertyStatus.RENTED]: "اجاره داده شده",
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  [PropertyType.APARTMENT]: "آپارتمان",
  [PropertyType.HOUSE]: "خانه",
  [PropertyType.VILLA]: "ویلا",
  [PropertyType.OFFICE]: "اداری",
  [PropertyType.SHOP]: "مغازه",
  [PropertyType.LAND]: "زمین",
};

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, string> = {
  [CustomerType.BUYER]: "خریدار",
  [CustomerType.SELLER]: "فروشنده",
  [CustomerType.TENANT]: "مستأجر",
  [CustomerType.LANDLORD]: "مؤجر",
  [CustomerType.INVESTOR]: "سرمایه‌گذار",
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: "مدیر ارشد",
  [UserRole.MANAGER]: "مدیر",
  [UserRole.CONSULTANT]: "مشاور",
  [UserRole.ASSISTANT]: "دستیار",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: "دسترسی کامل به تمام بخش‌ها و تنظیمات سیستم",
  [UserRole.MANAGER]: "مدیریت املاک، مشتریان و گزارش‌گیری کامل",
  [UserRole.CONSULTANT]: "مدیریت مشتریان و املاک اختصاصی خود",
  [UserRole.ASSISTANT]: "دسترسی مشاهده و ثبت اطلاعات محدود",
};

export const PERMISSION_ACTION_LABELS: Record<PermissionAction, string> = {
  [PermissionAction.VIEW]: "مشاهده",
  [PermissionAction.CREATE]: "ایجاد",
  [PermissionAction.UPDATE]: "ویرایش",
  [PermissionAction.DELETE]: "حذف",
  [PermissionAction.EXPORT]: "خروجی",
  [PermissionAction.DOWNLOAD]: "دانلود",
  [PermissionAction.COPY]: "کپی",
  [PermissionAction.PRINT]: "چاپ",
};

export const PERMISSION_MODULE_LABELS: Record<PermissionModule, string> = {
  [PermissionModule.CUSTOMERS]: "مشتریان",
  [PermissionModule.PROPERTIES]: "املاک",
  [PermissionModule.ACTIVITIES]: "فعالیت‌ها",
  [PermissionModule.REPORTS]: "گزارش‌ها",
  [PermissionModule.USERS]: "کاربران",
  [PermissionModule.SETTINGS]: "تنظیمات",
};

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  [ActivityType.CALL]: "تماس",
  [ActivityType.MEETING]: "جلسه",
  [ActivityType.VISIT]: "بازدید",
  [ActivityType.REMINDER]: "یادآور",
  [ActivityType.NOTE]: "یادداشت",
  [ActivityType.EMAIL]: "ایمیل",
  [ActivityType.WHATSAPP]: "واتساپ",
};

export const ACTIVITY_STATUS_LABELS: Record<ActivityStatus, string> = {
  [ActivityStatus.PENDING]: "در انتظار",
  [ActivityStatus.COMPLETED]: "تکمیل شده",
  [ActivityStatus.CANCELLED]: "لغو شده",
};

export const SETTING_CATEGORY_LABELS: Record<SettingCategory, string> = {
  [SettingCategory.GENERAL]: "عمومی",
  [SettingCategory.NOTIFICATION]: "اعلان‌ها",
  [SettingCategory.APPEARANCE]: "ظاهر",
  [SettingCategory.INTEGRATION]: "یکپارچه‌سازی",
  [SettingCategory.SECURITY]: "امنیت",
};

export const SETTING_TYPE_LABELS: Record<SettingType, string> = {
  [SettingType.TEXT]: "متن",
  [SettingType.NUMBER]: "عدد",
  [SettingType.BOOLEAN]: "بله/خیر",
  [SettingType.SELECT]: "انتخاب",
  [SettingType.COLOR]: "رنگ",
  [SettingType.TEXTAREA]: "متن چندخطی",
};

export const SETTING_CATEGORY_COLORS: Record<SettingCategory, string> = {
  [SettingCategory.GENERAL]: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  [SettingCategory.NOTIFICATION]: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  [SettingCategory.APPEARANCE]: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  [SettingCategory.INTEGRATION]: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  [SettingCategory.SECURITY]: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

/* ============================================================================
 * Reference data
 * ========================================================================== */

/** Major Iranian cities used across property/customer forms. */
export const IRANIAN_CITIES: string[] = [
  "تهران",
  "کرج",
  "مشهد",
  "اصفهان",
  "شیراز",
  "تبریز",
  "اهواز",
  "قم",
  "کرمانشاه",
  "ارومیه",
  "رشت",
  "زاهدان",
  "همدان",
  "کرمان",
  "یزد",
  "اردبیل",
  "بندرعباس",
  "اراک",
  "اسلام‌شهر",
  "قزوین",
];

/** Well-known districts/areas of Tehran used for property listings. */
export const TEHRAN_DISTRICTS: string[] = [
  "سعادت‌آباد",
  "الهیه",
  "جردن",
  "نیاوران",
  "فرمانیه",
  "زراع",
  "ماژار",
  "ولنجک",
  "اقدسیه",
  "پاسداران",
  "تجریش",
  "پونک",
  "آنک",
  "شهرک غرب",
  "میرداماد",
  "عباس‌آباد",
  "تهرانپارس",
  "نارمک",
];

/* ============================================================================
 * Archive & Support labels
 * ========================================================================== */

import {
  ArchiveCategory,
  TicketPriority,
  TicketStatus,
} from "@/types";

export { ArchiveCategory, TicketPriority, TicketStatus };

export const ARCHIVE_CATEGORY_LABELS: Record<ArchiveCategory, string> = {
  [ArchiveCategory.DOCUMENT]: "اسناد",
  [ArchiveCategory.CONTRACT]: "قراردادها",
  [ArchiveCategory.IMAGE]: "تصاویر",
  [ArchiveCategory.CUSTOMER]: "مشتریان",
  [ArchiveCategory.PROPERTY]: "املاک",
};

export const ARCHIVE_CATEGORY_COLORS: Record<ArchiveCategory, string> = {
  [ArchiveCategory.DOCUMENT]: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  [ArchiveCategory.CONTRACT]: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  [ArchiveCategory.IMAGE]: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  [ArchiveCategory.CUSTOMER]: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  [ArchiveCategory.PROPERTY]: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
};

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  [TicketStatus.OPEN]: "باز",
  [TicketStatus.IN_PROGRESS]: "در حال بررسی",
  [TicketStatus.RESOLVED]: "حل شده",
  [TicketStatus.CLOSED]: "بسته شده",
};

export const TICKET_STATUS_COLORS: Record<TicketStatus, string> = {
  [TicketStatus.OPEN]: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  [TicketStatus.IN_PROGRESS]: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  [TicketStatus.RESOLVED]: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  [TicketStatus.CLOSED]: "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  [TicketPriority.LOW]: "کم",
  [TicketPriority.MEDIUM]: "متوسط",
  [TicketPriority.HIGH]: "زیاد",
  [TicketPriority.URGENT]: "فوری",
};

export const TICKET_PRIORITY_COLORS: Record<TicketPriority, string> = {
  [TicketPriority.LOW]: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  [TicketPriority.MEDIUM]: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  [TicketPriority.HIGH]: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  [TicketPriority.URGENT]: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};
