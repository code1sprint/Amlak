/**
 * Safe, customer-facing fields for the A4 property PDF sheet.
 * Never includes owner contact, private notes, guard details, or file code.
 */

import {
  ARCHITECTURE_STYLE_LABELS,
  BUILDING_AGE_LABELS,
  CABINET_TYPE_LABELS,
  CONSTRUCTION_PERMIT_LABELS,
  CONSTRUCTION_STAGE_LABELS,
  DEAL_TYPE_LABELS,
  DEED_STATUS_LABELS,
  DELIVERY_SEASON_LABELS,
  DELIVERY_STATUS_LABELS,
  ELEVATOR_TYPE_LABELS,
  FACADE_MATERIAL_LABELS,
  FLOORING_TYPE_LABELS,
  FURNISHING_LABELS,
  INDUSTRIAL_STRUCTURE_TYPE_LABELS,
  LAND_PLACEMENT_LABELS,
  LAND_SUITABILITY_LABELS,
  LAND_USE_TYPE_LABELS,
  LEASE_DURATION_LABELS,
  PARKING_TYPE_LABELS,
  PETS_ALLOWED_LABELS,
  PRE_SALE_CONTRACT_STATUS_LABELS,
  PROPERTY_CONDITION_LABELS,
  PROPERTY_TYPE_LABELS,
  RENT_CONTRACT_TYPE_LABELS,
  RENT_PAYMENT_DUE_LABELS,
  COMMERCIAL_RENT_SUBJECT_LABELS,
  SHOP_FLOOR_LABELS,
  SHOP_OCCUPANCY_LABELS,
  SHOP_PLACEMENT_LABELS,
  SHOP_TENURE_LABELS,
  UNIT_POSITION_LABELS,
  PROPERTY_ORIENTATION_LABELS,
  normalizeLegacyCornerPlacement,
  VACANCY_STATUS_LABELS,
  UTILITIES_PAYER_LABELS,
  VILLA_POSITION_LABELS,
  VILLA_STRUCTURE_TYPE_LABELS,
  commercialRentInvolvesGoodwill,
  deedStatusesDisplayLabel,
  isHouseOrVilla,
  isIndustrial,
  isLand,
  isPreSaleListing,
  isShop,
  isWholeBuilding,
} from "@/constants";
import { formatRoomsBreakdown } from "@/lib/property-rooms";
import { formatUsageLabel, formatUsageSectionDetail } from "@/lib/property-usage";
import { toPersianDigits } from "@/lib/jalali";
import { formatCurrency } from "@/utils/format";
import { resolveMediaUrl } from "@/utils/media";
import {
  ArchitectureStyle,
  BuildingAge,
  CabinetType,
  DealType,
  DeedStatus,
  DeliveryStatus,
  ElevatorType,
  FacadeMaterial,
  FlooringType,
  Furnishing,
  LeaseDuration,
  ParkingType,
  PetsAllowed,
  PropertyCondition,
  PropertyOrientation,
  RentContractType,
  RentPaymentDue,
  CommercialRentSubject,
  UnitPosition,
  UtilitiesPayer,
  VacancyStatus,
  type AgencyProfile,
  type ConstructionPermitType,
  type IndustrialStructureType,
  type LandPlacement,
  type LandSuitability,
  type LandUseType,
  type Property,
  type ShopFloor,
  type ShopOccupancy,
  type ShopPlacement,
  type ShopTenure,
  type VillaPosition,
  type VillaStructureType,
} from "@/types";

export type PropertySheetSpec = {
  label: string;
  value: string;
};

export type PropertySheetBrand = {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  logoUrl?: string;
  primaryColor: string;
};

export const SHEET_TABLE_MAX_IDS = 20;
export {
  SHEET_FILTER_SCOPE,
  SHEET_TABLE_MAX_FILTER_ROWS,
  buildSheetFilterHref,
  parseSheetFilterQuery,
  type PropertySheetFilterQuery,
} from "./property-sheet-query";

