/**
 * AMLAK CRM — Property Service
 * ----------------------------
 * Simulated async data-access layer for the Property entity, including
 * a rich multi-field search helper.
 */

import propertiesData from "@/mock/properties.json";
import type {
  CreatePropertyInput,
  PaginatedResponse,
  Property,
  PropertyStatus,
  PropertyType,
  QueryParams,
  UpdatePropertyInput,
} from "@/types";
import { applySort, runQuery, simulateDelay } from "./api-client";

const store: Property[] = propertiesData as unknown as Property[];

/** Shape of the advanced property search filters. */
export interface PropertySearchFilters {
  city?: string;
  district?: string;
  propertyType?: PropertyType;
  status?: PropertyStatus;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  rooms?: number;
  parking?: boolean;
  elevator?: boolean;
  warehouse?: boolean;
  consultantId?: string;
}

/**
 * Fetch a paginated, filterable, sortable list of properties.
 */
export async function getProperties(
  params?: QueryParams,
): Promise<PaginatedResponse<Property>> {
  await simulateDelay();
  return runQuery(store, params);
}

/** Get a single property by id (or `null`). */
export async function getPropertyById(id: string): Promise<Property | null> {
  await simulateDelay();
  return store.find((p) => p.id === id) ?? null;
}

/** Create a new property. */
export async function createProperty(data: CreatePropertyInput): Promise<Property> {
  await simulateDelay();
  const ts = new Date().toISOString();
  const record: Property = { ...data, id: `p-${Date.now()}`, createdAt: ts, updatedAt: ts };
  store.push(record);
  return record;
}

/** Update an existing property. */
export async function updateProperty(
  id: string,
  data: UpdatePropertyInput,
): Promise<Property> {
  await simulateDelay();
  const index = store.findIndex((p) => p.id === id);
  if (index === -1) throw new Error(`Property "${id}" not found.`);
  const updated: Property = { ...store[index], ...data, updatedAt: new Date().toISOString() };
  store[index] = updated;
  return updated;
}

/** Delete a property. */
export async function deleteProperty(id: string): Promise<boolean> {
  await simulateDelay();
  const index = store.findIndex((p) => p.id === id);
  if (index === -1) return false;
  store.splice(index, 1);
  return true;
}

/**
 * Advanced property search with structured filters and optional pagination.
 * @param filters - structured search criteria.
 * @param params  - pagination/sort overrides (defaults to page 1, limit 10).
 */
export async function searchProperties(
  filters: PropertySearchFilters,
  params: QueryParams = {},
): Promise<PaginatedResponse<Property>> {
  await simulateDelay();
  const { page = 1, limit = 10, sortBy, sortOrder } = params;

  const results = store.filter((p) => {
    if (filters.city && p.city !== filters.city) return false;
    if (filters.district && p.district !== filters.district) return false;
    if (filters.propertyType && p.propertyType !== filters.propertyType) return false;
    if (filters.status && p.status !== filters.status) return false;
    if (filters.minPrice !== undefined && p.price < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && p.price > filters.maxPrice) return false;
    if (filters.minArea !== undefined && p.area < filters.minArea) return false;
    if (filters.maxArea !== undefined && p.area > filters.maxArea) return false;
    if (filters.rooms !== undefined && p.rooms !== filters.rooms) return false;
    if (filters.parking !== undefined && p.parking !== filters.parking) return false;
    if (filters.elevator !== undefined && p.elevator !== filters.elevator) return false;
    if (filters.warehouse !== undefined && p.warehouse !== filters.warehouse) return false;
    if (filters.consultantId && p.consultantId !== filters.consultantId) return false;
    return true;
  });

  const sorted = applySort(results, sortBy, sortOrder);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * limit;
  const data = sorted.slice(start, start + limit);

  return {
    data,
    pagination: {
      page: currentPage,
      limit,
      total,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1,
    },
  };
}
