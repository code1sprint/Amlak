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
  DeliveryStatus,
  ElevatorType,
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
  VillaPosition,
  VillaStructureType,
} from "@/types";
import iranCitiesMap from "@/constants/iran-cities.json";

export {
  ActivityStatus,
  ActivityType,
  ArchitectureStyle,
  BuildingAge,
  CabinetType,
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
  DeliveryStatus,
  ElevatorType,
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
  VillaPosition,
  VillaStructureType,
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
  /**
   * When set, the item is only shown for these roles (in addition to
   * the module VIEW permission check).
   */
  roles?: UserRole[];
  /** When true, any authenticated user may open the route. */
  alwaysAllow?: boolean;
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
  { label: "قیف و لید", href: "/leads", icon: "Kanban", module: PermissionModule.LEADS },
  { label: "معاملات", href: "/deals", icon: "Handshake", module: PermissionModule.DEALS },
  { label: "سطل زباله", href: "/trash", icon: "Trash2", module: PermissionModule.SETTINGS, alwaysAllow: true },
  {
    label: "لاگ حذف",
    href: "/admin/deletion-log",
    icon: "ScrollText",
    module: PermissionModule.USERS,
    roles: [UserRole.SUPER_ADMIN],
  },
  { label: "گزارش‌ها", href: "/reports", icon: "BarChart3", module: PermissionModule.REPORTS },
  { label: "کاربران", href: "/users", icon: "UserCog", module: PermissionModule.USERS },
  {
    label: "مجوزها",
    href: "/permissions",
    icon: "ShieldCheck",
    module: PermissionModule.USERS,
    roles: [UserRole.SUPER_ADMIN],
  },
  { label: "پشتیبانی", href: "/support", icon: "LifeBuoy", module: PermissionModule.SETTINGS },
  { label: "تنظیمات", href: "/settings", icon: "Settings", module: PermissionModule.SETTINGS },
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

export const DEAL_STATUS_LABELS: Record<DealStatus, string> = {
  [DealStatus.DRAFT]: "پیش‌نویس",
  [DealStatus.ACTIVE_NEGOTIATION]: "مذاکره فعال",
  [DealStatus.AGREED]: "توافق‌شده",
  [DealStatus.CONTRACT_PENDING]: "در حال قرارداد",
  [DealStatus.UNDER_CONTRACT]: "قرارداد در جریان",
  [DealStatus.CLOSED]: "نهایی‌شده",
  [DealStatus.CANCELLED]: "لغوشده",
};

export const DEAL_STATUS_COLORS: Record<DealStatus, string> = {
  [DealStatus.DRAFT]: "badge-neutral",
  [DealStatus.ACTIVE_NEGOTIATION]: "badge-info",
  [DealStatus.AGREED]: "badge-cyan",
  [DealStatus.CONTRACT_PENDING]: "badge-warning",
  [DealStatus.UNDER_CONTRACT]: "badge-violet",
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
  DealStatus.DRAFT,
  DealStatus.ACTIVE_NEGOTIATION,
  DealStatus.AGREED,
  DealStatus.CONTRACT_PENDING,
  DealStatus.UNDER_CONTRACT,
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
  [FlooringType.READY_FOR_PARQUET]: "آماده به پارکت",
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
  [UnitPosition.CORNER]: "نبش",
  [UnitPosition.CENTER]: "میانی",
};

export const VILLA_STRUCTURE_TYPE_LABELS: Record<VillaStructureType, string> = {
  [VillaStructureType.INDEPENDENT]: "ویلایی مستقل",
  [VillaStructureType.TOWNHOUSE]: "شهرکی",
  [VillaStructureType.DUPLEX]: "دوبلکس",
  [VillaStructureType.TRIPLEX]: "تریبلکس",
  [VillaStructureType.APARTMENT_STYLE]: "آپارتمانی",
};

export const VILLA_POSITION_LABELS: Record<VillaPosition, string> = {
  [VillaPosition.TWO_FRONT]: "دوکله",
  [VillaPosition.TWO_CORNER]: "دونبش",
  [VillaPosition.THREE_CORNER]: "سه نبش",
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

/** Deed options shown in the wizard; ABSOLUTE is kept only for legacy records. */
export const DEED_STATUS_FORM_VALUES: DeedStatus[] = Object.values(DeedStatus).filter(
  (status) => status !== DeedStatus.ABSOLUTE,
);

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

export function amenityGroupsForPropertyType(
  propertyType: PropertyType | "" | undefined,
): { title: string; items: string[] }[] {
  return isHouseOrVilla(propertyType) ? VILLA_AMENITY_GROUPS : AMENITY_GROUPS;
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
  [PermissionAction.COPY]: "کپی",
  [PermissionAction.PRINT]: "چاپ",
  [PermissionAction.REASSIGN]: "انتقال مالکیت",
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
  [TicketStatus.RESOLVED]: "حل شده",
  [TicketStatus.CLOSED]: "بسته شده",
};

export const TICKET_STATUS_COLORS: Record<TicketStatus, string> = {
  [TicketStatus.OPEN]: "badge-info",
  [TicketStatus.IN_PROGRESS]: "badge-warning",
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
