/**
 * AMLAK CRM — Constants & Configuration
 * -------------------------------------
 * Re-exports the domain enums for convenient consumption and provides
 * UI-facing configuration arrays (navigation, colors, reference data).
 */

import {
  ActivityOutcome,
  ActivityStatus,
  ActivityType,
  ArchitectureStyle,
  BuildingAge,
  CabinetType,
  CampaignStatus,
  CampaignType,
  CommercialRentSubject,
  CommissionSettlementStatus,
  CustomerRole,
  CustomerType,
  LeadIntent,
  DealContractKind,
  DealContractStatus,
  DealDocumentType,
  DealPartyRole,
  DealStatus,
  DealType,
  DeedStatus,
  DeliverySeason,
  DeliveryStatus,
  ElevatorType,
  FacadeMaterial,
  FileOwnership,
  FileScope,
  FlooringType,
  FollowUpStatus,
  Furnishing,
  GiftSuiteStatus,
  IndustrialStructureType,
  IntroductionMethod,
  ConstructionStage,
  LandPosition,
  LandPlacement,
  LandSuitability,
  LandUseType,
  LeaseDuration,
  ListingMode,
  OwnershipModel,
  ParkingType,
  ParticipationContractType,
  PermissionAction,
  PermissionModule,
  PermitStatus,
  PetsAllowed,
  PreSaleContractStatus,
  PropertyCondition,
  PropertyOrientation,
  PropertyStatus,
  PropertyType,
  RecipientStatus,
  RentContractType,
  RentPaymentDue,
  SettingCategory,
  SettingType,
  type AmlakFeatureFlag,
  ShopFloor,
  ShopOccupancy,
  ShopPlacement,
  ShopTenure,
  ConstructionPermitType,
  UnitPosition,
  UsageType,
  UserRole,
  UtilitiesPayer,
  VacancyStatus,
  VillaPosition,
  VillaStructureType,
} from "@/types";
import iranCitiesMap from "@/constants/iran-cities.json";

export {
  ActivityOutcome,
  ActivityStatus,
  ActivityType,
  ArchitectureStyle,
  BuildingAge,
  CabinetType,
  CampaignStatus,
  CampaignType,
  CommercialRentSubject,
  CommissionSettlementStatus,
  CustomerRole,
  CustomerType,
  LeadIntent,
  DealContractKind,
  DealContractStatus,
  DealDocumentType,
  DealPartyRole,
  DealStatus,
  DealType,
  DeedStatus,
  DeliverySeason,
  DeliveryStatus,
  ElevatorType,
  FacadeMaterial,
  FileOwnership,
  FileScope,
  FlooringType,
  FollowUpStatus,
  Furnishing,
  GiftSuiteStatus,
  IndustrialStructureType,
  IntroductionMethod,
  ConstructionStage,
  LandPosition,
  LandPlacement,
  LandSuitability,
  LandUseType,
  LeaseDuration,
  ListingMode,
  OwnershipModel,
  ParkingType,
  ParticipationContractType,
  PermissionAction,
  PermissionModule,
  PermitStatus,
  PetsAllowed,
  PreSaleContractStatus,
  PropertyCondition,
  PropertyOrientation,
  PropertyStatus,
  PropertyType,
  RecipientStatus,
  RentContractType,
  RentPaymentDue,
  SettingCategory,
  SettingType,
  type AmlakFeatureFlag,
  ShopFloor,
  ShopOccupancy,
  ShopPlacement,
  ShopTenure,
  ConstructionPermitType,
  UnitPosition,
  UsageType,
  UserRole,
  UtilitiesPayer,
  VacancyStatus,
  VillaPosition,
  VillaStructureType,
};

/* ============================================================================
 * Navigation
 * ========================================================================== */

/** Sidebar section for grouping the rail (daily work → tools → system). */
export type NavGroup = "daily" | "tools" | "system";

export const NAV_GROUP_ORDER: NavGroup[] = ["daily", "tools", "system"];

export const NAV_GROUP_LABELS: Record<NavGroup, string> = {
  daily: "روزمره",
  tools: "ابزار",
  system: "سیستم",
};

/** A single item in the application sidebar. */
export interface NavItem {
  label: string;
  href: string;
  /** Lucide icon component name (imported by name in the UI layer). */
  icon: string;
  /** Module this route belongs to (used for permission checks). */
  module: PermissionModule;
  /** Sidebar section. Hidden items still keep a group for a stable IA. */
  group: NavGroup;
  /**
   * When set, the item is only shown for these roles (in addition to
   * the module VIEW permission check).
   */
  roles?: UserRole[];
  /** When true, any authenticated user may open the route. */
  alwaysAllow?: boolean;
  /**
   * Keep the entry for breadcrumbs / route access, but do not render it
   * in the sidebar (e.g. inbox — already in the top-nav bell).
   */
  hideFromSidebar?: boolean;
  /** Optional badge displayed alongside the item label (e.g. "به زودی"). */
  badge?: string;
  /** When true, the navigation item is visually disabled and prevents direct navigation. */
  disabled?: boolean;
  /** Optional nested children items for collapsible submenus. */
  children?: NavItem[];
  /** Optional KaraPardaz plan feature flag required for this route. */
  featureFlag?: AmlakFeatureFlag;
}

/** Primary sidebar navigation entries. */
export const NAV_ITEMS: NavItem[] = [
  { label: "داشبورد", href: "/dashboard", icon: "LayoutDashboard", module: PermissionModule.CUSTOMERS, group: "daily" },
  { label: "مشتریان", href: "/customers", icon: "Users", module: PermissionModule.CUSTOMERS, group: "daily" },
  { label: "املاک", href: "/properties", icon: "Building2", module: PermissionModule.PROPERTIES, group: "daily" },
  { label: "قیف و لید", href: "/leads", icon: "Kanban", module: PermissionModule.LEADS, group: "daily", featureFlag: "lead_followup" },
  { label: "پیگیری‌ها", href: "/follow-ups", icon: "BellRing", module: PermissionModule.ACTIVITIES, group: "daily", featureFlag: "lead_followup" },
  { label: "معاملات", href: "/deals", icon: "Handshake", module: PermissionModule.DEALS, group: "daily", featureFlag: "deals_commission" },
  { label: "چت همکاران", href: "/chat", icon: "MessageSquare", module: PermissionModule.CHAT, group: "daily" },
  {
    label: "صندوق اعلان",
    href: "/notifications",
    icon: "Inbox",
    module: PermissionModule.SETTINGS,
    group: "daily",
    alwaysAllow: true,
    hideFromSidebar: true,
  },
  {
    label: "دستیار هوشمند",
    href: "/assistant",
    icon: "Bot",
    module: PermissionModule.SETTINGS,
    group: "daily",
    alwaysAllow: true,
    featureFlag: "ai_chatbot",
  },
  { label: "نقشه املاک", href: "/map", icon: "MapPin", module: PermissionModule.PROPERTIES, group: "tools" },
  {
    label: "موقعیت زنده",
    href: "/live-location",
    icon: "LocateFixed",
    module: PermissionModule.USERS,
    roles: [UserRole.SUPER_ADMIN],
    group: "tools",
    featureFlag: "live_location",
  },
  { label: "جستجوی هوشمند", href: "/search", icon: "Search", module: PermissionModule.PROPERTIES, group: "tools" },
  { label: "آرشیو", href: "/archive", icon: "FolderArchive", module: PermissionModule.ACTIVITIES, group: "tools" },
  { label: "گزارش‌ها", href: "/reports", icon: "BarChart3", module: PermissionModule.REPORTS, group: "tools" },
  { label: "مارکتینگ", href: "/marketing", icon: "Megaphone", module: PermissionModule.MARKETING, group: "tools", featureFlag: "sms_marketing_basic" },
  { label: "کاربران", href: "/users", icon: "UserCog", module: PermissionModule.USERS, group: "system" },
  {
    label: "مجوزها",
    href: "/permissions",
    icon: "ShieldCheck",
    module: PermissionModule.USERS,
    roles: [UserRole.SUPER_ADMIN],
    group: "system",
  },
    {
    label: "گزارش مصرف هوش مصنوعی",
    href: "/admin/ai-usage",
    icon: "Bot",
    module: PermissionModule.REPORTS,
    roles: [UserRole.SUPER_ADMIN],
    group: "system",
    featureFlag: "ai_chatbot",
  },
  {
    label: "پشتیبانی",
    href: "/support",
    icon: "LifeBuoy",
    module: PermissionModule.SETTINGS,
    alwaysAllow: true,
    group: "system",
  },
  { label: "تنظیمات", href: "/settings", icon: "Settings", module: PermissionModule.SETTINGS, group: "system" },
  { label: "سطل زباله", href: "/trash", icon: "Trash2", module: PermissionModule.SETTINGS, alwaysAllow: true, group: "system", featureFlag: "trash" },
  {
    label: "تاریخچه فایل های حذف شده",
    href: "/admin/deletion-log",
    icon: "ScrollText",
    module: PermissionModule.USERS,
    roles: [UserRole.SUPER_ADMIN],
    group: "system",
    featureFlag: "trash",
  },

    {
    label: "تاریخچه فعالیت ها",
    href: "/activity-log",
    icon: "ScrollText",
    module: PermissionModule.REPORTS,
    roles: [UserRole.SUPER_ADMIN],
    group: "system",
    featureFlag: "activity_log",
  },
];

