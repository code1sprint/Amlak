/**
 * Build a Divar-ready listing title + body from a CRM property.
 * Never includes owner contact, private notes, guard phone, or internal codes.
 *
 * Kept free of `enum` / `@/` imports so Node strip-types can unit-test it.
 */

export type DivarAdText = {
  title: string;
  body: string;
  full: string;
};

export type DivarAdProperty = {
  code?: string;
  dealType?: string;
  propertyType: string;
  city?: string;
  district?: string;
  street?: string;
  area?: number;
  landArea?: number;
  landWidth?: number;
  landDepth?: number;
  passageWidth?: number;
  buildingDensity?: number;
  occupancyRatio?: number;
  allowedFloors?: number;
  landPlacement?: string;
  landUseType?: string;
  hasDilapidatedBuilding?: boolean;
  existingBuildingArea?: number;
  hasMunicipalCorrection?: boolean;
  municipalCorrectionArea?: number;
  exchangeable?: boolean;
  constructionPermit?: string;
  hasThreePhasePower?: boolean;
  commercialGroundFloor?: boolean;
  requiredParkingCount?: number;
  industrialStructureType?: string;
  ceilingHeight?: number;
  powerAmperage?: number;
  shopFrontage?: number;
  shopFloor?: string;
  shopPlacement?: string;
  shopTenure?: string;
  shopOccupancy?: string;
  villaStructureType?: string;
  villaPosition?: string;
  rooms?: number;
  masterRooms?: number;
  floor?: number;
  parking?: boolean;
  elevator?: boolean;
  warehouse?: boolean;
  amenities?: string[];
  buildingAge?: string;
  listingMode?: string;
  projectName?: string;
  developerName?: string;
  projectPhase?: string;
  expectedDeliveryJalali?: string;
  expectedDeliverySeason?: string;
  constructionProgress?: string;
  downPayment?: number;
  installmentCount?: number;
  price?: number;
  mortgage?: number;
  rent?: number;
  rentContractType?: string;
  vacancyStatus?: string;
  leaseDuration?: string;
  furnishing?: string;
  rentConvertible?: boolean;
  conversionRate?: number;
  monthlyCharge?: number;
  rentPaymentDue?: string;
  petsAllowed?: string;
  utilitiesPayer?: string;
  commercialRentSubject?: string;
  priceNegotiable?: boolean;
  publicNotes?: string;
  description?: string;
  ownerName?: string;
  ownerMobile?: string;
  privateNotes?: string;
  guardName?: string;
  guardPhone?: string;
  participation?: {
    neighborhood?: string;
    landArea?: number;
  } | null;
  usageSections?: Array<{
    name?: string;
    usage?: string;
    area?: number;
  }>;
};

const DEAL_TITLE_PREFIX: Record<string, string> = {
  SALE: "فروش",
  PRE_SALE: "پیش‌فروش",
  RENT: "رهن و اجاره",
  PARTICIPATION: "مشارکت",
};

const DEAL_LABELS: Record<string, string> = {
  SALE: "فروش",
  PRE_SALE: "پیش‌فروش",
  RENT: "رهن و اجاره",
  PARTICIPATION: "مشارکت",
};

const CONSTRUCTION_STAGE_LABELS: Record<string, string> = {
  FOUNDATION: "فونداسیون",
  STRUCTURE: "اسکلت",
  ROUGH: "سفت‌کاری",
  FINISHING: "نازک‌کاری",
  FINAL: "تکمیل",
};

const DELIVERY_SEASON_LABELS: Record<string, string> = {
  SPRING: "بهار",
  SUMMER: "تابستان",
  FALL: "پاییز",
  WINTER: "زمستان",
};

const TYPE_LABELS: Record<string, string> = {
  APARTMENT: "آپارتمان",
  HOUSE: "ویلا",
  VILLA: "ویلا",
  OFFICE: "اداری",
  SHOP: "مغازه",
  LAND: "زمین",
  OLD_BUILDING: "کلنگی",
  COMMERCIAL_RESIDENTIAL: "تجاری مسکونی",
  WHOLE_BUILDING: "یکجا",
  INDUSTRIAL: "صنعتی",
};

const INDUSTRIAL_STRUCTURE_LABELS: Record<string, string> = {
  SHED: "سوله",
  WORKSHOP: "کارگاه",
  FACTORY: "کارخانه",
  WAREHOUSE: "انبار",
  COLD_STORAGE: "سردخانه",
};

