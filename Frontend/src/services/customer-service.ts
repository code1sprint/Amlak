/**
 * AMLAK CRM — Customer Service (real API)
 */

import type {
  CreateCustomerInput,
  Customer,
  PaginatedResponse,
  QueryParams,
  UpdateCustomerInput,
} from "@/types";
import { apiRequest } from "@/services/http-client";

export async function getCustomers(
  params?: QueryParams,
): Promise<PaginatedResponse<Customer>> {
  return apiRequest<PaginatedResponse<Customer>>("/api/v1/customers", {
    query: {
      page: params?.page,
      limit: params?.limit,
      search: params?.search,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder,
      role: params?.filters?.roles as string | undefined,
      assignedConsultantId: params?.filters?.assignedConsultantId as
        | string
        | undefined,
      isActive:
        params?.filters?.isActive === undefined
          ? undefined
          : Boolean(params.filters.isActive),
    },
  });
}

export async function getCustomerById(id: string): Promise<Customer | null> {
  try {
    return await apiRequest<Customer>(`/api/v1/customers/${id}`);
  } catch {
    return null;
  }
}

export async function createCustomer(
  data: CreateCustomerInput,
): Promise<Customer> {
  return apiRequest<Customer>("/api/v1/customers", {
    method: "POST",
    body: data,
  });
}

export async function updateCustomer(
  id: string,
  data: UpdateCustomerInput,
): Promise<Customer> {
  return apiRequest<Customer>(`/api/v1/customers/${id}`, {
    method: "PUT",
    body: data,
  });
}

export async function setCustomerActive(
  id: string,
  isActive: boolean,
): Promise<Customer> {
  return apiRequest<Customer>(`/api/v1/customers/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}

/** Soft-delete → trash (recoverable). */
export async function deleteCustomer(id: string): Promise<boolean> {
  await apiRequest(`/api/v1/customers/${id}`, { method: "DELETE" });
  return true;
}

export async function getAllCustomers(): Promise<Customer[]> {
  const res = await getCustomers({
    page: 1,
    limit: 100,
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  return res.data;
}