/* ============================================================================
 * Status → badge color mappings (Tailwind classes)
 * ========================================================================== */

export const FOLLOW_UP_STATUS_COLORS: Record<FollowUpStatus, string> = {
  [FollowUpStatus.NEW]: "badge-info",
  [FollowUpStatus.CONTACTED]: "badge-cyan",
  [FollowUpStatus.INTERESTED]: "badge-warning",
  [FollowUpStatus.NEGOTIATION]: "badge-violet",
  [FollowUpStatus.CLOSED]: "badge-success",
  [FollowUpStatus.LOST]: "badge-destructive",
};

export const PROPERTY_STATUS_COLORS: Record<PropertyStatus, string> = {
  [PropertyStatus.AVAILABLE]: "badge-success",
  [PropertyStatus.RESERVED]: "badge-warning",
  [PropertyStatus.SOLD]: "badge-destructive",
  [PropertyStatus.RENTED]: "badge-info",
  [PropertyStatus.ARCHIVED]: "badge-neutral",
  [PropertyStatus.DRAFT]: "badge-violet",
};

export const ACTIVITY_STATUS_COLORS: Record<ActivityStatus, string> = {
  [ActivityStatus.PENDING]: "badge-warning",
  [ActivityStatus.COMPLETED]: "badge-success",
  [ActivityStatus.CANCELLED]: "badge-destructive",
};

export const CAMPAIGN_STATUS_COLORS: Record<CampaignStatus, string> = {
  [CampaignStatus.DRAFT]: "badge-neutral",
  [CampaignStatus.SCHEDULED]: "badge-info",
  [CampaignStatus.SENDING]: "badge-warning",
  [CampaignStatus.COMPLETED]: "badge-success",
  [CampaignStatus.PARTIALLY_FAILED]: "badge-warning",
  [CampaignStatus.FAILED]: "badge-destructive",
  [CampaignStatus.CANCELLED]: "badge-neutral",
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  [CampaignStatus.DRAFT]: "پیش‌نویس",
  [CampaignStatus.SCHEDULED]: "زمان‌بندی‌شده",
  [CampaignStatus.SENDING]: "در حال ارسال",
  [CampaignStatus.COMPLETED]: "ارسال کامل",
  [CampaignStatus.PARTIALLY_FAILED]: "ارسال همراه با خطا",
  [CampaignStatus.FAILED]: "ارسال ناموفق",
  [CampaignStatus.CANCELLED]: "لغوشده",
};

export const RECIPIENT_STATUS_COLORS: Record<RecipientStatus, string> = {
  [RecipientStatus.PENDING]: "badge-neutral",
  [RecipientStatus.SENDING]: "badge-warning",
  [RecipientStatus.ACCEPTED]: "badge-info",
  [RecipientStatus.DELIVERED]: "badge-success",
  [RecipientStatus.UNDELIVERED]: "badge-warning",
  [RecipientStatus.FAILED]: "badge-destructive",
  [RecipientStatus.TEMPORARY_ERROR]: "badge-warning",
  [RecipientStatus.CANCELLED]: "badge-neutral",
};

export const RECIPIENT_STATUS_LABELS: Record<RecipientStatus, string> = {
  [RecipientStatus.PENDING]: "در انتظار ارسال",
  [RecipientStatus.SENDING]: "در حال ارسال",
  [RecipientStatus.ACCEPTED]: "پذیرفته‌شده",
  [RecipientStatus.DELIVERED]: "تحویل‌شده",
  [RecipientStatus.UNDELIVERED]: "تحویل‌نشده",
  [RecipientStatus.FAILED]: "ناموفق",
  [RecipientStatus.TEMPORARY_ERROR]: "خطای موقت",
  [RecipientStatus.CANCELLED]: "لغوشده",
};

export const DELIVERY_STATE_LABELS: Record<number, string> = {
  1: "رسیده به گوشی",
  2: "نرسیده به گوشی",
  3: "رسیده به مخابرات",
  4: "نرسیده به مخابرات",
  5: "رسیده به اپراتور",
  6: "ناموفق",
  7: "لیست سیاه",
  8: "نامشخص",
};

export const ACTIVITY_TYPE_COLORS: Record<ActivityType, string> = {
  [ActivityType.CALL]: "badge-info",
  [ActivityType.MEETING]: "badge-violet",
  [ActivityType.VISIT]: "badge-cyan",
  [ActivityType.REMINDER]: "badge-warning",
  [ActivityType.NOTE]: "badge-neutral",
  [ActivityType.EMAIL]: "badge-indigo",
  [ActivityType.WHATSAPP]: "badge-success",
};

export const USER_ROLE_COLORS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: "badge-destructive",
  [UserRole.MANAGER]: "badge-violet",
  [UserRole.CONSULTANT]: "badge-info",
  [UserRole.ASSISTANT]: "badge-neutral",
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
  [PropertyStatus.DRAFT]: "پیش‌نویس",
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  [PropertyType.APARTMENT]: "آپارتمان",
  /** Legacy HOUSE records share the villa label; new listings use VILLA only. */
  [PropertyType.HOUSE]: "ویلایی",
  [PropertyType.VILLA]: "ویلایی",
  [PropertyType.OFFICE]: "اداری",
  [PropertyType.SHOP]: "مغازه",
  [PropertyType.LAND]: "زمین",
  [PropertyType.OLD_BUILDING]: "کلنگی",
  [PropertyType.COMMERCIAL_RESIDENTIAL]: "تجاری مسکونی",
  [PropertyType.WHOLE_BUILDING]: "یکجا",
  [PropertyType.INDUSTRIAL]: "صنعتی",
};