const USAGE_LABELS: Record<string, string> = {
  RESIDENTIAL: "مسکونی",
  COMMERCIAL: "تجاری",
  OFFICE: "اداری",
  MIXED: "مختلط",
  INDUSTRIAL: "صنعتی",
  AGRICULTURAL: "کشاورزی",
  SERVICE: "خدماتی",
  GARDEN: "باغی",
  CONSTRUCTION: "ساختمانی",
  TOURISM: "گردشگری",
  EDUCATIONAL: "آموزشی",
  MEDICAL: "درمانی",
  RELIGIOUS: "مذهبی",
  PARKING: "پارکینگ",
  WAREHOUSE: "انبار",
};

const SHOP_FLOOR_LABELS: Record<string, string> = {
  GROUND: "همکف",
  BASEMENT: "زیرزمین",
  MEZZANINE: "نیم‌طبقه",
  UPPER: "طبقه بالا",
};

const SHOP_TENURE_LABELS: Record<string, string> = {
  OWNERSHIP: "ملکی",
  GOODWILL: "سرقفلی",
  BUSINESS_RIGHT: "حق کسب و پیشه",
};

const SHOP_OCCUPANCY_LABELS: Record<string, string> = {
  VACANT: "تخلیه",
  TENANTED: "دارای مستأجر",
  OPERATING: "در حال فعالیت",
};

const BUILDING_AGE_LABELS: Record<string, string> = {
  NEW: "نوساز",
  UNDER_5: "کمتر از ۵ سال",
  UNDER_10: "۵ تا ۱۰ سال",
  UNDER_15: "۱۰ تا ۱۵ سال",
  UNDER_20: "۱۵ تا ۲۰ سال",
  OVER_20: "بیش از ۲۰ سال",
};

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

function toPersianDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!);
}

