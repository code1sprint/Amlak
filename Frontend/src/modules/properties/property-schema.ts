/**
 * AMLAK CRM — Property Wizard Form Schema (Zod)
 * ---------------------------------------------
 * Validation + mapping for the multi-step property create/edit wizard.
 */

import { z } from "zod";

import {
  ArchitectureStyle,
  CabinetType,
  CommercialRentSubject,
  ConstructionPermitType,
  ConstructionStage,
  DealType,
  DeedStatus,
  DeliverySeason,
  DeliveryStatus,
  ElevatorType,
  FacadeMaterial,
  FileOwnership,
  FileScope,
  FlooringType,
  Furnishing,
  GiftSuiteStatus,
  IndustrialStructureType,
  IntroductionMethod,
  LandPlacement,
  LandPosition,
  LandSuitability,
  LandUseType,
  LeaseDuration,
  ListingMode,
  OwnershipModel,
  ParkingType,
  ParticipationContractType,
  PermitStatus,
  PetsAllowed,
  PreSaleContractStatus,
  PropertyCondition,
  PropertyOrientation,
  PropertyStatus,
  PropertyType,
  RentContractType,
  RentPaymentDue,
  ShopFloor,
  ShopOccupancy,
  ShopPlacement,
  ShopTenure,
  UnitPosition,
  UsageType,
  UtilitiesPayer,
  VacancyStatus,
  VillaPosition,
  VillaStructureType,
  type CreatePropertyInput,
  type ParticipationDetails,
  type ParticipationOwner,
  type Property,
} from "@/types";
import {
  isValidIranMobile,
  normalizeIranMobile,
} from "@/utils/phone";
import {
  BUILDING_YEAR_SPAN,
  normalizeLegacyCornerPlacement,
  LAND_SUITABILITIES_BY_USE,
  PRE_SALE_DELIVERY_YEAR_HORIZON,
  amenityGroupsForPropertyType,
  isConditionAllowedForPropertyType,
  isHouseOrVilla,
  isIndustrial,
  isLand,
  isPreSaleListing,
  isShop,
  isUsageAllowedForPropertyType,
  isWholeBuilding,
  preSaleUsesUnitStack,
  rentContractHasMonthlyRent,
  requiresCommercialRentSubject,
  requiresRentFurnishing,
  showsRentPets,
  supportsPreSalePropertyType,
  supportsRentPropertyType,
  villaShowsElevator,
} from "@/constants";
import { isValidBuildingYear, isValidDeliveryYear } from "@/lib/jalali";
import {
  additionalUsageTypesFromProperty,
  usageSectionsFromProperty,
} from "@/lib/property-usage";

export const PROPERTY_TYPE_VALUES = Object.values(PropertyType);
export const PROPERTY_STATUS_VALUES = Object.values(PropertyStatus);
export const DEAL_TYPE_VALUES = Object.values(DealType);
export const LISTING_MODE_VALUES = Object.values(ListingMode) as [
  ListingMode,
  ...ListingMode[],
];

const optionalNumber = (
  refine?: (n: number) => boolean,
  message?: string,
) =>
  z.preprocess(
    (value) =>
      value === "" || value === null || value === undefined ? undefined : value,
    refine
      ? z.coerce
          .number()
          .refine(refine, message ?? "عدد نامعتبر")
          .optional()
      : z.coerce.number().optional(),
  );

const emptyableEnum = <T extends string>(values: readonly T[]) =>
  z.union([z.enum(values as [T, ...T[]]), z.literal("")]);

const uniqueUsageValues = (values: Array<UsageType | "">): UsageType[] => {
  const out: UsageType[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    if (!value || value === UsageType.MIXED || seen.has(value)) continue;
    seen.add(value);
    out.push(value);
  }
  return out;
};

const requireTrimmed = (
  value: string | undefined | null,
  ctx: z.RefinementCtx,
  path: (string | number)[],
  message: string,
) => {
  if (!value?.trim()) {
    ctx.addIssue({ code: "custom", message, path });
    return false;
  }
  return true;
};

const requireEnum = (
  value: string | undefined | null,
  ctx: z.RefinementCtx,
  path: (string | number)[],
  message: string,
) => {
  if (!value) {
    ctx.addIssue({ code: "custom", message, path });
    return false;
  }
  return true;
};

const requireDefinedNumber = (
  value: number | undefined | null,
  ctx: z.RefinementCtx,
  path: (string | number)[],
  message: string,
  opts?: { allowZero?: boolean },
) => {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    ctx.addIssue({ code: "custom", message, path });
    return false;
  }
  if (opts?.allowZero === false && value <= 0) {
    ctx.addIssue({ code: "custom", message, path });
    return false;
  }
  return true;
};

/** Optional mobile: empty OK; otherwise must match Iran mobile formats. */
const optionalIranMobile = z
  .string()
  .trim()
  .default("")
  .refine((v) => !v || isValidIranMobile(v), {
    message: "شماره موبایل معتبر نیست",
  });

export const participationOwnerSchema = z.object({
  name: z.string().trim().default(""),
  phone: optionalIranMobile,
  shareArea: z.coerce.number().min(0, "متراژ نمی‌تواند منفی باشد").default(0),
  deedStatus: z.string().trim().default(""),
  qarzAmount: z.coerce.number().min(0).default(0),
  paymentTime: z.string().trim().default(""),
  notes: z.string().trim().default(""),
});

export const participationSchema = z.object({
  fileRange: z.string().trim().default(""),
  neighborhood: z.string().trim().default(""),
  street: z.string().trim().default(""),
  alley: z.string().trim().default(""),
  plaque: z.string().trim().default(""),
  landArea: z.coerce.number().min(0).default(0),
  landFrontage: z.coerce.number().min(0).default(0),
  landPosition: emptyableEnum(Object.values(LandPosition)),
  currentUsage: z.string().trim().default(""),
  ownershipModel: emptyableEnum(Object.values(OwnershipModel)),
  owners: z.array(participationOwnerSchema).default([]),
  permitStatus: emptyableEnum(Object.values(PermitStatus)),
  allowedFloors: z.coerce.number().min(0).default(0),
  allowedDensity: z.coerce.number().min(0).default(0),
  occupancyRatio: z.coerce.number().min(0).default(0),
  buildableUnits: z.coerce.number().min(0).default(0),
  approxUsefulArea: z.coerce.number().min(0).default(0),
  ownersSharePercent: z.coerce.number().min(0).max(100).default(0),
  builderSharePercent: z.coerce.number().min(0).max(100).default(0),
  totalBlaavaz: z.coerce.number().min(0).default(0),
  valuationAddendum: z.string().trim().default(""),
  buildProposalTime: z.string().trim().default(""),
  expectedMaterialCost: z.coerce.number().min(0).default(0),
  proposedContractType: emptyableEnum(Object.values(ParticipationContractType)),
  consultantNotes: z.string().trim().default(""),
  documents: z.array(z.string()).default([]),
  giftSuite: emptyableEnum(Object.values(GiftSuiteStatus)),
});

