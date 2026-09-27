/**
 * AMLAK CRM — Property Wizard Form Schema (Zod)
 * ---------------------------------------------
 * Validation + mapping for the multi-step property create/edit wizard.
 */

import { z } from "zod";

import {
  ArchitectureStyle,
  CabinetType,
  DealType,
  DeedStatus,
  DeliveryStatus,
  ElevatorType,
  FacadeMaterial,
  FileOwnership,
  FileScope,
  FlooringType,
  GiftSuiteStatus,
  IntroductionMethod,
  LandPosition,
  OwnershipModel,
  ParkingType,
  ParticipationContractType,
  PermitStatus,
  PropertyCondition,
  PropertyStatus,
  PropertyType,
  UnitPosition,
  UsageType,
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
  isConditionAllowedForPropertyType,
  isHouseOrVilla,
  isUsageAllowedForPropertyType,
  villaShowsElevator,
} from "@/constants";
import { isValidBuildingYear } from "@/lib/jalali";
import {
  additionalUsageTypesFromProperty,
  usageSectionsFromProperty,
} from "@/lib/property-usage";

export const PROPERTY_TYPE_VALUES = Object.values(PropertyType);
export const PROPERTY_STATUS_VALUES = Object.values(PropertyStatus);
export const DEAL_TYPE_VALUES = Object.values(DealType);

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

    deedStatuses: z.array(z.enum(Object.values(DeedStatus) as [DeedStatus, ...DeedStatus[]])).default([]),
    deliveryStatus: emptyableEnum(Object.values(DeliveryStatus)),
    amenities: z.array(z.string()).default([]),

    ownerId: z.string().trim().default(""),
    ownerName: z.string().trim().default(""),
    ownerMobile: z.string().trim().default(""),
    introductionMethod: emptyableEnum(Object.values(IntroductionMethod)),
    hideOwnerPhone: z.boolean().default(false),
    fileOwnership: z.enum(Object.values(FileOwnership) as [FileOwnership, ...FileOwnership[]]).default(FileOwnership.CONSULTANT),
    fileScope: emptyableEnum(Object.values(FileScope)),
    status: z.enum(PROPERTY_STATUS_VALUES).default(PropertyStatus.AVAILABLE),
    publishNationalNetwork: z.boolean().default(false),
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

      requireTrimmed(p.fileRange, ctx, ["participation", "fileRange"], "رانج فایل الزامی است");
      requireTrimmed(p.neighborhood, ctx, ["participation", "neighborhood"], "محله الزامی است");
      requireTrimmed(p.street, ctx, ["participation", "street"], "خیابان الزامی است");
      requireTrimmed(p.alley, ctx, ["participation", "alley"], "کوچه الزامی است");
      requireTrimmed(p.plaque, ctx, ["participation", "plaque"], "پلاک الزامی است");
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
      requireTrimmed(p.currentUsage, ctx, ["participation", "currentUsage"], "کاربری فعلی الزامی است");
      requireEnum(p.ownershipModel, ctx, ["participation", "ownershipModel"], "وضعیت مالکیت الزامی است");
      requireEnum(p.permitStatus, ctx, ["participation", "permitStatus"], "وضعیت مجوز الزامی است");
      requireDefinedNumber(
        p.allowedFloors,
        ctx,
        ["participation", "allowedFloors"],
        "تعداد طبقات مجاز الزامی است",
      );
      requireDefinedNumber(
        p.allowedDensity,
        ctx,
        ["participation", "allowedDensity"],
        "تراکم مجاز الزامی است",
      );
      requireDefinedNumber(
        p.occupancyRatio,
        ctx,
        ["participation", "occupancyRatio"],
        "سطح اشغال الزامی است",
      );
      requireDefinedNumber(
        p.buildableUnits,
        ctx,
        ["participation", "buildableUnits"],
        "تعداد واحد قابل ساخت الزامی است",
      );
      requireDefinedNumber(
        p.approxUsefulArea,
        ctx,
        ["participation", "approxUsefulArea"],
        "متراژ تقریبی مفید الزامی است",
        { allowZero: false },
      );
      requireDefinedNumber(
        p.ownersSharePercent,
        ctx,
        ["participation", "ownersSharePercent"],
        "درصد سهم مالکین الزامی است",
      );
      requireDefinedNumber(
        p.builderSharePercent,
        ctx,
        ["participation", "builderSharePercent"],
        "درصد سهم سازنده الزامی است",
      );
      requireDefinedNumber(
        p.totalBlaavaz,
        ctx,
        ["participation", "totalBlaavaz"],
        "مبلغ بلاعوض الزامی است",
      );
      requireTrimmed(
        p.valuationAddendum,
        ctx,
        ["participation", "valuationAddendum"],
        "متمم ارزش‌گذاری الزامی است",
      );
      requireTrimmed(
        p.buildProposalTime,
        ctx,
        ["participation", "buildProposalTime"],
        "زمان تعیین ساخت الزامی است",
      );
      requireDefinedNumber(
        p.expectedMaterialCost,
        ctx,
        ["participation", "expectedMaterialCost"],
        "مبلغ متریال الزامی است",
      );
      requireEnum(
        p.proposedContractType,
        ctx,
        ["participation", "proposedContractType"],
        "نوع قرارداد الزامی است",
      );
      requireTrimmed(
        p.consultantNotes,
        ctx,
        ["participation", "consultantNotes"],
        "توضیحات مشاور الزامی است",
      );
      requireEnum(p.giftSuite, ctx, ["participation", "giftSuite"], "وضعیت سوئیت هدیه الزامی است");
      if (!p.documents?.length) {
        ctx.addIssue({
          code: "custom",
          message: "حداقل یک مدرک الزامی است",
          path: ["participation", "documents"],
        });
      }

      const owners = p.owners ?? [];
      if (owners.length === 0) {
        ctx.addIssue({
          code: "custom",
          message: "حداقل یک مالک الزامی است",
          path: ["participation", "owners"],
        });
      }
      owners.forEach((o, i) => {
        requireTrimmed(o.name, ctx, ["participation", "owners", i, "name"], "نام مالک الزامی است");
        if (!o.phone?.trim()) {
          ctx.addIssue({
            code: "custom",
            message: "شماره موبایل الزامی است",
            path: ["participation", "owners", i, "phone"],
          });
        } else if (!isValidIranMobile(o.phone)) {
          ctx.addIssue({
            code: "custom",
            message: "شماره موبایل معتبر نیست",
            path: ["participation", "owners", i, "phone"],
          });
        }
        requireDefinedNumber(
          o.shareArea,
          ctx,
          ["participation", "owners", i, "shareArea"],
          "متراژ سهم الزامی است",
          { allowZero: false },
        );
        requireTrimmed(
          o.deedStatus,
          ctx,
          ["participation", "owners", i, "deedStatus"],
          "وضعیت سند الزامی است",
        );
        requireDefinedNumber(
          o.qarzAmount,
          ctx,
          ["participation", "owners", i, "qarzAmount"],
          "مبلغ قرض‌الحسنه الزامی است",
        );
        requireTrimmed(
          o.paymentTime,
          ctx,
          ["participation", "owners", i, "paymentTime"],
          "زمان پرداخت الزامی است",
        );
        requireTrimmed(
          o.notes,
          ctx,
          ["participation", "owners", i, "notes"],
          "توضیحات مالک الزامی است",
        );
      });

      if (!data.images?.length) {
        ctx.addIssue({
          code: "custom",
          message: "حداقل یک تصویر الزامی است",
          path: ["images"],
        });
      }
      return;
    }

    requireEnum(data.propertyType, ctx, ["propertyType"], "نوع ملک الزامی است");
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
      if (!name && !usage) return;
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
    const houseOrVilla = isHouseOrVilla(data.propertyType);
    requireDefinedNumber(
      data.area,
      ctx,
      ["area"],
      houseOrVilla ? "متراژ بنا الزامی است" : "متراژ الزامی است",
      { allowZero: false },
    );
    if (houseOrVilla) {
      requireDefinedNumber(data.landArea, ctx, ["landArea"], "متراژ زمین الزامی است", {
        allowZero: false,
      });
      requireEnum(
        data.villaStructureType,
        ctx,
        ["villaStructureType"],
        "نوع ویلا / سازه الزامی است",
      );
      requireEnum(data.villaPosition, ctx, ["villaPosition"], "موقعیت ملک الزامی است");
    }
    requireDefinedNumber(
      data.rooms,
      ctx,
      ["rooms"],
      houseOrVilla ? "تعداد اتاق الزامی است" : "تعداد خواب الزامی است",
    );
    const rooms = data.rooms ?? 0;
    if (rooms > 0) {
      if (data.masterRooms === undefined || data.masterRooms === null || Number.isNaN(Number(data.masterRooms))) {
        ctx.addIssue({
          code: "custom",
          message: "تعداد خواب مستر را مشخص کنید",
          path: ["masterRooms"],
        });
      } else if (data.masterRooms > rooms) {
        ctx.addIssue({
          code: "custom",
          message: "تعداد مستر نمی‌تواند بیشتر از تعداد خواب باشد",
          path: ["masterRooms"],
        });
      }
    }

    requireTrimmed(data.province, ctx, ["province"], "استان الزامی است");
    requireTrimmed(data.city, ctx, ["city"], "شهر الزامی است");
    requireTrimmed(data.district, ctx, ["district"], "محدوده / منطقه الزامی است");
    requireTrimmed(data.street, ctx, ["street"], "خیابان الزامی است");
    requireTrimmed(data.alley, ctx, ["alley"], "کوچه الزامی است");
    requireTrimmed(data.plaque, ctx, ["plaque"], "پلاک الزامی است");
    if (!houseOrVilla) {
      requireTrimmed(data.unitNumber, ctx, ["unitNumber"], "شماره واحد الزامی است");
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
    }
    if (!data.buildingAge?.trim()) {
      ctx.addIssue({ code: "custom", message: "سال ساخت الزامی است", path: ["buildingAge"] });
    } else if (!isValidBuildingYear(data.buildingAge, BUILDING_YEAR_SPAN)) {
      ctx.addIssue({
        code: "custom",
        message: "سال ساخت باید یکی از ۲۰ سال اخیر باشد",
        path: ["buildingAge"],
      });
    }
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

    if (data.dealType === DealType.RENT) {
      requireDefinedNumber(data.mortgage, ctx, ["mortgage"], "رهن الزامی است");
      requireDefinedNumber(data.rent, ctx, ["rent"], "اجاره ماهانه الزامی است");
    } else if (!data.priceNegotiable) {
      requireDefinedNumber(data.pricePerMeter, ctx, ["pricePerMeter"], "قیمت هر متر الزامی است", {
        allowZero: false,
      });
      requireDefinedNumber(data.price, ctx, ["price"], "قیمت کل الزامی است", {
        allowZero: false,
      });
    }
    if (!data.paymentCash && !data.paymentInstallment && !data.paymentBarter) {
      ctx.addIssue({
        code: "custom",
        message: "حداقل یک روش پرداخت الزامی است",
        path: ["paymentCash"],
      });
    }
    requireTrimmed(data.priceNotes, ctx, ["priceNotes"], "توضیح قیمت الزامی است");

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
    if (!houseOrVilla) {
      requireEnum(data.unitPosition, ctx, ["unitPosition"], "موقعیت واحد الزامی است");
    }

    if (!data.deedStatuses?.length) {
      ctx.addIssue({
        code: "custom",
        message: "حداقل یک وضعیت سند الزامی است",
        path: ["deedStatuses"],
      });
    }
    requireEnum(data.deliveryStatus, ctx, ["deliveryStatus"], "وضعیت تحویل الزامی است");
    if (!data.amenities?.length) {
      ctx.addIssue({
        code: "custom",
        message: "حداقل یک امکان رفاهی الزامی است",
        path: ["amenities"],
      });
    }

    requireTrimmed(data.ownerName, ctx, ["ownerName"], "نام مالک الزامی است");
    if (!data.ownerMobile?.trim()) {
      if (!data.ownerId?.trim()) {
        ctx.addIssue({
          code: "custom",
          message: "شماره موبایل مالک الزامی است",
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
    "rooms",
    "masterRooms",
    "usageType",
    "additionalUsageTypes",
    "usageSections",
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
    "paymentCash",
    "paymentInstallment",
    "paymentBarter",
    "priceNotes",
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
    "villaStructureType",
    "villaPosition",
  ],
  ["deedStatuses", "deliveryStatus", "amenities"],
  [
    "ownerId",
    "ownerName",
    "ownerMobile",
    "introductionMethod",
    "hideOwnerPhone",
    "fileOwnership",
    "status",
    "publishNationalNetwork",
    "isConfidential",
    "followerIds",
    "consultantId",
    "publicNotes",
    "images",
    "coverImageIndex",
  ],
];

/** Fields validated when advancing each participation wizard step. */
export const PARTICIPATION_STEP_FIELDS: string[][] = [
  ["dealType", "title", "code", "propertyType"],
  [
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
  houseOrVilla: boolean,
): (keyof PropertyFormValues)[] {
  if (isParticipation) return ["dealType", "title", "code"];
  const fields: (keyof PropertyFormValues)[] = [
    "dealType",
    "title",
    "code",
    "propertyType",
    "usageType",
    "additionalUsageTypes",
    "usageSections",
    "area",
    "rooms",
    "masterRooms",
  ];
  if (houseOrVilla) {
    fields.push("landArea", "buildingAge");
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
  code: "P-",
  title: "",
  propertyType: "",
  area: undefined,
  landArea: undefined,
  villaStructureType: "",
  villaPosition: "",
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
  pricePerMeter: undefined,
  price: undefined,
  priceNegotiable: false,
  mortgage: undefined,
  rent: undefined,
  paymentCash: false,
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
  deedStatuses: [],
  deliveryStatus: "",
  amenities: [],
  ownerId: "",
  ownerName: "",
  ownerMobile: "",
  introductionMethod: "",
  hideOwnerPhone: false,
  fileOwnership: FileOwnership.CONSULTANT,
  fileScope: "",
  status: PropertyStatus.AVAILABLE,
  publishNationalNetwork: false,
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

export function propertyToFormValues(
  property: Partial<Omit<Property, "id" | "createdAt" | "updatedAt">> & {
    id?: string;
  },
): PropertyFormValues {
  const p = property.participation;
  return {
    ...propertyDefaultValues,
    dealType: property.dealType ?? DealType.SALE,
    code: property.code ?? "P-",
    title: property.title ?? "",
    propertyType: property.propertyType ?? "",
    area: property.area,
    landArea: property.landArea,
    villaStructureType: property.villaStructureType ?? "",
    villaPosition: property.villaPosition ?? "",
    rooms: property.rooms,
    masterRooms:
      property.rooms && property.rooms > 0 ? (property.masterRooms ?? 0) : 0,
    usageType: property.usageType ?? "",
    additionalUsageTypes: additionalUsageTypesFromProperty(property),
    usageSections: usageSectionsFromProperty(property),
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
    unitPosition: property.unitPosition ?? "",
    deedStatuses: property.deedStatuses ?? [],
    deliveryStatus: property.deliveryStatus ?? "",
    amenities: property.amenities ?? [],
    ownerId: property.ownerId ?? "",
    ownerName: property.ownerName ?? "",
    ownerMobile: property.ownerMobile ?? "",
    introductionMethod: property.introductionMethod ?? "",
    hideOwnerPhone: property.hideOwnerPhone ?? false,
    fileOwnership: property.fileOwnership ?? FileOwnership.CONSULTANT,
    fileScope: property.fileScope ?? "",
    status: property.status ?? PropertyStatus.AVAILABLE,
    publishNationalNetwork: property.publishNationalNetwork ?? false,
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
    values.unitNumber ? `واحد ${values.unitNumber}` : "",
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

  return {
    code: values.code,
    title: values.title,
    address: buildAddress(values),
    city: values.city,
    district: values.district,
    area,
    landArea: isHouseOrVilla(values.propertyType) ? (values.landArea ?? 0) : 0,
    villaStructureType: isHouseOrVilla(values.propertyType)
      ? values.villaStructureType
      : "",
    villaPosition: isHouseOrVilla(values.propertyType) ? values.villaPosition : "",
    price: price ?? 0,
    mortgage: values.mortgage ?? 0,
    rent: values.rent ?? 0,
    propertyType: isParticipation
      ? PropertyType.LAND
      : (values.propertyType as PropertyType),
    rooms: values.rooms ?? 0,
    masterRooms: values.rooms ? (values.masterRooms ?? 0) : 0,
    floor: values.floor ?? 0,
    parking: hasParking,
    elevator:
      isHouseOrVilla(values.propertyType) && !villaShowsElevator(values.villaStructureType)
        ? false
        : values.elevator,
    elevatorType:
      values.elevator &&
      (!isHouseOrVilla(values.propertyType) ||
        villaShowsElevator(values.villaStructureType))
        ? values.elevatorType
        : "",
    warehouse: values.warehouse,
    images: values.images,
    coordinates: values.coordinates ?? { lat: 0, lng: 0 },
    status: values.status,
    ownerId: values.ownerId,
    consultantId: values.consultantId,
    description: values.publicNotes || values.description || "",
    dealType: values.dealType,
    usageType: values.usageType,
    usageTypes: uniqueUsageValues([
      values.usageType,
      ...(values.additionalUsageTypes ?? []),
    ]),
    usageSections: (values.usageSections ?? [])
      .map((section) => ({
        name: section.name.trim(),
        usage: section.usage,
      }))
      .filter((section) => section.name && section.usage),
    province: values.province,
    street: values.street,
    alley: values.alley,
    plaque: values.plaque,
    unitNumber: values.unitNumber,
    buildingFloors: values.buildingFloors,
    unitsPerFloor: values.unitsPerFloor,
    buildingAge: values.buildingAge,
    fullAddress: values.fullAddress,
    pricePerMeter: values.pricePerMeter,
    priceNegotiable: values.priceNegotiable,
    paymentCash: values.paymentCash,
    paymentInstallment: values.paymentInstallment,
    paymentBarter: values.paymentBarter,
    priceNotes: values.priceNotes,
    architectureStyle: values.architectureStyle,
    parkingType: values.parkingType,
    facadeMaterial: values.facadeMaterial,
    flooringType: values.flooringType,
    cabinetType: values.cabinetType,
    guardName: values.guardName,
    guardPhone,
    propertyCondition: values.propertyCondition,
    unitPosition: isHouseOrVilla(values.propertyType) ? "" : values.unitPosition,
    deedStatuses: values.deedStatuses,
    deliveryStatus: values.deliveryStatus,
    amenities: values.amenities,
    ownerName,
    ownerMobile,
    introductionMethod: values.introductionMethod,
    hideOwnerPhone: false,
    fileOwnership: values.fileOwnership,
    fileScope: values.fileScope,
    publishNationalNetwork: values.publishNationalNetwork,
    isConfidential: false,
    followerIds: values.followerIds,
    privateNotes: values.privateNotes,
    publicNotes: values.publicNotes,
    coverImageIndex: values.coverImageIndex,
    participation: participationPayload,
  };
}
