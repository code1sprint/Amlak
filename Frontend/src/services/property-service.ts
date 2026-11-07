/**
 * AMLAK CRM — Property Service (real API)
 */

import type {
  CreatePropertyInput,
  PaginatedResponse,
  Property,
  PropertyStatus,
  PropertyType,
  QueryParams,
  UpdatePropertyInput,
  UsageType,
} from "@/types";
import { apiRequest, apiUpload, fetchAuthenticatedBlob } from "@/services/http-client";

/** Shape of the advanced property search filters. */
export interface PropertySearchFilters {
  city?: string;
  district?: string;
  propertyType?: PropertyType;
  usageType?: UsageType;
  /** Match listings that have all of these usages (primary, additional, or section). */
  usageTypes?: UsageType[];
  sectionUsage?: UsageType;
  status?: PropertyStatus;
  minPrice?: number;
  maxPrice?: number;
  minMortgage?: number;
  maxMortgage?: number;
  minRent?: number;
  maxRent?: number;
  minArea?: number;
  maxArea?: number;
  rooms?: number;
  parking?: boolean;
  elevator?: boolean;
  warehouse?: boolean;
  consultantId?: string;
  province?: string;
  dealType?: string;
}

function toApiBody(data: CreatePropertyInput | UpdatePropertyInput) {
  const ownerId =
    "ownerId" in data && data.ownerId ? data.ownerId : undefined;
  return {
    ...data,
    ownerCustomerId: ownerId || undefined,
    ownerId: ownerId || undefined,
  };
}

/**
 * Fetch a paginated, filterable, sortable list of properties.
 */
export async function getProperties(
  params?: QueryParams,
): Promise<PaginatedResponse<Property>> {
  const ids = params?.filters?.ids;
  const idsCsv = Array.isArray(ids)
    ? (ids as string[]).filter(Boolean).join(",")
    : typeof ids === "string"
      ? ids
      : undefined;
  return apiRequest<PaginatedResponse<Property>>("/api/v1/properties", {
    query: {
      page: params?.page,
      limit: params?.limit,
      search: params?.search,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder,
      ids: idsCsv || undefined,
      status: params?.filters?.status as string | undefined,
      dealType: params?.filters?.dealType as string | undefined,
      propertyType: params?.filters?.propertyType as string | undefined,
      usageType: params?.filters?.usageType as string | undefined,
      usageTypes: Array.isArray(params?.filters?.usageTypes)
        ? (params?.filters?.usageTypes as string[]).join(",")
        : (params?.filters?.usageTypes as string | undefined),
      sectionUsage: params?.filters?.sectionUsage as string | undefined,
      city: params?.filters?.city as string | undefined,
      province: params?.filters?.province as string | undefined,
      district: params?.filters?.district as string | undefined,
      consultantId: params?.filters?.consultantId as string | undefined,
      ownerCustomerId: params?.filters?.ownerId as string | undefined,
      minPrice: params?.filters?.minPrice as number | undefined,
      maxPrice: params?.filters?.maxPrice as number | undefined,
      minMortgage: params?.filters?.minMortgage as number | undefined,
      maxMortgage: params?.filters?.maxMortgage as number | undefined,
      minRent: params?.filters?.minRent as number | undefined,
      maxRent: params?.filters?.maxRent as number | undefined,
      minArea: params?.filters?.minArea as number | undefined,
      maxArea: params?.filters?.maxArea as number | undefined,
      rooms: params?.filters?.rooms as number | undefined,
      parking: params?.filters?.parking as boolean | undefined,
      elevator: params?.filters?.elevator as boolean | undefined,
      warehouse: params?.filters?.warehouse as boolean | undefined,
    },
  });
}

/** Resolve a small set of listings by public id (e.g. matchedPropertyIds chips). */
export async function getPropertiesByIds(ids: string[]): Promise<Property[]> {
  const unique = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
  if (unique.length === 0) return [];
  const res = await getProperties({
    page: 1,
    limit: Math.min(100, unique.length),
    filters: { ids: unique },
  });
  return res.data;
}

/**
 * Load every property across pages (API max page size is 100).
 * Used by the map so «همه» shows the full inventory, not just the first page.
 */
export async function getAllProperties(
  params?: Omit<QueryParams, "page" | "limit">,
): Promise<Property[]> {
  const pageSize = 100;
  const first = await getProperties({ ...params, page: 1, limit: pageSize });
  const total = first.pagination?.total ?? first.data.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return first.data;

  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) =>
      getProperties({ ...params, page: i + 2, limit: pageSize }),
    ),
  );
  return first.data.concat(...rest.map((r) => r.data));
}

