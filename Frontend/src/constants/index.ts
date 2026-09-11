/**
 * AMLAK CRM — Constants & Configuration
 * -------------------------------------
 * Re-exports the domain enums for convenient consumption and provides
 * UI-facing configuration arrays (navigation, colors, reference data).
 */

import {
  ActivityStatus,
  ActivityType,
  ArchitectureStyle,
  BuildingAge,
  CabinetType,
  CustomerType,
  DealType,
  DeedStatus,
  DeliveryStatus,
  FacadeMaterial,
  FileOwnership,
  FileScope,
  FlooringType,
  FollowUpStatus,
  GiftSuiteStatus,
  IntroductionMethod,
  LandPosition,
  OwnershipModel,
  ParkingType,
  ParticipationContractType,
  PermissionAction,
  PermissionModule,
  PermitStatus,
  PropertyCondition,
  PropertyStatus,
  PropertyType,
  SettingCategory,
  SettingType,
  UnitPosition,
  UsageType,
  UserRole,
} from "@/types";

export {
  ActivityStatus,
  ActivityType,
  ArchitectureStyle,
  BuildingAge,
  CabinetType,
  CustomerType,
  DealType,
  DeedStatus,
  DeliveryStatus,
  FacadeMaterial,
  FileOwnership,
  FileScope,
  FlooringType,
  FollowUpStatus,
  GiftSuiteStatus,
  IntroductionMethod,
  LandPosition,
  OwnershipModel,
  ParkingType,
  ParticipationContractType,
  PermissionAction,
  PermissionModule,
  PermitStatus,
  PropertyCondition,
  PropertyStatus,
  PropertyType,
  SettingCategory,
  SettingType,
  UnitPosition,
  UsageType,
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
  [PropertyStatus.ARCHIVED]: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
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
  [PropertyStatus.AVAILABLE]: "فعال",
  [PropertyStatus.RESERVED]: "رزرو شده",
  [PropertyStatus.SOLD]: "فروخته شده",
  [PropertyStatus.RENTED]: "اجاره داده شده",
  [PropertyStatus.ARCHIVED]: "آرشیو",
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  [PropertyType.APARTMENT]: "آپارتمان",
  [PropertyType.HOUSE]: "خانه",
  [PropertyType.VILLA]: "ویلا",
  [PropertyType.OFFICE]: "اداری",
  [PropertyType.SHOP]: "مغازه",
  [PropertyType.LAND]: "زمین",
};

export const DEAL_TYPE_LABELS: Record<DealType, string> = {
  [DealType.SALE]: "فروش",
  [DealType.PRE_SALE]: "پیش‌فروش",
  [DealType.RENT]: "رهن و اجاره",
  [DealType.PARTICIPATION]: "مشارکت",
};

export const USAGE_TYPE_LABELS: Record<UsageType, string> = {
  [UsageType.RESIDENTIAL]: "مسکونی",
  [UsageType.COMMERCIAL]: "تجاری",
  [UsageType.OFFICE]: "اداری",
  [UsageType.MIXED]: "مختلط",
  [UsageType.INDUSTRIAL]: "صنعتی",
  [UsageType.AGRICULTURAL]: "کشاورزی",
};

export const BUILDING_AGE_LABELS: Record<BuildingAge, string> = {
  [BuildingAge.NEW]: "نوساز",
  [BuildingAge.UNDER_5]: "کمتر از ۵ سال",
  [BuildingAge.UNDER_10]: "۵ تا ۱۰ سال",
  [BuildingAge.UNDER_15]: "۱۰ تا ۱۵ سال",
  [BuildingAge.UNDER_20]: "۱۵ تا ۲۰ سال",
  [BuildingAge.OVER_20]: "بیش از ۲۰ سال",
};

export const PARKING_TYPE_LABELS: Record<ParkingType, string> = {
  [ParkingType.NONE]: "بدون پارکینگ",
  [ParkingType.ONE]: "۱ پارکینگ",
  [ParkingType.TWO]: "۲ پارکینگ",
  [ParkingType.THREE_PLUS]: "۳ پارکینگ و بیشتر",
  [ParkingType.SHARED]: "پارکینگ مشاع",
};

