/**
 * AMLAK CRM — Permission Service
 * ------------------------------
 * Reads the role×module permission matrix and provides a synchronous
 * authorization check. Permissions are loaded once into memory.
 */

import permissionsData from "@/mock/permissions.json";
import {
  PermissionAction,
  PermissionModule,
  UserRole,
} from "@/types";
import type { Permission } from "@/types";

const store: Permission[] = permissionsData as unknown as Permission[];

/** Synchronously (no latency) return all permissions for a role. */
export function getPermissionsByRole(role: UserRole): Permission[] {
  return store.filter((p) => p.role === role);
}

/** Return the permission grant for a specific role + module (if any). */
export function getPermission(
  role: UserRole,
  module: PermissionModule,
): Permission | undefined {
  return store.find((p) => p.role === role && p.module === module);
}

/**
 * Synchronously check whether a role may perform an action on a module.
 * @returns `true` if the action is granted.
 */
export function hasPermission(
  role: UserRole,
  module: PermissionModule,
  action: PermissionAction,
): boolean {
  const grant = getPermission(role, module);
  return Boolean(grant?.actions.includes(action));
}

/** Asynchronously load the full permission matrix (for stores). */
export async function getAllPermissions(): Promise<Permission[]> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  return [...store];
}

/**
 * Toggle a single action on/off for a role+module grant.
 * Creates the grant record if it does not yet exist.
 */
export async function togglePermission(
  role: UserRole,
  module: PermissionModule,
  action: PermissionAction,
  enabled: boolean,
): Promise<Permission> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  let grant = store.find((p) => p.role === role && p.module === module);
  if (!grant) {
    grant = {
      id: `perm-${role}-${module}`,
      role,
      module,
      actions: [],
    };
    store.push(grant);
  }
  if (enabled) {
    if (!grant.actions.includes(action)) grant.actions.push(action);
  } else {
    grant.actions = grant.actions.filter((a) => a !== action);
  }
  return { ...grant };
}

/** Reset a role's permissions (SUPER_ADMIN gets all, others get none). */
export async function resetRolePermissions(role: UserRole): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  const allActions = Object.values(PermissionAction);
  const modules = Object.values(PermissionModule);
  modules.forEach((module) => {
    let grant = store.find((p) => p.role === role && p.module === module);
    if (!grant) {
      grant = {
        id: `perm-${role}-${module}`,
        role,
        module,
        actions: [],
      };
      store.push(grant);
    }
    grant.actions = role === UserRole.SUPER_ADMIN ? [...allActions] : [];
  });
}
