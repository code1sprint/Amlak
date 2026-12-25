/**
 * AMLAK Real Estate CRM — Core Domain Types
 * ------------------------------------------
 * Strongly-typed interfaces and enumerations for all entities in the system.
 * No `any` types are used; all domain shapes are explicitly defined.
 */

/* ============================================================================
 * Enums (string-based for readability & JSON serialization safety)
 * ========================================================================== */

/**
 * Active roles a customer may hold simultaneously.
 * Replaces the old single-value `CustomerType`.
 */
export enum CustomerRole {
  BUYER = "BUYER",
  SELLER = "SELLER",
  TENANT = "TENANT",
  LANDLORD = "LANDLORD",
  INVESTOR = "INVESTOR",
  PARTICIPATION_PARTNER = "PARTICIPATION_PARTNER",
}

/** @deprecated Use `CustomerRole`. Kept as alias during migration. */
export const CustomerType = CustomerRole;
export type CustomerType = CustomerRole;

/** Demand-side intent on a Lead (funnel item). */
export enum LeadIntent {
  BUY = "BUY",
  RENT = "RENT",
}

/** Physical / legal category of a real-estate listing. */
export enum PropertyType {
  APARTMENT = "APARTMENT",
  HOUSE = "HOUSE",
  VILLA = "VILLA",
  OFFICE = "OFFICE",
  SHOP = "SHOP",
  LAND = "LAND",
  OLD_BUILDING = "OLD_BUILDING",
  COMMERCIAL_RESIDENTIAL = "COMMERCIAL_RESIDENTIAL",
  WHOLE_BUILDING = "WHOLE_BUILDING",
  INDUSTRIAL = "INDUSTRIAL",
}

/**
 * Lifecycle stage of a follow-up task OR a Lead funnel (`Lead.stage`).
 * Lead stages reuse these values for a smooth migration from the old
 * `Customer.followUpStatus` field.
 */
export enum FollowUpStatus {
  NEW = "NEW",
  CONTACTED = "CONTACTED",
  INTERESTED = "INTERESTED",
  NEGOTIATION = "NEGOTIATION",
  CLOSED = "CLOSED",
  LOST = "LOST",
}

/** Alias for Lead funnel stage (same values as `FollowUpStatus`). */
export type LeadStage = FollowUpStatus;
export const LeadStage = FollowUpStatus;

/** Availability of a property on the market. */
export enum PropertyStatus {
  AVAILABLE = "AVAILABLE",
  RESERVED = "RESERVED",
  SOLD = "SOLD",
  RENTED = "RENTED",
  ARCHIVED = "ARCHIVED",
  DRAFT = "DRAFT",
}

/** Transaction / listing deal type on a property form. */
export enum DealType {
  SALE = "SALE",
  PRE_SALE = "PRE_SALE",
  RENT = "RENT",
  PARTICIPATION = "PARTICIPATION",
}

/**
 * Listing mode (derived / stored). Not a property type.
 * READY = موجود / آماده تحویل; PRE_SALE = پیش‌فروش پروژه.
 * Synced from dealType on save (supported type + PRE_SALE deal → PRE_SALE).
 * Default READY for existing + non-pre-sale records.
 */
export enum ListingMode {
  READY = "READY",
  PRE_SALE = "PRE_SALE",
}

/** Construction stage for pre-sale listings (UX select). */
export enum ConstructionStage {
  FOUNDATION = "FOUNDATION",
  STRUCTURE = "STRUCTURE",
  ROUGH = "ROUGH",
  FINISHING = "FINISHING",
  FINAL = "FINAL",
}

/** Optional season paired with expectedDeliveryJalali (Jalali year string). */
export enum DeliverySeason {
  SPRING = "SPRING",
  SUMMER = "SUMMER",
  FALL = "FALL",
  WINTER = "WINTER",
}

/** Pre-sale contract status (required when dealType PRE_SALE on supported types). */
export enum PreSaleContractStatus {
  NOTARIZED = "NOTARIZED",
  PROMISSORY = "PROMISSORY",
  IN_PROGRESS = "IN_PROGRESS",
}

/** Rent contract shape (required when dealType RENT on supported types). */
export enum RentContractType {
  MORTGAGE_ONLY = "MORTGAGE_ONLY",
  MORTGAGE_AND_RENT = "MORTGAGE_AND_RENT",
  RENT_ONLY = "RENT_ONLY",
}

/** Vacancy for rent listings. */
export enum VacancyStatus {
  VACANT = "VACANT",
  TENANTED = "TENANTED",
}

/** Preferred lease duration for rent listings. */
export enum LeaseDuration {
  SIX_MONTHS = "SIX_MONTHS",
  ONE_YEAR = "ONE_YEAR",
  TWO_YEARS = "TWO_YEARS",
  NEGOTIABLE = "NEGOTIABLE",
}

/** Furnishing level — required for residential rent Phase 1. */
export enum Furnishing {
  EMPTY = "EMPTY",
  SEMI = "SEMI",
  FULL = "FULL",
}

/**
 * conversionRate unit (Phase 2): تومان اجاره به‌ازای هر ۱۰۰ میلیون رهن.
 * Matches backend ConversionDepositUnit.
 */
export const RENT_CONVERSION_DEPOSIT_UNIT = 100_000_000;

/** When monthly rent applies: due date within the month (Phase 2). */
export enum RentPaymentDue {
  MONTH_START = "MONTH_START",
  MONTH_MID = "MONTH_MID",
  MONTH_END = "MONTH_END",
}

/** Pets policy for residential rent (Phase 2, optional). */
export enum PetsAllowed {
  ALLOWED = "ALLOWED",
  NOT_ALLOWED = "NOT_ALLOWED",
}

/** Who pays utilities on a rent listing (Phase 2, optional). */
export enum UtilitiesPayer {
  TENANT = "TENANT",
  LANDLORD = "LANDLORD",
  SHARED = "SHARED",
}

/**
 * What is being rented for commercial (SHOP/OFFICE) RENT listings (Phase 3).
 * Distinct from ShopTenure (sale listing ownership right).
 */
export enum CommercialRentSubject {
  PROPERTY = "PROPERTY",
  GOODWILL = "GOODWILL",
  PROPERTY_AND_GOODWILL = "PROPERTY_AND_GOODWILL",
}

/** Intended usage of a property. MIXED is legacy-only; new records store real usages. */
export enum UsageType {
  RESIDENTIAL = "RESIDENTIAL",
  COMMERCIAL = "COMMERCIAL",
  OFFICE = "OFFICE",
  MIXED = "MIXED",
  INDUSTRIAL = "INDUSTRIAL",
  AGRICULTURAL = "AGRICULTURAL",
  SERVICE = "SERVICE",
  GARDEN = "GARDEN",
  CONSTRUCTION = "CONSTRUCTION",
  TOURISM = "TOURISM",
  EDUCATIONAL = "EDUCATIONAL",
  MEDICAL = "MEDICAL",
  RELIGIOUS = "RELIGIOUS",
  PARKING = "PARKING",
  WAREHOUSE = "WAREHOUSE",
}

/** Named part of a listing (floor, garden, shop, …) with its own usage and optional area. */
export interface PropertyUsageSection {
  name: string;
  usage: UsageType | "";
  area?: number;
}

/** Building construction year stored as Jalali year string, e.g. `"1404"`. */
// Legacy bucket enums (NEW, UNDER_5, …) may still exist in older records.
export enum BuildingAge {
  NEW = "NEW",
  UNDER_5 = "UNDER_5",
  UNDER_10 = "UNDER_10",
  UNDER_15 = "UNDER_15",
  UNDER_20 = "UNDER_20",
  OVER_20 = "OVER_20",
}

/** Parking capacity / type. */
export enum ParkingType {
  NONE = "NONE",
  ONE = "ONE",
  TWO = "TWO",
  THREE_PLUS = "THREE_PLUS",
  SHARED = "SHARED",
}

/** Architectural style. */
export enum ArchitectureStyle {
  MODERN = "MODERN",
  CLASSIC = "CLASSIC",
  MINIMAL = "MINIMAL",
  NEOCLASSIC = "NEOCLASSIC",
  INDUSTRIAL = "INDUSTRIAL",
  RAW = "RAW",
  OTHER = "OTHER",
}

