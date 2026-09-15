/**
 * AMLAK CRM — Deal Service (real API)
 */

import type {
  CreateDealInput,
  Deal,
  DealDocumentType,
  DealListItem,
  DealStatsSummary,
  PaginatedResponse,
  QueryParams,
  TransitionDealInput,
  UpdateDealInput,
} from "@/types";
import { apiRequest, apiUpload } from "@/services/http-client";

function serializeStatusesFilter(
  value: unknown,
): string | undefined {
  if (value == null || value === "") return undefined;
  if (Array.isArray(value)) {
    const joined = value
      .map((v) => String(v).trim())
      .filter(Boolean)
      .join(",");
    return joined || undefined;
  }
  return String(value);
}

export async function getDeals(
  params?: QueryParams,
): Promise<PaginatedResponse<DealListItem>> {
  return apiRequest<PaginatedResponse<DealListItem>>("/api/v1/deals", {
    query: {
      page: params?.page,
      limit: params?.limit,
      search: params?.search,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder,
      type: params?.filters?.type as string | undefined,
      status: params?.filters?.status as string | undefined,
      statuses: serializeStatusesFilter(params?.filters?.statuses),
      propertyId: params?.filters?.propertyId as string | undefined,
      leadId: params?.filters?.leadId as string | undefined,
      customerId: params?.filters?.customerId as string | undefined,
      primaryConsultantId: params?.filters?.primaryConsultantId as
        | string
        | undefined,
      settlementStatus: params?.filters?.settlementStatus as string | undefined,
    },
  });
}

/** Board-oriented fetch: statuses filter, page through API max (100) until exhausted. */
export async function getDealsForBoard(options?: {
  search?: string;
  type?: string;
  primaryConsultantId?: string;
  statuses?: string[];
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  /** Safety cap on pages (default 5 → up to 500 deals). */
  maxPages?: number;
}): Promise<DealListItem[]> {
  const limit = 100;
  const maxPages = options?.maxPages ?? 5;
  const all: DealListItem[] = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const res = await getDeals({
      page,
      limit,
      search: options?.search,
      sortBy: options?.sortBy ?? "updatedAt",
      sortOrder: options?.sortOrder ?? "desc",
      filters: {
        type: options?.type,
        primaryConsultantId: options?.primaryConsultantId,
        statuses: options?.statuses,
      },
    });
    all.push(...res.data);
    if (!res.pagination.hasNextPage) break;
  }

  return all;
}

export async function getDealById(id: string): Promise<Deal | null> {
  try {
    return await apiRequest<Deal>(`/api/v1/deals/${id}`);
  } catch {
    return null;
  }
}

export async function createDeal(data: CreateDealInput): Promise<Deal> {
  return apiRequest<Deal>("/api/v1/deals", {
    method: "POST",
    body: data,
  });
}

export async function updateDeal(
  id: string,
  data: UpdateDealInput,
): Promise<Deal> {
  return apiRequest<Deal>(`/api/v1/deals/${id}`, {
    method: "PUT",
    body: data,
  });
}

export async function transitionDeal(
  id: string,
  data: TransitionDealInput,
): Promise<Deal> {
  return apiRequest<Deal>(`/api/v1/deals/${id}/transition`, {
    method: "POST",
    body: data,
  });
}

export async function deleteDeal(id: string): Promise<boolean> {
  await apiRequest<null>(`/api/v1/deals/${id}`, { method: "DELETE" });
  return true;
}

export async function getDealStats(params?: {
  primaryConsultantId?: string;
  from?: string;
  to?: string;
}): Promise<DealStatsSummary> {
  return apiRequest<DealStatsSummary>("/api/v1/deals/stats/summary", {
    query: {
      primaryConsultantId: params?.primaryConsultantId,
      from: params?.from,
      to: params?.to,
    },
  });
}

export async function uploadDealDocument(
  id: string,
  file: File,
  type: DealDocumentType = "CONTRACT" as DealDocumentType,
): Promise<Deal> {
  const form = new FormData();
  form.append("file", file);
  form.append("type", type);
  return apiUpload<Deal>(`/api/v1/deals/${id}/documents`, form);
}

export async function deleteDealDocument(
  id: string,
  docId: string,
): Promise<Deal> {
  return apiRequest<Deal>(`/api/v1/deals/${id}/documents/${docId}`, {
    method: "DELETE",
  });
}
