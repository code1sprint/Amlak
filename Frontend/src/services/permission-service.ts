/**
 * AMLAK CRM — Permission Service (real API)
 */

import {
  PermissionAction,
  PermissionModule,
  UserRole,
} from "@/types";
import type { Permission } from "@/types";
import { apiRequest } from "@/services/http-client";

/** In-memory cache of the last fetched matrix (for sync hasPermission). */
let cache: Permission[] = [];

function setCache(items: Permission[]): void {
  cache = items;
}

function upsertCache(grant: Permission): void {
  const idx = cache.findIndex(
    (p) => p.role === grant.role && p.module === grant.module,
  );
  if (idx === -1) {
    cache = [...cache, grant];
  } else {
    cache = cache.map((p, i) => (i === idx ? grant : p));
  }
}

/** Synchronously return all permissions for a role (from cache). */
export function getPermissionsByRole(role: UserRole): Permission[] {
  return cache.filter((p) => p.role === role);
}

/** Return the permission grant for a specific role + module (from cache). */
export function getPermission(
  role: UserRole,
  module: PermissionModule,
): Permission | undefined {
  return cache.find((p) => p.role === role && p.module === module);
}

/**
 * Synchronously check whether a role may perform an action on a module.
 * SUPER_ADMIN always returns true.
 */
export function hasPermission(
  role: UserRole,
  module: PermissionModule,
  action: PermissionAction,
): boolean {
  if (role === UserRole.SUPER_ADMIN) return true;
  const grant = getPermission(role, module);
  return Boolean(grant?.actions.includes(action));
}

/** Load the full permission matrix from the API. */
export async function getAllPermissions(): Promise<Permission[]> {
  const items = await apiRequest<Permission[]>("/api/v1/permissions");
  setCache(items);
  return items;
}

/** Load permissions for the authenticated user's role. */
export async function getMyPermissions(): Promise<Permission[]> {
  const items = await apiRequest<Permission[]>("/api/v1/permissions/me");
  setCache(items);
  return items;
}

/**
 * Toggle a single action on/off for a role+module grant.
 * Only SUPER_ADMIN can mutate (enforced by backend).
 */
export async function togglePermission(
  role: UserRole,
  module: PermissionModule,
  action: PermissionAction,
  enabled: boolean,
): Promise<Permission> {
  const grant = await apiRequest<Permission>("/api/v1/permissions", {
    method: "PATCH",
    body: { role, module, action, enabled },
  });
  upsertCache(grant);
  return grant;
}

/** Reset a role's permissions (clears all non–SUPER_ADMIN grants). */
export async function resetRolePermissions(role: UserRole): Promise<Permission[]> {
  const items = await apiRequest<Permission[]>(
    `/api/v1/permissions/roles/${role}/reset`,
    { method: "POST" },
  );
  // Refresh full matrix so other roles stay intact in cache.
  await getAllPermissions();
  return items;
}
