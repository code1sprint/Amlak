import { DealType, PropertyType, type Property } from "@/types";
import type { PropertyFormValues } from "./property-schema";

export type CompletenessTier = "basic" | "medium" | "complete";

export interface CompletenessMissingItem {
  id: string;
  title: string;
  points: number;
  category: "gallery" | "location" | "specs" | "legal" | "base";
  targetStep?: number;
}

export interface CompletenessBreakdown {
  base: number;
  gallery: number;
  location: number;
  specs: number;
  legal: number;
}

export interface CompletenessResult {
  score: number;
  tier: CompletenessTier;
  tierLabel: string;
  colorClass: string;
  bgClass: string;
  badgeClass: string;
  breakdown: CompletenessBreakdown;
  missingItems: CompletenessMissingItem[];
}

export function calculatePropertyCompleteness(
  property?: Partial<Property> | Partial<PropertyFormValues> | null,
): CompletenessResult {
  if (!property) {
    return {
      score: 0,
      tier: "basic",
      tierLabel: "خام",
      colorClass: "text-rose-600 dark:text-rose-400",
      bgClass: "bg-primary",
      badgeClass: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-800",
      breakdown: { base: 0, gallery: 0, location: 0, specs: 0, legal: 0 },
      missingItems: [],
    };
  }

  let base = 0;
  let gallery = 0;
  let location = 0;
  let specs = 0;
  let legal = 0;
  const missingItems: CompletenessMissingItem[] = [];

  const dealType = property.dealType;
  const propertyType = property.propertyType;
  const isParticipation = dealType === DealType.PARTICIPATION;
  const isRent = dealType === DealType.RENT;
  const isPreSale = dealType === DealType.PRE_SALE;
  const isLandType = propertyType === PropertyType.LAND;
  const isShopType = propertyType === PropertyType.SHOP;
  const isIndustrialType = propertyType === PropertyType.INDUSTRIAL;

  // 1. BASE ESSENTIALS (Total: 40 pts)
  // 1.1 Identity & Type (10 pts)
  if (property.title?.trim() && property.code?.trim()) {
    base += 5;
  } else {
    missingItems.push({
      id: "title_code",
      title: "عنوان و کد ملک",
      points: 5,
      category: "base",
      targetStep: 0,
    });
  }

  if (dealType && propertyType) {
    base += 5;
  }

  // 1.2 Area & Location Base (15 pts)
  const hasArea =
    (property.area !== undefined && Number(property.area) > 0) ||
    (property.landArea !== undefined && Number(property.landArea) > 0) ||
    (isParticipation && Number(property.participation?.landArea) > 0);

  if (hasArea) {
    base += 8;
  } else {
    missingItems.push({
      id: "area",
      title: "متراژ ملک",
      points: 8,
      category: "base",
      targetStep: 0,
    });
  }

  if (property.city?.trim() && property.district?.trim()) {
    base += 7;
  } else {
    missingItems.push({
      id: "city_district",
      title: "شهر و محله",
      points: 7,
      category: "base",
      targetStep: 1,
    });
  }

  // 1.3 Price / Terms & Owner Contact (15 pts)
  let hasPricing = false;
  if (isParticipation) {
    hasPricing = Boolean(
      property.participation?.ownersSharePercent &&
        property.participation?.builderSharePercent,
    );
  } else if (isRent) {
    hasPricing = Boolean(
      property.rentContractType &&
        (Number(property.mortgage) > 0 || Number(property.rent) > 0),
    );
  } else if (isPreSale) {
    hasPricing = Boolean(Number(property.downPayment) > 0);
  } else {
    hasPricing = Boolean(
      property.priceNegotiable ||
        Number(property.price) > 0 ||
        Number(property.pricePerMeter) > 0,
    );
  }

  if (hasPricing) {
    base += 8;
  } else {
    missingItems.push({
      id: "price",
      title: isRent ? "مبالغ رهن و اجاره" : "قیمت‌گذاری ملک",
      points: 8,
      category: "base",
      targetStep: 2,
    });
  }

  const hasOwner = isParticipation
    ? Boolean(property.participation?.owners?.length && property.participation.owners[0]?.name)
    : Boolean(property.ownerName?.trim() && property.ownerMobile?.trim());

  if (hasOwner) {
    base += 7;
  } else {
    missingItems.push({
      id: "owner",
      title: "اطلاعات مالک و تماس",
      points: 7,
      category: "base",
      targetStep: isParticipation ? 2 : 5,
    });
  }

  // 2. GALLERY IMAGES (Total: 20 pts)
  const imagesCount = Array.isArray(property.images) ? property.images.length : 0;
  if (imagesCount >= 3) {
    gallery += 20;
  } else if (imagesCount >= 1) {
    gallery += 10;
    missingItems.push({
      id: "more_images",
      title: "افزودن حداقل ۳ تصویر جهت جذابیت بیشتر",
      points: 10,
      category: "gallery",
      targetStep: isParticipation ? 4 : 5,
    });
  } else {
    missingItems.push({
      id: "images",
      title: "افزودن تصاویر ملک به گالری",
      points: 20,
      category: "gallery",
      targetStep: isParticipation ? 4 : 5,
    });
  }

  // 3. LOCATION & ADDRESS DETAILS (Total: 15 pts)
  const hasExactAddress = Boolean(
    property.street?.trim() ||
      property.alley?.trim() ||
      property.plaque?.trim() ||
      (property.fullAddress && property.fullAddress.trim().length > 10) ||
      property.participation?.street?.trim() ||
      property.participation?.neighborhood?.trim(),
  );

  if (hasExactAddress) {
    location += 5;
  } else {
    missingItems.push({
      id: "exact_address",
      title: "آدرس دقیق (خیابان، کوچه، پلاک)",
      points: 5,
      category: "location",
      targetStep: 1,
    });
  }

  const coords = property.coordinates;
  const hasCoordinates = Boolean(coords && (coords.lat !== 0 || coords.lng !== 0));
  if (hasCoordinates) {
    location += 10;
  } else {
    missingItems.push({
      id: "coordinates",
      title: "تعیین موقعیت روی نقشه",
      points: 10,
      category: "location",
      targetStep: 1,
    });
  }

  // 4. SPECS & MATERIALS (Total: 15 pts)
  let specPoints = 0;
  if (isLandType) {
    if (property.landWidth || property.landDepth || property.passageWidth) specPoints += 5;
    if (property.landPlacement || property.landUseType) specPoints += 5;
    if (property.buildingDensity || property.allowedFloors) specPoints += 5;
  } else if (isShopType) {
    if (property.shopFrontage || property.shopFloor) specPoints += 5;
    if (property.shopPlacement || property.shopTenure) specPoints += 5;
    if (property.facadeMaterial || property.flooringType) specPoints += 5;
  } else if (isIndustrialType) {
    if (property.industrialStructureType || property.buildingAge?.trim()) specPoints += 5;
    if (
      (property.ceilingHeight ?? 0) > 0 ||
      property.hasThreePhasePower ||
      (property.powerAmperage ?? 0) > 0
    ) {
      specPoints += 5;
    }
    if (
      property.propertyCondition ||
      property.parking ||
      (property.landArea ?? 0) > 0
    ) {
      specPoints += 5;
    }
  } else if (isParticipation) {
    if (property.participation?.landFrontage || property.participation?.landPosition) specPoints += 5;
    if (property.participation?.permitStatus || property.participation?.allowedFloors) specPoints += 5;
    if (property.participation?.approxUsefulArea || property.participation?.buildableUnits) specPoints += 5;
  } else {
    if (property.buildingAge?.trim() || property.expectedDeliveryJalali?.trim()) specPoints += 4;
    if (property.parking || property.elevator || property.warehouse) specPoints += 4;
    if (property.facadeMaterial || property.cabinetType || property.flooringType) specPoints += 4;
    if (property.propertyCondition || property.architectureStyle) specPoints += 3;
  }

  specs = Math.min(15, specPoints);
  if (specs < 15) {
    missingItems.push({
      id: "specs",
      title: isLandType
        ? "ابعاد و مشخصات فنی زمین"
        : isShopType
          ? "مشخصات تجاری و موقعیت مغازه"
          : isIndustrialType
            ? "مشخصات فنی سوله / ملک صنعتی"
            : "مشخصات داخلی و متریال ساختمانی",
      points: 15 - specs,
      category: "specs",
      targetStep: 3,
    });
  }

  // 5. LEGAL & AMENITIES (Total: 10 pts)
  const hasDeed = Boolean(
    (property.deedStatuses && property.deedStatuses.length > 0) ||
      property.deliveryStatus ||
      property.preSaleContractStatus ||
      property.participation?.permitStatus,
  );
  if (hasDeed) {
    legal += 5;
  } else {
    missingItems.push({
      id: "deed",
      title: "وضعیت سند و تحویل ملک",
      points: 5,
      category: "legal",
      targetStep: 4,
    });
  }

  const hasAmenities = Boolean(
    (property.amenities && property.amenities.length > 0) ||
      (property.participation?.documents && property.participation.documents.length > 0),
  );
  if (hasAmenities) {
    legal += 5;
  } else {
    missingItems.push({
      id: "amenities",
      title: "امکانات رفاهی و ویژگی‌های ملک",
      points: 5,
      category: "legal",
      targetStep: 4,
    });
  }

  const score = Math.min(100, Math.max(0, base + gallery + location + specs + legal));

  let tier: CompletenessTier = "basic";
  let tierLabel = "نیازمند تکمیل";
  let colorClass = "text-amber-600 dark:text-amber-400";
  let bgClass = "bg-primary";
  let badgeClass = "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800";

  if (score >= 80) {
    tier = "complete";
    tierLabel = "فایل کامل";
    colorClass = "text-emerald-600 dark:text-emerald-400";
    bgClass = "bg-primary";
    badgeClass = "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800";
  } else if (score >= 50) {
    tier = "medium";
    tierLabel = "تکمیل متوسط";
    colorClass = "text-blue-600 dark:text-blue-400";
    bgClass = "bg-primary";
    badgeClass = "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-800";
  } else {
    tier = "basic";
    tierLabel = "اطلاعات اولیه";
    colorClass = "text-amber-600 dark:text-amber-400";
    bgClass = "bg-primary";
    badgeClass = "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800";
  }

  return {
    score,
    tier,
    tierLabel,
    colorClass,
    bgClass,
    badgeClass,
    breakdown: { base, gallery, location, specs, legal },
    missingItems,
  };
}