export const propertyWizardSchema = z
  .object({
    dealType: z.enum(DEAL_TYPE_VALUES),
    listingMode: z.enum(LISTING_MODE_VALUES).default(ListingMode.READY),
    code: z
      .string({ message: "کد ملک الزامی است" })
      .trim()
      .min(1, "کد ملک الزامی است"),
    title: z
      .string({ message: "عنوان الزامی است" })
      .trim()
      .min(3, "عنوان باید حداقل ۳ کاراکتر باشد"),
    propertyType: emptyableEnum(PROPERTY_TYPE_VALUES),
    area: optionalNumber((n) => n >= 0, "متراژ نمی‌تواند منفی باشد"),
    landArea: optionalNumber((n) => n >= 0, "متراژ زمین نمی‌تواند منفی باشد"),
    villaStructureType: emptyableEnum(Object.values(VillaStructureType)),
    villaPosition: emptyableEnum(Object.values(VillaPosition)),
    landWidth: optionalNumber((n) => n >= 0, "عرض ملک نمی‌تواند منفی باشد"),
    landDepth: optionalNumber((n) => n >= 0, "طول / عمق ملک نمی‌تواند منفی باشد"),
    passageWidth: optionalNumber((n) => n >= 0, "عرض گذر نمی‌تواند منفی باشد"),
    buildingDensity: optionalNumber((n) => n >= 0, "تراکم ساخت نمی‌تواند منفی باشد"),
    occupancyRatio: optionalNumber((n) => n >= 0, "سطح اشغال نمی‌تواند منفی باشد"),
    allowedFloors: optionalNumber(
      (n) => Number.isInteger(n) && n >= 0,
      "طبقات مجاز باید عدد صحیح باشد",
    ),
    landPlacement: emptyableEnum(Object.values(LandPlacement)),
    landUseType: emptyableEnum(Object.values(LandUseType)),
    hasDilapidatedBuilding: z.boolean().default(false),
    existingBuildingArea: optionalNumber(
      (n) => n >= 0,
      "متراژ بنای موجود نمی‌تواند منفی باشد",
    ),
    hasMunicipalCorrection: z.boolean().default(false),
    municipalCorrectionArea: optionalNumber(
      (n) => n >= 0,
      "متراژ اصلاحی نمی‌تواند منفی باشد",
    ),
    exchangeable: z.boolean().default(false),
    landSuitabilities: z
      .array(z.enum(Object.values(LandSuitability) as [LandSuitability, ...LandSuitability[]]))
      .default([]),
    constructionPermit: emptyableEnum(Object.values(ConstructionPermitType)),
    hasThreePhasePower: z.boolean().default(false),
    commercialGroundFloor: z.boolean().default(false),
    requiredParkingCount: optionalNumber(
      (n) => Number.isInteger(n) && n >= 0,
      "تعداد پارکینگ نمی‌تواند منفی باشد",
    ),
    industrialStructureType: emptyableEnum(Object.values(IndustrialStructureType)),
    ceilingHeight: optionalNumber((n) => n >= 0, "ارتفاع سقف نمی‌تواند منفی باشد"),
    powerAmperage: optionalNumber(
      (n) => Number.isInteger(n) && n >= 0,
      "آمپر برق باید عدد صحیح و نامنفی باشد",
    ),
    shopFrontage: optionalNumber((n) => n >= 0, "عرض دهنه نمی‌تواند منفی باشد"),
    shopFloor: emptyableEnum(Object.values(ShopFloor)),
    shopPlacement: emptyableEnum(Object.values(ShopPlacement)),
    shopTenure: emptyableEnum(Object.values(ShopTenure)),
    shopOccupancy: emptyableEnum(Object.values(ShopOccupancy)),
    rooms: optionalNumber((n) => n >= 0, "تعداد خواب نمی‌تواند منفی باشد"),
    masterRooms: optionalNumber((n) => n >= 0, "تعداد خواب مستر نمی‌تواند منفی باشد"),
    usageType: emptyableEnum(Object.values(UsageType)),
    additionalUsageTypes: z
      .array(z.enum(Object.values(UsageType) as [UsageType, ...UsageType[]]))
      .default([]),
    usageSections: z
      .array(
        z.object({
          name: z.string().trim().default(""),
          usage: emptyableEnum(Object.values(UsageType)),
          area: optionalNumber((n) => n >= 0, "متراژ بخش نمی‌تواند منفی باشد"),
        }),
      )
      .default([]),

    province: z.string().trim().default(""),
    city: z.string().trim().default(""),
    district: z.string().trim().default(""),
    street: z.string().trim().default(""),
    alley: z.string().trim().default(""),
    plaque: z.string().trim().default(""),
    unitNumber: z.string().trim().default(""),
    buildingFloors: optionalNumber((n) => n >= 0),
    unitsPerFloor: z.string().trim().default(""),
    floor: optionalNumber((n) => Number.isInteger(n), "طبقه باید عدد صحیح باشد"),
    buildingAge: z.string().trim().default(""),
    fullAddress: z.string().trim().default(""),
    coordinates: z
      .object({
        lat: z.coerce.number().min(-90).max(90),
        lng: z.coerce.number().min(-180).max(180),
      })
      .nullable()
      .optional(),

    // Pre-sale apartment block (validated only when APARTMENT + PRE_SALE).
    // expectedDeliveryJalali: Jalali year string like buildingAge; optional season.
    projectName: z.string().trim().default(""),
    developerName: z.string().trim().default(""),
    projectPhase: z.string().trim().default(""),
    unitUnassigned: z.boolean().default(false),
    expectedDeliveryJalali: z.string().trim().default(""),
    expectedDeliverySeason: emptyableEnum(Object.values(DeliverySeason)),
    constructionProgress: emptyableEnum(Object.values(ConstructionStage)),
    progressPercent: optionalNumber(
      (n) => Number.isInteger(n) && n >= 0 && n <= 100,
      "درصد پیشرفت باید بین ۰ تا ۱۰۰ باشد",
    ),
    downPayment: optionalNumber((n) => n >= 0, "بیعانه نمی‌تواند منفی باشد"),
    installmentCount: optionalNumber(
      (n) => Number.isInteger(n) && n >= 0,
      "تعداد اقساط باید عدد صحیح باشد",
    ),
    installmentAmount: optionalNumber((n) => n >= 0, "مبلغ قسط نمی‌تواند منفی باشد"),
    deliveryPayment: optionalNumber((n) => n >= 0, "مبلغ تحویل نمی‌تواند منفی باشد"),
    preSaleContractStatus: emptyableEnum(Object.values(PreSaleContractStatus)),
    /** undefined until user picks بله/خیر for PRE_SALE awareness. */
    hasBuildingPermit: z.boolean().optional(),

    /** Rent Phase 1 metadata (validated when dealType RENT). */
    rentContractType: emptyableEnum(Object.values(RentContractType)),
    vacancyStatus: emptyableEnum(Object.values(VacancyStatus)),
    leaseDuration: emptyableEnum(Object.values(LeaseDuration)),
    furnishing: emptyableEnum(Object.values(Furnishing)),
    /** Rent Phase 2. */
    rentConvertible: z.boolean().default(false),
    conversionRate: optionalNumber((n) => n > 0, "نرخ تبدیل باید بزرگ‌تر از صفر باشد"),
    monthlyCharge: optionalNumber((n) => n >= 0, "شارژ ماهانه نمی‌تواند منفی باشد"),
    rentPaymentDue: emptyableEnum(Object.values(RentPaymentDue)),
    petsAllowed: emptyableEnum(Object.values(PetsAllowed)),
    utilitiesPayer: emptyableEnum(Object.values(UtilitiesPayer)),
    /** Rent Phase 3: SHOP/OFFICE — اجاره ملک / سرقفلی. */
    commercialRentSubject: emptyableEnum(Object.values(CommercialRentSubject)),

    pricePerMeter: optionalNumber((n) => n >= 0),
    price: optionalNumber((n) => n >= 0),
    priceNegotiable: z.boolean().default(false),
    mortgage: optionalNumber((n) => n >= 0),
    rent: optionalNumber((n) => n >= 0),
    paymentCash: z.boolean().default(false),
    paymentInstallment: z.boolean().default(false),
    paymentBarter: z.boolean().default(false),
    priceNotes: z.string().trim().default(""),

    architectureStyle: emptyableEnum(Object.values(ArchitectureStyle)),
    parkingType: emptyableEnum(Object.values(ParkingType)),
    parking: z.boolean().default(false),
    elevator: z.boolean().default(false),
    elevatorType: emptyableEnum(Object.values(ElevatorType)),
    warehouse: z.boolean().default(false),
    facadeMaterial: emptyableEnum(Object.values(FacadeMaterial)),
    flooringType: emptyableEnum(Object.values(FlooringType)),
    cabinetType: emptyableEnum(Object.values(CabinetType)),
    guardName: z.string().trim().default(""),
    guardPhone: optionalIranMobile,
    propertyCondition: emptyableEnum(Object.values(PropertyCondition)),
    unitPosition: emptyableEnum(Object.values(UnitPosition)),
    orientation: emptyableEnum(Object.values(PropertyOrientation)),

    deedStatuses: z.array(z.enum(Object.values(DeedStatus) as [DeedStatus, ...DeedStatus[]])).default([]),
    deliveryStatus: emptyableEnum(Object.values(DeliveryStatus)),
    amenities: z.array(z.string()).default([]),

    ownerId: z.string().trim().default(""),
    ownerName: z.string().trim().default(""),
    ownerMobile: z.string().trim().default(""),
    /** Client-only: selected owner is contact-restricted for the current viewer. */
    ownerContactRestricted: z.boolean().default(false),
    introductionMethod: emptyableEnum(Object.values(IntroductionMethod)),
    hideOwnerPhone: z.boolean().default(false),
    fileOwnership: z.enum(Object.values(FileOwnership) as [FileOwnership, ...FileOwnership[]]).default(FileOwnership.CONSULTANT),
    fileScope: emptyableEnum(Object.values(FileScope)),
    status: z.enum(PROPERTY_STATUS_VALUES).default(PropertyStatus.AVAILABLE),
    publishNationalNetwork: z.boolean().default(false),
    publishToSite: z.boolean().default(true),
    soldAt: z.string().optional(),
    consultantName: z.string().optional(),
    isConfidential: z.boolean().default(false),
    followerIds: z.array(z.string()).default([]),
    consultantId: z.string().trim().default(""),
    privateNotes: z.string().trim().default(""),
    publicNotes: z.string().trim().default(""),
    description: z.string().trim().default(""),
    images: z.array(z.string()).default([]),
    coverImageIndex: z.coerce.number().min(0).default(0),

    participation: participationSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.dealType === DealType.PARTICIPATION) {
      requireTrimmed(data.city, ctx, ["city"], "شهر الزامی است");
      requireTrimmed(data.district, ctx, ["district"], "منطقه الزامی است");

      const p = data.participation;
      if (!p) {
        ctx.addIssue({
          code: "custom",
          message: "اطلاعات مشارکت الزامی است",
          path: ["participation"],
        });
        return;
      }

      // Essential land metrics
      requireDefinedNumber(p.landArea, ctx, ["participation", "landArea"], "متراژ زمین الزامی است", {
        allowZero: false,
      });
      requireDefinedNumber(
        p.landFrontage,
        ctx,
        ["participation", "landFrontage"],
        "بر زمین الزامی است",
        { allowZero: false },
      );
      requireEnum(p.landPosition, ctx, ["participation", "landPosition"], "موقعیت زمین الزامی است");
      if (p.landPosition === LandPosition.TWO_FRONT) {
        requireEnum(data.orientation, ctx, ["orientation"], "در حالت دوکله، جهت زمین الزامی است");
      }

      // Essential agreement metrics
      requireEnum(p.permitStatus, ctx, ["participation", "permitStatus"], "وضعیت مجوز الزامی است");
      requireDefinedNumber(
        p.ownersSharePercent,
        ctx,
        ["participation", "ownersSharePercent"],
        "درصد سهم مالکین الزامی است",
        { allowZero: false },
      );
      requireDefinedNumber(
        p.builderSharePercent,
        ctx,
        ["participation", "builderSharePercent"],
        "درصد سهم سازنده الزامی است",
        { allowZero: false },
      );

      // Validate percentage bounds if entered
      if (p.ownersSharePercent !== undefined && (p.ownersSharePercent < 0 || p.ownersSharePercent > 100)) {
        ctx.addIssue({
          code: "custom",
          message: "درصد سهم مالکین باید بین ۰ تا ۱۰۰ باشد",
          path: ["participation", "ownersSharePercent"],
        });
      }
      if (p.builderSharePercent !== undefined && (p.builderSharePercent < 0 || p.builderSharePercent > 100)) {
        ctx.addIssue({
          code: "custom",
          message: "درصد سهم سازنده باید بین ۰ تا ۱۰۰ باشد",
          path: ["participation", "builderSharePercent"],
        });
      }

      // Owners: at least one owner with name and phone
      const owners = p.owners ?? [];
      if (owners.length === 0) {
        ctx.addIssue({
          code: "custom",
          message: "حداقل یک مالک الزامی است",
          path: ["participation", "owners"],
        });
      } else {
        const first = owners[0];
        requireTrimmed(first.name, ctx, ["participation", "owners", 0, "name"], "نام مالک الزامی است");
        if (!first.phone?.trim()) {
          ctx.addIssue({
            code: "custom",
            message: "شماره موبایل مالک الزامی است",
            path: ["participation", "owners", 0, "phone"],
          });
        } else if (!isValidIranMobile(first.phone)) {
          ctx.addIssue({
            code: "custom",
            message: "شماره موبایل معتبر نیست",
            path: ["participation", "owners", 0, "phone"],
          });
        }
      }

      // Validate optional additional owners if entered
      owners.forEach((o, i) => {
        if (i === 0) return;
        if (o.name?.trim() || o.phone?.trim()) {
          requireTrimmed(o.name, ctx, ["participation", "owners", i, "name"], "نام مالک الزامی است");
          if (o.phone?.trim() && !isValidIranMobile(o.phone)) {
            ctx.addIssue({
              code: "custom",
              message: "شماره موبایل معتبر نیست",
              path: ["participation", "owners", i, "phone"],
            });
          }
        }
      });

      return;
    }

    requireEnum(data.propertyType, ctx, ["propertyType"], "نوع ملک الزامی است");
    const houseOrVilla = isHouseOrVilla(data.propertyType);
    const land = isLand(data.propertyType);
    const shop = isShop(data.propertyType);
    const industrial = isIndustrial(data.propertyType);
    const preSale = isPreSaleListing(data.propertyType, data.dealType);
    const isSale = data.dealType === DealType.SALE;
    const isRent = data.dealType === DealType.RENT;
    const isSaleOrRent = isSale || isRent || preSale;
    if (
      data.dealType === DealType.PRE_SALE &&
      data.propertyType &&
      !supportsPreSalePropertyType(data.propertyType)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "پیش‌فروش فقط برای آپارتمان، ویلا و اداری مجاز است",
        path: ["propertyType"],
      });
    }
    if (
      data.dealType === DealType.RENT &&
      data.propertyType &&
      !supportsRentPropertyType(data.propertyType)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "رهن و اجاره برای زمین مجاز نیست؛ آپارتمان، ویلا، اداری یا مغازه انتخاب کنید",
        path: ["propertyType"],
      });
    }
    // Land uses landUseType only — do not require primary/secondary usage fields.
    if (!land) {
      requireEnum(data.usageType, ctx, ["usageType"], "نوع کاربری الزامی است");
      if (
        data.propertyType &&
        data.usageType &&
        data.usageType !== UsageType.MIXED &&
        !isUsageAllowedForPropertyType(data.propertyType, data.usageType)
      ) {
        ctx.addIssue({
          code: "custom",
          message: "این کاربری برای نوع ملک انتخاب‌شده مجاز نیست",
          path: ["usageType"],
        });
      }
      (data.additionalUsageTypes ?? []).forEach((usage, index) => {
        if (usage === UsageType.MIXED) {
          ctx.addIssue({
            code: "custom",
            message: "کاربری مختلط را ذخیره نکنید؛ چند کاربری واقعی انتخاب کنید",
            path: ["additionalUsageTypes", index],
          });
          return;
        }
        if (
          data.propertyType &&
          !isUsageAllowedForPropertyType(data.propertyType, usage)
        ) {
          ctx.addIssue({
            code: "custom",
            message: "این کاربری برای نوع ملک انتخاب‌شده مجاز نیست",
            path: ["additionalUsageTypes", index],
          });
        }
      });
      (data.usageSections ?? []).forEach((section, index) => {
        const name = section.name?.trim() ?? "";
        const usage = section.usage ?? "";
        const hasArea =
          section.area !== undefined &&
          !Number.isNaN(section.area) &&
          section.area > 0;
        if (!name && !usage && !hasArea) return;
        if (!name) {
          ctx.addIssue({
            code: "custom",
            message: "نام بخش الزامی است",
            path: ["usageSections", index, "name"],
          });
        }
        if (!usage) {
          ctx.addIssue({
            code: "custom",
            message: "کاربری بخش الزامی است",
            path: ["usageSections", index, "usage"],
          });
          return;
        }
        if (usage === UsageType.MIXED) {
          ctx.addIssue({
            code: "custom",
            message: "کاربری بخش نمی‌تواند مختلط باشد",
            path: ["usageSections", index, "usage"],
          });
          return;
        }
        if (
          data.propertyType &&
          !isUsageAllowedForPropertyType(data.propertyType, usage)
        ) {
          ctx.addIssue({
            code: "custom",
            message: "این کاربری برای نوع ملک انتخاب‌شده مجاز نیست",
            path: ["usageSections", index, "usage"],
          });
        }
      });
    }
    requireDefinedNumber(
      data.area,
      ctx,
      ["area"],
      shop
        ? "متراژ مفید الزامی است"
        : land
          ? "متراژ کل الزامی است"
          : houseOrVilla
            ? "متراژ بنا الزامی است"
            : "متراژ الزامی است",
      { allowZero: false },
    );
    if (shop) {
      if (!isSaleOrRent) {
        requireDefinedNumber(data.shopFrontage, ctx, ["shopFrontage"], "عرض دهنه الزامی است", {
          allowZero: false,
        });
        requireEnum(data.shopFloor, ctx, ["shopFloor"], "طبقه مغازه الزامی است");
        requireEnum(data.shopPlacement, ctx, ["shopPlacement"], "موقعیت مغازه الزامی است");
      }
    }
    if (houseOrVilla) {
      requireDefinedNumber(data.landArea, ctx, ["landArea"], "متراژ زمین الزامی است", {
        allowZero: false,
      });
      if (!isSaleOrRent) {
        requireEnum(
          data.villaStructureType,
          ctx,
          ["villaStructureType"],
          "نوع ویلا / سازه الزامی است",
        );
        requireEnum(data.villaPosition, ctx, ["villaPosition"], "موقعیت ملک الزامی است");
      }
      if (data.villaPosition === VillaPosition.TWO_FRONT) {
        requireEnum(data.orientation, ctx, ["orientation"], "در حالت دوکله، جهت ملک الزامی است");
      }
    }
    if (land) {
      if (!isSaleOrRent) {
        requireDefinedNumber(data.landWidth, ctx, ["landWidth"], "عرض ملک الزامی است", {
          allowZero: false,
        });
        requireDefinedNumber(data.landDepth, ctx, ["landDepth"], "طول / عمق ملک الزامی است", {
          allowZero: false,
        });
        requireDefinedNumber(data.passageWidth, ctx, ["passageWidth"], "عرض گذر الزامی است", {
          allowZero: false,
        });
        requireDefinedNumber(
          data.buildingDensity,
          ctx,
          ["buildingDensity"],
          "تراکم ساخت الزامی است",
          { allowZero: false },
        );
        if ((data.buildingDensity ?? 0) > 1000) {
          ctx.addIssue({
            code: "custom",
            message: "تراکم ساخت نامعتبر است",
            path: ["buildingDensity"],
          });
        }
        requireDefinedNumber(
          data.occupancyRatio,
          ctx,
          ["occupancyRatio"],
          "سطح اشغال الزامی است",
          { allowZero: false },
        );
        if ((data.occupancyRatio ?? 0) > 100) {
          ctx.addIssue({
            code: "custom",
            message: "سطح اشغال نمی‌تواند بیش از ۱۰۰ درصد باشد",
            path: ["occupancyRatio"],
          });
        }
        requireDefinedNumber(
          data.allowedFloors,
          ctx,
          ["allowedFloors"],
          "طبقات مجاز ساخت الزامی است",
          { allowZero: false },
        );
        if (
          data.allowedFloors !== undefined &&
          data.allowedFloors !== null &&
          (!Number.isInteger(data.allowedFloors) || data.allowedFloors < 1)
        ) {
          ctx.addIssue({
            code: "custom",
            message: "طبقات مجاز ساخت باید حداقل ۱ باشد",
            path: ["allowedFloors"],
          });
        }
        requireEnum(data.landPlacement, ctx, ["landPlacement"], "موقعیت قرارگیری الزامی است");
      }
      if (data.landPlacement === LandPlacement.TWO_FRONT) {
        requireEnum(data.orientation, ctx, ["orientation"], "در حالت دوکله، جهت زمین الزامی است");
      }
      requireEnum(data.landUseType, ctx, ["landUseType"], "کاربری طبق طرح الزامی است");
      if (data.hasMunicipalCorrection) {
        requireDefinedNumber(
          data.municipalCorrectionArea,
          ctx,
          ["municipalCorrectionArea"],
          "متراژ اصلاحی الزامی است",
          { allowZero: false },
        );
      }
    } else if (industrial) {
      if (!isSaleOrRent) {
        requireEnum(
          data.industrialStructureType,
          ctx,
          ["industrialStructureType"],
          "نوع سازه صنعتی الزامی است",
        );
      }
    } else if (!shop) {
    requireDefinedNumber(
      data.rooms,
      ctx,
      ["rooms"],
      houseOrVilla ? "تعداد اتاق الزامی است" : "تعداد خواب الزامی است",
    );
    }
    const rooms = data.rooms ?? 0;
    if (!land && !shop && !industrial && rooms > 0) {
      if (
        !isSaleOrRent &&
        (data.masterRooms === undefined ||
          data.masterRooms === null ||
          Number.isNaN(Number(data.masterRooms)))
      ) {
        ctx.addIssue({
          code: "custom",
          message: "تعداد خواب مستر را مشخص کنید",
          path: ["masterRooms"],
        });
      } else if (
        data.masterRooms !== undefined &&
        data.masterRooms !== null &&
        !Number.isNaN(Number(data.masterRooms)) &&
        data.masterRooms > rooms
      ) {
        ctx.addIssue({
          code: "custom",
          message: "تعداد مستر نمی‌تواند بیشتر از تعداد خواب باشد",
          path: ["masterRooms"],
        });
      }
    }

    if (!isSaleOrRent) {
      requireTrimmed(data.province, ctx, ["province"], "استان الزامی است");
    }
    requireTrimmed(data.city, ctx, ["city"], "شهر الزامی است");
    requireTrimmed(data.district, ctx, ["district"], "محدوده / منطقه الزامی است");
    if (shop) {
      if (data.shopPlacement === ShopPlacement.MALL) {
        requireTrimmed(data.unitNumber, ctx, ["unitNumber"], "شماره واحد الزامی است");
      }
    }
    if (!isSaleOrRent) {
      requireTrimmed(data.street, ctx, ["street"], "خیابان الزامی است");
      requireTrimmed(data.alley, ctx, ["alley"], "کوچه الزامی است");
      requireTrimmed(data.plaque, ctx, ["plaque"], "پلاک الزامی است");
      if (!shop && !houseOrVilla && !land && !industrial && !isWholeBuilding(data.propertyType)) {
        if (!(preSale && data.unitUnassigned)) {
          requireTrimmed(data.unitNumber, ctx, ["unitNumber"], "شماره واحد الزامی است");
        }
        requireDefinedNumber(
          data.buildingFloors,
          ctx,
          ["buildingFloors"],
          "تعداد طبقات ساختمان الزامی است",
        );
        requireTrimmed(data.unitsPerFloor, ctx, ["unitsPerFloor"], "واحد در هر طبقه الزامی است");
        if (data.floor === undefined || data.floor === null || Number.isNaN(data.floor)) {
          ctx.addIssue({ code: "custom", message: "طبقه الزامی است", path: ["floor"] });
        }
      } else if (isWholeBuilding(data.propertyType)) {
        requireDefinedNumber(
          data.buildingFloors,
          ctx,
          ["buildingFloors"],
          "تعداد طبقات ساختمان الزامی است",
        );
      }
    }
    if (!land && !shop && !preSale) {
      if (!isSaleOrRent && !data.buildingAge?.trim()) {
        ctx.addIssue({ code: "custom", message: "سال ساخت الزامی است", path: ["buildingAge"] });
      } else if (data.buildingAge?.trim() && !isValidBuildingYear(data.buildingAge, BUILDING_YEAR_SPAN)) {
        ctx.addIssue({
          code: "custom",
          message: "سال ساخت باید یکی از ۲۰ سال اخیر باشد",
          path: ["buildingAge"],
        });
      }
    } else if (data.buildingAge?.trim() && !isValidBuildingYear(data.buildingAge, BUILDING_YEAR_SPAN)) {
      ctx.addIssue({
        code: "custom",
        message: "سال ساخت باید یکی از ۲۰ سال اخیر باشد",
        path: ["buildingAge"],
      });
    }

    if (preSale) {
      if (!data.projectName?.trim() && !data.developerName?.trim()) {
        ctx.addIssue({
          code: "custom",
          message: "نام پروژه یا نام سازنده الزامی است",
          path: ["projectName"],
        });
      }
      requireEnum(
        data.constructionProgress,
        ctx,
        ["constructionProgress"],
        "مرحله ساخت الزامی است",
      );
      if (!data.expectedDeliveryJalali?.trim()) {
        ctx.addIssue({
          code: "custom",
          message: "سال تحویل تقریبی الزامی است",
          path: ["expectedDeliveryJalali"],
        });
      } else if (
        !isValidDeliveryYear(data.expectedDeliveryJalali, PRE_SALE_DELIVERY_YEAR_HORIZON)
      ) {
        ctx.addIssue({
          code: "custom",
          message: "سال تحویل معتبر نیست",
          path: ["expectedDeliveryJalali"],
        });
      }
      requireDefinedNumber(data.downPayment, ctx, ["downPayment"], "بیعانه الزامی است", {
        allowZero: false,
      });
      if (
        data.installmentCount !== undefined &&
        data.installmentCount !== null &&
        Number(data.installmentCount) < 0
      ) {
        ctx.addIssue({
          code: "custom",
          message: "تعداد اقساط نمی‌تواند منفی باشد",
          path: ["installmentCount"],
        });
      }
      if (
        data.deliveryPayment !== undefined &&
        data.deliveryPayment !== null &&
        Number(data.deliveryPayment) < 0
      ) {
        ctx.addIssue({
          code: "custom",
          message: "مبلغ زمان تحویل نمی‌تواند منفی باشد",
          path: ["deliveryPayment"],
        });
      }
      if (
        data.preSaleContractStatus &&
        !Object.values(PreSaleContractStatus).includes(
          data.preSaleContractStatus as PreSaleContractStatus,
        )
      ) {
        ctx.addIssue({
          code: "custom",
          message: "وضعیت قرارداد پیش‌فروش نامعتبر است",
          path: ["preSaleContractStatus"],
        });
      }
    }

    if (!isSaleOrRent) {
      requireTrimmed(data.fullAddress, ctx, ["fullAddress"], "آدرس کامل الزامی است");
      if (
        !data.coordinates ||
        data.coordinates.lat === undefined ||
        data.coordinates.lng === undefined ||
        (data.coordinates.lat === 0 && data.coordinates.lng === 0)
      ) {
        ctx.addIssue({
          code: "custom",
          message: "موقعیت روی نقشه الزامی است",
          path: ["coordinates"],
        });
      }
    }

    if (data.dealType === DealType.RENT) {
      requireEnum(
        data.rentContractType,
        ctx,
        ["rentContractType"],
        "نوع قرارداد اجاره الزامی است",
      );
      const contract = data.rentContractType;
      if (contract === RentContractType.MORTGAGE_ONLY) {
        requireDefinedNumber(data.mortgage, ctx, ["mortgage"], "مبلغ رهن الزامی است", {
          allowZero: false,
        });
        if (
          data.rent !== undefined &&
          data.rent !== null &&
          !Number.isNaN(Number(data.rent)) &&
          Number(data.rent) !== 0
        ) {
          ctx.addIssue({
            code: "custom",
            message: "برای رهن کامل، اجاره ماهانه باید صفر باشد",
            path: ["rent"],
          });
        }
      } else if (contract === RentContractType.MORTGAGE_AND_RENT) {
        requireDefinedNumber(data.mortgage, ctx, ["mortgage"], "مبلغ رهن الزامی است", {
          allowZero: false,
        });
        requireDefinedNumber(data.rent, ctx, ["rent"], "اجاره ماهانه الزامی است", {
          allowZero: false,
        });
      } else if (contract === RentContractType.RENT_ONLY) {
        if (
          data.mortgage !== undefined &&
          data.mortgage !== null &&
          !Number.isNaN(Number(data.mortgage)) &&
          Number(data.mortgage) < 0
        ) {
          ctx.addIssue({
            code: "custom",
            message: "رهن نمی‌تواند منفی باشد",
            path: ["mortgage"],
          });
        }
        requireDefinedNumber(data.rent, ctx, ["rent"], "اجاره ماهانه الزامی است", {
          allowZero: false,
        });
      }
      requireEnum(data.vacancyStatus, ctx, ["vacancyStatus"], "وضعیت تخلیه الزامی است");
      if (data.rentConvertible) {
        requireDefinedNumber(
          data.conversionRate,
          ctx,
          ["conversionRate"],
          "نرخ تبدیل رهن و اجاره الزامی است",
          { allowZero: false },
        );
      }
      if (
        data.monthlyCharge !== undefined &&
        data.monthlyCharge !== null &&
        !Number.isNaN(Number(data.monthlyCharge)) &&
        Number(data.monthlyCharge) < 0
      ) {
        ctx.addIssue({
          code: "custom",
          message: "شارژ ماهانه نمی‌تواند منفی باشد",
          path: ["monthlyCharge"],
        });
      }
      if (
        data.petsAllowed &&
        !Object.values(PetsAllowed).includes(data.petsAllowed as PetsAllowed)
      ) {
        ctx.addIssue({
          code: "custom",
          message: "وضعیت حیوان خانگی نامعتبر است",
          path: ["petsAllowed"],
        });
      }
      if (
        data.utilitiesPayer &&
        !Object.values(UtilitiesPayer).includes(data.utilitiesPayer as UtilitiesPayer)
      ) {
        ctx.addIssue({
          code: "custom",
          message: "پرداخت‌کننده قبوض نامعتبر است",
          path: ["utilitiesPayer"],
        });
      }
    } else if (!data.priceNegotiable) {
      if (isSale) {
        const hasPrice =
          data.price !== undefined &&
          data.price !== null &&
          !Number.isNaN(Number(data.price)) &&
          Number(data.price) > 0;
        const hasPpm =
          data.pricePerMeter !== undefined &&
          data.pricePerMeter !== null &&
          !Number.isNaN(Number(data.pricePerMeter)) &&
          Number(data.pricePerMeter) > 0;
        if (!hasPrice && !hasPpm) {
          ctx.addIssue({
            code: "custom",
            message: "قیمت کل یا قیمت هر متر الزامی است",
            path: ["price"],
          });
        }
      } else {
        requireDefinedNumber(data.pricePerMeter, ctx, ["pricePerMeter"], "قیمت هر متر الزامی است", {
          allowZero: false,
        });
        requireDefinedNumber(data.price, ctx, ["price"], "قیمت کل الزامی است", {
          allowZero: false,
        });
      }
    }
    if (
      data.dealType !== DealType.RENT &&
      data.dealType !== DealType.PRE_SALE &&
      !data.paymentCash &&
      !data.paymentInstallment &&
      !data.paymentBarter
    ) {
      ctx.addIssue({
        code: "custom",
        message: "حداقل یک روش پرداخت الزامی است",
        path: ["paymentCash"],
      });
    }
    if (!isSaleOrRent) {
      requireTrimmed(data.priceNotes, ctx, ["priceNotes"], "توضیح قیمت الزامی است");
    }

    if (land) {
      if (!isSaleOrRent && !data.landSuitabilities?.length) {
        ctx.addIssue({
          code: "custom",
          message: "حداقل یک مورد «مناسب برای» الزامی است",
          path: ["landSuitabilities"],
        });
      } else if (data.landUseType && data.landSuitabilities?.length) {
        const allowed = new Set(
          LAND_SUITABILITIES_BY_USE[data.landUseType as LandUseType] ?? [],
        );
        if (data.landSuitabilities.some((item) => !allowed.has(item))) {
          ctx.addIssue({
            code: "custom",
            message: "گزینه‌های «مناسب برای» با کاربری انتخاب‌شده هم‌خوان نیست",
            path: ["landSuitabilities"],
          });
        }
      }
      if (data.hasDilapidatedBuilding) {
        requireDefinedNumber(
          data.existingBuildingArea,
          ctx,
          ["existingBuildingArea"],
          "متراژ بنای موجود الزامی است",
          { allowZero: false },
        );
      }
      if (
        data.landUseType === LandUseType.OFFICE &&
        data.requiredParkingCount !== undefined &&
        data.requiredParkingCount !== null &&
        data.requiredParkingCount < 0
      ) {
        ctx.addIssue({
          code: "custom",
          message: "تعداد پارکینگ نمی‌تواند منفی باشد",
          path: ["requiredParkingCount"],
        });
      }
      if (!isSaleOrRent) {
        requireEnum(
          data.constructionPermit,
          ctx,
          ["constructionPermit"],
          "وضعیت مجوز ساخت الزامی است",
        );
      }
    } else if (shop) {
      if (!isSaleOrRent) {
        requireEnum(data.facadeMaterial, ctx, ["facadeMaterial"], "متریال نما الزامی است");
        requireEnum(data.flooringType, ctx, ["flooringType"], "کفپوش الزامی است");
        requireEnum(data.shopTenure, ctx, ["shopTenure"], "نوع حق الزامی است");
        requireEnum(data.shopOccupancy, ctx, ["shopOccupancy"], "وضعیت کسب الزامی است");
      }
    } else if (industrial) {
      if (!isSaleOrRent) {
        requireEnum(data.parkingType, ctx, ["parkingType"], "نوع پارکینگ الزامی است");
        requireEnum(data.propertyCondition, ctx, ["propertyCondition"], "وضعیت کلی ملک الزامی است");
      }
      if (
        data.propertyType &&
        data.propertyCondition &&
        !isConditionAllowedForPropertyType(data.propertyType, data.propertyCondition)
      ) {
        ctx.addIssue({
          code: "custom",
          message: "این وضعیت برای نوع ملک انتخاب‌شده مجاز نیست",
          path: ["propertyCondition"],
        });
      }
    } else {
      if (!isSaleOrRent) {
        requireEnum(data.architectureStyle, ctx, ["architectureStyle"], "دیزاین داخلی الزامی است");
        requireEnum(data.parkingType, ctx, ["parkingType"], "نوع پارکینگ الزامی است");
        const showElevator = !houseOrVilla || villaShowsElevator(data.villaStructureType);
        if (showElevator && data.elevator) {
          requireEnum(data.elevatorType, ctx, ["elevatorType"], "نوع آسانسور الزامی است");
        }
        requireEnum(data.facadeMaterial, ctx, ["facadeMaterial"], "متریال نما الزامی است");
        requireEnum(data.flooringType, ctx, ["flooringType"], "کفپوش الزامی است");
        requireEnum(data.cabinetType, ctx, ["cabinetType"], "نوع کابینت الزامی است");
        requireEnum(data.propertyCondition, ctx, ["propertyCondition"], "وضعیت کلی ملک الزامی است");
        if (!houseOrVilla) {
          requireEnum(data.unitPosition, ctx, ["unitPosition"], "موقعیت واحد الزامی است");
        }
      }
      if (!houseOrVilla && data.unitPosition === UnitPosition.TWO_FRONT) {
        requireEnum(data.orientation, ctx, ["orientation"], "در حالت دوکله، جهت ملک الزامی است");
      }
      if (
        data.propertyType &&
        data.propertyCondition &&
        !isConditionAllowedForPropertyType(data.propertyType, data.propertyCondition)
      ) {
        ctx.addIssue({
          code: "custom",
          message: "این وضعیت برای نوع ملک انتخاب‌شده مجاز نیست",
          path: ["propertyCondition"],
        });
      }
    }

    if (!preSale && !isSaleOrRent) {
      if (!data.deedStatuses?.length) {
        ctx.addIssue({
          code: "custom",
          message: shop
            ? "حداقل یک وضعیت سند / مدرک الزامی است"
            : "حداقل یک وضعیت سند الزامی است",
          path: ["deedStatuses"],
        });
      }
      requireEnum(
        data.deliveryStatus,
        ctx,
        ["deliveryStatus"],
        shop ? "زمان تخلیه / واگذاری الزامی است" : "وضعیت تحویل الزامی است",
      );
    }
    if (!isSaleOrRent && !data.amenities?.length) {
      ctx.addIssue({
        code: "custom",
        message: shop
          ? "حداقل یک ویژگی مغازه الزامی است"
          : land
            ? "حداقل یک انشعاب یا ویژگی زمین الزامی است"
            : "حداقل یک امکان رفاهی الزامی است",
        path: ["amenities"],
      });
    }

    requireTrimmed(data.ownerName, ctx, ["ownerName"], "نام مالک الزامی است");
    if (!data.ownerMobile?.trim()) {
      // Unrestricted linked owner: backend may backfill mobile from the customer.
      // Restricted linked owner: proof-of-knowledge — client must enter the number.
      if (!data.ownerId?.trim() || data.ownerContactRestricted) {
        ctx.addIssue({
          code: "custom",
          message: data.ownerContactRestricted
            ? "برای لینک کردن این مالک باید شماره موبایل را خودتان وارد کنید"
            : "شماره موبایل مالک الزامی است",
          path: ["ownerMobile"],
        });
      }
    } else if (!isValidIranMobile(data.ownerMobile)) {
      ctx.addIssue({
        code: "custom",
        message: "شماره موبایل معتبر نیست (مثال: ۰۹۱۴۹۰۰۸۰۰۰)",
        path: ["ownerMobile"],
      });
    }
    if (!isSaleOrRent) {
      requireEnum(
        data.introductionMethod,
        ctx,
        ["introductionMethod"],
        "طریقه معرفی ملک الزامی است",
      );
      requireTrimmed(data.publicNotes, ctx, ["publicNotes"], "توضیحات عمومی الزامی است");
      if (!data.images?.length) {
        ctx.addIssue({
          code: "custom",
          message: "حداقل یک تصویر الزامی است",
          path: ["images"],
        });
      }
    }
  });

