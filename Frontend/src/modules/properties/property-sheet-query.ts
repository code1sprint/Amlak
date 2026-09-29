import type { PropertySearchFilters } from "@/services/property-service";

/** Catalog PDF for the current list filters — more rows, paginated in print. */
export const SHEET_TABLE_MAX_FILTER_ROWS = 80;
export const SHEET_FILTER_SCOPE = "filters";

export type PropertySheetFilterQuery = {
  search?: string;
  sortBy?: string;
  sortOrder: "asc" | "desc";
  filters: PropertySearchFilters;
};

function readParam(
  params: { get(name: string): string | null },
  name: string,
): string | undefined {
  const value = params.get(name)?.trim();
  return value ? value : undefined;
}

function readNumber(
  params: { get(name: string): string | null },
  name: string,
): number | undefined {
  const raw = readParam(params, name);
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

function readBool(
  params: { get(name: string): string | null },
  name: string,
): boolean | undefined {
  const raw = readParam(params, name);
  if (raw === "true") return true;
  if (raw === "false") return false;
  return undefined;
}

function compactFilters(filters: PropertySearchFilters): PropertySearchFilters {
  const next: PropertySearchFilters = {};
  for (const [key, value] of Object.entries(filters) as [
    keyof PropertySearchFilters,
    PropertySearchFilters[keyof PropertySearchFilters],
  ][]) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    (next as Record<string, unknown>)[key] = value;
  }
  return next;
}

export function parseSheetFilterQuery(
  params: { get(name: string): string | null },
): PropertySheetFilterQuery | null {
  if (readParam(params, "scope") !== SHEET_FILTER_SCOPE) return null;
  const usageTypesRaw = readParam(params, "usageTypes");
  return {
    search: readParam(params, "search"),
    sortBy: readParam(params, "sortBy") ?? "createdAt",
    sortOrder: readParam(params, "sortOrder") === "asc" ? "asc" : "desc",
    filters: compactFilters({
      status: readParam(params, "status") as PropertySearchFilters["status"],
      dealType: readParam(params, "dealType"),
      propertyType: readParam(params, "propertyType") as PropertySearchFilters["propertyType"],
      usageType: readParam(params, "usageType") as PropertySearchFilters["usageType"],
      usageTypes: usageTypesRaw
        ? (usageTypesRaw
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean) as PropertySearchFilters["usageTypes"])
        : undefined,
      sectionUsage: readParam(params, "sectionUsage") as PropertySearchFilters["sectionUsage"],
      city: readParam(params, "city"),
      province: readParam(params, "province"),
      district: readParam(params, "district"),
      consultantId: readParam(params, "consultantId"),
      minPrice: readNumber(params, "minPrice"),
      maxPrice: readNumber(params, "maxPrice"),
      minMortgage: readNumber(params, "minMortgage"),
      maxMortgage: readNumber(params, "maxMortgage"),
      minRent: readNumber(params, "minRent"),
      maxRent: readNumber(params, "maxRent"),
      minArea: readNumber(params, "minArea"),
      maxArea: readNumber(params, "maxArea"),
      rooms: readNumber(params, "rooms"),
      parking: readBool(params, "parking"),
      elevator: readBool(params, "elevator"),
      warehouse: readBool(params, "warehouse"),
    }),
  };
}

export function buildSheetFilterHref(query: {
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  filters?: PropertySearchFilters;
}): string {
  const params = new URLSearchParams();
  params.set("scope", SHEET_FILTER_SCOPE);
  const search = query.search?.trim();
  if (search) params.set("search", search);
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.sortOrder) params.set("sortOrder", query.sortOrder);
  const filters = query.filters ?? {};
  const setIf = (key: string, value: string | number | boolean | undefined) => {
    if (value === undefined || value === "") return;
    params.set(key, String(value));
  };
  setIf("status", filters.status);
  setIf("dealType", filters.dealType);
  setIf("propertyType", filters.propertyType);
  setIf("usageType", filters.usageType);
  if (filters.usageTypes?.length) {
    params.set("usageTypes", filters.usageTypes.join(","));
  }
  setIf("sectionUsage", filters.sectionUsage);
  setIf("city", filters.city);
  setIf("province", filters.province);
  setIf("district", filters.district);
  setIf("consultantId", filters.consultantId);
  setIf("minPrice", filters.minPrice);
  setIf("maxPrice", filters.maxPrice);
  setIf("minMortgage", filters.minMortgage);
  setIf("maxMortgage", filters.maxMortgage);
  setIf("minRent", filters.minRent);
  setIf("maxRent", filters.maxRent);
  setIf("minArea", filters.minArea);
  setIf("maxArea", filters.maxArea);
  setIf("rooms", filters.rooms);
  setIf("parking", filters.parking);
  setIf("elevator", filters.elevator);
  setIf("warehouse", filters.warehouse);
  return `/properties/sheets?${params.toString()}`;
}