/**
 * Types offered in create/edit pickers and filters.
 * HOUSE and COMMERCIAL_RESIDENTIAL remain valid stored values for legacy rows but are not selectable.
 */
export const SELECTABLE_PROPERTY_TYPES: PropertyType[] = Object.values(
  PropertyType,
).filter(
  (t) => t !== PropertyType.HOUSE && t !== PropertyType.COMMERCIAL_RESIDENTIAL,
);

/** Map legacy HOUSE to VILLA for controlled selects that omit HOUSE. */
export function selectablePropertyTypeValue(
  propertyType: PropertyType | "" | undefined,
): PropertyType | "" {
  if (!propertyType) return "";
  if (propertyType === PropertyType.HOUSE) return PropertyType.VILLA;
  return propertyType;
}

export const DEAL_TYPE_LABELS: Record<DealType, string> = {
  [DealType.SALE]: "فروش",
  [DealType.PRE_SALE]: "پیش‌فروش",
  [DealType.RENT]: "رهن و اجاره",
  [DealType.PARTICIPATION]: "مشارکت",
};

export const CONSTRUCTION_STAGE_LABELS: Record<ConstructionStage, string> = {
  [ConstructionStage.FOUNDATION]: "فونداسیون",
  [ConstructionStage.STRUCTURE]: "اسکلت",
  [ConstructionStage.ROUGH]: "سفت‌کاری",
  [ConstructionStage.FINISHING]: "نازک‌کاری",
  [ConstructionStage.FINAL]: "تکمیل",
};

export const DELIVERY_SEASON_LABELS: Record<DeliverySeason, string> = {
  [DeliverySeason.SPRING]: "بهار",
  [DeliverySeason.SUMMER]: "تابستان",
  [DeliverySeason.FALL]: "پاییز",
  [DeliverySeason.WINTER]: "زمستان",
};

/** Horizon for expectedDeliveryJalali year select (current … current+N). */
export const PRE_SALE_DELIVERY_YEAR_HORIZON = 15;

export const PRE_SALE_CONTRACT_STATUS_LABELS: Record<PreSaleContractStatus, string> = {
  [PreSaleContractStatus.NOTARIZED]: "ثبت‌شده در دفترخانه",
  [PreSaleContractStatus.PROMISSORY]: "قولنامه‌ای",
  [PreSaleContractStatus.IN_PROGRESS]: "در حال تنظیم",
};

export const RENT_CONTRACT_TYPE_LABELS: Record<RentContractType, string> = {
  [RentContractType.MORTGAGE_ONLY]: "رهن کامل",
  [RentContractType.MORTGAGE_AND_RENT]: "رهن و اجاره",
  [RentContractType.RENT_ONLY]: "اجاره خالی",
};

export const VACANCY_STATUS_LABELS: Record<VacancyStatus, string> = {
  [VacancyStatus.VACANT]: "تخلیه",
  [VacancyStatus.TENANTED]: "در اختیار مستأجر فعلی",
};

export const LEASE_DURATION_LABELS: Record<LeaseDuration, string> = {
  [LeaseDuration.SIX_MONTHS]: "۶ ماه",
  [LeaseDuration.ONE_YEAR]: "۱ سال",
  [LeaseDuration.TWO_YEARS]: "۲ سال",
  [LeaseDuration.NEGOTIABLE]: "توافقی",
};

export const FURNISHING_LABELS: Record<Furnishing, string> = {
  [Furnishing.EMPTY]: "خالی",
  [Furnishing.SEMI]: "نیمه‌مبله",
  [Furnishing.FULL]: "مبله کامل",
};

export const RENT_PAYMENT_DUE_LABELS: Record<RentPaymentDue, string> = {
  [RentPaymentDue.MONTH_START]: "اول ماه",
  [RentPaymentDue.MONTH_MID]: "وسط ماه",
  [RentPaymentDue.MONTH_END]: "آخر ماه",
};

export const PETS_ALLOWED_LABELS: Record<PetsAllowed, string> = {
  [PetsAllowed.ALLOWED]: "مجاز",
  [PetsAllowed.NOT_ALLOWED]: "غیرمجاز",
};

export const UTILITIES_PAYER_LABELS: Record<UtilitiesPayer, string> = {
  [UtilitiesPayer.TENANT]: "مستأجر",
  [UtilitiesPayer.LANDLORD]: "موجر",
  [UtilitiesPayer.SHARED]: "توافقی / مشترک",
};

export const COMMERCIAL_RENT_SUBJECT_LABELS: Record<
  CommercialRentSubject,
  string
> = {
  [CommercialRentSubject.PROPERTY]: "اجاره ملک",
  [CommercialRentSubject.GOODWILL]: "سرقفلی / حق کسب",
  [CommercialRentSubject.PROPERTY_AND_GOODWILL]: "اجاره ملک + سرقفلی",
};

export const DEAL_STATUS_LABELS: Record<DealStatus, string> = {
  [DealStatus.OPEN]: "باز",
  [DealStatus.CLOSED]: "موفق‌آمیز",
  [DealStatus.CANCELLED]: "لغوشده",
};

export const DEAL_STATUS_COLORS: Record<DealStatus, string> = {
  [DealStatus.OPEN]: "badge-info",
  [DealStatus.CLOSED]: "badge-success",
  [DealStatus.CANCELLED]: "badge-destructive",
};

export const DEAL_PARTY_ROLE_LABELS: Record<DealPartyRole, string> = {
  [DealPartyRole.BUYER]: "خریدار",
  [DealPartyRole.SELLER]: "فروشنده",
  [DealPartyRole.TENANT]: "مستأجر",
  [DealPartyRole.LANDLORD]: "موجر",
  [DealPartyRole.PARTICIPATION_PARTNER]: "شریک مشارکت",
  [DealPartyRole.GUARANTOR]: "ضامن",
  [DealPartyRole.OTHER]: "سایر",
};

export const DEAL_CONTRACT_STATUS_LABELS: Record<DealContractStatus, string> = {
  [DealContractStatus.NONE]: "بدون قرارداد",
  [DealContractStatus.DRAFT]: "پیش‌نویس",
  [DealContractStatus.SIGNED]: "امضا شده",
  [DealContractStatus.REGISTERED]: "ثبت‌شده",
};

export const DEAL_CONTRACT_KIND_LABELS: Record<DealContractKind, string> = {
  [DealContractKind.SALE_AGREEMENT]: "مبایعه‌نامه",
  [DealContractKind.LEASE]: "اجاره‌نامه",
  [DealContractKind.PRE_SALE]: "پیش‌فروش",
  [DealContractKind.PARTICIPATION]: "مشارکت",
  [DealContractKind.OTHER]: "سایر",
};

export const COMMISSION_SETTLEMENT_LABELS: Record<
  CommissionSettlementStatus,
  string
> = {
  [CommissionSettlementStatus.UNSETTLED]: "تسویه‌نشده",
  [CommissionSettlementStatus.PARTIAL]: "تسویه جزئی",
  [CommissionSettlementStatus.SETTLED]: "تسویه‌شده",
};

export const DEAL_DOCUMENT_TYPE_LABELS: Record<DealDocumentType, string> = {
  [DealDocumentType.CONTRACT]: "قرارداد",
  [DealDocumentType.ID_CARD]: "مدارک هویتی",
  [DealDocumentType.DEED_COPY]: "کپی سند",
  [DealDocumentType.RECEIPT]: "رسید",
  [DealDocumentType.OTHER]: "سایر",
};

/** Pipeline order for Kanban / filters (excluding CANCELLED as side column). */
export const DEAL_STATUS_PIPELINE: DealStatus[] = [
  DealStatus.OPEN,
  DealStatus.CLOSED,
];