export type PropertyFormValues = z.infer<typeof propertyWizardSchema>;
export type ParticipationFormValues = z.infer<typeof participationSchema>;

/** Fields validated when advancing each standard wizard step. */
export const STANDARD_STEP_FIELDS: (keyof PropertyFormValues)[][] = [
  [
    "dealType",
    "title",
    "propertyType",
    "code",
    "area",
    "landArea",
    "landWidth",
    "landDepth",
    "passageWidth",
    "buildingDensity",
    "occupancyRatio",
    "landPlacement",
    "orientation",
    "landUseType",
    "hasMunicipalCorrection",
    "municipalCorrectionArea",
    "shopFrontage",
    "shopFloor",
    "shopPlacement",
    "rooms",
    "masterRooms",
    "buildingAge",
    "usageType",
    "additionalUsageTypes",
    "usageSections",
    "rentContractType",
    "projectName",
    "developerName",
    "projectPhase",
    "unitUnassigned",
    "expectedDeliveryJalali",
    "expectedDeliverySeason",
    "constructionProgress",
    "progressPercent",
  ],
  [
    "province",
    "city",
    "district",
    "street",
    "alley",
    "plaque",
    "unitNumber",
    "buildingFloors",
    "unitsPerFloor",
    "floor",
    "buildingAge",
    "fullAddress",
    "coordinates",
  ],
  [
    "pricePerMeter",
    "price",
    "priceNegotiable",
    "mortgage",
    "rent",
    "rentContractType",
    "rentConvertible",
    "conversionRate",
    "monthlyCharge",
    "rentPaymentDue",
    "paymentCash",
    "paymentInstallment",
    "paymentBarter",
    "priceNotes",
    "downPayment",
    "installmentCount",
    "installmentAmount",
    "deliveryPayment",
  ],
  [
    "architectureStyle",
    "parkingType",
    "parking",
    "elevator",
    "elevatorType",
    "warehouse",
    "facadeMaterial",
    "flooringType",
    "cabinetType",
    "guardName",
    "guardPhone",
    "propertyCondition",
    "unitPosition",
    "orientation",
    "villaStructureType",
    "villaPosition",
    "landSuitabilities",
    "constructionPermit",
    "existingBuildingArea",
    "allowedFloors",
    "hasThreePhasePower",
    "commercialGroundFloor",
    "requiredParkingCount",
    "industrialStructureType",
    "ceilingHeight",
    "powerAmperage",
    "shopTenure",
    "shopOccupancy",
    "vacancyStatus",
    "leaseDuration",
    "furnishing",
    "commercialRentSubject",
    "petsAllowed",
    "utilitiesPayer",
    "hasDilapidatedBuilding",
    "exchangeable",
    "preSaleContractStatus",
    "hasBuildingPermit",
  ],
  ["deedStatuses", "deliveryStatus", "amenities"],
  [
    "ownerId",
    "ownerName",
    "ownerMobile",
    "ownerContactRestricted",
    "introductionMethod",
    "hideOwnerPhone",
    "fileOwnership",
    "status",
    "publishNationalNetwork",
    "publishToSite",
    "isConfidential",
    "followerIds",
    "consultantId",
    "publicNotes",
    "images",
    "coverImageIndex",
  ],
];