/** Facade material. */
export enum FacadeMaterial {
  STONE = "STONE",
  BRICK = "BRICK",
  FIRE_BRICK = "FIRE_BRICK",
  COMPOSITE = "COMPOSITE",
  CEMENT = "CEMENT",
  WASHED_CEMENT = "WASHED_CEMENT",
  GLASS = "GLASS",
  CERAMIC = "CERAMIC",
  THERMOWOOD = "THERMOWOOD",
  ROMAN = "ROMAN",
  MODERN = "MODERN",
  CLASSIC = "CLASSIC",
  NEOCLASSIC = "NEOCLASSIC",
  TRADITIONAL = "TRADITIONAL",
  MINIMAL = "MINIMAL",
  MIXED = "MIXED",
}

/** Flooring type. */
export enum FlooringType {
  CERAMIC = "CERAMIC",
  PARQUET = "PARQUET",
  READY_FOR_PARQUET = "READY_FOR_PARQUET",
  STONE = "STONE",
  LAMINATE = "LAMINATE",
  EPOXY = "EPOXY",
  CARPET = "CARPET",
  OTHER = "OTHER",
}

/** Kitchen cabinet type. */
export enum CabinetType {
  MDF = "MDF",
  WOOD = "WOOD",
  HIGH_GLOSS = "HIGH_GLOSS",
  METAL = "METAL",
  ENZO = "ENZO",
  NONE = "NONE",
}

/** Elevator mechanism / operation type. */
export enum ElevatorType {
  AUTOMATIC = "AUTOMATIC",
  HYDRAULIC = "HYDRAULIC",
  TRACTION = "TRACTION",
  PANORAMIC = "PANORAMIC",
  OTHER = "OTHER",
}

/** Overall property condition. */
export enum PropertyCondition {
  EXCELLENT = "EXCELLENT",
  GOOD = "GOOD",
  AVERAGE = "AVERAGE",
  NEEDS_RENOVATION = "NEEDS_RENOVATION",
  UNDER_CONSTRUCTION = "UNDER_CONSTRUCTION",
  /** Apartment finish level: unfinished / raw. */
  RAW = "RAW",
  /** Apartment finish level: fully finished. */
  FULL = "FULL",
  /** Apartment finish level: semi-finished. */
  SEMI_FULL = "SEMI_FULL",
  /** Villa / house: old building, typically for rebuild. */
  DILAPIDATED = "DILAPIDATED",
  /** Villa / house: livable as-is. */
  HABITABLE = "HABITABLE",
  /** Villa / house: newly built. */
  NEWLY_BUILT = "NEWLY_BUILT",
}

/** Unit position within the building. */
export enum UnitPosition {
  NORTH = "NORTH",
  SOUTH = "SOUTH",
  EAST = "EAST",
  WEST = "WEST",
  TWO_FRONT = "TWO_FRONT",
  CORNER = "CORNER",
  THREE_CORNER = "THREE_CORNER",
  CENTER = "CENTER",
}

/** Cardinal / dual-front orientation of a property or land parcel. */
export enum PropertyOrientation {
  NORTH = "NORTH",
  SOUTH = "SOUTH",
  EAST = "EAST",
  WEST = "WEST",
  NORTH_SOUTH = "NORTH_SOUTH",
  EAST_WEST = "EAST_WEST",
}

/** Villa / house structure form. */
export enum VillaStructureType {
  INDEPENDENT = "INDEPENDENT",
  TOWNHOUSE = "TOWNHOUSE",
  DUPLEX = "DUPLEX",
  TRIPLEX = "TRIPLEX",
  APARTMENT_STYLE = "APARTMENT_STYLE",
}

/** Industrial facility structure form. */
export enum IndustrialStructureType {
  SHED = "SHED",
  WORKSHOP = "WORKSHOP",
  FACTORY = "FACTORY",
  WAREHOUSE = "WAREHOUSE",
  COLD_STORAGE = "COLD_STORAGE",
}

/** Street-facing position of a villa or house (no ONE_SIDE). */
export enum VillaPosition {
  TWO_FRONT = "TWO_FRONT",
  CORNER = "CORNER",
  THREE_CORNER = "THREE_CORNER",
}

/** Street-facing position of an urban land parcel. */
export enum LandPlacement {
  ONE_SIDE = "ONE_SIDE",
  TWO_FRONT = "TWO_FRONT",
  CORNER = "CORNER",
  THREE_CORNER = "THREE_CORNER",
}

/** Zoning / plan usage for urban land listings. */
export enum LandUseType {
  RESIDENTIAL = "RESIDENTIAL",
  COMMERCIAL = "COMMERCIAL",
  OFFICE = "OFFICE",
  MIXED = "MIXED",
  GARDEN_RESIDENTIAL = "GARDEN_RESIDENTIAL",
}

/** What an urban land parcel is suitable for (filtered by landUseType). */
export enum LandSuitability {
  APARTMENT_BUILD = "APARTMENT_BUILD",
  VILLA_BUILD = "VILLA_BUILD",
  INVESTMENT = "INVESTMENT",
  ADJACENT_MERGE = "ADJACENT_MERGE",
  SHOP_BUILD = "SHOP_BUILD",
  COMMERCIAL_COMPLEX = "COMMERCIAL_COMPLEX",
  OFFICE_BUILD = "OFFICE_BUILD",
  CLINIC = "CLINIC",
  APT_COMMERCIAL_GF = "APT_COMMERCIAL_GF",
  MIXED_COMPLEX = "MIXED_COMPLEX",
  GARDEN_KEEP = "GARDEN_KEEP",
}

/** Shop floor relative to street level. */
export enum ShopFloor {
  GROUND = "GROUND",
  BASEMENT = "BASEMENT",
  MEZZANINE = "MEZZANINE",
  UPPER = "UPPER",
}

/** Where a shop sits relative to the street or a mall. */
export enum ShopPlacement {
  MAIN_STREET = "MAIN_STREET",
  ALLEY = "ALLEY",
  CORNER = "CORNER",
  THREE_CORNER = "THREE_CORNER",
  MALL = "MALL",
}

/** Legal title of a shop. */
export enum ShopTenure {
  OWNERSHIP = "OWNERSHIP",
  GOODWILL = "GOODWILL",
  BUSINESS_RIGHT = "BUSINESS_RIGHT",
}

/** Whether the shop is empty, leased, or trading. */
export enum ShopOccupancy {
  VACANT = "VACANT",
  TENANTED = "TENANTED",
  OPERATING = "OPERATING",
}

/** Municipal construction permit for an urban land file. */
export enum ConstructionPermitType {
  NONE = "NONE",
  BUILDING = "BUILDING",
  DEMOLITION_REBUILD = "DEMOLITION_REBUILD",
  EXTRA_STORY = "EXTRA_STORY",
  CONVERSION = "CONVERSION",
  REPAIR = "REPAIR",
  RENEWAL = "RENEWAL",
  PLAN_CHANGE = "PLAN_CHANGE",
  CANCELLATION = "CANCELLATION",
  ENGINEER_CHANGE = "ENGINEER_CHANGE",
}

/** When the property is ready for delivery / occupancy. */
export enum DeliveryStatus {
  IMMEDIATE = "IMMEDIATE",
  WITHIN_1_MONTH = "WITHIN_1_MONTH",
  WITHIN_3_MONTHS = "WITHIN_3_MONTHS",
  WITHIN_6_MONTHS = "WITHIN_6_MONTHS",
  OVER_6_MONTHS = "OVER_6_MONTHS",
}

/** Ownership of the listing file in the agency CRM. */
export enum FileOwnership {
  AGENCY = "AGENCY",
  CONSULTANT = "CONSULTANT",
}

/** Geographic / commercial scope of a listing file. */
export enum FileScope {
  LOCAL = "LOCAL",
  REGIONAL = "REGIONAL",
  NATIONAL = "NATIONAL",
}

/** How the property was introduced to the agency. */
export enum IntroductionMethod {
  OWNER_WALK_IN = "OWNER_WALK_IN",
  PHONE = "PHONE",
  REFERRAL = "REFERRAL",
  ONLINE = "ONLINE",
  FIELD = "FIELD",
  OTHER = "OTHER",
}