export type PropertySheetTableRow = {
  title: string;
  dealLabel: string;
  typeLabel: string;
  usageLabel: string;
  location: string;
  area: string;
  rooms: string;
  floor: string;
  price: string;
};

export type PropertySheetModel = {
  title: string;
  dealLabel: string;
  typeLabel: string;
  usageLabel: string;
  location: string;
  street: string | null;
  coverUrl?: string;
  specs: PropertySheetSpec[];
  details: PropertySheetSpec[];
  prices: PropertySheetSpec[];
  priceNotes: string | null;
  amenities: string[];
  notes: string | null;
};

function nonEmpty(value: string | undefined | null): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed ? trimmed : null;
}

function labeled<T extends string>(
  map: Record<T, string>,
  value: string | undefined | null,
): string | null {
  const key = nonEmpty(value);
  if (!key) return null;
  return map[key as T] ?? null;
}

function pushSpec(
  list: PropertySheetSpec[],
  label: string,
  value: string | null | undefined,
) {
  const text = nonEmpty(value);
  if (!text) return;
  list.push({ label, value: text });
}

function buildingAgeLabel(raw: string | undefined): string | null {
  const value = nonEmpty(raw);
  if (!value) return null;
  if (/^\d{4}$/.test(value)) return toPersianDigits(value);
  return BUILDING_AGE_LABELS[value as BuildingAge] ?? value;
}

export function buildPropertySheetBrand(agency: AgencyProfile): PropertySheetBrand {
  const phone = nonEmpty(agency.phone) ?? nonEmpty(agency.mobile) ?? "";
  return {
    name: nonEmpty(agency.name) ?? "بنگاه املاک",
    tagline: nonEmpty(agency.tagline) ?? "",
    address: nonEmpty(agency.address) ?? "",
    phone,
    logoUrl: resolveMediaUrl(agency.logoDarkUrl || agency.logoLightUrl),
    primaryColor: nonEmpty(agency.primaryColor) ?? "#480010",
  };
}

