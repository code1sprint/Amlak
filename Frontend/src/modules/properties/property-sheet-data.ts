/**
 * Safe, customer-facing fields for the A4 property PDF sheet.
 * Never includes owner contact, private notes, guard details, or file code.
 */

import {
  ARCHITECTURE_STYLE_LABELS,
  BUILDING_AGE_LABELS,
  CABINET_TYPE_LABELS,
  DEAL_TYPE_LABELS,
  DEED_STATUS_LABELS,
  USAGE_TYPE_LABELS,
  DELIVERY_STATUS_LABELS,
  ELEVATOR_TYPE_LABELS,
  FACADE_MATERIAL_LABELS,
  FLOORING_TYPE_LABELS,
  PARKING_TYPE_LABELS,
  PROPERTY_CONDITION_LABELS,
  PROPERTY_TYPE_LABELS,
  UNIT_POSITION_LABELS,
  VILLA_POSITION_LABELS,
  VILLA_STRUCTURE_TYPE_LABELS,
  isHouseOrVilla,
} from "@/constants";
import { formatRoomsBreakdown } from "@/lib/property-rooms";
import { formatUsageLabel } from "@/lib/property-usage";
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
  ParkingType,
  PropertyCondition,
  UnitPosition,
  type AgencyProfile,
  type Property,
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
      label: isHouseOrVilla(property.propertyType) ? "متراژ بنا" : "متراژ",
      value: `${toPersianDigits(Math.round(area))} متر`,
    });
  }
  if (isHouseOrVilla(property.propertyType) && (property.landArea ?? 0) > 0) {
    specs.push({
      label: "متراژ زمین",
      value: `${toPersianDigits(Math.round(property.landArea!))} متر`,
    });
  }
  if (deal !== DealType.PARTICIPATION && (property.rooms ?? 0) > 0) {
    specs.push({
      label: isHouseOrVilla(property.propertyType) ? "اتاق" : "خواب",
      value: formatRoomsBreakdown(property.rooms, property.masterRooms),
    });
  }
  if (!isHouseOrVilla(property.propertyType) && (property.floor ?? 0) > 0) {
    specs.push({ label: "طبقه", value: toPersianDigits(property.floor) });
  }
  const age = buildingAgeLabel(property.buildingAge);
  if (age) specs.push({ label: "سال / سن بنا", value: age });

  const details: PropertySheetSpec[] = [];
  if (deal === DealType.PARTICIPATION) {
    pushSpec(details, "کاربری فعلی", nonEmpty(property.participation?.currentUsage));
  }
  for (const section of property.usageSections ?? []) {
    const name = nonEmpty(section.name);
    const usage = labeled(USAGE_TYPE_LABELS, section.usage);
    if (name && usage) pushSpec(details, name, usage);
  }
  if (isHouseOrVilla(property.propertyType)) {
    pushSpec(
      details,
      "نوع سازه",
      labeled(VILLA_STRUCTURE_TYPE_LABELS, property.villaStructureType as VillaStructureType),
    );
    pushSpec(
      details,
      "موقعیت ملک",
      labeled(VILLA_POSITION_LABELS, property.villaPosition as VillaPosition),
    );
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
    "وضعیت",
    labeled(PROPERTY_CONDITION_LABELS, property.propertyCondition as PropertyCondition),
  );
  pushSpec(
    details,
    "پارکینگ",
    labeled(PARKING_TYPE_LABELS, property.parkingType as ParkingType) ??
      (property.parking ? "دارد" : null),
  );
  pushSpec(
    details,
    "آسانسور",
    labeled(ELEVATOR_TYPE_LABELS, property.elevatorType as ElevatorType) ??
      (property.elevator ? "دارد" : null),
  );
  if (property.warehouse) pushSpec(details, "انباری", "دارد");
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
  pushSpec(
    details,
    "تحویل",
    labeled(DELIVERY_STATUS_LABELS, property.deliveryStatus as DeliveryStatus),
  );
  const deeds = (property.deedStatuses ?? [])
    .map((status) => DEED_STATUS_LABELS[status as DeedStatus])
    .filter(Boolean);
  if (deeds.length > 0) pushSpec(details, "سند", deeds.join("، "));
  if ((property.pricePerMeter ?? 0) > 0 && deal !== DealType.RENT) {
    pushSpec(details, "قیمت هر متر", formatCurrency(property.pricePerMeter!, false));
  }

  const prices: PropertySheetSpec[] = [];
  if (deal === DealType.RENT) {
    if ((property.mortgage ?? 0) > 0) {
      prices.push({ label: "رهن", value: formatCurrency(property.mortgage, false) });
    }
    if ((property.rent ?? 0) > 0) {
      prices.push({ label: "اجاره", value: formatCurrency(property.rent, false) });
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