/** Document / deed status flags (multi-select). */
export enum DeedStatus {
  SINGLE_SHEET = "SINGLE_SHEET",
  FIVE_SHEET = "FIVE_SHEET",
  ABSOLUTE = "ABSOLUTE",
  ENDOWMENT_ROOT = "ENDOWMENT_ROOT",
  PROMISSORY = "PROMISSORY",
  JOINT = "JOINT",
  UNDER_TRANSFER = "UNDER_TRANSFER",
}

/** Ownership model for participation / land deals. */
export enum OwnershipModel {
  SINGLE = "SINGLE",
  MULTIPLE = "MULTIPLE",
}

/** Land position relative to streets. */
export enum LandPosition {
  ONE_SIDE = "ONE_SIDE",
  TWO_SIDE = "TWO_SIDE",
  THREE_SIDE = "THREE_SIDE",
  TWO_FRONT = "TWO_FRONT",
  CORNER = "CORNER",
  THREE_CORNER = "THREE_CORNER",
  DEAD_END = "DEAD_END",
}

/** Permit / license status for participation projects. */
export enum PermitStatus {
  HAS_PERMIT = "HAS_PERMIT",
  IN_PROGRESS = "IN_PROGRESS",
  NO_PERMIT = "NO_PERMIT",
}

/** Proposed contract type for participation. */
export enum ParticipationContractType {
  PERCENTAGE = "PERCENTAGE",
  FIXED = "FIXED",
  HYBRID = "HYBRID",
}

/** Gift suite constructability for participation files. */
export enum GiftSuiteStatus {
  BUILDABLE = "BUILDABLE",
  NOT_BUILDABLE = "NOT_BUILDABLE",
}

/** Staff / system roles driving access control. */
export enum UserRole {
  SUPER_ADMIN = "SUPER_ADMIN",
  MANAGER = "MANAGER",
  CONSULTANT = "CONSULTANT",
  ASSISTANT = "ASSISTANT",
}

/** Kinds of interaction logged against a customer. */
export enum ActivityType {
  CALL = "CALL",
  MEETING = "MEETING",
  VISIT = "VISIT",
  REMINDER = "REMINDER",
  NOTE = "NOTE",
  EMAIL = "EMAIL",
  WHATSAPP = "WHATSAPP",
}

