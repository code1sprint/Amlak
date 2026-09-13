/**
 * AMLAK CRM — Property Wizard Form Schema (Zod)
 * ---------------------------------------------
 * Validation + mapping for the multi-step property create/edit wizard.
 */

import { z } from "zod";

import {
  ArchitectureStyle,
  BuildingAge,
  CabinetType,
  DealType,
  DeedStatus,
  DeliveryStatus,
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
  type CreatePropertyInput,
  type ParticipationDetails,
  type ParticipationOwner,
  type Property,
} from "@/types";
import {
  isValidIranMobile,
  normalizeIranMobile,
} from "@/utils/phone";
import { SUBURB_KIND_VALUES } from "@/constants";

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

/** Optional mobile: empty OK; otherwise must match Iran mobile formats. */
const optionalIranMobile = z
  .string()
  .trim()
  .default("")
  .refine((v) => !v || isValidIranMobile(v), {
    message: "شماره موبایل معتبر نیست",
  });

export const participationOwnerSchema = z.object({
  // Soft at schema level — enforced in superRefine only for PARTICIPATION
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
    rooms: optionalNumber((n) => n >= 0, "تعداد خواب نمی‌تواند منفی باشد"),
    usageType: emptyableEnum(Object.values(UsageType)),

    province: z.string().trim().default(""),
    city: z.string().trim().default(""),
    district: z.string().trim().default(""),
    suburb: emptyableEnum(SUBURB_KIND_VALUES),
    street: z.string().trim().default(""),
    alley: z.string().trim().default(""),
    plaque: z.string().trim().default(""),
    unitNumber: z.string().trim().default(""),
    buildingFloors: optionalNumber((n) => n >= 0),
    unitsPerFloor: z.string().trim().default(""),
    floor: optionalNumber((n) => Number.isInteger(n), "طبقه باید عدد صحیح باشد"),
    buildingAge: emptyableEnum(Object.values(BuildingAge)),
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
    fileOwnership: z.enum(Object.values(FileOwnership) as [FileOwnership, ...FileOwnership[]]).default(FileOwnership.AGENCY),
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
      if (!data.city?.trim()) {
        ctx.addIssue({ code: "custom", message: "شهر الزامی است", path: ["city"] });
      }
      const owners = data.participation?.owners ?? [];
      if (owners.length === 0) {
        ctx.addIssue({
          code: "custom",
          message: "حداقل یک مالک الزامی است",
          path: ["participation", "owners"],
        });
      }
      owners.forEach((o, i) => {
        if (!o.name?.trim()) {
          ctx.addIssue({
            code: "custom",
            message: "نام مالک الزامی است",
            path: ["participation", "owners", i, "name"],
          });
        }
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
      });
      return;
    }

    if (!data.propertyType) {
      ctx.addIssue({
        code: "custom",
        message: "نوع ملک الزامی است",
        path: ["propertyType"],
      });
    }
    if (!data.province?.trim()) {
      ctx.addIssue({ code: "custom", message: "استان الزامی است", path: ["province"] });
    }
    if (!data.city?.trim()) {
      ctx.addIssue({ code: "custom", message: "شهر الزامی است", path: ["city"] });
    }
    if (data.floor === undefined || data.floor === null) {
      ctx.addIssue({ code: "custom", message: "طبقه الزامی است", path: ["floor"] });
    }
    if (!data.buildingAge) {
      ctx.addIssue({ code: "custom", message: "سن بنا الزامی است", path: ["buildingAge"] });
    }
    if (
      data.dealType !== DealType.RENT &&
      !data.priceNegotiable &&
      (data.price === undefined || data.price === null)
    ) {
      ctx.addIssue({ code: "custom", message: "قیمت کل الزامی است", path: ["price"] });
    }
    if (!data.ownerName?.trim()) {
      ctx.addIssue({ code: "custom", message: "نام مالک الزامی است", path: ["ownerName"] });
    }
    // Linked owner: backend fills mobile from customer when contact is restricted.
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
  });

export type PropertyFormValues = z.infer<typeof propertyWizardSchema>;
export type ParticipationFormValues = z.infer<typeof participationSchema>;

/** Fields validated when advancing each standard wizard step. */
export const STANDARD_STEP_FIELDS: (keyof PropertyFormValues)[][] = [
  ["dealType", "title", "propertyType", "code", "area", "rooms", "usageType"],
  [
    "province",
    "city",
    "district",
    "suburb",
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
    "warehouse",
    "facadeMaterial",
    "flooringType",
    "cabinetType",
    "guardName",
    "guardPhone",
    "propertyCondition",
    "unitPosition",
  ],
  ["deedStatuses", "deliveryStatus", "amenities"],
  [
    "ownerId",
    "ownerName",
    "ownerMobile",
    "introductionMethod",
    "hideOwnerPhone",
    "fileOwnership",
    "fileScope",
    "status",
    "publishNationalNetwork",
    "isConfidential",
    "followerIds",
    "consultantId",
    "privateNotes",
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
  rooms: undefined,
  usageType: UsageType.RESIDENTIAL,
  province: "تهران",
  city: "",
  district: "",
  suburb: "",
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
  fileOwnership: FileOwnership.AGENCY,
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
    rooms: property.rooms,
    usageType: property.usageType ?? "",
    province: property.province ?? "تهران",
    city: property.city ?? "",
    district: property.district ?? "",
    suburb:
      property.suburb === "حومه" || property.suburb === "روستا"
        ? property.suburb
        : "",
    street: property.street ?? "",
    alley: property.alley ?? "",
    plaque: property.plaque ?? "",
    unitNumber: property.unitNumber ?? "",
    buildingFloors: property.buildingFloors,
    unitsPerFloor: property.unitsPerFloor ?? "",
    floor: property.floor,
    buildingAge: property.buildingAge ?? "",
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
    fileOwnership: property.fileOwnership ?? FileOwnership.AGENCY,
    fileScope: property.fileScope ?? "",
    status: property.status ?? PropertyStatus.AVAILABLE,
    publishNationalNetwork: property.publishNationalNetwork ?? false,
    isConfidential: property.isConfidential ?? false,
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
      values.suburb,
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
    values.suburb,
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
    suburb: values.suburb,
    area,
    price: price ?? 0,
    mortgage: values.mortgage ?? 0,
    rent: values.rent ?? 0,
    propertyType: isParticipation
      ? PropertyType.LAND
      : (values.propertyType as PropertyType),
    rooms: values.rooms ?? 0,
    floor: values.floor ?? 0,
    parking: hasParking,
    elevator: values.elevator,
    warehouse: values.warehouse,
    images: values.images,
    coordinates: values.coordinates ?? { lat: 0, lng: 0 },
    status: values.status,
    ownerId: values.ownerId,
    consultantId: values.consultantId,
    description: values.publicNotes || values.description || "",
    dealType: values.dealType,
    usageType: values.usageType,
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
    unitPosition: values.unitPosition,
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
    isConfidential: values.isConfidential,
    followerIds: values.followerIds,
    privateNotes: values.privateNotes,
    publicNotes: values.publicNotes,
    coverImageIndex: values.coverImageIndex,
    participation: participationPayload,
  };
}

/** Legacy alias kept for any remaining imports. */
export const propertySchema = propertyWizardSchema;
