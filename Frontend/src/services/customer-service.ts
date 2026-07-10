/**
 * AMLAK CRM — Customer Service
 * ----------------------------
 * Simulated async data-access layer for the Customer entity. Components must
 * import from here (or the Zustand store) and never touch the raw JSON.
 */

import customersData from "@/mock/customers.json";
import type {
  CreateCustomerInput,
  Customer,
  QueryParams,
  UpdateCustomerInput,
} from "@/types";
import type { PaginatedResponse } from "@/types";
import { applySort, runQuery, simulateDelay } from "./api-client";

const store: Customer[] = customersData as unknown as Customer[];

/**
 * Fetch a paginated, filterable, sortable list of customers.
 * @param params - query params (page, limit, search, filters, sortBy, sortOrder).
 */
export async function getCustomers(
  params?: QueryParams,
): Promise<PaginatedResponse<Customer>> {
  await simulateDelay();
  return runQuery(store, params);
}

/**
 * Fetch a single customer by id.
 * @param id - the customer identifier.
 * @returns the customer, or `null` if not found.
 */
export async function getCustomerById(id: string): Promise<Customer | null> {
  await simulateDelay();
  return store.find((c) => c.id === id) ?? null;
}

/**
 * Create a new customer.
 * @param data - customer payload (without id/timestamps).
 */
export async function createCustomer(data: CreateCustomerInput): Promise<Customer> {
  await simulateDelay();
  const ts = new Date().toISOString();
  const record: Customer = { ...data, id: `c-${Date.now()}`, createdAt: ts, updatedAt: ts };
  store.push(record);
  return record;
}

/**
 * Update an existing customer.
 * @param id - the customer identifier.
 * @param data - partial customer payload.
 * @throws if no customer matches `id`.
 */
export async function updateCustomer(
  id: string,
  data: UpdateCustomerInput,
): Promise<Customer> {
  await simulateDelay();
  const index = store.findIndex((c) => c.id === id);
  if (index === -1) throw new Error(`Customer "${id}" not found.`);
  const updated: Customer = { ...store[index], ...data, updatedAt: new Date().toISOString() };
  store[index] = updated;
  return updated;
}

/**
 * Delete a customer.
 * @param id - the customer identifier.
 * @returns `true` if removed, `false` if not found.
 */
export async function deleteCustomer(id: string): Promise<boolean> {
  await simulateDelay();
  const index = store.findIndex((c) => c.id === id);
  if (index === -1) return false;
  store.splice(index, 1);
  return true;
}

/**
 * Return all customers sorted by creation date (newest first). Useful for
 * dashboards and counts without paginating.
 */
export async function getAllCustomers(): Promise<Customer[]> {
  await simulateDelay();
  return applySort([...store], "createdAt", "desc");
}