/** Location step fields; whole-building and industrial omit single-unit fields. */
export function standardStep1Fields(
  propertyType: PropertyType | "",
): (keyof PropertyFormValues)[] {
  const fields = [...STANDARD_STEP_FIELDS[1]];
  if (isWholeBuilding(propertyType) || isIndustrial(propertyType)) {
    return fields.filter(
      (field) =>
        field !== "unitNumber" &&
        field !== "unitsPerFloor" &&
        field !== "floor" &&
        (!isIndustrial(propertyType) || field !== "buildingFloors"),
    );
  }
  return fields;
}

/** Details step fields; shop validates deedStatuses here (not on amenities). */
export function standardStep3Fields(
  propertyType: PropertyType | "",
): (keyof PropertyFormValues)[] {
  const fields = [...STANDARD_STEP_FIELDS[3]];
  if (isShop(propertyType)) {
    fields.push("deedStatuses");
  }
  return fields;
}

/** Amenities step fields; shop deedStatuses already validated on details. */
export function standardStep4Fields(
  propertyType: PropertyType | "",
): (keyof PropertyFormValues)[] {
  const fields = [...STANDARD_STEP_FIELDS[4]];
  if (isShop(propertyType)) {
    return fields.filter((field) => field !== "deedStatuses");
  }
  return fields;
}