export const USAGE_TYPE_LABELS: Record<UsageType, string> = {
  [UsageType.RESIDENTIAL]: "مسکونی",
  [UsageType.COMMERCIAL]: "تجاری",
  [UsageType.OFFICE]: "اداری",
  [UsageType.MIXED]: "مختلط",
  [UsageType.INDUSTRIAL]: "صنعتی",
  [UsageType.AGRICULTURAL]: "کشاورزی",
  [UsageType.SERVICE]: "خدماتی",
  [UsageType.GARDEN]: "باغی",
  [UsageType.CONSTRUCTION]: "ساختمانی",
  [UsageType.TOURISM]: "گردشگری",
  [UsageType.EDUCATIONAL]: "آموزشی",
  [UsageType.MEDICAL]: "درمانی",
  [UsageType.RELIGIOUS]: "مذهبی",
  [UsageType.PARKING]: "پارکینگ",
  [UsageType.WAREHOUSE]: "انبار",
};

/** MIXED is kept for legacy records; new writes store the real usages. */
export const SELECTABLE_USAGE_TYPES: UsageType[] = Object.values(UsageType).filter(
  (usage) => usage !== UsageType.MIXED,
);

const BUILDING_USAGES: UsageType[] = [
  UsageType.RESIDENTIAL,
  UsageType.COMMERCIAL,
  UsageType.OFFICE,
  UsageType.SERVICE,
  UsageType.EDUCATIONAL,
  UsageType.MEDICAL,
  UsageType.RELIGIOUS,
  UsageType.PARKING,
  UsageType.WAREHOUSE,
];

export const USAGE_TYPES_BY_PROPERTY_TYPE: Record<PropertyType, UsageType[]> = {
  [PropertyType.APARTMENT]: BUILDING_USAGES,
  [PropertyType.HOUSE]: BUILDING_USAGES,
  [PropertyType.VILLA]: [
    UsageType.RESIDENTIAL,
    UsageType.COMMERCIAL,
    UsageType.GARDEN,
    UsageType.AGRICULTURAL,
    UsageType.TOURISM,
    UsageType.OFFICE,
    UsageType.SERVICE,
  ],
  [PropertyType.OFFICE]: [
    UsageType.OFFICE,
    UsageType.COMMERCIAL,
    UsageType.SERVICE,
    UsageType.EDUCATIONAL,
    UsageType.MEDICAL,
  ],
  [PropertyType.SHOP]: [
    UsageType.COMMERCIAL,
    UsageType.SERVICE,
    UsageType.WAREHOUSE,
    UsageType.OFFICE,
  ],
  [PropertyType.LAND]: [
    UsageType.RESIDENTIAL,
    UsageType.COMMERCIAL,
    UsageType.INDUSTRIAL,
    UsageType.AGRICULTURAL,
    UsageType.GARDEN,
    UsageType.CONSTRUCTION,
    UsageType.TOURISM,
    UsageType.PARKING,
    UsageType.WAREHOUSE,
    UsageType.EDUCATIONAL,
    UsageType.MEDICAL,
    UsageType.RELIGIOUS,
  ],
  [PropertyType.OLD_BUILDING]: [
    UsageType.RESIDENTIAL,
    UsageType.COMMERCIAL,
    UsageType.CONSTRUCTION,
    UsageType.OFFICE,
    UsageType.WAREHOUSE,
  ],
  [PropertyType.COMMERCIAL_RESIDENTIAL]: [
    UsageType.RESIDENTIAL,
    UsageType.COMMERCIAL,
    UsageType.OFFICE,
    UsageType.SERVICE,
  ],
  [PropertyType.WHOLE_BUILDING]: BUILDING_USAGES,
  [PropertyType.INDUSTRIAL]: [
    UsageType.INDUSTRIAL,
    UsageType.WAREHOUSE,
    UsageType.SERVICE,
    UsageType.COMMERCIAL,
    UsageType.OFFICE,
  ],
};

export function allowedUsagesForPropertyType(
  propertyType: PropertyType | "" | undefined,
): UsageType[] {
  if (!propertyType) return SELECTABLE_USAGE_TYPES;
  return USAGE_TYPES_BY_PROPERTY_TYPE[propertyType] ?? SELECTABLE_USAGE_TYPES;
}

export function isUsageAllowedForPropertyType(
  propertyType: PropertyType | "" | undefined,
  usage: UsageType | "" | undefined,
): boolean {
  if (!usage) return false;
  if (usage === UsageType.MIXED) return true;
  return allowedUsagesForPropertyType(propertyType).includes(usage);
}

export function isHouseOrVilla(
  propertyType: PropertyType | "" | undefined,
): boolean {
  return propertyType === PropertyType.HOUSE || propertyType === PropertyType.VILLA;
}

/** True when a stored type matches a filter selection (VILLA also matches HOUSE). */
export function propertyTypeMatchesFilter(
  stored: PropertyType | "" | undefined,
  selected: PropertyType | "" | undefined,
): boolean {
  if (!selected) return true;
  if (selected === PropertyType.VILLA) return isHouseOrVilla(stored);
  return stored === selected;
}

export function isLand(propertyType: PropertyType | "" | undefined): boolean {
  return propertyType === PropertyType.LAND;
}

export function isShop(propertyType: PropertyType | "" | undefined): boolean {
  return propertyType === PropertyType.SHOP;
}

export function isWholeBuilding(
  propertyType: PropertyType | "" | undefined,
): boolean {
  return propertyType === PropertyType.WHOLE_BUILDING;
}

export function isIndustrial(
  propertyType: PropertyType | "" | undefined,
): boolean {
  return propertyType === PropertyType.INDUSTRIAL;
}

/**
 * Property types that may use dealType PRE_SALE
 * (Phase 3: apartment, villa/house legacy, office). Land and shop are rejected.
 */
export function supportsPreSalePropertyType(
  propertyType: PropertyType | "" | undefined,
): boolean {
  return (
    propertyType === PropertyType.APARTMENT ||
    isHouseOrVilla(propertyType) ||
    propertyType === PropertyType.OFFICE
  );
}

/** Selectable types offered when deal is PRE_SALE (HOUSE is legacy-only). */
export const PRE_SALE_SELECTABLE_PROPERTY_TYPES: PropertyType[] =
  SELECTABLE_PROPERTY_TYPES.filter(supportsPreSalePropertyType);

/**
 * Property types that may use dealType RENT
 * (Phase 1: apartment, villa/house, office, shop). Land is rejected.
 */
export function supportsRentPropertyType(
  propertyType: PropertyType | "" | undefined,
): boolean {
  return (
    propertyType === PropertyType.APARTMENT ||
    isHouseOrVilla(propertyType) ||
    propertyType === PropertyType.OFFICE ||
    propertyType === PropertyType.SHOP ||
    isIndustrial(propertyType)
  );
}

/** Selectable types when deal is RENT (hide land). */
export const RENT_SELECTABLE_PROPERTY_TYPES: PropertyType[] =
  SELECTABLE_PROPERTY_TYPES.filter(supportsRentPropertyType);

/** Residential rent: furnishing is required. */
export function requiresRentFurnishing(
  propertyType: PropertyType | "" | undefined,
): boolean {
  return (
    propertyType === PropertyType.APARTMENT || isHouseOrVilla(propertyType)
  );
}

/** Residential rent: pets select is shown (optional). Hidden for office/shop. */
export function showsRentPets(
  propertyType: PropertyType | "" | undefined,
): boolean {
  return requiresRentFurnishing(propertyType);
}

