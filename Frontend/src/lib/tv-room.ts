import type { LandingFeaturedProperty } from "../types/index.ts";

const PRIORITY_FACT_GROUPS: readonly (readonly string[])[] = [
  ["سال ساخت"],
  ["جهت واحد", "موقعیت ملک"],
  ["تعداد طبقات"],
  ["نمای ساختمان", "نما"],
  ["سبک معماری"],
  ["وضعیت ملک"],
  ["کاربری"],
  ["کف‌پوش"],
  ["کابینت"],
] as const;

function toFaNumber(value: number): string {
  return value.toLocaleString("fa-IR");
}

function formatTomanCompact(value: number): string {
  if (value >= 1_000_000_000) {
    const rounded = Math.round((value / 1_000_000_000) * 100) / 100;
    return `${toFaNumber(rounded)} میلیارد تومان`;
  }
  if (value >= 1_000_000) {
    const rounded = Math.round((value / 1_000_000) * 100) / 100;
    return `${toFaNumber(rounded)} میلیون تومان`;
  }
  return `${toFaNumber(Math.round(value))} تومان`;
}

/** Resolve safe public city label for the TV header (never parses raw addresses). */
export function resolveTvCity(
  property: Pick<LandingFeaturedProperty, "city" | "place">,
): string {
  return property.city?.trim() ?? "";
}

/** Resolve primary and optional secondary price lines for the TV highlight box. */
export function resolveTvPriceDisplay(
  property: Pick<LandingFeaturedProperty, "price" | "subPrice" | "priceValue">,
): { primary: string; secondary?: string } {
  const primary = (property.price ?? "").trim();
  const explicitSub = property.subPrice?.trim();
  if (explicitSub) {
    return { primary, secondary: explicitSub };
  }

  if (property.priceValue != null && property.priceValue > 0) {
    const compact = formatTomanCompact(property.priceValue);
    if (compact && compact !== primary) {
      return { primary, secondary: compact };
    }
  }

  return { primary, secondary: undefined };
}

function normalizeBaseUrl(raw: string | undefined): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed || /^https?:\/?\/?$/i.test(trimmed)) return "";
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname) return "";
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return "";
  }
}

function extractHost(url: string): string {
  if (!url) return "";
  try {
    return new URL(url).host.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

/** Build public listing path, QR payload URL, and concise host label. */
export function resolveTvListingUrl(options: {
  origin: string;
  website?: string;
  propertyId?: string;
}): { href: string; qrValue: string; displayHost: string } {
  const id = options.propertyId?.trim() ?? "";
  const href = id ? `/listings/${encodeURIComponent(id)}` : "";

  const websiteBase = normalizeBaseUrl(options.website);
  const originBase = normalizeBaseUrl(options.origin);
  const base = websiteBase || originBase;
  const qrValue = href ? (base ? `${base}${href}` : "") : base;
  const displayHost = extractHost(base);

  return { href, qrValue, displayHost };
}

/** Select and order up to `maxCount` technical facts for the bottom TV grid. */
export function selectTvBottomFacts(
  facts: { label: string; value: string }[],
  maxCount = 6,
): { label: string; value: string }[] {
  if (facts.length === 0 || maxCount <= 0) return [];

  const priorityIndex = new Map<string, number>();
  PRIORITY_FACT_GROUPS.forEach((group, rank) => {
    group.forEach((label) => priorityIndex.set(label, rank));
  });

  const prioritized = facts.map((fact, order) => ({
    fact,
    rank: priorityIndex.get(fact.label) ?? PRIORITY_FACT_GROUPS.length,
    order,
  }));

  prioritized.sort((a, b) => a.rank - b.rank || a.order - b.order);
  return prioritized.slice(0, maxCount).map((entry) => entry.fact);
}

/** Trim, deduplicate, and cap amenity labels for the bottom TV row. */
export function dedupeTvAmenities(
  amenities: readonly string[],
  maxCount = 6,
): string[] {
  if (maxCount <= 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of amenities) {
    const clean = raw.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
    if (result.length >= maxCount) break;
  }
  return result;
}

/** Format wall-clock time as HH:mm with Persian digits. */
export function formatTvClock(date: Date): string {
  return date.toLocaleTimeString("fa-IR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