export const ARCHITECTURE_STYLE_LABELS: Record<ArchitectureStyle, string> = {
  [ArchitectureStyle.MODERN]: "مدرن",
  [ArchitectureStyle.CLASSIC]: "کلاسیک",
  [ArchitectureStyle.MINIMAL]: "مینیمال",
  [ArchitectureStyle.NEOCLASSIC]: "نئوکلاسیک",
  [ArchitectureStyle.INDUSTRIAL]: "صنعتی",
  [ArchitectureStyle.OTHER]: "سایر",
};

export const FACADE_MATERIAL_LABELS: Record<FacadeMaterial, string> = {
  [FacadeMaterial.STONE]: "سنگ",
  [FacadeMaterial.BRICK]: "آجر",
  [FacadeMaterial.COMPOSITE]: "کامپوزیت",
  [FacadeMaterial.CEMENT]: "سیمان",
  [FacadeMaterial.GLASS]: "شیشه",
  [FacadeMaterial.MIXED]: "ترکیبی",
};

export const FLOORING_TYPE_LABELS: Record<FlooringType, string> = {
  [FlooringType.CERAMIC]: "سرامیک",
  [FlooringType.PARQUET]: "پارکت",
  [FlooringType.STONE]: "سنگ",
  [FlooringType.LAMINATE]: "لمینت",
  [FlooringType.EPOXY]: "اپوکسی",
  [FlooringType.OTHER]: "سایر",
};

export const CABINET_TYPE_LABELS: Record<CabinetType, string> = {
  [CabinetType.MDF]: "ام‌دی‌اف",
  [CabinetType.WOOD]: "چوب",
  [CabinetType.HIGH_GLOSS]: "هایگلاس",
  [CabinetType.METAL]: "فلزی",
  [CabinetType.NONE]: "ندارد",
};

export const PROPERTY_CONDITION_LABELS: Record<PropertyCondition, string> = {
  [PropertyCondition.EXCELLENT]: "عالی",
  [PropertyCondition.GOOD]: "خوب",
  [PropertyCondition.AVERAGE]: "متوسط",
  [PropertyCondition.NEEDS_RENOVATION]: "نیاز به بازسازی",
  [PropertyCondition.UNDER_CONSTRUCTION]: "در حال ساخت",
};

export const UNIT_POSITION_LABELS: Record<UnitPosition, string> = {
  [UnitPosition.NORTH]: "شمالی",
  [UnitPosition.SOUTH]: "جنوبی",
  [UnitPosition.EAST]: "شرقی",
  [UnitPosition.WEST]: "غربی",
  [UnitPosition.CORNER]: "نبش",
  [UnitPosition.CENTER]: "میانی",
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  [DeliveryStatus.IMMEDIATE]: "فوری / آماده تحویل",
  [DeliveryStatus.WITHIN_1_MONTH]: "تا ۱ ماه",
  [DeliveryStatus.WITHIN_3_MONTHS]: "تا ۳ ماه",
  [DeliveryStatus.WITHIN_6_MONTHS]: "تا ۶ ماه",
  [DeliveryStatus.OVER_6_MONTHS]: "بیش از ۶ ماه",
};

export const DEED_STATUS_LABELS: Record<DeedStatus, string> = {
  [DeedStatus.SINGLE_SHEET]: "سند تک‌برگی",
  [DeedStatus.FIVE_SHEET]: "سند ۵ برگی",
  [DeedStatus.ABSOLUTE]: "سند طلق (بدون ریشه)",
  [DeedStatus.ENDOWMENT_ROOT]: "سند ریشه اوقاف",
  [DeedStatus.PROMISSORY]: "قولنامه‌ای",
  [DeedStatus.JOINT]: "سند مشاع",
  [DeedStatus.UNDER_TRANSFER]: "در حال انتقال",
};

export const FILE_OWNERSHIP_LABELS: Record<FileOwnership, string> = {
  [FileOwnership.AGENCY]: "این فایل مربوط به دفتر املاک است",
  [FileOwnership.CONSULTANT]: "این فایل شخصی است و مربوط به مشاور است",
};

export const FILE_SCOPE_LABELS: Record<FileScope, string> = {
  [FileScope.LOCAL]: "محلی",
  [FileScope.REGIONAL]: "منطقه‌ای",
  [FileScope.NATIONAL]: "سراسری",
};