/** Fields validated when advancing each participation wizard step. */
export const PARTICIPATION_STEP_FIELDS: string[][] = [
  ["dealType", "title", "code"],
  [
    "province",
    "city",
    "district",
    "participation.fileRange",
    "participation.neighborhood",
    "participation.street",
    "participation.alley",
    "participation.plaque",
    "participation.landArea",
    "participation.landFrontage",
    "participation.landPosition",
    "orientation",
    "participation.currentUsage",
    "participation.ownershipModel",
  ],
  ["participation.owners"],
  [
    "participation.permitStatus",
    "participation.allowedFloors",
    "participation.allowedDensity",
    "participation.occupancyRatio",
    "participation.buildableUnits",
    "participation.approxUsefulArea",
    "participation.ownersSharePercent",
    "participation.builderSharePercent",
    "participation.totalBlaavaz",
    "participation.valuationAddendum",
    "participation.buildProposalTime",
    "participation.expectedMaterialCost",
    "participation.proposedContractType",
  ],
  [
    "fileOwnership",
    "participation.consultantNotes",
    "participation.documents",
    "status",
    "participation.giftSuite",
    "images",
  ],
];

export function standardStep0Fields(
  isParticipation: boolean,
  propertyType: PropertyType | "",
  dealType: DealType | "" = "",
): (keyof PropertyFormValues)[] {
  if (isParticipation) return ["dealType", "title", "code"];
  const fields: (keyof PropertyFormValues)[] = [
    "dealType",
    "title",
    "code",
    "propertyType",
    "area",
  ];
  if (isLand(propertyType)) {
    fields.push(
      "landWidth",
      "landDepth",
      "passageWidth",
      "buildingDensity",
      "occupancyRatio",
      "landPlacement",
      "orientation",
      "landUseType",
      "hasMunicipalCorrection",
      "municipalCorrectionArea",
    );
    return fields;
  }
  fields.push("usageType", "additionalUsageTypes", "usageSections");
  if (isShop(propertyType)) {
    fields.push("shopFrontage", "shopFloor", "shopPlacement");
    if (dealType === DealType.RENT) {
      fields.push("rentContractType");
    }
    return fields;
  }
  if (isIndustrial(propertyType)) {
    fields.push("landArea", "buildingAge");
    if (dealType === DealType.RENT) {
      fields.push("rentContractType");
    }
    return fields;
  }
  fields.push("rooms", "masterRooms");
  if (isHouseOrVilla(propertyType) || isWholeBuilding(propertyType)) {
    fields.push("landArea");
  }
  if (isHouseOrVilla(propertyType)) {
    if (dealType !== DealType.PRE_SALE) {
      fields.push("buildingAge");
    }
  }
  if (dealType === DealType.RENT && supportsRentPropertyType(propertyType)) {
    fields.push("rentContractType");
  }
  if (
    supportsPreSalePropertyType(propertyType) &&
    dealType === DealType.PRE_SALE
  ) {
    fields.push(
      "projectName",
      "developerName",
      "projectPhase",
      "expectedDeliveryJalali",
      "expectedDeliverySeason",
      "constructionProgress",
      "progressPercent",
    );
    if (preSaleUsesUnitStack(propertyType)) {
      fields.push("unitUnassigned");
    }
  }
  return fields;
}