/**
 * SHOP/OFFICE RENT: commercialRentSubject is required
 * (اجاره ملک / سرقفلی / هر دو).
 */
export function requiresCommercialRentSubject(
  propertyType: PropertyType | "" | undefined,
): boolean {
  return (
    propertyType === PropertyType.SHOP || propertyType === PropertyType.OFFICE
  );
}

/** Mortgage/rent amounts relate to سرقفلی when subject is GOODWILL or both. */
export function commercialRentInvolvesGoodwill(
  subject: CommercialRentSubject | "" | undefined,
): boolean {
  return (
    subject === CommercialRentSubject.GOODWILL ||
    subject === CommercialRentSubject.PROPERTY_AND_GOODWILL
  );
}

/** True when rent contract shape includes a monthly rent amount. */
export function rentContractHasMonthlyRent(
  rentContractType: RentContractType | "" | undefined,
): boolean {
  return (
    rentContractType === RentContractType.MORTGAGE_AND_RENT ||
    rentContractType === RentContractType.RENT_ONLY
  );
}

/** True when the type uses a unit stack (unit number / floors) under pre-sale. */
export function preSaleUsesUnitStack(
  propertyType: PropertyType | "" | undefined,
): boolean {
  return (
    propertyType === PropertyType.APARTMENT ||
    propertyType === PropertyType.OFFICE
  );
}

/**
 * Pre-sale listing: supported type + dealType PRE_SALE.
 * listingMode is optional legacy/display fallback (synced from deal type on save).
 */
export function isPreSaleListing(
  propertyType: PropertyType | "" | undefined,
  dealType: DealType | "" | undefined,
  listingMode?: ListingMode | "" | undefined,
): boolean {
  if (!supportsPreSalePropertyType(propertyType)) return false;
  if (dealType === DealType.PRE_SALE) return true;
  return listingMode === ListingMode.PRE_SALE;
}

export function villaShowsElevator(
  structure: VillaStructureType | "" | undefined,
): boolean {
  return (
    structure === VillaStructureType.DUPLEX ||
    structure === VillaStructureType.TRIPLEX ||
    structure === VillaStructureType.APARTMENT_STYLE
  );
}

export function villaShowsGuard(
  structure: VillaStructureType | "" | undefined,
): boolean {
  return structure === VillaStructureType.TOWNHOUSE;
}

export const BUILDING_YEAR_SPAN = 20;

/** @deprecated Prefer Jalali construction year strings via `buildingYearOptions`. */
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
  [ArchitectureStyle.RAW]: "خام",
  [ArchitectureStyle.OTHER]: "سایر",
};

export const FACADE_MATERIAL_LABELS: Record<FacadeMaterial, string> = {
  [FacadeMaterial.STONE]: "سنگ",
  [FacadeMaterial.BRICK]: "آجر",
  [FacadeMaterial.FIRE_BRICK]: "آجر نسوز",
  [FacadeMaterial.COMPOSITE]: "کامپوزیت",
  [FacadeMaterial.CEMENT]: "سیمان",
  [FacadeMaterial.WASHED_CEMENT]: "سیمان شسته",
  [FacadeMaterial.GLASS]: "شیشه",
  [FacadeMaterial.CERAMIC]: "سرامیک",
  [FacadeMaterial.THERMOWOOD]: "ترمووود",
  [FacadeMaterial.ROMAN]: "رومی",
  [FacadeMaterial.MODERN]: "مدرن",
  [FacadeMaterial.CLASSIC]: "کلاسیک",
  [FacadeMaterial.NEOCLASSIC]: "نئوکلاسیک",
  [FacadeMaterial.TRADITIONAL]: "سنتی",
  [FacadeMaterial.MINIMAL]: "مینیمال",
  [FacadeMaterial.MIXED]: "ترکیبی",
};

export const FLOORING_TYPE_LABELS: Record<FlooringType, string> = {
  [FlooringType.CERAMIC]: "سرامیک",
  [FlooringType.PARQUET]: "پارکت",
  [FlooringType.READY_FOR_PARQUET]: "آماده به پارکت",
  [FlooringType.STONE]: "سنگ",
  [FlooringType.LAMINATE]: "لمینت",
  [FlooringType.EPOXY]: "اپوکسی",
  [FlooringType.CARPET]: "موکت",
  [FlooringType.OTHER]: "سایر",
};

export const CABINET_TYPE_LABELS: Record<CabinetType, string> = {
  [CabinetType.MDF]: "ام‌دی‌اف",
  [CabinetType.WOOD]: "چوب",
  [CabinetType.HIGH_GLOSS]: "هایگلاس",
  [CabinetType.METAL]: "فلزی",
  [CabinetType.ENZO]: "انزو",
  [CabinetType.NONE]: "ندارد",
};

export const ELEVATOR_TYPE_LABELS: Record<ElevatorType, string> = {
  [ElevatorType.AUTOMATIC]: "اتوماتیک",
  [ElevatorType.HYDRAULIC]: "فشاری",
  [ElevatorType.TRACTION]: "کششی",
  [ElevatorType.PANORAMIC]: "پانوراما",
  [ElevatorType.OTHER]: "سایر",
};

export const PROPERTY_CONDITION_LABELS: Record<PropertyCondition, string> = {
  [PropertyCondition.EXCELLENT]: "عالی",
  [PropertyCondition.GOOD]: "خوب",
  [PropertyCondition.AVERAGE]: "متوسط",
  [PropertyCondition.NEEDS_RENOVATION]: "نیاز به بازسازی",
  [PropertyCondition.UNDER_CONSTRUCTION]: "در حال ساخت",
  [PropertyCondition.RAW]: "خام",
  [PropertyCondition.FULL]: "فول",
  [PropertyCondition.SEMI_FULL]: "نیمه فول",
  [PropertyCondition.DILAPIDATED]: "کلنگی",
  [PropertyCondition.HABITABLE]: "قابل نشیمن",
  [PropertyCondition.NEWLY_BUILT]: "نوساز",
};

/** Shared condition options for every listing type. */
export const BASE_PROPERTY_CONDITIONS: PropertyCondition[] = [
  PropertyCondition.EXCELLENT,
  PropertyCondition.GOOD,
  PropertyCondition.AVERAGE,
  PropertyCondition.NEEDS_RENOVATION,
  PropertyCondition.UNDER_CONSTRUCTION,
];

/** Finish-level options shown only for apartments. */
export const APARTMENT_CONDITION_EXTRAS: PropertyCondition[] = [
  PropertyCondition.RAW,
  PropertyCondition.FULL,
  PropertyCondition.SEMI_FULL,
];

/** Building-state options shown for villa / detached house. */
export const VILLA_CONDITION_EXTRAS: PropertyCondition[] = [
  PropertyCondition.DILAPIDATED,
  PropertyCondition.HABITABLE,
  PropertyCondition.NEWLY_BUILT,
];

function uniqueConditions(values: PropertyCondition[]): PropertyCondition[] {
  const out: PropertyCondition[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) continue;
    seen.add(value);
    out.push(value);
  }
  return out;
}