/** Fetch filtered listings up to `maxRows` (list API page size is 100). */
export async function searchPropertiesUpTo(
  filters: PropertySearchFilters,
  params: Omit<QueryParams, "page" | "limit"> & { maxRows: number },
): Promise<{ data: Property[]; total: number; truncated: boolean }> {
  const maxRows = Math.max(0, Math.floor(params.maxRows));
  if (maxRows === 0) {
    return { data: [], total: 0, truncated: false };
  }
  const pageSize = Math.min(100, maxRows);
  const query = {
    search: params.search,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  };
  const first = await searchProperties(filters, {
    ...query,
    page: 1,
    limit: pageSize,
  });
  const total = first.pagination?.total ?? first.data.length;
  let data = first.data.slice(0, maxRows);
  const neededPages = Math.max(1, Math.ceil(Math.min(total, maxRows) / pageSize));
  if (neededPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: neededPages - 1 }, (_, i) =>
        searchProperties(filters, { ...query, page: i + 2, limit: pageSize }),
      ),
    );
    data = first.data.concat(...rest.map((page) => page.data)).slice(0, maxRows);
  }
  return { data, total, truncated: total > data.length };
}

/** Get a single property by id (or `null`). */
export async function getPropertyById(id: string): Promise<Property | null> {
  try {
    return await apiRequest<Property>(`/api/v1/properties/${id}`);
  } catch {
    return null;
  }
}

/** Upload property gallery images into properties/{propertyId}/… ; returns URLs + id. */
export async function uploadPropertyImages(
  files: File[],
  propertyId?: string,
): Promise<{ urls: string[]; propertyId: string }> {
  if (files.length === 0) return { urls: [], propertyId: propertyId ?? "" };
  const form = new FormData();
  for (const file of files) {
    form.append("images", file);
  }
  if (propertyId) {
    form.append("propertyId", propertyId);
  }
  const res = await apiUpload<{ urls: string[]; propertyId: string }>(
    "/api/v1/properties/images",
    form,
  );
  return {
    urls: res.urls ?? [],
    propertyId: res.propertyId ?? propertyId ?? "",
  };
}

/** Create a new property. */
export async function createProperty(data: CreatePropertyInput): Promise<Property> {
  return apiRequest<Property>("/api/v1/properties", {
    method: "POST",
    body: toApiBody(data),
  });
}

/** Update an existing property. */
export async function updateProperty(
  id: string,
  data: UpdatePropertyInput,
): Promise<Property> {
  return apiRequest<Property>(`/api/v1/properties/${id}`, {
    method: "PUT",
    body: toApiBody(data),
  });
}

/** Toggle public site publishing status for a property. */
export async function togglePropertyPublishToSite(
  id: string,
  publishToSite: boolean,
): Promise<Property> {
  return apiRequest<Property>(
    `/api/v1/properties/${encodeURIComponent(id)}/publish-to-site`,
    {
      method: "PATCH",
      body: { publishToSite },
    },
  );
}

/** Soft-delete a property (moves to trash). */
export async function deleteProperty(id: string): Promise<boolean> {
  await apiRequest<null>(`/api/v1/properties/${id}`, {
    method: "DELETE",
  });
  return true;
}

/**
 * Advanced property search with structured filters and optional pagination.
 */
export async function searchProperties(
  filters: PropertySearchFilters,
  params: QueryParams = {},
): Promise<PaginatedResponse<Property>> {
  return apiRequest<PaginatedResponse<Property>>("/api/v1/properties", {
    query: {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      search: params.search,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      status: filters.status,
      dealType: filters.dealType,
      propertyType: filters.propertyType,
      usageType: filters.usageType,
      usageTypes: filters.usageTypes?.join(","),
      sectionUsage: filters.sectionUsage,
      city: filters.city,
      province: filters.province,
      district: filters.district,
      consultantId: filters.consultantId,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      minMortgage: filters.minMortgage,
      maxMortgage: filters.maxMortgage,
      minRent: filters.minRent,
      maxRent: filters.maxRent,
      minArea: filters.minArea,
      maxArea: filters.maxArea,
      rooms: filters.rooms,
      parking: filters.parking,
      elevator: filters.elevator,
      warehouse: filters.warehouse,
    },
  });
}