export const STANDARD_STEP_LABELS = [
  "اطلاعات پایه",
  "موقعیت و آدرس",
  "قیمت",
  "اطلاعات تکمیلی",
  "امکانات و شرایط",
  "مالک و گالری",
] as const;

export const PARTICIPATION_STEP_LABELS = [
  "اطلاعات پایه",
  "موقعیت و زمین",
  "مالکین",
  "شرایط مشارکت",
  "مدارک و وضعیت",
] as const;

const emptyParticipation = (): ParticipationFormValues => ({
  fileRange: "",
  neighborhood: "",
  street: "",
  alley: "",
  plaque: "",
  landArea: 0,
  landFrontage: 0,
  landPosition: "",
  currentUsage: "",
  ownershipModel: "",
  owners: [
    {
      name: "",
      phone: "",
      shareArea: 0,
      deedStatus: "",
      qarzAmount: 0,
      paymentTime: "",
      notes: "",
    },
  ],
  permitStatus: "",
  allowedFloors: 0,
  allowedDensity: 0,
  occupancyRatio: 0,
  buildableUnits: 0,
  approxUsefulArea: 0,
  ownersSharePercent: 0,
  builderSharePercent: 0,
  totalBlaavaz: 0,
  valuationAddendum: "",
  buildProposalTime: "",
  expectedMaterialCost: 0,
  proposedContractType: "",
  consultantNotes: "",
  documents: [],
  giftSuite: "",
});

/** Fresh default values for the create wizard. */
export const propertyDefaultValues: PropertyFormValues = {
  dealType: DealType.SALE,
  listingMode: ListingMode.READY,
  code: "P-",
  title: "",
  propertyType: "",
  area: undefined,
  landArea: undefined,
  villaStructureType: "",
  villaPosition: "",
  landWidth: undefined,
  landDepth: undefined,
  passageWidth: undefined,
  buildingDensity: undefined,
  occupancyRatio: undefined,
  allowedFloors: undefined,
  landPlacement: "",
  landUseType: "",
  hasDilapidatedBuilding: false,
  existingBuildingArea: undefined,
  hasMunicipalCorrection: false,
  municipalCorrectionArea: undefined,
  exchangeable: false,
  landSuitabilities: [],
  constructionPermit: "",
  hasThreePhasePower: false,
  commercialGroundFloor: false,
  requiredParkingCount: undefined,
  industrialStructureType: "",
  ceilingHeight: undefined,
  powerAmperage: undefined,
  shopFrontage: undefined,
  shopFloor: "",
  shopPlacement: "",
  shopTenure: "",
  shopOccupancy: "",
  rooms: undefined,
  masterRooms: undefined,
  usageType: UsageType.RESIDENTIAL,
  additionalUsageTypes: [],
  usageSections: [],
  province: "اردبیل",
  city: "",
  district: "",
  street: "",
  alley: "",
  plaque: "",
  unitNumber: "",
  buildingFloors: undefined,
  unitsPerFloor: "",
  floor: undefined,
  buildingAge: "",
  fullAddress: "",
  coordinates: undefined,
  projectName: "",
  developerName: "",
  projectPhase: "",
  unitUnassigned: false,
  expectedDeliveryJalali: "",
  expectedDeliverySeason: "",
  constructionProgress: "",
  progressPercent: undefined,
  downPayment: undefined,
  installmentCount: undefined,
  installmentAmount: undefined,
  deliveryPayment: undefined,
  preSaleContractStatus: "",
  hasBuildingPermit: undefined,
  rentContractType: "",
  vacancyStatus: "",
  leaseDuration: LeaseDuration.ONE_YEAR,
  furnishing: "",
  rentConvertible: false,
  conversionRate: undefined,
  monthlyCharge: undefined,
  rentPaymentDue: "",
  petsAllowed: "",
  utilitiesPayer: "",
  commercialRentSubject: "",
  pricePerMeter: undefined,
  price: undefined,
  priceNegotiable: false,
  mortgage: undefined,
  rent: undefined,
  paymentCash: true,
  paymentInstallment: false,
  paymentBarter: false,
  priceNotes: "",
  architectureStyle: "",
  parkingType: "",
  parking: false,
  elevator: false,
  elevatorType: "",
  warehouse: false,
  facadeMaterial: "",
  flooringType: "",
  cabinetType: "",
  guardName: "",
  guardPhone: "",
  propertyCondition: "",
  unitPosition: "",
  orientation: "",
  deedStatuses: [],
  deliveryStatus: "",
  amenities: [],
  ownerId: "",
  ownerName: "",
  ownerMobile: "",
  ownerContactRestricted: false,
  introductionMethod: "",
  hideOwnerPhone: false,
  fileOwnership: FileOwnership.CONSULTANT,
  fileScope: "",
  status: PropertyStatus.AVAILABLE,
  publishNationalNetwork: false,
  publishToSite: true,
  soldAt: "",
  consultantName: "",
  isConfidential: false,
  followerIds: [],
  consultantId: "",
  privateNotes: "",
  publicNotes: "",
  description: "",
  images: [],
  coverImageIndex: 0,
  participation: emptyParticipation(),
};

/** Cleared values when leaving PRE_SALE / switching to a disallowed type. */
export const clearedPreSaleFormValues = {
  listingMode: ListingMode.READY as ListingMode,
  projectName: "",
  developerName: "",
  projectPhase: "",
  unitUnassigned: false,
  expectedDeliveryJalali: "",
  expectedDeliverySeason: "" as const,
  constructionProgress: "" as const,
  progressPercent: undefined as number | undefined,
  downPayment: undefined as number | undefined,
  installmentCount: undefined as number | undefined,
  installmentAmount: undefined as number | undefined,
  deliveryPayment: undefined as number | undefined,
  preSaleContractStatus: "" as const,
  hasBuildingPermit: undefined as boolean | undefined,
};

/** Cleared values when leaving RENT deal type. */
export const clearedRentFormValues = {
  rentContractType: "" as const,
  vacancyStatus: "" as const,
  leaseDuration: LeaseDuration.ONE_YEAR,
  furnishing: "" as const,
  rentConvertible: false,
  conversionRate: undefined as number | undefined,
  monthlyCharge: undefined as number | undefined,
  rentPaymentDue: "" as const,
  petsAllowed: "" as const,
  utilitiesPayer: "" as const,
  commercialRentSubject: "" as const,
  mortgage: undefined as number | undefined,
  rent: undefined as number | undefined,
};