export function allowedConditionsForPropertyType(
  propertyType: PropertyType | "" | undefined,
): PropertyCondition[] {
  switch (propertyType) {
    case PropertyType.APARTMENT:
      return uniqueConditions([...APARTMENT_CONDITION_EXTRAS, ...BASE_PROPERTY_CONDITIONS]);
    case PropertyType.VILLA:
    case PropertyType.HOUSE:
      return uniqueConditions([...VILLA_CONDITION_EXTRAS, ...BASE_PROPERTY_CONDITIONS]);
    case PropertyType.OFFICE:
    case PropertyType.SHOP:
    case PropertyType.LAND:
    case PropertyType.INDUSTRIAL:
      return [...BASE_PROPERTY_CONDITIONS];
    default:
      return uniqueConditions([
        ...APARTMENT_CONDITION_EXTRAS,
        ...VILLA_CONDITION_EXTRAS,
        ...BASE_PROPERTY_CONDITIONS,
      ]);
  }
}

export function isConditionAllowedForPropertyType(
  propertyType: PropertyType | "" | undefined,
  condition: PropertyCondition | "" | undefined,
): boolean {
  if (!condition) return false;
  return allowedConditionsForPropertyType(propertyType).includes(condition);
}

export const UNIT_POSITION_LABELS: Record<UnitPosition, string> = {
  [UnitPosition.NORTH]: "شمالی",
  [UnitPosition.SOUTH]: "جنوبی",
  [UnitPosition.EAST]: "شرقی",
  [UnitPosition.WEST]: "غربی",
  [UnitPosition.TWO_FRONT]: "دوکله",
  [UnitPosition.CORNER]: "نبش",
  [UnitPosition.THREE_CORNER]: "سه نبش",
  [UnitPosition.CENTER]: "میانی",
};

/** Geometric unit positions shown in the form (cardinal directions live in PropertyOrientation). */
export const UNIT_POSITION_FORM_VALUES: UnitPosition[] = [
  UnitPosition.CENTER,
  UnitPosition.TWO_FRONT,
  UnitPosition.CORNER,
  UnitPosition.THREE_CORNER,
];

export const PROPERTY_ORIENTATION_LABELS: Record<PropertyOrientation, string> = {
  [PropertyOrientation.NORTH]: "شمالی",
  [PropertyOrientation.SOUTH]: "جنوبی",
  [PropertyOrientation.EAST]: "شرقی",
  [PropertyOrientation.WEST]: "غربی",
  [PropertyOrientation.NORTH_SOUTH]: "شمالی - جنوبی",
  [PropertyOrientation.EAST_WEST]: "شرقی - غربی",
};

/** Cardinal orientation choices for standard parcels/buildings. */
export const CARDINAL_ORIENTATION_OPTIONS: PropertyOrientation[] = [
  PropertyOrientation.NORTH,
  PropertyOrientation.SOUTH,
  PropertyOrientation.EAST,
  PropertyOrientation.WEST,
];

/** Orientation choices shown when a property is دوکله (two-front). */
export const DUAL_FRONT_ORIENTATION_OPTIONS: PropertyOrientation[] = [
  PropertyOrientation.NORTH,
  PropertyOrientation.SOUTH,
  PropertyOrientation.EAST,
  PropertyOrientation.WEST,
  PropertyOrientation.NORTH_SOUTH,
  PropertyOrientation.EAST_WEST,
];

/** Maps legacy TWO_CORNER ("دونبش") stored values to CORNER ("نبش"). */
export function normalizeLegacyCornerPlacement<T extends string>(value: T | "" | undefined): T | "" {
  if (!value) return "";
  return (value === "TWO_CORNER" ? "CORNER" : value) as T;
}

export const VILLA_STRUCTURE_TYPE_LABELS: Record<VillaStructureType, string> = {
  [VillaStructureType.INDEPENDENT]: "ویلایی مستقل",
  [VillaStructureType.TOWNHOUSE]: "شهرکی",
  [VillaStructureType.DUPLEX]: "دوبلکس",
  [VillaStructureType.TRIPLEX]: "تریبلکس",
  [VillaStructureType.APARTMENT_STYLE]: "آپارتمانی",
};

export const INDUSTRIAL_STRUCTURE_TYPE_LABELS: Record<
  IndustrialStructureType,
  string
> = {
  [IndustrialStructureType.SHED]: "سوله",
  [IndustrialStructureType.WORKSHOP]: "کارگاه",
  [IndustrialStructureType.FACTORY]: "کارخانه",
  [IndustrialStructureType.WAREHOUSE]: "انبار",
  [IndustrialStructureType.COLD_STORAGE]: "سردخانه",
};

export const VILLA_POSITION_LABELS: Record<VillaPosition, string> = {
  [VillaPosition.TWO_FRONT]: "دوکله",
  [VillaPosition.CORNER]: "نبش",
  [VillaPosition.THREE_CORNER]: "سه نبش",
};

export const LAND_PLACEMENT_LABELS: Record<LandPlacement, string> = {
  [LandPlacement.ONE_SIDE]: "یک‌بر",
  [LandPlacement.TWO_FRONT]: "دوکله",
  [LandPlacement.CORNER]: "نبش",
  [LandPlacement.THREE_CORNER]: "سه نبش",
};

export const LAND_USE_TYPE_LABELS: Record<LandUseType, string> = {
  [LandUseType.RESIDENTIAL]: "مسکونی",
  [LandUseType.COMMERCIAL]: "تجاری",
  [LandUseType.OFFICE]: "اداری",
  [LandUseType.MIXED]: "مختلط",
  [LandUseType.GARDEN_RESIDENTIAL]: "باغ‌مسکونی",
};

export const LAND_SUITABILITY_LABELS: Record<LandSuitability, string> = {
  [LandSuitability.APARTMENT_BUILD]: "ساخت آپارتمان",
  [LandSuitability.VILLA_BUILD]: "ساخت ویلا",
  [LandSuitability.INVESTMENT]: "سرمایه‌گذاری",
  [LandSuitability.ADJACENT_MERGE]: "تجمیع با ملک مجاور",
  [LandSuitability.SHOP_BUILD]: "ساخت مغازه",
  [LandSuitability.COMMERCIAL_COMPLEX]: "مجتمع تجاری",
  [LandSuitability.OFFICE_BUILD]: "ساخت ساختمان اداری",
  [LandSuitability.CLINIC]: "کلینیک و مطب",
  [LandSuitability.APT_COMMERCIAL_GF]: "آپارتمان با همکف تجاری",
  [LandSuitability.MIXED_COMPLEX]: "مجتمع مختلط",
  [LandSuitability.GARDEN_KEEP]: "نگهداری باغ",
};

/** Suitability options allowed for each land zoning use. */
export const LAND_SUITABILITIES_BY_USE: Record<LandUseType, LandSuitability[]> = {
  [LandUseType.RESIDENTIAL]: [
    LandSuitability.APARTMENT_BUILD,
    LandSuitability.VILLA_BUILD,
    LandSuitability.INVESTMENT,
    LandSuitability.ADJACENT_MERGE,
  ],
  [LandUseType.COMMERCIAL]: [
    LandSuitability.SHOP_BUILD,
    LandSuitability.COMMERCIAL_COMPLEX,
    LandSuitability.INVESTMENT,
    LandSuitability.ADJACENT_MERGE,
  ],
  [LandUseType.OFFICE]: [
    LandSuitability.OFFICE_BUILD,
    LandSuitability.CLINIC,
    LandSuitability.INVESTMENT,
    LandSuitability.ADJACENT_MERGE,
  ],
  [LandUseType.MIXED]: [
    LandSuitability.APT_COMMERCIAL_GF,
    LandSuitability.MIXED_COMPLEX,
    LandSuitability.INVESTMENT,
    LandSuitability.ADJACENT_MERGE,
  ],
  [LandUseType.GARDEN_RESIDENTIAL]: [
    LandSuitability.VILLA_BUILD,
    LandSuitability.GARDEN_KEEP,
    LandSuitability.INVESTMENT,
  ],
};