/** Lifecycle state of a scheduled activity. */
export enum ActivityStatus {
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

/** Sales result captured when completing a follow-up (Iranian real-estate). */
export enum ActivityOutcome {
  CONNECTED = "CONNECTED",
  NO_ANSWER = "NO_ANSWER",
  INTERESTED = "INTERESTED",
  NOT_INTERESTED = "NOT_INTERESTED",
  RESCHEDULED = "RESCHEDULED",
  VISIT_DONE = "VISIT_DONE",
  CALLBACK_REQUESTED = "CALLBACK_REQUESTED",
}

/** Functional modules that permissions can be granted against. */
export enum PermissionModule {
  CUSTOMERS = "CUSTOMERS",
  PROPERTIES = "PROPERTIES",
  ACTIVITIES = "ACTIVITIES",
  /** Sales funnel & lead pipeline (separate from activities / customers). */
  LEADS = "LEADS",
  /** Formal transaction case (contracts, commission). */
  DEALS = "DEALS",
  REPORTS = "REPORTS",
  USERS = "USERS",
  SETTINGS = "SETTINGS",
  CHAT = "CHAT",
  MARKETING = "MARKETING",
}

/** Categories used to group application settings. */
export enum SettingCategory {
  GENERAL = "GENERAL",
  NOTIFICATION = "NOTIFICATION",
  APPEARANCE = "APPEARANCE",
  INTEGRATION = "INTEGRATION",
  SECURITY = "SECURITY",
}

/** Supported field types for a setting's value. */
export enum SettingType {
  TEXT = "TEXT",
  NUMBER = "NUMBER",
  BOOLEAN = "BOOLEAN",
  SELECT = "SELECT",
  COLOR = "COLOR",
  TEXTAREA = "TEXTAREA",
}

/** Granular actions that may be permitted on a module. */
export enum PermissionAction {
  VIEW = "VIEW",
  CREATE = "CREATE",
  UPDATE = "UPDATE",
  DELETE = "DELETE",
  EXPORT = "EXPORT",
  DOWNLOAD = "DOWNLOAD",
  PRINT = "PRINT",
  REASSIGN = "REASSIGN",
  /** Agency-wide (org-scope) KPI / reports for non-manager roles. */
  VIEW_ORG = "VIEW_ORG",
}

/* ============================================================================
 * Primitive / shared types
 * ========================================================================== */

/** ISO-8601 timestamp string (e.g. "2026-07-03T10:30:00.000Z"). */
export type ISODateString = string;

/** Geographic coordinate pair. */
export interface Coordinates {
  lat: number;
  lng: number;
}

/* ============================================================================
 * Entities
 * ========================================================================== */

/** A customer identity card in the CRM (not a staff user). */
export interface Customer {
  id: string;
  name: string;
  phone: string;
  mobile: string;
  email: string;
  nationalCode: string;
  /** One person may hold multiple roles at once. */
  roles: CustomerRole[];
  notes: string;
  assignedConsultantId: string;
  tags: string[];
  isActive: boolean;
  marketingOptOut?: boolean;
  /** True when owner contact is hidden for the current viewer. */
  contactRestricted?: boolean;
  /** Masked representation of phone/mobile when restricted (e.g. 0912***4567). */
  maskedMobile?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/**
 * A demand-side intent in the sales funnel.
 * Specs (budget, area, …) + pipeline stage live here — not on Customer.
 */
export interface Lead {
  id: string;
  customerId: string;
  intent: LeadIntent;
  stage: LeadStage;
  source?: string;
  budgetMin?: number;
  budgetMax?: number;
  mortgageMax?: number;
  rentMax?: number;
  propertyTypes: PropertyType[];
  preferredAreas: string[];
  areaMin?: number;
  areaMax?: number;
  roomsMin?: number;
  notes: string;
  assignedConsultantId: string;
  matchedPropertyIds?: string[];
  /** Next planned follow-up on this demand intent. */
  nextContactAt?: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  closedAt?: ISODateString | null;
  firstEffectiveContactAt?: ISODateString | null;
  firstVisitAt?: ISODateString | null;
  convertedDealId?: string;
  stageChangedAt?: ISODateString | null;
  kpiEstimated?: boolean;
  stageHistory?: LeadStageHistoryEntry[];
}

/** Draft candidate from POST /leads/:id/match (M0 rules engine). */
export interface LeadMatchCandidate {
  propertyId: string;
  code: string;
  title: string;
  propertyType?: string;
  dealType: string;
  status: string;
  price: number;
  mortgage?: number;
  rent?: number;
  district: string;
  city: string;
  area: number;
  rooms: number;
  hasImages: boolean;
  score: number;
  reasons: string[];
  /** Present when engine includes llm (M1). */
  cautions?: string[];
}

export interface LeadMatchCriteria {
  intent: string;
  dealTypes: string[];
  propertyTypes: string[];
  preferredAreas: string[];
  /** M2: preferredAreas after synonym expansion (filter input). */
  expandedAreas?: string[];
  budgetMin?: number;
  budgetMax?: number;
  mortgageMax?: number;
  rentMax?: number;
  areaMin?: number;
  areaMax?: number;
  roomsMin?: number;
  priceTolerancePct: number;
  statuses: string[];
}

export interface LeadMatchNearMiss {
  propertyId: string;
  code: string;
  title: string;
  district: string;
  propertyType: string;
  area: number;
  rooms: number;
  price?: number;
  /** type | rooms | size */
  rejectReason: string;
}

export interface LeadMatchResponse {
  leadId: string;
  criteria: LeadMatchCriteria;
  candidates: LeadMatchCandidate[];
  meta: {
    scanned: number;
    returned: number;
    engine: string;
    aiLatencyMs?: number;
    embedBonusApplied?: boolean;
    /** Present when candidates are empty: first-failure tallies from a diagnostic scan. */
    rejectCounts?: {
      examined: number;
      area?: number;
      budget?: number;
      type?: number;
      rooms?: number;
      size?: number;
      status?: number;
      dealType?: number;
    };
    /** Legacy BUY budget that looks like a unit typo (below 10M تومان). */
    budgetScaleIssue?: string;
    /** Same-area samples that failed primarily on type/rooms/size (≤3). */
    nearMisses?: LeadMatchNearMiss[];
  };
}

export interface SuggestLeadMatchesOptions {
  limit?: number;
  priceTolerancePct?: number;
  includeReserved?: boolean;
  /** Request M1 sidecar explain when AI_SERVICE_URL is configured. */
  includeAi?: boolean;
}

export interface LeadStageHistoryEntry {
  stage: string;
  enteredAt: ISODateString;
  changedBy?: string;
  estimated?: boolean;
}

/** Closed-deal volume + count for one deal type (KPI v1). */
export interface KpiDealTypeStat {
  count: number;
  volumeRial: number;
}

export interface KpiTypeCount {
  type: string;
  count: number;
}

export interface KpiConsultantTypeCount {
  consultantId: string;
  type: string;
  count: number;
}

export interface KpiConsultantCount {
  consultantId: string;
  count: number;
}

export interface KpiConsultantDeal {
  consultantId: string;
  type: string;
  count: number;
  volumeRial: number;
}

export interface KpiResponse {
  from: string;
  to: string;
  scope: "org" | "personal";
  consultantId?: string;
  estimated: boolean;
  activitiesByType: KpiTypeCount[];
  activitiesByConsultant?: KpiConsultantTypeCount[];
  propertiesRegistered: {
    count: number;
    byConsultant?: KpiConsultantCount[];
  };
  closedDeals: {
    byType: Record<string, KpiDealTypeStat>;
    byConsultant?: KpiConsultantDeal[];
  };
  responseTime: {
    medianMinutes: number;
    onTimeRate: number;
    sampleSize: number;
    excludedWithoutContact: number;
  };
  conversion: {
    cohortSize: number;
    visitRate: number;
    dealRate: number;
    visitToDealRate: number;
  };
  funnel?: KpiFunnel;
  cycle?: KpiCycle;
  followUpOnTime?: KpiFollowUpOnTime;
}

export interface KpiFunnel {
  cohortSize: number;
  entered: Record<string, number>;
  dropOff: Record<string, number>;
  closedFromCohort: number;
  lostFromCohort: number;
  closedFromNegotiation: number;
  lostFromNegotiation: number;
  openFromNegotiation: number;
  estimated: boolean;
}

export interface KpiCycle {
  leadDaysMedian?: number;
  visitLagDaysMedian?: number;
  dealDaysMedian?: number;
  agreeLagDaysMedian?: number;
  closeAfterAgreeDaysMedian?: number;
  leadSample: number;
  visitSample: number;
  dealSample: number;
  estimated: boolean;
}

export interface KpiFollowUpOnTime {
  onTimeRate: number;
  sampleSize: number;
  excludedIncomplete: number;
  estimated?: boolean;
}

/** Formal transaction case status (Deal pipeline — separate from Lead.stage). */
export enum DealStatus {
  OPEN = "OPEN",
  CLOSED = "CLOSED",
  CANCELLED = "CANCELLED",
}

/** Mid-pipeline values migrated to OPEN. Accepted on read only. */
export const LEGACY_DEAL_OPEN_STATUSES = [
  "DRAFT",
  "ACTIVE_NEGOTIATION",
  "AGREED",
  "CONTRACT_PENDING",
  "UNDER_CONTRACT",
] as const;

export function normalizeDealStatus(status: string | undefined | null): DealStatus {
  if (status === DealStatus.CLOSED) return DealStatus.CLOSED;
  if (status === DealStatus.CANCELLED) return DealStatus.CANCELLED;
  return DealStatus.OPEN;
}

/** Role of a party on a Deal. */
export enum DealPartyRole {
  BUYER = "BUYER",
  SELLER = "SELLER",
  TENANT = "TENANT",
  LANDLORD = "LANDLORD",
  PARTICIPATION_PARTNER = "PARTICIPATION_PARTNER",
  GUARANTOR = "GUARANTOR",
  OTHER = "OTHER",
}

export enum DealContractStatus {
  NONE = "NONE",
  DRAFT = "DRAFT",
  SIGNED = "SIGNED",
  REGISTERED = "REGISTERED",
}

export enum DealContractKind {
  SALE_AGREEMENT = "SALE_AGREEMENT",
  LEASE = "LEASE",
  PRE_SALE = "PRE_SALE",
  PARTICIPATION = "PARTICIPATION",
  OTHER = "OTHER",
}

export enum CommissionSettlementStatus {
  UNSETTLED = "UNSETTLED",
  PARTIAL = "PARTIAL",
  SETTLED = "SETTLED",
}

export enum DealDocumentType {
  CONTRACT = "CONTRACT",
  ID_CARD = "ID_CARD",
  DEED_COPY = "DEED_COPY",
  RECEIPT = "RECEIPT",
  OTHER = "OTHER",
}

export interface DealParty {
  customerId: string;
  role: DealPartyRole;
  isPrimary: boolean;
  note?: string;
}

export interface DealFinancials {
  agreedPrice?: number | null;
  depositAmount?: number | null;
  mortgageAmount?: number | null;
  rentAmount?: number | null;
  rentDurationMonths?: number | null;
  leaseStart?: ISODateString | null;
  leaseEnd?: ISODateString | null;
  paymentTerms?: string;
  currency: string;
}

export interface DealCommission {
  totalAmount?: number | null;
  fromDemandSide?: number | null;
  fromSupplySide?: number | null;
  consultantShareAmount?: number | null;
  agencyShareAmount?: number | null;
  settlementStatus: CommissionSettlementStatus;
  settledAt?: ISODateString | null;
  notes?: string;
}

export interface DealContract {
  status: DealContractStatus;
  kind?: DealContractKind | "";
  number?: string;
  trackingCode?: string;
  signedAt?: ISODateString | null;
  registeredAt?: ISODateString | null;
  notes?: string;
}

export interface DealDocument {
  id: string;
  type: DealDocumentType;
  fileName: string;
  fileUrl: string;
  mimeType?: string;
  sizeBytes?: number;
  uploadedAt: ISODateString;
  uploadedBy: string;
}

export interface DealClosedSnapshot {
  propertyCode?: string;
  propertyTitle?: string;
  propertyAddress?: string;
  partyNames?: string[];
  agreedPrice?: number | null;
  mortgageAmount?: number | null;
  rentAmount?: number | null;
}

/** Formal real-estate transaction case (Phase 2). */
export interface Deal {
  id: string;
  code: string;
  title: string;
  type: DealType;
  status: DealStatus;
  statusChangedAt: ISODateString;
  propertyId?: string;
  leadId?: string;
  primaryConsultantId: string;
  collaboratorIds: string[];
  parties: DealParty[];
  financials: DealFinancials;
  commission: DealCommission;
  contract: DealContract;
  documents: DealDocument[];
  closedSnapshot?: DealClosedSnapshot | null;
  expectedCloseDate?: ISODateString | null;
  agreedAt?: ISODateString | null;
  contractSignedAt?: ISODateString | null;
  closedAt?: ISODateString | null;
  cancelledAt?: ISODateString | null;
  cancelReason?: string;
  notes: string;
  createdBy: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Lightweight list/Kanban row from GET /deals. */
export interface DealListItem {
  id: string;
  code: string;
  title: string;
  type: DealType;
  status: DealStatus;
  propertyId?: string;
  leadId?: string;
  primaryConsultantId: string;
  demandPartyName?: string;
  supplyPartyName?: string;
  displayAmount?: number | null;
  commissionTotal?: number | null;
  settlementStatus: CommissionSettlementStatus;
  expectedCloseDate?: ISODateString | null;
  statusChangedAt: ISODateString;
  updatedAt: ISODateString;
  createdAt: ISODateString;
}

export interface DealStatsSummary {
  byStatus: Record<string, number>;
  openCount: number;
  closedCount: number;
  cancelledCount: number;
  closedVolume: number;
  commissionTotalClosed: number;
  commissionUnsettled: number;
}

export type CreateDealInput = {
  type: DealType;
  status?: DealStatus;
  title?: string;
  code?: string;
  propertyId?: string;
  leadId?: string;
  primaryConsultantId: string;
  collaboratorIds?: string[];
  parties?: DealParty[];
  financials?: Partial<DealFinancials>;
  commission?: Partial<DealCommission>;
  contract?: Partial<DealContract>;
  expectedCloseDate?: ISODateString | null;
  notes?: string;
  skipAutoParties?: boolean;
  cancelReason?: string;
};

export type UpdateDealInput = Partial<CreateDealInput>;

export type TransitionDealInput = {
  toStatus: DealStatus;
  cancelReason?: string;
  leadOutcome?: "KEEP" | "LOST" | "NEGOTIATION";
  note?: string;
};

/** A single owner share in a participation / land deal. */
export interface ParticipationOwner {
  name: string;
  phone: string;
  shareArea: number;
  deedStatus: string;
  qarzAmount: number;
  paymentTime: string;
  notes: string;
}

/** Participation / land construction deal details. */
export interface ParticipationDetails {
  fileRange: string;
  neighborhood: string;
  street: string;
  alley: string;
  plaque: string;
  landArea: number;
  landFrontage: number;
  landPosition: LandPosition | "";
  currentUsage: string;
  ownershipModel: OwnershipModel | "";
  owners: ParticipationOwner[];
  permitStatus: PermitStatus | "";
  allowedFloors: number;
  allowedDensity: number;
  occupancyRatio: number;
  buildableUnits: number;
  approxUsefulArea: number;
  ownersSharePercent: number;
  builderSharePercent: number;
  totalBlaavaz: number;
  valuationAddendum: string;
  buildProposalTime: string;
  expectedMaterialCost: number;
  proposedContractType: ParticipationContractType | "";
  consultantNotes: string;
  documents: string[];
  giftSuite: GiftSuiteStatus | "";
}

/** A real-estate listing. */
export interface Property {
  id: string;
  code: string;
  title: string;
  address: string;
  city: string;
  district: string;
  area: number;
  price: number;
  mortgage: number;
  rent: number;
  propertyType: PropertyType;
  rooms: number;
  /** Count of master bedrooms; regular = rooms - masterRooms. */
  masterRooms?: number;
  floor: number;
  parking: boolean;
  elevator: boolean;
  elevatorType?: ElevatorType | "";
  warehouse: boolean;
  images: string[];
  coordinates: Coordinates;
  status: PropertyStatus;
  ownerId: string;
  ownerCustomerId?: string;
  consultantId: string;
  description: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;