export function propertyToFormValues(
  property: Partial<Omit<Property, "id" | "createdAt" | "updatedAt">> & {
    id?: string;
  },
): PropertyFormValues {
  const p = property.participation;
  return {
    ...propertyDefaultValues,
    dealType: property.dealType ?? DealType.SALE,
    listingMode:
      supportsPreSalePropertyType(property.propertyType) &&
      (property.dealType === DealType.PRE_SALE ||
        property.listingMode === ListingMode.PRE_SALE)
        ? ListingMode.PRE_SALE
        : ListingMode.READY,
    code: property.code ?? "P-",
    title: property.title ?? "",
    propertyType: property.propertyType ?? "",
    area: property.area,
    landArea: property.landArea,
    villaStructureType: property.villaStructureType ?? "",
    villaPosition: normalizeLegacyCornerPlacement(property.villaPosition as VillaPosition | ""),
    landWidth: property.landWidth,
    landDepth: property.landDepth,
    passageWidth: property.passageWidth,
    buildingDensity: property.buildingDensity,
    occupancyRatio: property.occupancyRatio,
    allowedFloors: property.allowedFloors,
    landPlacement: normalizeLegacyCornerPlacement(property.landPlacement as LandPlacement | ""),
    landUseType: property.landUseType ?? "",
    hasDilapidatedBuilding: property.hasDilapidatedBuilding ?? false,
    existingBuildingArea: property.existingBuildingArea,
    hasMunicipalCorrection: property.hasMunicipalCorrection ?? false,
    municipalCorrectionArea: property.municipalCorrectionArea,
    exchangeable: property.exchangeable ?? false,
    landSuitabilities: property.landSuitabilities ?? [],
    constructionPermit: property.constructionPermit ?? "",
    hasThreePhasePower: property.hasThreePhasePower ?? false,
    commercialGroundFloor: property.commercialGroundFloor ?? false,
    requiredParkingCount: property.requiredParkingCount,
    industrialStructureType: property.industrialStructureType ?? "",
    ceilingHeight: property.ceilingHeight,
    powerAmperage: property.powerAmperage,
    shopFrontage: property.shopFrontage,
    shopFloor: property.shopFloor ?? "",
    shopPlacement: normalizeLegacyCornerPlacement(property.shopPlacement as ShopPlacement | ""),
    shopTenure: property.shopTenure ?? "",
    shopOccupancy: property.shopOccupancy ?? "",
    rooms: property.rooms,
    masterRooms:
      property.rooms && property.rooms > 0 ? (property.masterRooms ?? 0) : 0,
    usageType: isLand(property.propertyType) ? "" : (property.usageType ?? ""),
    additionalUsageTypes: isLand(property.propertyType)
      ? []
      : additionalUsageTypesFromProperty(property),
    usageSections: isLand(property.propertyType)
      ? []
      : usageSectionsFromProperty(property),
    province: property.province ?? "اردبیل",
    city: property.city ?? "",
    district: property.district ?? "",
    street: property.street ?? "",
    alley: property.alley ?? "",
    plaque: property.plaque ?? "",
    unitNumber: property.unitNumber ?? "",
    buildingFloors: property.buildingFloors,
    unitsPerFloor: property.unitsPerFloor ?? "",
    floor: property.floor,
    buildingAge:
      property.buildingAge && /^\d{4}$/.test(property.buildingAge)
        ? property.buildingAge
        : "",
    fullAddress: property.fullAddress ?? property.address ?? "",
    coordinates: property.coordinates ?? undefined,
    projectName: property.projectName ?? "",
    developerName: property.developerName ?? "",
    projectPhase: property.projectPhase ?? "",
    unitUnassigned: property.unitUnassigned ?? false,
    expectedDeliveryJalali:
      property.expectedDeliveryJalali && /^\d{4}$/.test(property.expectedDeliveryJalali)
        ? property.expectedDeliveryJalali
        : "",
    expectedDeliverySeason: property.expectedDeliverySeason ?? "",
    constructionProgress: property.constructionProgress ?? "",
    progressPercent: property.progressPercent,
    downPayment: property.downPayment,
    installmentCount: property.installmentCount,
    installmentAmount: property.installmentAmount,
    deliveryPayment: property.deliveryPayment,
    preSaleContractStatus: property.preSaleContractStatus ?? "",
    hasBuildingPermit:
      property.dealType === DealType.PRE_SALE ||
      property.listingMode === ListingMode.PRE_SALE
        ? (property.hasBuildingPermit ?? false)
        : undefined,
    rentContractType: property.rentContractType ?? "",
    vacancyStatus: property.vacancyStatus ?? "",
    leaseDuration: property.leaseDuration || LeaseDuration.ONE_YEAR,
    furnishing: property.furnishing ?? "",
    rentConvertible: property.rentConvertible ?? false,
    conversionRate: property.conversionRate,
    monthlyCharge: property.monthlyCharge,
    rentPaymentDue: property.rentPaymentDue ?? "",
    petsAllowed: property.petsAllowed ?? "",
    utilitiesPayer: property.utilitiesPayer ?? "",
    commercialRentSubject: property.commercialRentSubject ?? "",
    pricePerMeter: property.pricePerMeter,
    price: property.price,
    priceNegotiable: property.priceNegotiable ?? false,
    mortgage: property.mortgage,
    rent: property.rent,
    paymentCash: property.paymentCash ?? false,
    paymentInstallment: property.paymentInstallment ?? false,
    paymentBarter: property.paymentBarter ?? false,
    priceNotes: property.priceNotes ?? "",
    architectureStyle: property.architectureStyle ?? "",
    parkingType: property.parkingType ?? "",
    parking: property.parking ?? false,
    elevator: property.elevator ?? false,
    elevatorType: property.elevatorType ?? "",
    warehouse: property.warehouse ?? false,
    facadeMaterial: property.facadeMaterial ?? "",
    flooringType: property.flooringType ?? "",
    cabinetType: property.cabinetType ?? "",
    guardName: property.guardName ?? "",
    guardPhone: property.guardPhone ?? "",
    propertyCondition: property.propertyCondition ?? "",
    unitPosition:
      property.unitPosition &&
      ["NORTH", "SOUTH", "EAST", "WEST"].includes(property.unitPosition)
        ? ""
        : (property.unitPosition ?? ""),
    orientation:
      property.orientation ||
      (property.unitPosition &&
      ["NORTH", "SOUTH", "EAST", "WEST"].includes(property.unitPosition)
        ? (property.unitPosition as unknown as PropertyOrientation)
        : ""),
    deedStatuses: property.deedStatuses ?? [],
    deliveryStatus: property.deliveryStatus ?? "",
    amenities: property.amenities ?? [],
    ownerId: property.ownerId ?? "",
    ownerName: property.ownerName ?? "",
    ownerMobile: property.ownerMobile ?? "",
    ownerContactRestricted: false,
    introductionMethod: property.introductionMethod ?? "",
    hideOwnerPhone: property.hideOwnerPhone ?? false,
    fileOwnership: property.fileOwnership ?? FileOwnership.CONSULTANT,
    fileScope: property.fileScope ?? "",
    status: property.status ?? PropertyStatus.AVAILABLE,
    publishNationalNetwork: property.publishNationalNetwork ?? false,
    publishToSite: property.publishToSite ?? true,
    soldAt: property.soldAt ?? "",
    consultantName: property.consultantName ?? "",
    isConfidential: false,
    followerIds: property.followerIds ?? [],
    consultantId: property.consultantId ?? "",
    privateNotes: property.privateNotes ?? "",
    publicNotes: property.publicNotes ?? property.description ?? "",
    description: property.description ?? "",
    images: property.images ?? [],
    coverImageIndex: property.coverImageIndex ?? 0,
    participation: p
      ? {
          ...emptyParticipation(),
          ...p,
          owners:
            p.owners?.length > 0
              ? p.owners.map((o) => ({ ...o }))
              : emptyParticipation().owners,
        }
      : emptyParticipation(),
  };
}

function buildAddress(values: PropertyFormValues): string {
  if (values.fullAddress?.trim()) return values.fullAddress.trim();
  if (values.dealType === DealType.PARTICIPATION && values.participation) {
    const parts = [
      values.city,
      values.district,
      values.participation.neighborhood,
      values.participation.street,
      values.participation.alley,
      values.participation.plaque,
    ].filter(Boolean);
    return parts.join("، ");
  }
  const parts = [
    values.city,
    values.district,
    values.street,
    values.alley,
    values.plaque,
    values.unitNumber && !isWholeBuilding(values.propertyType)
      ? `واحد ${values.unitNumber}`
      : "",
  ].filter(Boolean);
  return parts.join("، ");
}

