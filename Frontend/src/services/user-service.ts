/**
 * AMLAK CRM — User Service
 * ------------------------
 * Simulated async data-access layer for staff Users (consultants/managers).
 */

import usersData from "@/mock/users.json";
import type {
  CreateUserInput,
  PaginatedResponse,
  QueryParams,
  UpdateUserInput,
  User,
  UserRole,
} from "@/types";
import { applySort, runQuery, simulateDelay } from "./api-client";

const store: User[] = usersData as unknown as User[];

/** Fetch a paginated list of users. */
export async function getUsers(params?: QueryParams): Promise<PaginatedResponse<User>> {
  await simulateDelay();
  return runQuery(store, params);
}

/** Get a single user by id. */
export async function getUserById(id: string): Promise<User | null> {
  await simulateDelay();
  return store.find((u) => u.id === id) ?? null;
}

/** Create a new user. */
export async function createUser(data: CreateUserInput): Promise<User> {
  await simulateDelay();
  const { password: _password, ...rest } = data;
  void _password;
  const record: User = {
    ...rest,
    id: `u-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  store.push(record);
  return record;
}

/** Update an existing user. */
export async function updateUser(id: string, data: UpdateUserInput): Promise<User> {
  await simulateDelay();
  const index = store.findIndex((u) => u.id === id);
  if (index === -1) throw new Error(`User "${id}" not found.`);
  const { password: _password, ...rest } = data;
  void _password;
  const updated: User = { ...store[index], ...rest };
  store[index] = updated;
  return updated;
}

/** Activate or deactivate a user (soft status change — no hard delete). */
export async function setUserActive(id: string, isActive: boolean): Promise<User> {
  return updateUser(id, { isActive });
}

/** @deprecated Prefer setUserActive — hard delete is not supported. */
export async function deleteUser(id: string): Promise<boolean> {
  await setUserActive(id, false);
  return true;
}

/** Return all users sorted by name (ascending). */
export async function getAllUsers(): Promise<User[]> {
  await simulateDelay();
  return applySort([...store], "name", "asc");
}

/** Return all active users, useful for assignment dropdowns. */
export async function getActiveUsers(): Promise<User[]> {
  await simulateDelay();
  return applySort(
    store.filter((u) => u.isActive),
    "name",
    "asc",
  );
}

/** Find all users having a given role. */
export async function getUsersByRole(role: UserRole): Promise<User[]> {
  await simulateDelay();
  return store.filter((u) => u.role === role);
}