export const SHOP_FLOOR_LABELS: Record<ShopFloor, string> = {
  [ShopFloor.GROUND]: "همکف",
  [ShopFloor.BASEMENT]: "زیرزمین",
  [ShopFloor.MEZZANINE]: "نیم‌طبقه",
  [ShopFloor.UPPER]: "طبقه بالا",
};

export const SHOP_PLACEMENT_LABELS: Record<ShopPlacement, string> = {
  [ShopPlacement.MAIN_STREET]: "بر خیابان اصلی",
  [ShopPlacement.ALLEY]: "داخل کوچه",
  [ShopPlacement.CORNER]: "نبش",
  [ShopPlacement.THREE_CORNER]: "سه نبش",
  [ShopPlacement.MALL]: "داخل پاساژ یا مجتمع",
};

export const SHOP_TENURE_LABELS: Record<ShopTenure, string> = {
  [ShopTenure.OWNERSHIP]: "ملکی",
  [ShopTenure.GOODWILL]: "سرقفلی",
  [ShopTenure.BUSINESS_RIGHT]: "حق کسب و پیشه",
};

export const SHOP_OCCUPANCY_LABELS: Record<ShopOccupancy, string> = {
  [ShopOccupancy.VACANT]: "تخلیه",
  [ShopOccupancy.TENANTED]: "دارای مستأجر",
  [ShopOccupancy.OPERATING]: "در حال فعالیت",
};

export const CONSTRUCTION_PERMIT_LABELS: Record<ConstructionPermitType, string> = {
  [ConstructionPermitType.NONE]: "بدون پروانه",
  [ConstructionPermitType.BUILDING]: "پروانه ساختمانی",
  [ConstructionPermitType.DEMOLITION_REBUILD]: "پروانه تخریب و بازسازی",
  [ConstructionPermitType.EXTRA_STORY]: "پروانه اضافه اشکوب",
  [ConstructionPermitType.CONVERSION]: "پروانه تبدیل",
  [ConstructionPermitType.REPAIR]: "پروانه تغییرات تعمیرات",
  [ConstructionPermitType.RENEWAL]: "پروانه تمدید",
  [ConstructionPermitType.PLAN_CHANGE]: "پروانه تغییر نقشه",
  [ConstructionPermitType.CANCELLATION]: "پروانه ابطال",
  [ConstructionPermitType.ENGINEER_CHANGE]: "پروانه تعویض مهندس ناظر یا مجری",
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
  [DeedStatus.FIVE_SHEET]: "سند منقوله‌دار",
  [DeedStatus.ABSOLUTE]: "سند طلق (بدون ریشه)",
  [DeedStatus.ENDOWMENT_ROOT]: "سند اوقافی",
  [DeedStatus.PROMISSORY]: "قولنامه‌ای",
  [DeedStatus.JOINT]: "سند مشاع",
  [DeedStatus.UNDER_TRANSFER]: "در حال انتقال",
};

/** Wizard / validation label for deedStatuses. Shops clarify vs tenure (نوع حق). */
export function deedStatusesFieldLabel(
  propertyType: PropertyType | "" | undefined,
): string {
  return isShop(propertyType) ? "وضعیت سند / مدرک" : "وضعیت سند";
}

/** Detail / sheet row label for deedStatuses. */
export function deedStatusesDisplayLabel(
  propertyType: PropertyType | "" | undefined,
): string {
  return isShop(propertyType) ? "وضعیت سند / مدرک" : "سند";
}

/** Deed options shown in the wizard; ABSOLUTE is kept only for legacy records. */
export const DEED_STATUS_FORM_VALUES: DeedStatus[] = Object.values(DeedStatus).filter(
  (status) => status !== DeedStatus.ABSOLUTE,
);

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
  [LandPosition.TWO_FRONT]: "دوکله",
  [LandPosition.CORNER]: "نبش",
  [LandPosition.THREE_CORNER]: "سه نبش",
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

/** Province → cities map sourced from city.txt */
export const IRAN_PROVINCE_CITIES: Record<string, string[]> =
  iranCitiesMap as Record<string, string[]>;

/** All provinces from city.txt (sorted). */
export const IRAN_PROVINCE_NAMES: string[] = Object.keys(IRAN_PROVINCE_CITIES).sort(
  (a, b) => a.localeCompare(b, "fa"),
);

export function getCitiesForProvince(province: string): string[] {
  if (!province) return [];
  const exact = IRAN_PROVINCE_CITIES[province];
  if (exact) return exact;
  const key = Object.keys(IRAN_PROVINCE_CITIES).find(
    (k) => k.trim() === province.trim(),
  );
  return key ? IRAN_PROVINCE_CITIES[key] : [];
}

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
    items: ["کولر آبی", "بخاری", "آبگرمکن", "چیلر", "داکت اسپلیت", "شوفاژ", "کولر گازی", "پکیج"],
  },
  {
    title: "آشپزخانه و سرویس",
    items: [
      "گاز رومیزی",
      "هود",
      "فر توکار",
      "سینک دولگنه",
      "سرویس فرنگی",
      "سرویس ایرانی",
      "جکوزی واحد",
      "آشپزخانه سرد و گرم",
    ],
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
      "شوتینگ زباله",
    ],
  },
];

const HVAC_AMENITY_GROUP = AMENITY_GROUPS[2];
const KITCHEN_AMENITY_GROUP = AMENITY_GROUPS[3];

/** Amenities typical of Iranian house / villa listings. */
export const VILLA_AMENITY_GROUPS: { title: string; items: string[] }[] = [
  {
    title: "محوطه و فضای باز",
    items: [
      "استخر اختصاصی",
      "جکوزی فضای باز",
      "آلاچیق",
      "باربیکیو",
      "باغ",
      "فضای سبز",
      "حیاط خلوت",
      "سیستم آبیاری",
      "روف‌گاردن",
    ],
  },
  {
    title: "امنیت و تاسیسات محوطه",
    items: [
      "نگهبانی شهرک",
      "درب ریموت",
      "دوربین مداربسته",
      "دیوارکشی",
      "چاه آب",
      "موتورخانه",
      "فیبر نوری",
    ],
  },
  HVAC_AMENITY_GROUP,
  KITCHEN_AMENITY_GROUP,
];

/** Core shop amenity labels used by SHOP_AMENITY_GROUPS. */
export const SHOP_DETAIL_AMENITIES = [
  "کرکره برقی",
  "ویترین",
  "انباری",
  "سرویس بهداشتی",
  "گاز",
  "برق سه‌فاز",
] as const;

/** Amenities typical of shop listings. */
export const SHOP_AMENITY_GROUPS: { title: string; items: string[] }[] = [
  {
    title: "ویژگی‌های مغازه",
    items: [...SHOP_DETAIL_AMENITIES, "دوربین", "کولر"],
  },
];

/** Utilities and lot features for urban land files. */
export const LAND_AMENITY_GROUPS: { title: string; items: string[] }[] = [
  {
    title: "انشعابات",
    items: ["آب", "برق", "گاز", "تلفن"],
  },
  {
    title: "محوطه",
    items: ["دیوارکشی", "درب ورودی", "چاه آب", "درخت و باغچه"],
  },
];

const LAND_GARDEN_AMENITY_GROUPS: { title: string; items: string[] }[] = [
  {
    title: "انشعابات",
    items: ["آب", "برق", "گاز", "تلفن"],
  },
  {
    title: "محوطه",
    items: ["دیوارکشی", "درب ورودی", "چاه آب", "قنات", "درخت و باغچه"],
  },
];