function formatToman(value: number): string {
  return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(value)} تومان`;
}

function formatRooms(rooms?: number, masterRooms?: number): string {
  const total = rooms ?? 0;
  if (total <= 0) return "بدون خواب";
  const master = Math.min(Math.max(0, masterRooms ?? 0), total);
  const regular = total - master;
  const parts: string[] = [];
  if (master > 0) parts.push(`${toPersianDigits(master)} مستر`);
  if (regular > 0) parts.push(`${toPersianDigits(regular)} عادی`);
  return `${toPersianDigits(total)} خواب (${parts.join(" و ")})`;
}

function nonEmpty(value: string | undefined | null): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed ? trimmed : null;
}

function formatBuildingAge(raw: string | undefined): string | null {
  const value = nonEmpty(raw);
  if (!value) return null;
  if (/^\d{4}$/.test(value)) return `سال ساخت: ${toPersianDigits(value)}`;
  const label = BUILDING_AGE_LABELS[value];
  if (label) return `سن بنا: ${label}`;
  return `سن بنا: ${value}`;
}

function neighborhood(property: DivarAdProperty): string | null {
  if (property.dealType === "PARTICIPATION") {
    const fromPart = nonEmpty(property.participation?.neighborhood);
    if (fromPart) return fromPart;
  }
  const district = nonEmpty(property.district);
  const city = nonEmpty(property.city);
  if (district && city && district !== city) return `${district}، ${city}`;
  return district ?? city;
}

function listingArea(property: DivarAdProperty): number {
  if (property.dealType === "PARTICIPATION") {
    const land = property.participation?.landArea ?? 0;
    if (land > 0) return land;
  }
  return property.area ?? 0;
}

function amenityLine(property: DivarAdProperty): string | null {
  const flags: string[] = [];
  if (property.parking) flags.push("پارکینگ");
  if (property.elevator) flags.push("آسانسور");
  if (property.warehouse) flags.push("انباری");
  for (const item of property.amenities ?? []) {
    const name = item.trim();
    if (name && !flags.includes(name)) flags.push(name);
  }
  if (flags.length === 0) return null;
  return `امکانات: ${flags.join("، ")}`;
}

const RENT_CONTRACT_LABELS: Record<string, string> = {
  MORTGAGE_ONLY: "رهن کامل",
  MORTGAGE_AND_RENT: "رهن و اجاره",
  RENT_ONLY: "اجاره خالی",
};

const COMMERCIAL_RENT_SUBJECT_LABELS: Record<string, string> = {
  PROPERTY: "اجاره ملک",
  GOODWILL: "سرقفلی / حق کسب",
  PROPERTY_AND_GOODWILL: "اجاره ملک + سرقفلی",
};

const VACANCY_LABELS: Record<string, string> = {
  VACANT: "تخلیه",
  TENANTED: "در اختیار مستأجر فعلی",
};

const LEASE_DURATION_LABELS: Record<string, string> = {
  SIX_MONTHS: "۶ ماه",
  ONE_YEAR: "۱ سال",
  TWO_YEARS: "۲ سال",
  NEGOTIABLE: "توافقی",
};

const FURNISHING_LABELS: Record<string, string> = {
  EMPTY: "خالی",
  SEMI: "نیمه‌مبله",
  FULL: "مبله کامل",
};

const RENT_PAYMENT_DUE_LABELS: Record<string, string> = {
  MONTH_START: "اول ماه",
  MONTH_MID: "وسط ماه",
  MONTH_END: "آخر ماه",
};

const PETS_LABELS: Record<string, string> = {
  ALLOWED: "مجاز",
  NOT_ALLOWED: "غیرمجاز",
};

const UTILITIES_PAYER_LABELS: Record<string, string> = {
  TENANT: "مستأجر",
  LANDLORD: "موجر",
  SHARED: "توافقی / مشترک",
};

function priceLines(property: DivarAdProperty): string[] {
  const lines: string[] = [];
  const isRent =
    property.dealType === "RENT" ||
    (property.mortgage ?? 0) > 0 ||
    (property.rent ?? 0) > 0;
  if (isRent && property.dealType !== "SALE" && property.dealType !== "PRE_SALE") {
    const contract = RENT_CONTRACT_LABELS[property.rentContractType ?? ""];
    if (contract) lines.push(`نوع قرارداد: ${contract}`);
    const subject = COMMERCIAL_RENT_SUBJECT_LABELS[property.commercialRentSubject ?? ""];
    if (subject) lines.push(`موضوع اجاره: ${subject}`);
    const goodwill =
      property.commercialRentSubject === "GOODWILL" ||
      property.commercialRentSubject === "PROPERTY_AND_GOODWILL";
    const mortgage = property.mortgage ?? 0;
    const rent = property.rent ?? 0;
    if (mortgage > 0 && rent <= 0) {
      lines.push(`${goodwill ? "رهن سرقفلی" : "رهن کامل"}: ${formatToman(mortgage)}`);
    } else {
      if (mortgage > 0) lines.push(`${goodwill ? "رهن سرقفلی" : "رهن"}: ${formatToman(mortgage)}`);
      if (rent > 0) lines.push(`${goodwill ? "اجاره سرقفلی" : "اجاره"}: ${formatToman(rent)}`);
    }
    if ((property.monthlyCharge ?? 0) > 0) {
      lines.push(`شارژ ماهانه: ${formatToman(property.monthlyCharge ?? 0)}`);
    }
    if (property.rentConvertible && (property.conversionRate ?? 0) > 0) {
      lines.push(
        `قابلیت تبدیل: هر ۱۰۰ میلیون رهن ≈ ${formatToman(property.conversionRate ?? 0)} اجاره`,
      );
    }
  } else if ((property.price ?? 0) > 0) {
    lines.push(`قیمت: ${formatToman(property.price ?? 0)}`);
  }
  if (property.priceNegotiable) {
    lines.push("قیمت قابل مذاکره");
  }
  return lines;
}

function publicDescription(property: DivarAdProperty): string | null {
  return nonEmpty(property.publicNotes) ?? nonEmpty(property.description);
}

export function buildDivarAdTitle(property: DivarAdProperty): string {
  const deal = property.dealType || "SALE";
  const prefix = DEAL_TITLE_PREFIX[deal] ?? "فروش";
  const typeLabel = TYPE_LABELS[property.propertyType] ?? "ملک";
  const area = listingArea(property);
  const areaPart = area > 0 ? ` ${toPersianDigits(Math.round(area))} متری` : "";
  const place = neighborhood(property);
  const placePart = place ? ` ${place}` : "";
  return `${prefix} ${typeLabel}${areaPart}${placePart}`.replace(/\s+/g, " ").trim();
}

export function buildDivarAdBody(property: DivarAdProperty): string {
  const deal = property.dealType || "SALE";
  const lines: string[] = [];

  lines.push(`نوع معامله: ${DEAL_LABELS[deal] ?? deal}`);
  const typeLabel = TYPE_LABELS[property.propertyType];
  if (typeLabel) lines.push(`نوع ملک: ${typeLabel}`);

  if (deal === "RENT") {
    const vacancy = VACANCY_LABELS[property.vacancyStatus ?? ""];
    if (vacancy) lines.push(`وضعیت تخلیه: ${vacancy}`);
    const subject = COMMERCIAL_RENT_SUBJECT_LABELS[property.commercialRentSubject ?? ""];
    if (subject) lines.push(`موضوع اجاره: ${subject}`);
    const lease = LEASE_DURATION_LABELS[property.leaseDuration ?? ""];
    if (lease) lines.push(`مدت قرارداد: ${lease}`);
    const furnish = FURNISHING_LABELS[property.furnishing ?? ""];
    if (furnish) lines.push(`مبله: ${furnish}`);
    const due = RENT_PAYMENT_DUE_LABELS[property.rentPaymentDue ?? ""];
    if (due) lines.push(`موعد پرداخت اجاره: ${due}`);
    const pets = PETS_LABELS[property.petsAllowed ?? ""];
    if (pets) lines.push(`حیوان خانگی: ${pets}`);
    const utilities = UTILITIES_PAYER_LABELS[property.utilitiesPayer ?? ""];
    if (utilities) lines.push(`پرداخت‌کننده قبوض: ${utilities}`);
  }

  const place = neighborhood(property);
  if (place) lines.push(`محله: ${place}`);

  const street = nonEmpty(property.street);
  if (street) lines.push(`خیابان: ${street}`);

  const area = listingArea(property);
  if (area > 0) {
    const areaLabel =
      property.propertyType === "VILLA" || property.propertyType === "HOUSE"
        ? "متراژ بنا"
        : property.propertyType === "SHOP"
          ? "متراژ مفید"
          : "متراژ";
    lines.push(`${areaLabel}: ${toPersianDigits(Math.round(area))} متر`);
  }
  if (property.propertyType === "SHOP") {
    if ((property.shopFrontage ?? 0) > 0) {
      lines.push(`عرض دهنه: ${toPersianDigits(property.shopFrontage ?? 0)} متر`);
    }
    const tenure = SHOP_TENURE_LABELS[property.shopTenure ?? ""];
    if (tenure) lines.push(`نوع حق: ${tenure}`);
    const occupancy = SHOP_OCCUPANCY_LABELS[property.shopOccupancy ?? ""];
    if (occupancy) lines.push(`وضعیت کسب: ${occupancy}`);
    const shopFloor = SHOP_FLOOR_LABELS[property.shopFloor ?? ""];
    if (shopFloor) lines.push(`طبقه: ${shopFloor}`);
  }
  if (
    (property.propertyType === "VILLA" ||
      property.propertyType === "HOUSE" ||
      property.propertyType === "WHOLE_BUILDING" ||
      property.propertyType === "INDUSTRIAL") &&
    (property.landArea ?? 0) > 0
  ) {
    lines.push(`متراژ زمین: ${toPersianDigits(Math.round(property.landArea!))} متر`);
  }
  if (property.propertyType === "INDUSTRIAL") {
    const structure = property.industrialStructureType
      ? INDUSTRIAL_STRUCTURE_LABELS[property.industrialStructureType]
      : "";
    if (structure) lines.push(`نوع سازه: ${structure}`);
    if ((property.ceilingHeight ?? 0) > 0) {
      lines.push(`ارتفاع سقف: ${toPersianDigits(property.ceilingHeight!)} متر`);
    }
    if (property.hasThreePhasePower) {
      lines.push(
        (property.powerAmperage ?? 0) > 0
          ? `برق سه‌فاز (${toPersianDigits(property.powerAmperage!)} آمپر)`
          : "برق سه‌فاز",
      );
    }
  }
  if (property.propertyType !== "LAND") {
    for (const section of property.usageSections ?? []) {
      const name = nonEmpty(section.name);
      const usage = section.usage ? USAGE_LABELS[section.usage] ?? section.usage : "";
      const areaPart =
        typeof section.area === "number" && Number.isFinite(section.area) && section.area > 0
          ? `${toPersianDigits(section.area)} متر`
          : "";
      const detail = [usage, areaPart].filter(Boolean).join(" — ");
      if (name && detail) {
        lines.push(`${name}: ${detail}`);
      }
    }
  }
  if (property.propertyType === "LAND") {
    if ((property.landWidth ?? 0) > 0) {
      lines.push(`عرض ملک: ${toPersianDigits(property.landWidth!)} متر`);
    }
    if ((property.landDepth ?? 0) > 0) {
      lines.push(`طول / عمق: ${toPersianDigits(property.landDepth!)} متر`);
    }
    if ((property.passageWidth ?? 0) > 0) {
      lines.push(`عرض گذر: ${toPersianDigits(property.passageWidth!)} متر`);
    }
    if ((property.buildingDensity ?? 0) > 0) {
      lines.push(`تراکم: ${toPersianDigits(property.buildingDensity!)} درصد`);
    }
    if ((property.occupancyRatio ?? 0) > 0) {
      lines.push(`سطح اشغال: ${toPersianDigits(property.occupancyRatio!)} درصد`);
    }
    if ((property.allowedFloors ?? 0) > 0) {
      lines.push(`طبقات مجاز: ${toPersianDigits(property.allowedFloors!)}`);
    }
    if (property.hasDilapidatedBuilding) {
      lines.push(
        (property.existingBuildingArea ?? 0) > 0
          ? `بنای کلنگی: ${toPersianDigits(property.existingBuildingArea!)} متر`
          : "دارای بنای کلنگی",
      );
    }
    if (property.hasMunicipalCorrection) {
      lines.push(
        (property.municipalCorrectionArea ?? 0) > 0
          ? `اصلاحی شهرداری: ${toPersianDigits(property.municipalCorrectionArea!)} متر`
          : "دارای اصلاحی شهرداری",
      );
    }
    if (property.hasThreePhasePower) lines.push("برق سه‌فاز");
    if (property.commercialGroundFloor) lines.push("همکف تجاری");
    if (property.exchangeable) lines.push("قابل معاوضه");
  }

  if (
    property.propertyType !== "LAND" &&
    property.propertyType !== "SHOP" &&
    property.propertyType !== "INDUSTRIAL" &&
    (property.rooms ?? 0) > 0
  ) {
    const roomLabel =
      property.propertyType === "VILLA" || property.propertyType === "HOUSE"
        ? "اتاق"
        : "خواب";
    lines.push(`${roomLabel}: ${formatRooms(property.rooms, property.masterRooms)}`);
  }

  if (
    property.propertyType !== "VILLA" &&
    property.propertyType !== "HOUSE" &&
    property.propertyType !== "SHOP" &&
    property.propertyType !== "WHOLE_BUILDING" &&
    property.propertyType !== "INDUSTRIAL" &&
    (property.floor ?? 0) > 0
  ) {
    lines.push(`طبقه: ${toPersianDigits(property.floor ?? 0)}`);
  }

  const age = formatBuildingAge(property.buildingAge);
  if (age) lines.push(age);

  if (
    (property.dealType === "PRE_SALE" || property.listingMode === "PRE_SALE") &&
    (property.propertyType === "APARTMENT" ||
      property.propertyType === "VILLA" ||
      property.propertyType === "HOUSE" ||
      property.propertyType === "OFFICE")
  ) {
    lines.push("پیش‌فروش");
    if (property.projectName?.trim()) {
      lines.push(`پروژه: ${property.projectName.trim()}`);
    }
    if (property.developerName?.trim()) {
      lines.push(`سازنده: ${property.developerName.trim()}`);
    }
    const stage = property.constructionProgress
      ? CONSTRUCTION_STAGE_LABELS[property.constructionProgress]
      : "";
    if (stage) lines.push(`مرحله ساخت: ${stage}`);
    const deliveryBits = [
      property.expectedDeliveryJalali
        ? toPersianDigits(property.expectedDeliveryJalali)
        : "",
      property.expectedDeliverySeason
        ? DELIVERY_SEASON_LABELS[property.expectedDeliverySeason]
        : "",
    ].filter(Boolean);
    if (deliveryBits.length) {
      lines.push(`تحویل تقریبی: ${deliveryBits.join(" ")}`);
    }
    if ((property.downPayment ?? 0) > 0) {
      lines.push(`بیعانه: ${formatToman(property.downPayment!)}`);
    }
  }

  const amenities = amenityLine(property);
  if (amenities) lines.push(amenities);

  const prices = priceLines(property);
  if (prices.length > 0) {
    lines.push("");
    lines.push(...prices);
  }

  const notes = publicDescription(property);
  if (notes) {
    lines.push("");
    lines.push(notes);
  }

  return lines.join("\n");
}

export function buildDivarAdText(property: DivarAdProperty): DivarAdText {
  const title = buildDivarAdTitle(property);
  const body = buildDivarAdBody(property);
  return {
    title,
    body,
    full: `${title}\n\n${body}`.trim(),
  };
}

/** True when the generated text must not contain these CRM-private values. */
export function divarAdLeaksPrivateFields(
  text: string,
  property: Pick<
    DivarAdProperty,
    "ownerMobile" | "ownerName" | "privateNotes" | "guardPhone" | "guardName" | "code"
  >,
): boolean {
  const needles = [
    property.ownerMobile,
    property.privateNotes,
    property.guardPhone,
    property.guardName,
    property.ownerName,
    property.code,
  ];
  return needles.some((value) => {
    const v = value?.trim();
    if (!v) return false;
    return text.includes(v);
  });
}