export type PropertyExportParams = {
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  includeOwnerPhone?: boolean;
  ids?: string[];
  filters?: PropertySearchFilters;
};

/** Download a CSV of the current user's (or filtered) listings. */
export async function exportPropertiesCsv(
  params: PropertyExportParams = {},
): Promise<void> {
  const selectedOnly = Boolean(params.ids?.length);
  const filters = selectedOnly ? {} : (params.filters ?? {});
  const blob = await fetchAuthenticatedBlob("/api/v1/properties/export", {
    ids: selectedOnly ? params.ids?.join(",") : undefined,
    search: selectedOnly ? undefined : params.search,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
    includeOwnerPhone: params.includeOwnerPhone ? true : undefined,
    status: filters.status,
    dealType: filters.dealType,
    propertyType: filters.propertyType,
    usageType: filters.usageType,
    usageTypes: filters.usageTypes?.join(","),
    sectionUsage: filters.sectionUsage,
    city: filters.city,
    province: filters.province,
    district: filters.district,
    consultantId: filters.consultantId,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    minMortgage: filters.minMortgage,
    maxMortgage: filters.maxMortgage,
    minRent: filters.minRent,
    maxRent: filters.maxRent,
    minArea: filters.minArea,
    maxArea: filters.maxArea,
    rooms: filters.rooms,
    parking: filters.parking,
    elevator: filters.elevator,
    warehouse: filters.warehouse,
  });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(blob, `amlak-properties-${stamp}.csv`);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

/** ZIP of listing photos — only the assigned consultant / managers. */
export async function downloadPropertyImagesZip(
  id: string,
  code?: string,
): Promise<void> {
  const blob = await fetchAuthenticatedBlob(
    `/api/v1/properties/${encodeURIComponent(id)}/images.zip`,
  );
  const safeCode = (code ?? "property").replace(/[^\w.-]+/g, "") || "property";
  triggerBlobDownload(blob, `${safeCode}-images.zip`);
}

const IMAGES_ZIP_MAX_IDS = 40;

/** ZIP of photos for several owned listings (one folder per file). */
export async function downloadPropertyImagesZipMany(ids: string[]): Promise<void> {
  const unique = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
  if (unique.length === 0) return;
  if (unique.length === 1) {
    await downloadPropertyImagesZip(unique[0]);
    return;
  }
  const limited = unique.slice(0, IMAGES_ZIP_MAX_IDS);
  const blob = await fetchAuthenticatedBlob("/api/v1/properties/images.zip", {
    ids: limited.join(","),
  });
  triggerBlobDownload(blob, "selected-images.zip");
}

/** Result of a property-code uniqueness check. */
export type PropertyCodeCheckResult = {
  available: boolean;
  suggestion?: string;
  /** Next sequential code when requesting an empty / placeholder code. */
  code?: string;
};

/** Next free sequential property code (P-0001, P-0002, …). */
export async function getNextPropertyCode(): Promise<string> {
  try {
    const res = await apiRequest<{
      available: boolean;
      code: string;
      suggestion?: string;
    }>("/api/v1/properties/check-code", {
      query: { code: "P-" },
    });
    const next = (res.suggestion || res.code || "").trim();
    if (next && next !== "P-") return next;
  } catch {
    // fall through
  }

  try {
    const page = await apiRequest<PaginatedResponse<Property>>(
      "/api/v1/properties",
      { query: { limit: 1 } },
    );
    const n = (page.pagination?.total ?? 0) + 1;
    return `P-${String(n).padStart(4, "0")}`;
  } catch {
    return "P-0001";
  }
}

async function isCodeTaken(code: string, excludeId?: string): Promise<boolean> {
  const trimmed = code.trim();

  // Prefer exact `code` query when the API supports it.
  const exact = await apiRequest<PaginatedResponse<Property>>("/api/v1/properties", {
    query: { code: trimmed, limit: 10 },
  });
  const exactMatches = (exact.data ?? []).filter(
    (p) => p.code.trim() === trimmed && (!excludeId || p.id !== excludeId),
  );
  if (exactMatches.length > 0) return true;

  // If every returned row has this exact code (or none), the filter is applied.
  const looksFiltered =
    (exact.data?.length ?? 0) === 0 ||
    (exact.data ?? []).every((p) => p.code.trim() === trimmed);
  if (looksFiltered) return false;

  // Older API ignored `code` → fall back to text search + exact compare.
  const searched = await apiRequest<PaginatedResponse<Property>>(
    "/api/v1/properties",
    { query: { search: trimmed, limit: 100 } },
  );
  return (searched.data ?? []).some(
    (p) => p.code.trim() === trimmed && (!excludeId || p.id !== excludeId),
  );
}

async function suggestUniquePropertyCode(
  preferred: string,
  excludeId?: string,
): Promise<string> {
  const page = await apiRequest<PaginatedResponse<Property>>("/api/v1/properties", {
    query: { limit: 1 },
  });
  const n = (page.pagination?.total ?? 0) + 1;

  const bumpFromPreferred = (base: string, attempt: number): string => {
    const m = base.match(/^(.*?)(\d+)$/);
    if (m) {
      const next = Number(m[2]) + attempt;
      return `${m[1]}${String(next).padStart(m[2].length, "0")}`;
    }
    return attempt === 1 ? `${base}-2` : `${base}-${attempt + 1}`;
  };

  for (let i = 0; i < 40; i++) {
    const candidate =
      i < 10
        ? bumpFromPreferred(preferred, i + 1)
        : `P-${String(n + (i - 10)).padStart(4, "0")}`;
    if (candidate === preferred.trim()) continue;
    const taken = await isCodeTaken(candidate, excludeId);
    if (!taken) return candidate;
  }
  return `P-${Date.now().toString().slice(-6)}`;
}

/**
 * Check whether a property code is available (unique).
 * Uses list/search so it works even if `/check-code` is not deployed yet.
 * On conflict, returns a free suggestion.
 */
export async function checkPropertyCodeAvailable(
  code: string,
  excludeId?: string,
): Promise<PropertyCodeCheckResult> {
  const trimmed = code.trim();
  if (!trimmed || trimmed === "P-") {
    const next = await getNextPropertyCode();
    return { available: true, code: next, suggestion: next };
  }

  try {
    const res = await apiRequest<{
      available: boolean;
      code: string;
      suggestion?: string;
    }>("/api/v1/properties/check-code", {
      query: {
        code: trimmed,
        excludeId: excludeId || undefined,
      },
    });
    if (res.available) return { available: true, code: res.code };
    return {
      available: false,
      suggestion:
        res.suggestion?.trim() ||
        (await suggestUniquePropertyCode(trimmed, excludeId)),
    };
  } catch {
    // Endpoint missing/old server → use list API.
    const taken = await isCodeTaken(trimmed, excludeId);
    if (!taken) return { available: true };
    return {
      available: false,
      suggestion: await suggestUniquePropertyCode(trimmed, excludeId),
    };
  }
}

export async function getProvinces(): Promise<{ name: string; cityCount: number }[]> {
  const res = await apiRequest<{ data: { name: string; cityCount: number }[] }>(
    "/api/v1/locations/provinces",
  );
  return res.data;
}

export async function getCitiesByProvince(province: string): Promise<string[]> {
  const res = await apiRequest<{ data: string[] }>(
    `/api/v1/locations/provinces/${encodeURIComponent(province)}/cities`,
  );
  return res.data;
}

/** Resolve approximate city center as MapLibre `[lng, lat]`. */
export async function geocodeCity(
  city: string,
  province?: string,
): Promise<[number, number] | null> {
  try {
    const res = await apiRequest<{ lng: number; lat: number }>(
      "/api/v1/locations/geocode",
      {
        query: { city, province },
      },
    );
    if (
      typeof res.lng === "number" &&
      typeof res.lat === "number" &&
      Number.isFinite(res.lng) &&
      Number.isFinite(res.lat)
    ) {
      return [res.lng, res.lat];
    }
    return null;
  } catch {
    return null;
  }
}

/** Place/street search result from Nominatim via the locations API. */
export type PlaceSearchResult = {
  displayName: string;
  lat: number;
  lng: number;
};

/** Search streets/alleys/addresses (Iran-scoped). */
export async function searchPlaces(params: {
  q: string;
  city?: string;
  province?: string;
  limit?: number;
  signal?: AbortSignal;
}): Promise<PlaceSearchResult[]> {
  const res = await apiRequest<{ data: PlaceSearchResult[] }>(
    "/api/v1/locations/search",
    {
      query: {
        q: params.q,
        city: params.city,
        province: params.province,
        limit: params.limit,
      },
      signal: params.signal,
    },
  );
  return Array.isArray(res.data) ? res.data : [];
}
