import type { LandingFeaturedProperty } from "../types/index.ts";

const PRIORITY_FACT_LABELS = [
  "سال ساخت",
  "جهت واحد",
  "تعداد طبقات",
  "نمای ساختمان",
  "سبک معماری",
  "وضعیت ملک",
  "کاربری",
  "کف‌پوش",
  "کابینت",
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
  const city = property.city?.trim() ?? "";
  return city;
}

/** Resolve primary and optional secondary price lines for the TV highlight box. */
export function resolveTvPriceDisplay(
  property: Pick<LandingFeaturedProperty, "price" | "subPrice" | "priceValue">,
): { primary: string; secondary?: string } {
  const primary = property.price.trim();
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
  const trimmed = (raw ?? "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function extractHost(url: string): string {
  if (!url) return "";
  try {
    return new URL(url).host.replace(/^www\./i, "");
  } catch {
    return url.replace(/^https?:\/\//i, "").split("/")[0] ?? "";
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

  const originBase = normalizeBaseUrl(options.origin);
  const websiteBase = normalizeBaseUrl(options.website);
  const base = originBase || websiteBase;
  const qrValue = href ? (base ? `${base}${href}` : href) : base;
  const displayHost = extractHost(websiteBase || originBase);

  return { href, qrValue, displayHost };
}

/** Select and order up to `maxCount` technical facts for the bottom TV grid. */
export function selectTvBottomFacts(
  facts: { label: string; value: string }[],
  maxCount = 6,
): { label: string; value: string }[] {
  if (facts.length === 0 || maxCount <= 0) return [];

  const priorityIndex = new Map<string, number>(
    PRIORITY_FACT_LABELS.map((label, idx) => [label, idx]),
  );

  const prioritized: { fact: { label: string; value: string }; rank: number; order: number }[] = [];
  facts.forEach((fact, order) => {
    const rank = priorityIndex.get(fact.label);
    prioritized.push({
      fact,
      rank: rank ?? PRIORITY_FACT_LABELS.length,
      order,
    });
  });

  prioritized.sort((a, b) => a.rank - b.rank || a.order - b.order);
  return prioritized.slice(0, maxCount).map((entry) => entry.fact);
}

/** Format wall-clock time as HH:mm with Persian digits. */
export function formatTvClock(date: Date): string {
  return date.toLocaleTimeString("fa-IR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