export const INTRODUCTION_METHOD_LABELS: Record<IntroductionMethod, string> = {
  [IntroductionMethod.OWNER_WALK_IN]: "مراجعه حضوری مالک",
  [IntroductionMethod.PHONE]: "تماس تلفنی",
  [IntroductionMethod.REFERRAL]: "معرفی",
  [IntroductionMethod.ONLINE]: "آنلاین / شبکه‌های اجتماعی",
  [IntroductionMethod.FIELD]: "جستجوی میدانی",
  [IntroductionMethod.OTHER]: "سایر",
};

export const OWNERSHIP_MODEL_LABELS: Record<OwnershipModel, string> = {
  [OwnershipModel.SINGLE]: "تک مالک",
  [OwnershipModel.MULTIPLE]: "چند مالک",
};

export const LAND_POSITION_LABELS: Record<LandPosition, string> = {
  [LandPosition.ONE_SIDE]: "یک‌بر",
  [LandPosition.TWO_SIDE]: "دوبر",
  [LandPosition.THREE_SIDE]: "سه‌بر",
  [LandPosition.CORNER]: "نبش",
  [LandPosition.DEAD_END]: "بن‌بست",
};

export const PERMIT_STATUS_LABELS: Record<PermitStatus, string> = {
  [PermitStatus.HAS_PERMIT]: "دارای مجوز",
  [PermitStatus.IN_PROGRESS]: "در حال اخذ مجوز",
  [PermitStatus.NO_PERMIT]: "بدون مجوز",
};

export const PARTICIPATION_CONTRACT_LABELS: Record<ParticipationContractType, string> = {
  [ParticipationContractType.PERCENTAGE]: "درصدی",
  [ParticipationContractType.FIXED]: "مبلغ ثابت",
  [ParticipationContractType.HYBRID]: "ترکیبی",
};

export const GIFT_SUITE_LABELS: Record<GiftSuiteStatus, string> = {
  [GiftSuiteStatus.BUILDABLE]: "قابل ساخت",
  [GiftSuiteStatus.NOT_BUILDABLE]: "غیرقابل ساخت",
};

/** Iranian provinces for address forms. */
export const IRANIAN_PROVINCES: string[] = [
  "تهران",
  "البرز",
  "اصفهان",
  "فارس",
  "خراسان رضوی",
  "آذربایجان شرقی",
  "آذربایجان غربی",
  "خوزستان",
  "مازندران",
  "گیلان",
  "کرمان",
  "یزد",
  "قم",
  "همدان",
  "کرمانشاه",
  "قزوین",
  "مرکزی",
  "گلستان",
  "لرستان",
  "هرمزگان",
  "بوشهر",
  "سیستان و بلوچستان",
  "کردستان",
  "زنجان",
  "اردبیل",
  "سمنان",
  "چهارمحال و بختیاری",
  "کهگیلویه و بویراحمد",
  "ایلام",
  "خراسان شمالی",
  "خراسان جنوبی",
];

export const UNITS_PER_FLOOR_OPTIONS: string[] = [
  "۱",
  "۲",
  "۳",
  "۴",
  "۵",
  "۶ و بیشتر",
];

/** Amenity tags grouped for the amenities step. */
export const AMENITY_GROUPS: { title: string; items: string[] }[] = [
  {
    title: "امکانات رفاهی و تفریحی",
    items: ["تراس قابل چیدمان", "سرایدار", "لابی‌من"],
  },
  {
    title: "مشاعات",
    items: ["استخر", "سونا", "جکوزی", "روف‌گاردن", "سالن ورزشی", "لابی", "نگهبان مقیم"],
  },
  {
    title: "تأسیسات سرمایشی و گرمایشی",
    items: ["کولر آبی", "بخاری", "آبگرمکن", "چیلر", "داکت اسپلیت", "شوفاژ", "کولر گازی"],
  },
  {
    title: "آشپزخانه و سرویس",
    items: ["گاز رومیزی", "هود", "فر توکار", "سینک دولگنه", "سرویس فرنگی", "سرویس ایرانی", "جکوزی واحد"],
  },
  {
    title: "امکانات عمومی",
    items: [
      "آنتن مرکزی",
      "فیبر نوری",
      "باغچه / تراس",
      "پارک کودک",
      "پارکینگ میهمان",
      "دوربین مداربسته",
      "رخت‌شوی‌خانه",
      "فضای سبز",
    ],
  },
];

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
