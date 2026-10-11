/**
 * AMLAK CRM — Lead Service (real API)
 */

import type {
  CreateLeadInput,
  Lead,
  LeadMatchResponse,
  PaginatedResponse,
  QueryParams,
  SuggestLeadMatchesOptions,
  UpdateLeadInput,
} from "@/types";
import { apiRequest } from "@/services/http-client";

export async function getLeads(
  params?: QueryParams,
): Promise<PaginatedResponse<Lead>> {
  return apiRequest<PaginatedResponse<Lead>>("/api/v1/leads", {
    query: {
      page: params?.page,
      limit: params?.limit,
      search: params?.search,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder,
      intent: params?.filters?.intent as string | undefined,
      stage: params?.filters?.stage as string | undefined,
      customerId: params?.filters?.customerId as string | undefined,
      assignedConsultantId: params?.filters?.assignedConsultantId as
        | string
        | undefined,
    },
  });
}

export async function getLeadById(id: string): Promise<Lead | null> {
  try {
    return await apiRequest<Lead>(`/api/v1/leads/${id}`);
  } catch {
    return null;
  }
}

export async function getLeadsByCustomerId(customerId: string): Promise<Lead[]> {
  const res = await getLeads({
    page: 1,
    limit: 100,
    sortBy: "updatedAt",
    sortOrder: "desc",
    filters: { customerId },
  });
  return res.data;
}

export async function createLead(data: CreateLeadInput): Promise<Lead> {
  return apiRequest<Lead>("/api/v1/leads", {
    method: "POST",
    body: data,
  });
}

export async function updateLead(
  id: string,
  data: UpdateLeadInput,
): Promise<Lead> {
  return apiRequest<Lead>(`/api/v1/leads/${id}`, {
    method: "PUT",
    body: data,
  });
}

/** Soft close as LOST for now (no hard delete endpoint). */
export async function deleteLead(id: string): Promise<boolean> {
  await updateLead(id, { stage: "LOST" as Lead["stage"] });
  return true;
}

export async function getAllLeads(): Promise<Lead[]> {
  const res = await getLeads({
    page: 1,
    limit: 100,
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  return res.data;
}

/** Draft match suggestions — does not write matchedPropertyIds. */
export async function suggestLeadMatches(
  id: string,
  opts?: SuggestLeadMatchesOptions,
): Promise<LeadMatchResponse> {
  return apiRequest<LeadMatchResponse>(`/api/v1/leads/${id}/match`, {
    method: "POST",
    body: {
      limit: opts?.limit,
      priceTolerancePct: opts?.priceTolerancePct,
      includeReserved: opts?.includeReserved,
      includeAi: opts?.includeAi,
    },
  });
}
