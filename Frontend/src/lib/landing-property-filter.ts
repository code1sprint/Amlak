/**
 * Client-side filters for public landing listings.
 * Only manager-selected featured CRM properties are in scope.
 */

import type { LandingFeaturedProperty } from "@/types";

export type LandingSearchParams = {
  tab?: string;
  province?: string;
  city?: string;
  neighborhood?: string;
  type?: string;
  price?: string;
  area?: string;
  rooms?: string;
  facilities?: string[];
  q?: string;
};

const TYPE_ALIASES: Record<string, string[]> = {
  آپارتمان: ["آپارتمان"],
  ویلا: ["ویلا", "خانه"],
  خانه: ["خانه", "ویلا"],
  "دفتر کار": ["اداری", "دفتر کار"],
  اداری: ["اداری", "دفتر کار"],
  مغازه: ["مغازه"],
  زمین: ["زمین"],
};

function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - "۰".charCodeAt(0)))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - "٠".charCodeAt(0)));
}

function extractNumbers(label: string): number[] {
  const latin = toLatinDigits(label);
  const matches = latin.match(/\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map(Number).filter((n) => Number.isFinite(n));
}

function normalizeSearchText(value: string): string {
  return value
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function includesLoose(haystack: string, needle: string): boolean {
  const h = normalizeSearchText(haystack);
  const n = normalizeSearchText(needle);
  if (!n) return true;
  if (!h) return false;
  return h.includes(n) || n.includes(h);
}

function matchesFreeText(p: LandingFeaturedProperty, query: string): boolean {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;
  const tokens = normalizedQuery.split(" ").filter(Boolean);
  const haystack = normalizeSearchText(
    [p.title, p.place, p.city, p.province, p.district, p.type].filter(Boolean).join(" "),
  );
  return tokens.every((token) => haystack.includes(token));
}

function matchesType(propertyType: string, selected: string): boolean {
  const aliases = TYPE_ALIASES[selected] ?? [selected];
  if (aliases.some((alias) => propertyType === alias || includesLoose(propertyType, alias))) {
    return true;
  }
  return includesLoose(propertyType, selected) || includesLoose(selected, propertyType);
}

function matchesPriceRange(priceValue: number, label: string): boolean {
  if (!label.trim()) return true;
  const nums = extractNumbers(label);
  const scale = /میلیارد/.test(label) ? 1_000_000_000 : 1;
  const trimmed = label.trim();

  if (/^تا\s/.test(trimmed) && nums.length >= 1) {
    return priceValue <= nums[0]! * scale;
  }
  if (trimmed.includes("بیش از") || trimmed.includes("بیشتر از")) {
    return priceValue >= (nums[0] ?? 0) * scale;
  }
  if (nums.length >= 2) {
    return priceValue >= nums[0]! * scale && priceValue <= nums[1]! * scale;
  }
  if (nums.length === 1) {
    return priceValue <= nums[0]! * scale;
  }
  return true;
}

function matchesAreaRange(area: number, label: string): boolean {
  if (!label.trim()) return true;
  const nums = extractNumbers(label);
  if (/^تا\s/.test(label.trim()) || (label.includes("تا ") && nums.length === 1)) {
    return area <= (nums[0] ?? Infinity);
  }
  if (label.includes("بیش از") || label.includes("بیشتر از")) {
    return area >= (nums[0] ?? 0);
  }
  if (nums.length >= 2) {
    return area >= nums[0]! && area <= nums[1]!;
  }
  return true;
}

function matchesRooms(rooms: number, label: string): boolean {
  if (!label.trim()) return true;
  const nums = extractNumbers(label);
  if (label.includes("بیشتر") || label.includes("بیش از") || label.includes("و بیشتر")) {
    return rooms >= (nums[0] ?? 4);
  }
  if (nums.length >= 1) {
    return rooms === nums[0];
  }
  return true;
}

function amenityBlob(p: LandingFeaturedProperty): string {
  return (p.amenities ?? []).join(" ").toLowerCase();
}

function matchesFacility(p: LandingFeaturedProperty, facility: string): boolean {
  const f = facility.trim();
  if (!f) return true;
  const blob = amenityBlob(p);

  switch (f) {
    case "پارکینگ":
      return Boolean(p.parking) || blob.includes("پارکینگ");
    case "آسانسور":
      return Boolean(p.elevator) || blob.includes("آسانسور");
    case "انباری":
      return Boolean(p.warehouse) || blob.includes("انبار");
    case "بالکن":
      return (
        blob.includes("بالکن") ||
        blob.includes("تراس") ||
        blob.includes("باغچه")
      );
    case "استخر":
      return blob.includes("استخر");
    case "نگهبان":
      return Boolean(p.hasGuard) || blob.includes("نگهبان") || blob.includes("سرایدار");
    case "پکیج":
      return blob.includes("پکیج");
    case "تهویه":
      return (
        blob.includes("تهویه") ||
        blob.includes("کولر") ||
        blob.includes("چیلر") ||
        blob.includes("داکت") ||
        blob.includes("اسپلیت")
      );
    default:
      return blob.includes(f.toLowerCase());
  }
}

function matchesDealTab(p: LandingFeaturedProperty, tab?: string): boolean {
  if (!tab || tab === "all") return true;
  if (tab === "rent") {
    return p.status === "اجاره" || p.dealType === "RENT";
  }
  if (tab === "buy") {
    return p.status === "فروش" || (p.dealType != null && p.dealType !== "RENT");
  }
  return true;
}

export function filterLandingProperties(
  items: LandingFeaturedProperty[],
  params: LandingSearchParams,
): LandingFeaturedProperty[] {
  return items.filter((p) => {
    if (!matchesDealTab(p, params.tab)) return false;

    if (params.province?.trim()) {
      const province = params.province.trim();
      const ok = p.province?.trim()
        ? includesLoose(p.province, province)
        : includesLoose(p.place ?? "", province) || includesLoose(p.city ?? "", province);
      if (!ok) return false;
    }

    if (params.city?.trim()) {
      const city = params.city.trim();
      const ok =
        includesLoose(p.city ?? "", city) ||
        includesLoose(p.place ?? "", city) ||
        includesLoose(p.province ?? "", city);
      if (!ok) return false;
    }

    if (params.neighborhood?.trim()) {
      const n = params.neighborhood.trim();
      const ok =
        includesLoose(p.district ?? "", n) || includesLoose(p.place ?? "", n);
      if (!ok) return false;
    }

    if (params.type?.trim() && !matchesType(p.type, params.type.trim())) {
      return false;
    }

    if (params.q?.trim() && !matchesFreeText(p, params.q)) {
      return false;
    }

    if (params.price?.trim()) {
      const value = p.priceValue ?? 0;
      if (!matchesPriceRange(value, params.price)) return false;
    }

    if (params.area?.trim() && !matchesAreaRange(p.area ?? 0, params.area)) {
      return false;
    }

    if (params.rooms?.trim() && !matchesRooms(p.rooms ?? 0, params.rooms)) {
      return false;
    }

    if (params.facilities?.length) {
      for (const facility of params.facilities) {
        if (!matchesFacility(p, facility)) return false;
      }
    }

    return true;
  });
}

export function parseLandingSearchParams(
  searchParams: URLSearchParams,
): LandingSearchParams {
  const facilitiesRaw = searchParams.get("facilities") ?? "";
  const tabRaw = searchParams.get("tab")?.trim() || undefined;
  return {
    tab: tabRaw && tabRaw !== "all" ? tabRaw : undefined,
    province: searchParams.get("province") ?? undefined,
    city: searchParams.get("city") ?? undefined,
    neighborhood: searchParams.get("neighborhood") ?? undefined,
    type: searchParams.get("type") ?? undefined,
    price: searchParams.get("price") ?? undefined,
    area: searchParams.get("area") ?? undefined,
    rooms: searchParams.get("rooms") ?? undefined,
    q: searchParams.get("q") ?? undefined,
    facilities: facilitiesRaw
      ? facilitiesRaw.split(",").map((s) => s.trim()).filter(Boolean)
      : [],
  };
}

export function buildLandingSearchQuery(
  params: LandingSearchParams,
): string {
  const q = new URLSearchParams();
  if (params.tab && params.tab !== "all") q.set("tab", params.tab);
  if (params.province) q.set("province", params.province);
  if (params.city) q.set("city", params.city);
  if (params.neighborhood) q.set("neighborhood", params.neighborhood);
  if (params.type) q.set("type", params.type);
  if (params.price) q.set("price", params.price);
  if (params.area) q.set("area", params.area);
  if (params.rooms) q.set("rooms", params.rooms);
  if (params.q) q.set("q", params.q);
  if (params.facilities?.length) q.set("facilities", params.facilities.join(","));
  const s = q.toString();
  return s ? `?${s}` : "";
}

export function summarizeLandingFilters(params: LandingSearchParams): string[] {
  const chips: string[] = [];
  if (params.tab === "buy") chips.push("خرید");
  if (params.tab === "rent") chips.push("اجاره");
  if (params.province) chips.push(`استان ${params.province}`);
  if (params.city) chips.push(params.city);
  if (params.neighborhood) chips.push(params.neighborhood);
  if (params.type) chips.push(params.type);
  if (params.price) chips.push(params.price);
  if (params.area) chips.push(params.area);
  if (params.rooms) chips.push(params.rooms);
  if (params.q) chips.push(params.q);
  for (const f of params.facilities ?? []) chips.push(f);
  return chips;
}

const CHIP_TYPE_KEYWORDS: { keyword: string; type: string }[] = [
  { keyword: "آپارتمان", type: "آپارتمان" },
  { keyword: "ویلا", type: "ویلا" },
  { keyword: "خانه", type: "ویلا" },
  { keyword: "دفتر کار", type: "دفتر کار" },
  { keyword: "اداری", type: "دفتر کار" },
  { keyword: "دفتر", type: "دفتر کار" },
  { keyword: "مغازه", type: "مغازه" },
  { keyword: "زمین", type: "زمین" },
];

/**
 * Extracts structured search params from a human-readable chip label
 * such as "ویلا نیاوران — خرید" or "آپارتمان سعادت‌آباد".
 */
export function parseSearchChipQuery(
  label: string,
  fallbackTab?: string,
): LandingSearchParams {
  let rest = label.replace(/[—–-]/g, " ").trim();
  let tab = fallbackTab;

  if (/اجاره|رهن/.test(rest)) {
    tab = "rent";
    rest = rest.replace(/اجاره|رهن/g, " ");
  } else if (/خرید|فروش/.test(rest)) {
    tab = "buy";
    rest = rest.replace(/خرید|فروش/g, " ");
  }

  let type: string | undefined;
  for (const entry of CHIP_TYPE_KEYWORDS) {
    if (rest.includes(entry.keyword)) {
      type = entry.type;
      rest = rest.replace(entry.keyword, " ");
      break;
    }
  }

  const q = rest.replace(/\s+/g, " ").trim() || undefined;
  return { tab, type, q };
}