export function formValuesToCreateInput(
  values: PropertyFormValues,
): CreatePropertyInput {
  const isParticipation = values.dealType === DealType.PARTICIPATION;
  const participation = values.participation;

  const landArea = participation?.landArea ?? 0;
  const area = isParticipation
    ? landArea || values.area || 0
    : values.area ?? 0;

  const price =
    values.priceNegotiable || values.price === undefined
      ? values.priceNegotiable
        ? 0
        : values.price ?? 0
      : values.price;

  const hasParking =
    values.parking ||
    (values.parkingType !== "" && values.parkingType !== ParkingType.NONE);

  const participationPayload: ParticipationDetails | undefined = isParticipation
    ? {
        fileRange: participation?.fileRange ?? "",
        neighborhood: participation?.neighborhood ?? "",
        street: participation?.street ?? "",
        alley: participation?.alley ?? "",
        plaque: participation?.plaque ?? "",
        landArea: participation?.landArea ?? 0,
        landFrontage: participation?.landFrontage ?? 0,
        landPosition: (participation?.landPosition ?? "") as ParticipationDetails["landPosition"],
        currentUsage: participation?.currentUsage ?? "",
        ownershipModel: (participation?.ownershipModel ??
          "") as ParticipationDetails["ownershipModel"],
        owners: (participation?.owners ?? []).map((o) => ({
          ...o,
          phone: normalizeIranMobile(o.phone) || o.phone,
        })) as ParticipationOwner[],
        permitStatus: (participation?.permitStatus ??
          "") as ParticipationDetails["permitStatus"],
        allowedFloors: participation?.allowedFloors ?? 0,
        allowedDensity: participation?.allowedDensity ?? 0,
        occupancyRatio: participation?.occupancyRatio ?? 0,
        buildableUnits: participation?.buildableUnits ?? 0,
        approxUsefulArea: participation?.approxUsefulArea ?? 0,
        ownersSharePercent: participation?.ownersSharePercent ?? 0,
        builderSharePercent: participation?.builderSharePercent ?? 0,
        totalBlaavaz: participation?.totalBlaavaz ?? 0,
        valuationAddendum: participation?.valuationAddendum ?? "",
        buildProposalTime: participation?.buildProposalTime ?? "",
        expectedMaterialCost: participation?.expectedMaterialCost ?? 0,
        proposedContractType: (participation?.proposedContractType ??
          "") as ParticipationDetails["proposedContractType"],
        consultantNotes: participation?.consultantNotes ?? "",
        documents: participation?.documents ?? [],
        giftSuite: (participation?.giftSuite ??
          "") as ParticipationDetails["giftSuite"],
      }
    : undefined;

  const ownerName =
    values.ownerName ||
    participation?.owners?.[0]?.name ||
    "";
  const ownerMobileRaw =
    values.ownerMobile ||
    participation?.owners?.[0]?.phone ||
    "";
  const ownerMobile = normalizeIranMobile(ownerMobileRaw) || ownerMobileRaw;
  const guardPhone = values.guardPhone
    ? normalizeIranMobile(values.guardPhone) || values.guardPhone
    : "";
  const landListing = !isParticipation && isLand(values.propertyType);
  const shopListing = !isParticipation && isShop(values.propertyType);
  const houseOrVilla = isHouseOrVilla(values.propertyType);
  const wholeBuilding = isWholeBuilding(values.propertyType);
  const industrialListing = !isParticipation && isIndustrial(values.propertyType);
  const shopInMall = shopListing && values.shopPlacement === ShopPlacement.MALL;
  const preSale = isPreSaleListing(values.propertyType, values.dealType);
  const allowedAmenities = new Set(
    amenityGroupsForPropertyType(
      isParticipation ? PropertyType.LAND : values.propertyType,
      values.landUseType,
    ).flatMap((group) => group.items),
  );
  const sanitizedAmenities = (values.amenities ?? []).filter((item) =>
    allowedAmenities.has(item),
  );

  return {
    code: values.code,
    title: values.title,
    address: buildAddress(values),
    city: values.city,
    district: values.district,
    area,
    landArea:
      houseOrVilla || wholeBuilding || industrialListing
        ? (values.landArea ?? 0)
        : 0,
    villaStructureType: isHouseOrVilla(values.propertyType)
      ? values.villaStructureType
      : "",
    villaPosition: houseOrVilla ? values.villaPosition : "",
    landWidth: landListing ? (values.landWidth ?? 0) : 0,
    landDepth: landListing ? (values.landDepth ?? 0) : 0,
    passageWidth: landListing ? (values.passageWidth ?? 0) : 0,
    buildingDensity: landListing ? (values.buildingDensity ?? 0) : 0,
    occupancyRatio: landListing ? (values.occupancyRatio ?? 0) : 0,
    allowedFloors: landListing ? (values.allowedFloors ?? 0) : 0,
    landPlacement: landListing ? values.landPlacement : "",
    landUseType: landListing ? values.landUseType : "",
    hasDilapidatedBuilding: landListing ? values.hasDilapidatedBuilding : false,
    existingBuildingArea:
      landListing && values.hasDilapidatedBuilding
        ? (values.existingBuildingArea ?? 0)
        : 0,
    hasMunicipalCorrection: landListing ? values.hasMunicipalCorrection : false,
    municipalCorrectionArea:
      landListing && values.hasMunicipalCorrection
        ? (values.municipalCorrectionArea ?? 0)
        : 0,
    exchangeable: landListing ? values.exchangeable : false,
    landSuitabilities: landListing ? (values.landSuitabilities ?? []) : [],
    constructionPermit: landListing ? values.constructionPermit : "",
    hasThreePhasePower:
      industrialListing
        ? Boolean(values.hasThreePhasePower)
        : landListing &&
            (values.landUseType === LandUseType.COMMERCIAL ||
              values.landUseType === LandUseType.MIXED)
          ? values.hasThreePhasePower
          : false,
    commercialGroundFloor:
      landListing && values.landUseType === LandUseType.MIXED
        ? values.commercialGroundFloor
        : false,
    requiredParkingCount:
      landListing && values.landUseType === LandUseType.OFFICE
        ? (values.requiredParkingCount ?? 0)
        : 0,
    industrialStructureType: industrialListing
      ? values.industrialStructureType
      : "",
    ceilingHeight: industrialListing ? (values.ceilingHeight ?? 0) : 0,
    powerAmperage:
      industrialListing && values.hasThreePhasePower
        ? (values.powerAmperage ?? 0)
        : 0,
    shopFrontage: shopListing ? (values.shopFrontage ?? 0) : 0,
    shopFloor: shopListing ? values.shopFloor : "",
    shopPlacement: shopListing ? values.shopPlacement : "",
    shopTenure: shopListing ? values.shopTenure : "",
    shopOccupancy: shopListing ? values.shopOccupancy : "",
    price: values.dealType === DealType.RENT ? 0 : (price ?? 0),
    mortgage: values.dealType === DealType.RENT ? (values.mortgage ?? 0) : 0,
    rent:
      values.dealType === DealType.RENT
        ? values.rentContractType === RentContractType.MORTGAGE_ONLY
          ? 0
          : (values.rent ?? 0)
        : 0,
    rentContractType:
      values.dealType === DealType.RENT ? values.rentContractType : "",
    vacancyStatus: values.dealType === DealType.RENT ? values.vacancyStatus : "",
    leaseDuration: values.dealType === DealType.RENT ? values.leaseDuration : "",
    furnishing:
      values.dealType === DealType.RENT &&
      (requiresRentFurnishing(values.propertyType) || values.furnishing)
        ? values.furnishing
        : "",
    rentConvertible:
      values.dealType === DealType.RENT ? Boolean(values.rentConvertible) : false,
    conversionRate:
      values.dealType === DealType.RENT && values.rentConvertible
        ? (values.conversionRate ?? 0)
        : 0,
    monthlyCharge:
      values.dealType === DealType.RENT ? (values.monthlyCharge ?? 0) : 0,
    rentPaymentDue:
      values.dealType === DealType.RENT &&
      rentContractHasMonthlyRent(values.rentContractType) &&
      (values.rent ?? 0) > 0
        ? values.rentPaymentDue
        : "",
    petsAllowed:
      values.dealType === DealType.RENT && showsRentPets(values.propertyType)
        ? values.petsAllowed
        : "",
    utilitiesPayer:
      values.dealType === DealType.RENT ? values.utilitiesPayer : "",
    commercialRentSubject:
      values.dealType === DealType.RENT &&
      requiresCommercialRentSubject(values.propertyType)
        ? values.commercialRentSubject
        : "",
    propertyType: isParticipation
      ? PropertyType.LAND
      : (values.propertyType as PropertyType),
    rooms: landListing || shopListing || industrialListing ? 0 : (values.rooms ?? 0),
    masterRooms:
      landListing || shopListing || industrialListing || !values.rooms
        ? 0
        : (values.masterRooms ?? 0),
    floor:
      landListing || shopListing || wholeBuilding || industrialListing
        ? 0
        : (values.floor ?? 0),
    parking: landListing || shopListing ? false : hasParking,
    elevator:
      landListing || shopListing || industrialListing
        ? false
        : isHouseOrVilla(values.propertyType) &&
            !villaShowsElevator(values.villaStructureType)
          ? false
          : values.elevator,
    elevatorType:
      shopListing || industrialListing
        ? ""
        : values.elevator &&
            (!isHouseOrVilla(values.propertyType) ||
              villaShowsElevator(values.villaStructureType))
          ? values.elevatorType
          : "",
    warehouse:
      landListing || shopListing || industrialListing ? false : values.warehouse,
    images: values.images,
    coordinates: values.coordinates ?? { lat: 0, lng: 0 },
    status: values.status,
    ownerId: values.ownerId,
    consultantId: values.consultantId,
    description: values.publicNotes || values.description || "",
    dealType: values.dealType,
    listingMode: preSale ? ListingMode.PRE_SALE : ListingMode.READY,
    usageType: landListing ? "" : values.usageType,
    usageTypes: landListing
      ? []
      : uniqueUsageValues([
          values.usageType,
          ...(values.additionalUsageTypes ?? []),
        ]),
    usageSections: landListing
      ? []
      : (values.usageSections ?? [])
          .map((section) => ({
            name: section.name.trim(),
            usage: section.usage,
            ...(section.area && section.area > 0 ? { area: section.area } : {}),
          }))
          .filter((section) => section.name && section.usage),
    province: values.province,
    street: values.street,
    alley: values.alley,
    plaque: values.plaque,
    unitNumber:
      landListing ||
      houseOrVilla ||
      wholeBuilding ||
      industrialListing ||
      (shopListing && !shopInMall)
        ? ""
        : values.unitNumber,
    buildingFloors:
      landListing || shopListing || industrialListing ? 0 : values.buildingFloors,
    unitsPerFloor:
      landListing ||
      houseOrVilla ||
      shopListing ||
      wholeBuilding ||
      industrialListing
        ? ""
        : values.unitsPerFloor,
    buildingAge: landListing || shopListing || preSale ? "" : values.buildingAge,
    fullAddress: values.fullAddress,
    projectName: preSale ? values.projectName : "",
    developerName: preSale ? values.developerName : "",
    projectPhase: preSale ? values.projectPhase : "",
    unitUnassigned:
      preSale && preSaleUsesUnitStack(values.propertyType)
        ? values.unitUnassigned
        : false,
    expectedDeliveryJalali: preSale ? values.expectedDeliveryJalali : "",
    expectedDeliverySeason: preSale ? values.expectedDeliverySeason : "",
    constructionProgress: preSale ? values.constructionProgress : "",
    progressPercent: preSale ? (values.progressPercent ?? 0) : 0,
    downPayment: preSale ? (values.downPayment ?? 0) : 0,
    installmentCount: preSale ? (values.installmentCount ?? 0) : 0,
    installmentAmount: preSale ? (values.installmentAmount ?? 0) : 0,
    deliveryPayment: preSale ? (values.deliveryPayment ?? 0) : 0,
    preSaleContractStatus: preSale ? values.preSaleContractStatus : "",
    hasBuildingPermit: preSale ? Boolean(values.hasBuildingPermit) : false,
    pricePerMeter: values.dealType === DealType.RENT ? 0 : (values.pricePerMeter ?? 0),
    priceNegotiable: values.dealType === DealType.RENT ? false : values.priceNegotiable,
    paymentCash: values.paymentCash,
    paymentInstallment: values.paymentInstallment,
    paymentBarter: values.paymentBarter || (landListing && values.exchangeable),
    priceNotes: values.priceNotes,
    architectureStyle:
      landListing || shopListing || industrialListing
        ? ""
        : values.architectureStyle,
    parkingType: landListing || shopListing ? "" : values.parkingType,
    facadeMaterial: landListing || industrialListing ? "" : values.facadeMaterial,
    flooringType: landListing || industrialListing ? "" : values.flooringType,
    cabinetType:
      landListing || shopListing || industrialListing ? "" : values.cabinetType,
    guardName: landListing || shopListing ? "" : values.guardName,
    guardPhone: landListing || shopListing ? "" : guardPhone,
    propertyCondition: landListing || shopListing ? "" : values.propertyCondition,
    unitPosition:
      landListing || houseOrVilla || shopListing || industrialListing
        ? ""
        : values.unitPosition,
    orientation: shopListing || industrialListing ? "" : values.orientation,
    deedStatuses: values.deedStatuses,
    deliveryStatus: values.deliveryStatus,
    amenities: sanitizedAmenities,
    ownerName,
    ownerMobile,
    introductionMethod: values.introductionMethod,
    hideOwnerPhone: false,
    fileOwnership: values.fileOwnership,
    fileScope: values.fileScope,
    publishNationalNetwork: values.publishNationalNetwork,
    publishToSite: values.publishToSite,
    isConfidential: false,
    followerIds: values.followerIds,
    privateNotes: values.privateNotes,
    publicNotes: values.publicNotes,
    coverImageIndex: values.coverImageIndex,
    participation: participationPayload,
  };
}