  /** Extended wizard fields (optional for legacy mock records). */
  dealType?: DealType;
  /**
   * Listing mode. READY (default) or PRE_SALE.
   * Synced from dealType on save; pre-sale fields apply when supported type + dealType PRE_SALE.
   */
  listingMode?: ListingMode;
  usageType?: UsageType | "";
  /** All usages including primary. Source of truth for multi-use search. */
  usageTypes?: UsageType[];
  usageSections?: PropertyUsageSection[];
  province?: string;
  street?: string;
  alley?: string;
  plaque?: string;
  unitNumber?: string;
  buildingFloors?: number;
  unitsPerFloor?: string;
  buildingAge?: string;
  /** Land area in m² — house / villa. */
  landArea?: number;
  villaStructureType?: VillaStructureType | "";
  villaPosition?: VillaPosition | "";
  /** Urban land: lot width in meters. */
  landWidth?: number;
  /** Urban land: lot depth / length in meters. */
  landDepth?: number;
  /** Urban land: abutting passage width in meters. */
  passageWidth?: number;
  /** Urban land: allowed building density percent (may exceed 100). */
  buildingDensity?: number;
  /** Urban land: occupancy ratio percent (سطح اشغال). */
  occupancyRatio?: number;
  /** Urban land: allowed construction floors. */
  allowedFloors?: number;
  landPlacement?: LandPlacement | "";
  /** Zoning usage per municipal plan. */
  landUseType?: LandUseType | "";
  hasDilapidatedBuilding?: boolean;
  /** Built area of dilapidated structure when present. */
  existingBuildingArea?: number;
  hasMunicipalCorrection?: boolean;
  municipalCorrectionArea?: number;
  exchangeable?: boolean;
  landSuitabilities?: LandSuitability[];
  constructionPermit?: ConstructionPermitType | "";
  hasThreePhasePower?: boolean;
  commercialGroundFloor?: boolean;
  requiredParkingCount?: number;
  industrialStructureType?: IndustrialStructureType | "";
  /** Clear ceiling / ridge height in meters for INDUSTRIAL listings. */
  ceilingHeight?: number;
  /** Electrical capacity in amps when hasThreePhasePower is enabled on INDUSTRIAL listings. */
  powerAmperage?: number;
  /** Shop frontage width in meters. */
  shopFrontage?: number;
  shopFloor?: ShopFloor | "";
  shopPlacement?: ShopPlacement | "";
  shopTenure?: ShopTenure | "";
  shopOccupancy?: ShopOccupancy | "";
  fullAddress?: string;
  /** Rent Phase 1: رهن کامل | رهن و اجاره | اجاره خالی. */
  rentContractType?: RentContractType | "";
  /** Rent Phase 1: تخلیه | در اختیار مستأجر فعلی. */
  vacancyStatus?: VacancyStatus | "";
  /** Rent Phase 1: مدت قرارداد. Default ONE_YEAR. */
  leaseDuration?: LeaseDuration | "";
  /** Rent Phase 1: مبله — required for residential. */
  furnishing?: Furnishing | "";
  /** Rent Phase 2: قابلیت تبدیل رهن و اجاره. */
  rentConvertible?: boolean;
  /**
   * Rent Phase 2: تومان اجاره به‌ازای هر ۱۰۰ میلیون رهن (RENT_CONVERSION_DEPOSIT_UNIT).
   * Required when rentConvertible is true.
   */
  conversionRate?: number;
  /** Rent Phase 2: شارژ ماهانه ساختمان (optional ≥ 0). */
  monthlyCharge?: number;
  /** Rent Phase 2: موعد پرداخت اجاره — required when monthly rent > 0. */
  rentPaymentDue?: RentPaymentDue | "";
  /** Rent Phase 2: حیوان خانگی — residential optional. */
  petsAllowed?: PetsAllowed | "";
  /** Rent Phase 2: پرداخت‌کننده قبوض — optional. */
  utilitiesPayer?: UtilitiesPayer | "";
  /**
   * Rent Phase 3: موضوع اجاره تجاری — required for SHOP/OFFICE on RENT.
   * PROPERTY | GOODWILL | PROPERTY_AND_GOODWILL.
   */
  commercialRentSubject?: CommercialRentSubject | "";
  /** Pre-sale: project / complex name. */
  projectName?: string;
  /** Pre-sale: developer / company. */
  developerName?: string;
  /** Pre-sale: phase / block (optional). */
  projectPhase?: string;
  /** Pre-sale: unit not yet assigned — unitNumber optional. */
  unitUnassigned?: boolean;
  /**
   * Pre-sale expected delivery as Jalali year string (same shape as buildingAge), e.g. "1406".
   * Optional season in expectedDeliverySeason.
   */
  expectedDeliveryJalali?: string;
  expectedDeliverySeason?: DeliverySeason | "";
  /** Pre-sale construction stage enum. */
  constructionProgress?: ConstructionStage | "";
  /** Optional progress 0–100 alongside stage. */
  progressPercent?: number;
  downPayment?: number;
  installmentCount?: number;
  installmentAmount?: number;
  deliveryPayment?: number;
  preSaleContractStatus?: PreSaleContractStatus | "";
  hasBuildingPermit?: boolean;
  pricePerMeter?: number;
  priceNegotiable?: boolean;
  paymentCash?: boolean;
  paymentInstallment?: boolean;
  paymentBarter?: boolean;
  priceNotes?: string;
  architectureStyle?: ArchitectureStyle | "";
  parkingType?: ParkingType | "";
  facadeMaterial?: FacadeMaterial | "";
  flooringType?: FlooringType | "";
  cabinetType?: CabinetType | "";
  guardName?: string;
  guardPhone?: string;
  propertyCondition?: PropertyCondition | "";
  unitPosition?: UnitPosition | "";
  orientation?: PropertyOrientation | "";
  deedStatuses?: DeedStatus[];
  deliveryStatus?: DeliveryStatus | "";
  amenities?: string[];
  ownerName?: string;
  ownerMobile?: string;
  introductionMethod?: IntroductionMethod | "";
  hideOwnerPhone?: boolean;
  /** True when API redacted ownerMobile for the current viewer. */
  ownerPhoneHidden?: boolean;
  /** True when current viewer may update this listing (full or limited agency team). */
  canManage?: boolean;
  /** True when viewer is primary consultant or manager (delete / sensitive fields). */
  canFullManage?: boolean;
  fileOwnership?: FileOwnership;
  fileScope?: FileScope | "";
  publishNationalNetwork?: boolean;
  publishToSite?: boolean;
  soldAt?: ISODateString;
  consultantName?: string;
  isConfidential?: boolean;
  /** Agency team collaborator user IDs (ignored for CONSULTANT / no-team files). */
  followerIds?: string[];
  privateNotes?: string;
  publicNotes?: string;
  coverImageIndex?: number;
  participation?: ParticipationDetails;
  /** SUPER_ADMIN-only audit after ownership transfer on recovery. */
  originalConsultantId?: string;
  originalConsultantName?: string;
  ownershipTransferredAt?: ISODateString;
  ownershipTransferredBy?: string;
}

/** A staff member (consultant / admin / assistant). */
export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar: string;
  department: string;
  isActive: boolean;
  /** When true, appears on the public landing team section. */
  showOnWebsite?: boolean;
  /** Public job title override (falls back to role label). */
  jobTitle?: string;
  specialty?: string;
  experience?: string;
  languages?: string[];
  accent?: string;
  rating?: number;
  deals?: number;
  createdAt: ISODateString;
  /** Present when returned from the real API. */
  updatedAt?: ISODateString;
  /** Prefer security emails (subject to org notify policy). */
  securityEmailAlerts?: boolean;
  /** Recoverable staff password — only present for SUPER_ADMIN on GET/PUT /users. */
  password?: string;
}

/** Public landing team card (no email). */
export interface PublicTeamMember {
  id: string;
  name: string;
  role: string;
  jobTitle: string;
  specialty: string;
  experience: string;
  languages: string[];
  deals: number;
  rating: number;
  avatar: string;
  accent: string;
  phone: string;
}

/** A timeline / follow-up activity attached to a customer. */
export interface Activity {
  id: string;
  customerId: string;
  /** Optional second party customer (e.g. seller/landlord in joint meetings). */
  secondaryCustomerId?: string;
  /** Optional role of the second party: BUYER | SELLER | TENANT | LANDLORD | OTHER */
  secondPartyRole?: string;
  /** Optional demand-intent / funnel card this follow-up belongs to. */
  leadId?: string;
  /** Optional linked property file. */
  propertyId?: string;
  /** Optional formal deal / transaction case. */
  dealId?: string;
  type: ActivityType;
  title: string;
  description: string;
  status: ActivityStatus;
  scheduledAt: ISODateString;
  completedAt: ISODateString | null;
  consultantId: string;
  /** When true, Super Admin presence is mandatory — blocks SA calendar (~60m). */
  requireSuperAdmin?: boolean;
  /** Busy window in minutes (defaults to 60 when requireSuperAdmin). */
  durationMin?: number;
  /** Sales result when completed (CALL / MEETING / VISIT). */
  outcome?: ActivityOutcome | string | null;
  /** Optional free-text note about the outcome. */
  outcomeNote?: string | null;
  createdAt: ISODateString;
  updatedAt?: ISODateString;
}

/** A free-form note attached to a customer. */
export interface Note {
  id: string;
  customerId: string;
  content: string;
  authorId: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** A scheduled follow-up task for a customer. */
export interface FollowUp {
  id: string;
  customerId: string;
  scheduledAt: ISODateString;
  status: FollowUpStatus;
  type: ActivityType;
  consultantId: string;
  notes: string;
  createdAt: ISODateString;
}

/** A permission grant for a role on a module. */
export interface Permission {
  id: string;
  role: UserRole;
  module: PermissionModule;
  actions: PermissionAction[];
}

/** A single application/system configuration record. */
export interface Setting {
  id: string;
  key: string;
  label: string;
  value: string;
  category: SettingCategory;
  type: SettingType;
  description?: string;
  /** Allowed values when `type` is SELECT. */
  options?: string[];
  isActive: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Agency brand / identity profile (singleton). */
export interface AgencyProfile {
  id: string;
  name: string;
  shortName: string;
  englishName: string;
  suffix: string;
  tagline: string;
  logoLightUrl: string;
  logoDarkUrl: string;
  /** 32×32 browser favicon (ICO defaults; uploads may be PNG/WebP). */
  faviconUrl: string;
  /** 180×180 apple-touch-icon (PNG/WebP). */
  faviconAppleUrl: string;
  primaryColor: string;
  phone: string;
  mobile: string;
  whatsapp: string;
  email: string;
  supportEmail: string;
  address: string;
  website: string;
  instagram: string;
  telegram: string;
  linkedin: string;
  welcomeMessage: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type UpdateAgencyInput = Partial<
  Omit<AgencyProfile, "id" | "createdAt" | "updatedAt">
>;

/** Agency-level organizational security policy (singleton). */
export interface SecurityPolicy {
  id: string;
  passwordMinLength: number;
  passwordRequireNumber: boolean;
  passwordRequireLetter: boolean;
  passwordRequireSpecial: boolean;
  sessionIdleTimeoutMinutes: number;
  sessionMaxAgeMinutes: number;
  maxConcurrentSessions: number;
  notifyOnNewLogin: boolean;
  notifyOnPasswordChange: boolean;
  /** Env-based JWT access TTL — read-only. */
  accessTokenTTLMinutes: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type UpdateSecurityPolicyInput = Partial<
  Omit<SecurityPolicy, "id" | "createdAt" | "updatedAt" | "accessTokenTTLMinutes">
>;

/* ============================================================================
 * Landing CMS (site content)
 * ========================================================================== */

export interface LandingNavLink {
  label: string;
  href: string;
  /** Visibility key (featured, map, categories, …). */
  section: string;
}

export interface LandingSectionVisibility {
  hero: boolean;
  trustedBy: boolean;
  smartSearch: boolean;
  featured: boolean;
  map: boolean;
  categories: boolean;
  why: boolean;
  workflow: boolean;
  analytics: boolean;
  testimonials: boolean;
  agents: boolean;
  mobile: boolean;
  blog: boolean;
  faq: boolean;
  cta: boolean;
}

export interface LandingStatItem {
  value: number;
  suffix: string;
  label: string;
  color: string;
}

export interface LandingHeroFloatingCard {
  title: string;
  place: string;
  price: string;
  tag: string;
  color: string;
  img: string;
}

export interface LandingSeo {
  title: string;
  description: string;
  keywords: string[];
  ogImage: string;
}

export interface LandingHero {
  eyebrow: string;
  titleLine1: string;
  titleHighlight: string;
  subtitle: string;
  trustLabel: string;
  backgroundImage: string;
  liveBadge: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerCtaLabel: string;
  bannerCtaHref: string;
  popularLabel: string;
  popularSearches: string[];
  searchPlaceholder1: string;
  searchPlaceholder2: string;
  searchButtonLabel: string;
  stats: LandingStatItem[];
  floatingCards: LandingHeroFloatingCard[];
}

export interface LandingTrustedBy {
  label: string;
  partners: string[];
}

export interface LandingSearchTab {
  id: string;
  label: string;
}

export interface LandingSearchField {
  id: string;
  label: string;
  icon: string;
  placeholder: string;
  options: string[];
}

export interface LandingSectionHeading {
  eyebrow: string;
  title: string;
  titleHighlight: string;
  description: string;
}

export interface LandingSmartSearch extends LandingSectionHeading {
  tabs: LandingSearchTab[];
  fields: LandingSearchField[];
  facilities: string[];
  facilitiesLabel: string;
  recentLabel: string;
  recentSearches: string[];
  submitLabel: string;
}

/** Landing-only overrides. Empty fields use privacy defaults from the CRM file. */
export interface LandingFeaturedOverlay {
  title?: string;
  place?: string;
  priceDisplay?: string;
  subPrice?: string;
  priceValue?: number;
  area?: number;
  rooms?: number;
  hideImages?: boolean;
  image?: string;
  consultantName?: string;
}

/** CRM file selected for the public site, plus optional landing-only copy. */
export interface LandingFeaturedListing {
  publicId?: string;
  propertyId: string;
  overlay?: LandingFeaturedOverlay;
}

export interface LandingFeaturedProperty {
  /** Stable public listing id — not the CRM property id. */
  id: string;
  title: string;
  place: string;
  type: string;
  status: string;
  price: string;
  subPrice?: string;
  area: number;
  rooms: number;
  baths: number;
  img: string;
  images?: string[];
  gallery: number;
  accent: string;
  featured?: boolean;
  consultantName?: string;
  isSold?: boolean;
  isRented?: boolean;
  soldAt?: string;
  /** Filter metadata (sanitized / overlay, not raw CRM). */
  city?: string;
  district?: string;
  province?: string;
  dealType?: string;
  priceValue?: number;
  parking?: boolean;
  elevator?: boolean;
  warehouse?: boolean;
  hasGuard?: boolean;
  amenities?: string[];
  /** Safe CRM specs for the public detail page (labels, not raw enums). */
  masterRooms?: number;
  floor?: number;
  buildingFloors?: number;
  buildingAge?: string;
  usage?: string;
  parkingType?: string;
  elevatorType?: string;
  architectureStyle?: string;
  facadeMaterial?: string;
  flooringType?: string;
  cabinetType?: string;
  propertyCondition?: string;
  unitPosition?: string;
  orientation?: string;
  landArea?: number;
  villaStructureType?: string;
  villaPosition?: string;
  deliveryStatus?: string;
  deedStatuses?: string[];
  priceNegotiable?: boolean;
  paymentCash?: boolean;
  paymentInstallment?: boolean;
  paymentBarter?: boolean;
}

export interface LandingFeaturedFilter {
  id: string;
  label: string;
}

export interface LandingFeatured extends LandingSectionHeading {
  filters: LandingFeaturedFilter[];
  /** Kept in sync with listings for older CMS clients. */
  propertyIds: string[];
  /** CRM files + landing-only overlays (source of truth). */
  listings: LandingFeaturedListing[];
  /** Resolved public cards (filled by API on read). */
  items: LandingFeaturedProperty[];
  ctaLabel: string;
  ctaHref: string;
}

export interface LandingMapStat {
  label: string;
  value: number;
  color: string;
}

export interface LandingMapHotspot {
  x: string;
  y: string;
  color: string;
  label: string;
  count: string;
}

export interface LandingMapHeat {
  x: string;
  y: string;
  color: string;
  size: number;
}

export interface LandingMap extends LandingSectionHeading {
  stats: LandingMapStat[];
  tags: string[];
  ctaLabel: string;
  ctaHref: string;
  canvasTitle: string;
  canvasBadge: string;
  clusterLabel: string;
  legendTitle: string;
  legendLow: string;
  legendHigh: string;
  hotspots: LandingMapHotspot[];
  heat: LandingMapHeat[];
}

export interface LandingCategoryItem {
  label: string;
  count: string;
  icon: string;
  accent: string;
}

export interface LandingCategories extends LandingSectionHeading {
  items: LandingCategoryItem[];
}

export interface LandingWhyItem {
  title: string;
  desc: string;
  icon: string;
  accent: string;
}

export interface LandingWhySecondary {
  icon: string;
  title: string;
  desc: string;
}

export interface LandingWhy extends LandingSectionHeading {
  items: LandingWhyItem[];
  secondary: LandingWhySecondary[];
}

export interface LandingWorkflowStep {
  step: string;
  title: string;
  desc: string;
  icon: string;
  accent: string;
}

export interface LandingWorkflow extends LandingSectionHeading {
  steps: LandingWorkflowStep[];
}

export interface LandingAnalytics extends LandingSectionHeading {
  stats: LandingStatItem[];
  chartTitle: string;
  chartSubtitle: string;
  chartTrend: string;
  barTitle: string;
  barSubtitle: string;
}

export interface LandingTestimonial {
  quote: string;
  name: string;
  role: string;
  rating: number;
  city: string;
}

export interface LandingTestimonials extends LandingSectionHeading {
  items: LandingTestimonial[];
}

export interface LandingAgent {
  id: string;
  name: string;
  role: string;
  specialty: string;
  experience: string;
  languages: string[];
  deals: number;
  rating: number;
  avatar: string;
  accent: string;
  phone?: string;
}

export interface LandingAgents extends LandingSectionHeading {
  ctaLabel: string;
  ctaHref: string;
  /** CRM staff public IDs — source of truth for who appears on the landing. */
  userIds: string[];
  /** Resolved from userIds on read; not edited in CMS. */
  items: LandingAgent[];
}

export interface LandingMobile extends LandingSectionHeading {
  features: string[];
  appStoreLabel: string;
  appStoreHref: string;
  playStoreLabel: string;
  playStoreHref: string;
  qrHint: string;
}

export interface LandingBlogPost {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  img: string;
  accent: string;
}

export interface LandingBlog extends LandingSectionHeading {
  ctaLabel: string;
  ctaHref: string;
  posts: LandingBlogPost[];
}

export interface LandingFaqItem {
  q: string;
  a: string;
}

export interface LandingFaq extends LandingSectionHeading {
  items: LandingFaqItem[];
}

export interface LandingCtaCard {
  title: string;
  desc: string;
  href: string;
  icon: string;
  accent: string;
}

export interface LandingCta extends LandingSectionHeading {
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  footnote: string;
  cards: LandingCtaCard[];
}

export interface LandingFooterLink {
  label: string;
  href: string;
}

export interface LandingFooterColumn {
  title: string;
  links: LandingFooterLink[];
}

export interface LandingFooter {
  extraBlurb: string;
  newsletterPlaceholder: string;
  newsletterButton: string;
  copyright: string;
  columns: LandingFooterColumn[];
}

export interface LandingContent {
  id: string;
  seo: LandingSeo;
  navLinks: LandingNavLink[];
  visibility: LandingSectionVisibility;
  hero: LandingHero;
  trustedBy: LandingTrustedBy;
  smartSearch: LandingSmartSearch;
  featured: LandingFeatured;
  map: LandingMap;
  categories: LandingCategories;
  why: LandingWhy;
  workflow: LandingWorkflow;
  analytics: LandingAnalytics;
  testimonials: LandingTestimonials;
  agents: LandingAgents;
  mobile: LandingMobile;
  blog: LandingBlog;
  faq: LandingFaq;
  cta: LandingCta;
  footer: LandingFooter;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type UpdateLandingInput = Partial<
  Omit<LandingContent, "id" | "createdAt" | "updatedAt">
>;

/* ============================================================================
 * API transport types
 * ========================================================================== */

/** Pagination metadata returned with every list response. */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

/** A generic paginated list envelope. */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

/** Generic API response wrapper carrying either data or an error. */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/** Sort direction for query params. */
export type SortOrder = "asc" | "desc";

/** Common query parameters supported by the simulated API client. */
export interface QueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: SortOrder;
  filters?: Record<string, unknown>;
}

/* ============================================================================
 * Convenience input types (for create/update payloads)
 * ========================================================================== */

export type CreateCustomerInput = Omit<Customer, "id" | "createdAt" | "updatedAt">;
export type UpdateCustomerInput = Partial<CreateCustomerInput>;

export type CreateLeadInput = Omit<Lead, "id" | "createdAt" | "updatedAt"> & {
  /** Proof of knowledge when the customer contact is restricted. Omit otherwise. */
  ownerMobile?: string;
};
export type UpdateLeadInput = Partial<CreateLeadInput> & {
  clearFields?: string[];
};

export type CreatePropertyInput = Omit<Property, "id" | "createdAt" | "updatedAt"> & {
  /** Optional pre-allocated publicId from image upload (not Mongo ObjectId). */
  id?: string;
};
export type UpdatePropertyInput = Partial<CreatePropertyInput>;

export type CreateUserInput = Omit<User, "id" | "createdAt"> & {
  /** Required when creating a user. */
  password: string;
};
export type UpdateUserInput = Partial<Omit<User, "id" | "createdAt">> & {
  /** Optional password change on update. */
  password?: string;
};

export type CreateActivityInput = Omit<Activity, "id" | "createdAt">;
export type UpdateActivityInput = Partial<CreateActivityInput>;

export type CreateNoteInput = Omit<Note, "id" | "createdAt" | "updatedAt">;
export type UpdateNoteInput = Partial<Pick<Note, "content">>;

export type CreateFollowUpInput = Omit<FollowUp, "id" | "createdAt">;
export type UpdateFollowUpInput = Partial<CreateFollowUpInput>;

export type CreateSettingInput = Omit<Setting, "id" | "createdAt" | "updatedAt">;
export type UpdateSettingInput = Partial<CreateSettingInput>;

/* ============================================================================
 * Archive
 * ========================================================================== */

/** Categories available in the document archive. */
export enum ArchiveCategory {
  DOCUMENT = "DOCUMENT",
  CONTRACT = "CONTRACT",
  IMAGE = "IMAGE",
  CUSTOMER = "CUSTOMER",
  PROPERTY = "PROPERTY",
}

/** A single archived file/document. */
export interface ArchiveItem {
  id: string;
  name: string;
  category: ArchiveCategory;
  tags: string[];
  /** File size in bytes (mock). */
  size: number;
  /** MIME-style file type label, e.g. "pdf", "jpg". */
  fileType: string;
  url?: string;
  uploadedBy: string;
  createdAt: ISODateString;
}

export type CreateArchiveItemInput = Omit<ArchiveItem, "id" | "createdAt">;
export type UpdateArchiveItemInput = Partial<CreateArchiveItemInput>;

/* ============================================================================
 * Support
 * ========================================================================== */

export enum TicketStatus {
  OPEN = "OPEN",
  IN_PROGRESS = "IN_PROGRESS",
  ANSWERED = "ANSWERED",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
}

export enum TicketPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

export interface TicketMessage {
  _id?: string;
  senderRole: "CLIENT_USER" | "SUPPORT_AGENT";
  senderId: string;
  senderName: string;
  message: string;
  createdAt: ISODateString;
}

export interface SupportTicket {
  id: string;
  _id?: string;
  ticketNumber?: string;
  projectId?: string;
  subject: string;
  description?: string;
  status: TicketStatus;
  priority: TicketPriority;
  category?: string;
  department?: string;
  requester?: {
    userId: string;
    name: string;
    phone?: string;
    email?: string;
    organization?: string;
  };
  messages?: TicketMessage[];
  lastMessageAt?: ISODateString;
  createdBy?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type CreateTicketInput = Omit<
  SupportTicket,
  "id" | "createdAt" | "updatedAt" | "status"
>;
export type UpdateTicketInput = Partial<
  Omit<SupportTicket, "id" | "createdAt" | "updatedAt">
>;

/* ============================================================================
 * Colleague Chat & Topic Channels
 * ========================================================================== */

export type ChatConversationType = "DIRECT" | "CHANNEL";

export type ChatMessageType =
  | "TEXT"
  | "IMAGE"
  | "VOICE"
  | "FILE"
  | "PROPERTY_CARD";

export interface ChatMessageMetadata {
  propertyId?: string;
  propertyCode?: string;
  propertyTitle?: string;
  propertyPrice?: number;
  propertyImage?: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  duration?: number;
  mimeType?: string;
}

export interface ChatLastMessage {
  id: string;
  senderId: string;
  type: ChatMessageType;
  content: string;
  createdAt: string;
}

export interface ChatColleague {
  id: string;
  fullName: string;
  role: string;
  avatar?: string;
  isOnline: boolean;
}

export interface ChatConversation {
  id: string;
  type: ChatConversationType;
  title: string;
  topic?: string;
  icon?: string;
  allowedRoles?: string[];
  participants: string[];
  createdBy: string;
  isReadOnly: boolean;
  lastMessage?: ChatLastMessage;
  unreadCount: number;
  targetUser?: ChatColleague;
  createdAt: string;
  updatedAt: string;
}

export interface ChatReplyToInfo {
  id: string;
  senderId: string;
  senderName: string;
  type: ChatMessageType;
  content: string;
}

export interface ChatReaction {
  emoji: string;
  userIds: string[];
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  senderAvatar?: string;
  type: ChatMessageType;
  content: string;
  metadata?: ChatMessageMetadata;
  readBy: string[];
  deliveredBy?: string[];
  replyTo?: ChatReplyToInfo;
  reactions?: ChatReaction[];
  isDeleted: boolean;
  isEdited: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatMessageListResponse {
  messages: ChatMessage[];
  nextCursor?: string;
  hasMore: boolean;
}

export interface ChatUploadResponse {
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  duration?: number;
}

/* ============================================================================
 * Marketing & SMS Campaign Types
 * ========================================================================== */

export enum CampaignType {
  BULK = "BULK",
  LIKE_TO_LIKE = "LIKE_TO_LIKE",
}

export enum CampaignStatus {
  DRAFT = "DRAFT",
  SCHEDULED = "SCHEDULED",
  SENDING = "SENDING",
  COMPLETED = "COMPLETED",
  PARTIALLY_FAILED = "PARTIALLY_FAILED",
  FAILED = "FAILED",
  CANCELLED = "CANCELLED",
}

export enum RecipientStatus {
  PENDING = "PENDING",
  SENDING = "SENDING",
  ACCEPTED = "ACCEPTED",
  DELIVERED = "DELIVERED",
  UNDELIVERED = "UNDELIVERED",
  FAILED = "FAILED",
  TEMPORARY_ERROR = "TEMPORARY_ERROR",
  CANCELLED = "CANCELLED",
}

export interface MarketingCampaign {
  id: string;
  title: string;
  type: CampaignType;
  lineNumber: string;
  messageText: string;
  templateId?: string;
  totalRecipients: number;
  batchCount: number;
  acceptedCount: number;
  deliveredCount: number;
  failedCount: number;
  remainingCount: number;
  totalCost: number;
  sendDateTime?: ISODateString;
  status: CampaignStatus;
  statusLabel: string;
  createdBy: string;
  createdByName: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  sentAt?: ISODateString;
}

export interface SendBatch {
  id: string;
  batchIndex: number;
  packId: string;
  status: string;
  recipientCount: number;
  acceptedCount: number;
  failedCount: number;
  cost: number;
  error?: string;
  sentAt?: ISODateString;
  createdAt: ISODateString;
}

export interface CampaignRecipient {
  id: string;
  campaignId: string;
  customerId?: string;
  customerName: string;
  mobile: string;
  messageText: string;
  status: RecipientStatus;
  statusLabel: string;
  messageId?: number;
  packId?: string;
  batchIndex: number;
  cost: number;
  sentAt?: ISODateString;
  deliveredAt?: ISODateString;
  deliveryState?: number;
  deliveryStateName?: string;
  attempts: number;
  lastError?: string;
  lastAttemptAt?: ISODateString;
  createdAt: ISODateString;
}

export interface CampaignSendSummary {
  sent: number;
  skippedDuplicate: number;
  invalid: number;
  failed: number;
}

export interface CampaignDetail {
  campaign: MarketingCampaign;
  batches: SendBatch[];
  summary?: CampaignSendSummary;
}

export interface MessageTemplate {
  id: string;
  title: string;
  text: string;
  description: string;
  usageType: string;
  isDefault: boolean;
  createdBy: string;
  createdByName: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface MarketingSettings {
  apiKey: string;
  baseUrl: string;
  defaultLine: string;
  hasApiKey: boolean;
}

export interface MarketingStats {
  totalCampaigns: number;
  totalSent: number;
  totalDelivered: number;
  totalFailed: number;
  credit: number;
  defaultLine: string;

}

