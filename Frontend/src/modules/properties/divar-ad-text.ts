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
  price?: number;
  mortgage?: number;
  rent?: number;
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

const TYPE_LABELS: Record<string, string> = {
  APARTMENT: "آپارتمان",
  HOUSE: "خانه",
  VILLA: "ویلا",
  OFFICE: "اداری",
  SHOP: "مغازه",
  LAND: "زمین",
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

function priceLines(property: DivarAdProperty): string[] {
  const lines: string[] = [];
  const isRent =
    property.dealType === "RENT" ||
    (property.mortgage ?? 0) > 0 ||
    (property.rent ?? 0) > 0;
  if (isRent && property.dealType !== "SALE" && property.dealType !== "PRE_SALE") {
    if ((property.mortgage ?? 0) > 0) {
      lines.push(`رهن: ${formatToman(property.mortgage ?? 0)}`);
    }
    if ((property.rent ?? 0) > 0) {
      lines.push(`اجاره: ${formatToman(property.rent ?? 0)}`);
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

  const place = neighborhood(property);
  if (place) lines.push(`محله: ${place}`);

  const street = nonEmpty(property.street);
  if (street) lines.push(`خیابان: ${street}`);

  const area = listingArea(property);
  if (area > 0) {
    const areaLabel =
      property.propertyType === "VILLA" || property.propertyType === "HOUSE"
        ? "متراژ بنا"
        : "متراژ";
    lines.push(`${areaLabel}: ${toPersianDigits(Math.round(area))} متر`);
  }
  if (
    (property.propertyType === "VILLA" || property.propertyType === "HOUSE") &&
    (property.landArea ?? 0) > 0
  ) {
    lines.push(`متراژ زمین: ${toPersianDigits(Math.round(property.landArea!))} متر`);
  }

  if (property.propertyType !== "LAND" && (property.rooms ?? 0) > 0) {
    const roomLabel =
      property.propertyType === "VILLA" || property.propertyType === "HOUSE"
        ? "اتاق"
        : "خواب";
    lines.push(`${roomLabel}: ${formatRooms(property.rooms, property.masterRooms)}`);
  }

  if (
    property.propertyType !== "VILLA" &&
    property.propertyType !== "HOUSE" &&
    (property.floor ?? 0) > 0
  ) {
    lines.push(`طبقه: ${toPersianDigits(property.floor ?? 0)}`);
  }

  const age = formatBuildingAge(property.buildingAge);
  if (age) lines.push(age);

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
