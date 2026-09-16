/**
 * AMLAK CRM — Trash / deletion-log API
 */

import { apiRequest } from "@/services/http-client";

export type TrashEntityType = "property" | "deal" | "customer";

export type TrashItem = {
  entityType: TrashEntityType;
  id: string;
  code?: string;
  title: string;
  deletedAt: string;
  deletedBy: string;
  deletedByName: string;
  deletedByRole: string;
  userPurgedAt?: string | null;
  expiresAt?: string | null;
  statusAtDelete?: string;
};

export type TrashListResponse = {
  data: TrashItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type AdminRecoverInput = {
  keepOriginalOwner: boolean;
  visibility: "draft" | "public";
};

export async function getTrash(params?: {
  entityType?: TrashEntityType | "";
  page?: number;
  limit?: number;
}): Promise<TrashListResponse> {
  return apiRequest<TrashListResponse>("/api/v1/trash", {
    query: {
      entityType: params?.entityType || undefined,
      page: params?.page,
      limit: params?.limit,
    },
  });
}

export async function restoreTrashItem(
  entityType: TrashEntityType,
  id: string,
): Promise<void> {
  await apiRequest(`/api/v1/trash/${entityType}/${id}/restore`, {
    method: "POST",
  });
}

export async function purgeTrashItem(
  entityType: TrashEntityType,
  id: string,
): Promise<void> {
  await apiRequest(`/api/v1/trash/${entityType}/${id}`, {
    method: "DELETE",
  });
}

export async function getDeletionLog(params?: {
  entityType?: TrashEntityType | "";
  page?: number;
  limit?: number;
}): Promise<TrashListResponse> {
  return apiRequest<TrashListResponse>("/api/v1/admin/deletion-log", {
    query: {
      entityType: params?.entityType || undefined,
      page: params?.page,
      limit: params?.limit,
    },
  });
}

export async function adminRecoverItem(
  entityType: TrashEntityType,
  id: string,
  body: AdminRecoverInput,
): Promise<void> {
  await apiRequest(`/api/v1/admin/deletion-log/${entityType}/${id}/recover`, {
    method: "POST",
    body,
  });
}

export async function adminHardDeleteItem(
  entityType: TrashEntityType,
  id: string,
): Promise<void> {
  await apiRequest(`/api/v1/admin/deletion-log/${entityType}/${id}`, {
    method: "DELETE",
  });
}