export function landAmenityGroups(
  landUseType?: LandUseType | "" | null,
): { title: string; items: string[] }[] {
  if (landUseType === LandUseType.GARDEN_RESIDENTIAL) {
    return LAND_GARDEN_AMENITY_GROUPS;
  }
  return LAND_AMENITY_GROUPS;
}

/** Industrial facility utilities and operational features (omits برق سه‌فاز; tracked via hasThreePhasePower). */
export const INDUSTRIAL_AMENITY_GROUPS: { title: string; items: string[] }[] = [
  {
    title: "انشعابات صنعتی",
    items: ["گاز فشار قوی", "آب صنعتی", "تلفن"],
  },
  {
    title: "تجهیزات و دسترسی",
    items: [
      "جرثقیل سقفی",
      "باسکول",
      "دسترسی تریلی",
      "رمپ بارگیری",
      "سیستم اطفاء حریق",
      "دوربین مداربسته",
      "نگهبانی ۲۴ ساعته",
      "فضای اداری / کارگری",
      "کف بتنی / اپوکسی",
    ],
  },
];

export function amenityGroupsForPropertyType(
  propertyType: PropertyType | "" | undefined,
  landUseType?: LandUseType | "" | null,
): { title: string; items: string[] }[] {
  if (isShop(propertyType)) return SHOP_AMENITY_GROUPS;
  if (isLand(propertyType)) return landAmenityGroups(landUseType);
  if (isHouseOrVilla(propertyType)) return VILLA_AMENITY_GROUPS;
  if (isIndustrial(propertyType)) return INDUSTRIAL_AMENITY_GROUPS;
  return AMENITY_GROUPS;
}

export const CUSTOMER_ROLE_LABELS: Record<CustomerRole, string> = {
  [CustomerRole.BUYER]: "خریدار",
  [CustomerRole.SELLER]: "فروشنده",
  [CustomerRole.TENANT]: "مستأجر",
  [CustomerRole.LANDLORD]: "مؤجر",
  [CustomerRole.INVESTOR]: "سرمایه‌گذار",
  [CustomerRole.PARTICIPATION_PARTNER]: "شریک مشارکت",
};

/** @deprecated Use `CUSTOMER_ROLE_LABELS`. */
export const CUSTOMER_TYPE_LABELS = CUSTOMER_ROLE_LABELS;

export const LEAD_INTENT_LABELS: Record<LeadIntent, string> = {
  [LeadIntent.BUY]: "خرید",
  [LeadIntent.RENT]: "اجاره",
};

/** Funnel stage labels (same as follow-up status labels). */
export const LEAD_STAGE_LABELS = FOLLOW_UP_STATUS_LABELS;

/** گزینه‌های پیش‌فرض منبع ورودی سرنخ (لید) */
export const LEAD_SOURCE_OPTIONS = [
  "دیوار",
  "شیپور",
  "تماس تلفنی مستقیم",
  "مراجعه حضوری به دفتر",
  "بیلبورد و تبلیغات محیطی",
  "معرفی مشتریان و همکاران",
  "شبکه‌های اجتماعی (اینستاگرام / تلگرام)",
  "وب‌سایت",
  "پیامک تبلیغاتی",
  "سایر",
] as const;

/** نقشه‌برداری شناسه‌ها و کدهای انگلیسی یا سیستمی به عناوین فارسی منبع لید */
export const LEAD_SOURCE_LABELS: Record<string, string> = {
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

export { formatLeadSource } from "@/utils/format";

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: "مدیر ارشد",
  [UserRole.MANAGER]: "مدیر",
  [UserRole.CONSULTANT]: "کارشناس فروش",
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
  [PermissionAction.PRINT]: "چاپ",
  [PermissionAction.REASSIGN]: "انتقال مالکیت",
  [PermissionAction.VIEW_ORG]: "گزارش سازمانی",
};

export const PERMISSION_MODULE_LABELS: Record<PermissionModule, string> = {
  [PermissionModule.CUSTOMERS]: "مشتریان",
  [PermissionModule.PROPERTIES]: "املاک",
  [PermissionModule.ACTIVITIES]: "فعالیت‌ها",
  [PermissionModule.LEADS]: "قیف و لید",
  [PermissionModule.DEALS]: "معاملات",
  [PermissionModule.REPORTS]: "گزارش‌ها",
  [PermissionModule.USERS]: "کاربران",
  [PermissionModule.SETTINGS]: "تنظیمات",
  [PermissionModule.CHAT]: "چت همکاران",
  [PermissionModule.MARKETING]: "مارکتینگ",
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

export const ACTIVITY_OUTCOME_LABELS: Record<ActivityOutcome, string> = {
  [ActivityOutcome.CONNECTED]: "برقرار شد",
  [ActivityOutcome.NO_ANSWER]: "بدون پاسخ",
  [ActivityOutcome.INTERESTED]: "علاقه نشان داد",
  [ActivityOutcome.NOT_INTERESTED]: "تمایلی نداشت",
  [ActivityOutcome.RESCHEDULED]: "زمان‌بندی مجدد",
  [ActivityOutcome.VISIT_DONE]: "بازدید انجام شد",
  [ActivityOutcome.CALLBACK_REQUESTED]: "درخواست تماس مجدد",
};

/** Outcome required when completing these activity types. */
export const ACTIVITY_OUTCOME_REQUIRED_TYPES: ReadonlySet<ActivityType> = new Set([
  ActivityType.CALL,
  ActivityType.MEETING,
  ActivityType.VISIT,
]);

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
  [SettingCategory.GENERAL]: "badge-neutral",
  [SettingCategory.NOTIFICATION]: "badge-warning",
  [SettingCategory.APPEARANCE]: "badge-violet",
  [SettingCategory.INTEGRATION]: "badge-cyan",
  [SettingCategory.SECURITY]: "badge-destructive",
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
  [ArchiveCategory.DOCUMENT]: "badge-info",
  [ArchiveCategory.CONTRACT]: "badge-violet",
  [ArchiveCategory.IMAGE]: "badge-success",
  [ArchiveCategory.CUSTOMER]: "badge-warning",
  [ArchiveCategory.PROPERTY]: "badge-cyan",
};

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  [TicketStatus.OPEN]: "باز",
  [TicketStatus.IN_PROGRESS]: "در حال بررسی",
  [TicketStatus.ANSWERED]: "پاسخ داده شد",
  [TicketStatus.RESOLVED]: "حل شده",
  [TicketStatus.CLOSED]: "بسته شده",
};

export const TICKET_STATUS_COLORS: Record<TicketStatus, string> = {
  [TicketStatus.OPEN]: "badge-info",
  [TicketStatus.IN_PROGRESS]: "badge-warning",
  [TicketStatus.ANSWERED]: "badge-cyan",
  [TicketStatus.RESOLVED]: "badge-success",
  [TicketStatus.CLOSED]: "badge-neutral",
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  [TicketPriority.LOW]: "کم",
  [TicketPriority.MEDIUM]: "متوسط",
  [TicketPriority.HIGH]: "زیاد",
  [TicketPriority.URGENT]: "فوری",
};

export const TICKET_PRIORITY_COLORS: Record<TicketPriority, string> = {
  [TicketPriority.LOW]: "badge-neutral",
  [TicketPriority.MEDIUM]: "badge-info",
  [TicketPriority.HIGH]: "badge-warning",
  [TicketPriority.URGENT]: "badge-destructive",
};