export function buildPropertySheetModel(property: Property): PropertySheetModel {
  const deal = property.dealType ?? DealType.SALE;
  const district =
    deal === DealType.PARTICIPATION
      ? nonEmpty(property.participation?.neighborhood) ?? nonEmpty(property.district)
      : nonEmpty(property.district);
  const city = nonEmpty(property.city);
  const location =
    district && city && district !== city
      ? `${district}، ${city}`
      : (district ?? city ?? "");

  const usageLabel = formatUsageLabel(property);

  const specs: PropertySheetSpec[] = [];
  if (usageLabel) {
    specs.push({ label: "کاربری", value: usageLabel });
  }
  const area =
    deal === DealType.PARTICIPATION && (property.participation?.landArea ?? 0) > 0
      ? property.participation!.landArea
      : property.area;
  if ((area ?? 0) > 0) {
    specs.push({
      label: isShop(property.propertyType)
        ? "متراژ مفید"
        : isLand(property.propertyType)
          ? "متراژ کل"
          : isHouseOrVilla(property.propertyType)
            ? "متراژ بنا"
            : "متراژ",
      value: `${toPersianDigits(Math.round(area))} متر`,
    });
  }
  if (isShop(property.propertyType) && (property.shopFrontage ?? 0) > 0) {
    specs.push({
      label: "عرض دهنه",
      value: `${toPersianDigits(property.shopFrontage ?? 0)} متر`,
    });
  }
  const shopFloorLabel = isShop(property.propertyType)
    ? labeled(SHOP_FLOOR_LABELS, property.shopFloor as ShopFloor)
    : null;
  if (shopFloorLabel) {
    specs.push({ label: "طبقه", value: shopFloorLabel });
  }
  if (
    (isHouseOrVilla(property.propertyType) ||
      isWholeBuilding(property.propertyType) ||
      isIndustrial(property.propertyType)) &&
    (property.landArea ?? 0) > 0
  ) {
    specs.push({
      label: "متراژ زمین",
      value: `${toPersianDigits(Math.round(property.landArea!))} متر`,
    });
  }
  if (
    deal !== DealType.PARTICIPATION &&
    !isShop(property.propertyType) &&
    !isIndustrial(property.propertyType) &&
    (property.rooms ?? 0) > 0
  ) {
    specs.push({
      label: isHouseOrVilla(property.propertyType) ? "اتاق" : "خواب",
      value: formatRoomsBreakdown(property.rooms, property.masterRooms),
    });
  }
  if (
    !isHouseOrVilla(property.propertyType) &&
    !isLand(property.propertyType) &&
    !isShop(property.propertyType) &&
    !isWholeBuilding(property.propertyType) &&
    !isIndustrial(property.propertyType) &&
    (property.floor ?? 0) > 0
  ) {
    specs.push({ label: "طبقه", value: toPersianDigits(property.floor) });
  }
  if (isWholeBuilding(property.propertyType) && (property.buildingFloors ?? 0) > 0) {
    specs.push({ label: "تعداد طبقات", value: toPersianDigits(property.buildingFloors ?? 0) });
  }
  const age = buildingAgeLabel(property.buildingAge);
  if (age) specs.push({ label: "سال / سن بنا", value: age });
  if (isPreSaleListing(property.propertyType, property.dealType, property.listingMode)) {
    specs.push({ label: "وضعیت", value: "پیش‌فروش" });
    if (property.projectName?.trim()) {
      specs.push({ label: "پروژه", value: property.projectName.trim() });
    }
  }

  const details: PropertySheetSpec[] = [];
  if (isPreSaleListing(property.propertyType, property.dealType, property.listingMode)) {
    pushSpec(details, "نام پروژه", nonEmpty(property.projectName));
    pushSpec(details, "سازنده", nonEmpty(property.developerName));
    pushSpec(details, "فاز / بلوک", nonEmpty(property.projectPhase));
    pushSpec(
      details,
      "مرحله ساخت",
      labeled(CONSTRUCTION_STAGE_LABELS, property.constructionProgress as never),
    );
    const deliveryParts = [
      property.expectedDeliveryJalali
        ? toPersianDigits(property.expectedDeliveryJalali)
        : null,
      labeled(DELIVERY_SEASON_LABELS, property.expectedDeliverySeason as never),
    ].filter(Boolean);
    if (deliveryParts.length) {
      pushSpec(details, "تحویل تقریبی", deliveryParts.join(" — "));
    }
    if ((property.downPayment ?? 0) > 0) {
      pushSpec(details, "بیعانه", formatCurrency(property.downPayment ?? 0));
    }
    pushSpec(
      details,
      "وضعیت قرارداد",
      labeled(PRE_SALE_CONTRACT_STATUS_LABELS, property.preSaleContractStatus as never),
    );
  }
  if (deal === DealType.PARTICIPATION) {
    pushSpec(details, "کاربری فعلی", nonEmpty(property.participation?.currentUsage));
  }
  if (!isLand(property.propertyType)) {
    for (const section of property.usageSections ?? []) {
      const name = nonEmpty(section.name);
      const detail = formatUsageSectionDetail(section);
      if (name && detail !== "—") pushSpec(details, name, detail);
    }
  }
  if (isLand(property.propertyType)) {
    if ((property.landWidth ?? 0) > 0) {
      pushSpec(details, "عرض ملک", `${toPersianDigits(property.landWidth ?? 0)} متر`);
    }
    if ((property.landDepth ?? 0) > 0) {
      pushSpec(details, "طول / عمق", `${toPersianDigits(property.landDepth ?? 0)} متر`);
    }
    if ((property.passageWidth ?? 0) > 0) {
      pushSpec(details, "عرض گذر", `${toPersianDigits(property.passageWidth ?? 0)} متر`);
    }
    if ((property.buildingDensity ?? 0) > 0) {
      pushSpec(details, "تراکم ساخت", `${toPersianDigits(property.buildingDensity ?? 0)} درصد`);
    }
    if ((property.occupancyRatio ?? 0) > 0) {
      pushSpec(details, "سطح اشغال", `${toPersianDigits(property.occupancyRatio ?? 0)} درصد`);
    }
    if ((property.allowedFloors ?? 0) > 0) {
      pushSpec(details, "طبقات مجاز", toPersianDigits(property.allowedFloors ?? 0));
    }
    pushSpec(
      details,
      "موقعیت قرارگیری",
      labeled(LAND_PLACEMENT_LABELS, property.landPlacement as LandPlacement),
    );
    pushSpec(
      details,
      "کاربری طبق طرح",
      labeled(LAND_USE_TYPE_LABELS, property.landUseType as LandUseType),
    );
    if (property.hasMunicipalCorrection) {
      pushSpec(
        details,
        "اصلاحی شهرداری",
        (property.municipalCorrectionArea ?? 0) > 0
          ? `${toPersianDigits(property.municipalCorrectionArea ?? 0)} متر`
          : "دارد",
      );
    }
    if (property.hasDilapidatedBuilding) {
      pushSpec(
        details,
        "بنای کلنگی",
        (property.existingBuildingArea ?? 0) > 0
          ? `${toPersianDigits(property.existingBuildingArea ?? 0)} متر`
          : "دارد",
      );
    }
    if (property.exchangeable) pushSpec(details, "قابل معاوضه", "بله");
    if (property.hasThreePhasePower) pushSpec(details, "برق سه‌فاز", "دارد");
    if (property.commercialGroundFloor) pushSpec(details, "همکف تجاری", "بله");
    if (
      property.landUseType === "OFFICE" &&
      property.requiredParkingCount != null
    ) {
      pushSpec(
        details,
        "پارکینگ مورد نیاز",
        toPersianDigits(property.requiredParkingCount),
      );
    }
    const suits = (property.landSuitabilities ?? [])
      .map((item) => LAND_SUITABILITY_LABELS[item as LandSuitability])
      .filter(Boolean);
    if (suits.length) pushSpec(details, "مناسب برای", suits.join("، "));
    pushSpec(
      details,
      "پروانه ساخت",
      labeled(CONSTRUCTION_PERMIT_LABELS, property.constructionPermit as ConstructionPermitType),
    );
  } else if (isShop(property.propertyType)) {
    pushSpec(
      details,
      "موقعیت",
      labeled(SHOP_PLACEMENT_LABELS, property.shopPlacement as ShopPlacement),
    );
    pushSpec(details, "نوع حق", labeled(SHOP_TENURE_LABELS, property.shopTenure as ShopTenure));
    pushSpec(
      details,
      "وضعیت کسب",
      labeled(SHOP_OCCUPANCY_LABELS, property.shopOccupancy as ShopOccupancy),
    );
    pushSpec(details, "شماره واحد", nonEmpty(property.unitNumber));
  } else if (isHouseOrVilla(property.propertyType)) {
    pushSpec(
      details,
      "نوع سازه",
      labeled(VILLA_STRUCTURE_TYPE_LABELS, property.villaStructureType as VillaStructureType),
    );
    pushSpec(
      details,
      "موقعیت ملک",
      labeled(
        VILLA_POSITION_LABELS,
        normalizeLegacyCornerPlacement(property.villaPosition as VillaPosition),
      ),
    );
  } else if (isIndustrial(property.propertyType)) {
    pushSpec(
      details,
      "نوع سازه صنعتی",
      labeled(
        INDUSTRIAL_STRUCTURE_TYPE_LABELS,
        property.industrialStructureType as IndustrialStructureType,
      ),
    );
    if ((property.ceilingHeight ?? 0) > 0) {
      pushSpec(details, "ارتفاع سقف", `${toPersianDigits(property.ceilingHeight ?? 0)} متر`);
    }
    if (property.hasThreePhasePower) {
      pushSpec(
        details,
        "برق سه‌فاز",
        (property.powerAmperage ?? 0) > 0
          ? `دارد (${toPersianDigits(property.powerAmperage ?? 0)} آمپر)`
          : "دارد",
      );
    }
  } else {
    const buildingFloors = property.buildingFloors ?? 0;
    if (buildingFloors > 0) {
      pushSpec(details, "تعداد طبقات", toPersianDigits(buildingFloors));
    }
    pushSpec(details, "واحد در طبقه", nonEmpty(property.unitsPerFloor));
    pushSpec(
      details,
      "جهت واحد",
      labeled(UNIT_POSITION_LABELS, property.unitPosition as UnitPosition),
    );
  }
  pushSpec(
    details,
    "جهت ملک",
    labeled(PROPERTY_ORIENTATION_LABELS, property.orientation as PropertyOrientation),
  );
  if (!isShop(property.propertyType)) {
    pushSpec(
      details,
      "وضعیت",
      labeled(PROPERTY_CONDITION_LABELS, property.propertyCondition as PropertyCondition),
    );
    pushSpec(
      details,
      "پارکینگ",
      labeled(PARKING_TYPE_LABELS, property.parkingType as ParkingType) ??
        (property.parking ? "دارد" : null),
    );
    if (!isIndustrial(property.propertyType)) {
      pushSpec(
        details,
        "آسانسور",
        labeled(ELEVATOR_TYPE_LABELS, property.elevatorType as ElevatorType) ??
          (property.elevator ? "دارد" : null),
      );
      if (property.warehouse) pushSpec(details, "انباری", "دارد");
    }
  }
  if (!isIndustrial(property.propertyType)) {
    pushSpec(
      details,
      "نما",
      labeled(FACADE_MATERIAL_LABELS, property.facadeMaterial as FacadeMaterial),
    );
    pushSpec(
      details,
      "کف‌پوش",
      labeled(FLOORING_TYPE_LABELS, property.flooringType as FlooringType),
    );
  }
  if (!isShop(property.propertyType) && !isIndustrial(property.propertyType)) {
    pushSpec(
      details,
      "کابینت",
      labeled(CABINET_TYPE_LABELS, property.cabinetType as CabinetType),
    );
    pushSpec(
      details,
      "سبک معماری",
      labeled(ARCHITECTURE_STYLE_LABELS, property.architectureStyle as ArchitectureStyle),
    );
  }
  pushSpec(
    details,
    deal === DealType.RENT
      ? "زمان تخلیه / تحویل به مستأجر"
      : isShop(property.propertyType)
        ? "زمان تخلیه / واگذاری"
        : "تحویل",
    labeled(DELIVERY_STATUS_LABELS, property.deliveryStatus as DeliveryStatus),
  );
  if (deal === DealType.RENT) {
    pushSpec(
      details,
      "نوع قرارداد",
      labeled(RENT_CONTRACT_TYPE_LABELS, property.rentContractType as RentContractType),
    );
    pushSpec(
      details,
      "موضوع اجاره",
      labeled(
        COMMERCIAL_RENT_SUBJECT_LABELS,
        property.commercialRentSubject as CommercialRentSubject,
      ),
    );
    pushSpec(
      details,
      "وضعیت تخلیه",
      labeled(VACANCY_STATUS_LABELS, property.vacancyStatus as VacancyStatus),
    );
    pushSpec(
      details,
      "مدت قرارداد",
      labeled(LEASE_DURATION_LABELS, property.leaseDuration as LeaseDuration),
    );
    pushSpec(
      details,
      "مبله",
      labeled(FURNISHING_LABELS, property.furnishing as Furnishing),
    );
    if (property.rentConvertible) {
      pushSpec(details, "تبدیل رهن و اجاره", "دارد");
      if ((property.conversionRate ?? 0) > 0) {
        pushSpec(
          details,
          "نرخ تبدیل",
          `هر ۱۰۰ میلیون رهن ≈ ${formatCurrency(property.conversionRate!, false)} اجاره`,
        );
      }
    }
    if ((property.monthlyCharge ?? 0) > 0) {
      pushSpec(
        details,
        "شارژ ماهانه",
        formatCurrency(property.monthlyCharge!, false),
      );
    }
    pushSpec(
      details,
      "موعد پرداخت اجاره",
      labeled(RENT_PAYMENT_DUE_LABELS, property.rentPaymentDue as RentPaymentDue),
    );
    pushSpec(
      details,
      "حیوان خانگی",
      labeled(PETS_ALLOWED_LABELS, property.petsAllowed as PetsAllowed),
    );
    pushSpec(
      details,
      "پرداخت‌کننده قبوض",
      labeled(UTILITIES_PAYER_LABELS, property.utilitiesPayer as UtilitiesPayer),
    );
  }
  const deeds = (property.deedStatuses ?? [])
    .map((status) => DEED_STATUS_LABELS[status as DeedStatus])
    .filter(Boolean);
  if (deeds.length > 0) {
    pushSpec(details, deedStatusesDisplayLabel(property.propertyType), deeds.join("، "));
  }
  if ((property.pricePerMeter ?? 0) > 0 && deal !== DealType.RENT) {
    pushSpec(details, "قیمت هر متر", formatCurrency(property.pricePerMeter!, false));
  }

  const prices: PropertySheetSpec[] = [];
  if (deal === DealType.RENT) {
    const mortgage = property.mortgage ?? 0;
    const rent = property.rent ?? 0;
    const goodwill = commercialRentInvolvesGoodwill(property.commercialRentSubject);
    if (mortgage > 0 && rent <= 0) {
      prices.push({
        label: goodwill ? "رهن سرقفلی" : "رهن کامل",
        value: formatCurrency(mortgage, false),
      });
    } else {
      if (mortgage > 0) {
        prices.push({
          label: goodwill ? "رهن سرقفلی" : "رهن",
          value: formatCurrency(mortgage, false),
        });
      }
      if (rent > 0) {
        prices.push({
          label: goodwill ? "اجاره سرقفلی" : "اجاره",
          value: formatCurrency(rent, false),
        });
      }
    }
    if ((property.monthlyCharge ?? 0) > 0) {
      prices.push({
        label: "شارژ",
        value: formatCurrency(property.monthlyCharge!, false),
      });
    }
  } else if ((property.price ?? 0) > 0) {
    prices.push({ label: "قیمت", value: formatCurrency(property.price, false) });
  }
  if (property.priceNegotiable) {
    prices.push({ label: "نکته", value: "قیمت قابل مذاکره" });
  }

  const amenities: string[] = [];
  for (const item of property.amenities ?? []) {
    const name = item.trim();
    if (name && !amenities.includes(name)) amenities.push(name);
  }

  const images = property.images ?? [];
  const coverIndex = property.coverImageIndex ?? 0;
  const coverUrl = resolveMediaUrl(images[coverIndex] ?? images[0]);

  return {
    title: property.title,
    dealLabel: DEAL_TYPE_LABELS[deal] ?? deal,
    typeLabel: PROPERTY_TYPE_LABELS[property.propertyType] ?? "",
    usageLabel,
    location,
    street: nonEmpty(property.street) ?? nonEmpty(property.participation?.street),
    coverUrl,
    specs,
    details,
    prices,
    priceNotes: nonEmpty(property.priceNotes),
    amenities,
    notes: nonEmpty(property.publicNotes) ?? nonEmpty(property.description),
  };
}

export function parseSheetIds(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const part of raw.split(",")) {
    const id = part.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (ids.length >= SHEET_TABLE_MAX_IDS) break;
  }
  return ids;
}

export function buildPropertySheetTableRow(property: Property): PropertySheetTableRow {
  const model = buildPropertySheetModel(property);
  const spec = (label: string) =>
    model.specs.find((item) => item.label === label)?.value ?? "—";
  const location = [model.location, model.street ? `خیابان ${model.street}` : null]
    .filter(Boolean)
    .join(" · ");
  return {
    title: model.title || "—",
    dealLabel: model.dealLabel || "—",
    typeLabel: model.typeLabel || "—",
    usageLabel: model.usageLabel || "—",
    location: location || "—",
    area: spec("متراژ"),
    rooms: spec("خواب"),
    floor: spec("طبقه"),
    price:
      model.prices
        .filter((row) => row.label !== "نکته")
        .map((row) => `${row.label} ${row.value}`)
        .join(" / ") || "—",
  };
}
