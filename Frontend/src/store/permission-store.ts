/**
 * AMLAK CRM — Permission Store (Zustand)
 * --------------------------------------
 * - App shell loads `/permissions/me` (any authenticated user).
 * - Permissions admin page loads the full matrix via `/permissions`.
 */

import { create } from "zustand";

import type {
  Permission,
  PermissionAction,
  PermissionModule,
  UserRole,
} from "@/types";
import { UserRole as UserRoleEnum } from "@/types";
import * as permissionService from "@/services/permission-service";
import { ApiError } from "@/services/http-client";

interface PermissionState {
  permissions: Permission[];
  activeRole: UserRole | null;
  loading: boolean;
  error: string | null;
  /** True after the first my-permissions fetch finishes (success or failure). */
  ready: boolean;

  /** Load grants for the current authenticated role (sidebar / guards). */
  fetchMyPermissions: () => Promise<void>;
  /** Load full role×module matrix (SUPER_ADMIN permissions page). */
  fetchAllPermissions: () => Promise<void>;
  /**
   * @deprecated Prefer fetchMyPermissions (app) or fetchAllPermissions (admin).
   * Kept as an alias of fetchMyPermissions for older call sites.
   */
  fetchPermissions: () => Promise<void>;
  togglePermission: (
    role: UserRole,
    module: PermissionModule,
    action: PermissionAction,
    enabled: boolean,
  ) => Promise<void>;
  resetRolePermissions: (role: UserRole) => Promise<void>;
  setRole: (role: UserRole) => void;
  reset: () => void;
  hasPermission: (module: PermissionModule, action: PermissionAction) => boolean;
}

function mapError(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Failed to load permissions";
}

export const usePermissionStore = create<PermissionState>((set, get) => ({
  permissions: [],
  activeRole: null,
  loading: false,
  error: null,
  ready: false,

  async fetchMyPermissions() {
    set({ loading: true, error: null });
    try {
      const permissions = await permissionService.getMyPermissions();
      set({ permissions, loading: false, error: null, ready: true });
    } catch (err) {
      set({ loading: false, error: mapError(err), ready: true });
    }
  },

  async fetchAllPermissions() {
    set({ loading: true, error: null });
    try {
      const permissions = await permissionService.getAllPermissions();
      set({ permissions, loading: false, error: null, ready: true });
    } catch (err) {
      set({ loading: false, error: mapError(err), ready: true });
    }
  },

  async fetchPermissions() {
    return get().fetchMyPermissions();
  },

  async togglePermission(role, module, action, enabled) {
    const grant = await permissionService.togglePermission(
      role,
      module,
      action,
      enabled,
    );
    set((state) => {
      const idx = state.permissions.findIndex(
        (p) => p.role === role && p.module === module,
      );
      if (idx === -1) {
        return { permissions: [...state.permissions, grant] };
      }
      return {
        permissions: state.permissions.map((p, i) =>
          i === idx ? grant : p,
        ),
      };
    });
  },

  async resetRolePermissions(role) {
    await permissionService.resetRolePermissions(role);
    const permissions = await permissionService.getAllPermissions();
    set({ permissions });
  },

  setRole(role) {
    set({ activeRole: role });
  },

  reset() {
    set({
      permissions: [],
      activeRole: null,
      loading: false,
      error: null,
      ready: false,
    });
  },

  hasPermission(module, action) {
    const { activeRole, permissions } = get();
    if (!activeRole) return false;
    if (activeRole === UserRoleEnum.SUPER_ADMIN) return true;
    const grant = permissions.find(
      (p) => p.role === activeRole && p.module === module,
    );
    // /permissions/me returns only the current role — also accept role-less match
    // if a grant exists for this module on the active role only.
    if (grant) return grant.actions.includes(action);
    const own = permissions.find((p) => p.module === module);
    if (own && permissions.every((p) => p.role === activeRole)) {
      return own.actions.includes(action);
    }
    return false;
  },
}));
