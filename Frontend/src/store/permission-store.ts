/**
 * AMLAK CRM — Permission Store (Zustand)
 * --------------------------------------
 * Loads the permission matrix once and exposes a memo-friendly
 * `hasPermission` check bound to the current user's role.
 */

import { create } from "zustand";

import type {
  Permission,
  PermissionAction,
  PermissionModule,
  UserRole,
} from "@/types";
import * as permissionService from "@/services/permission-service";

interface PermissionState {
  permissions: Permission[];
  /** Role used for authorization checks (typically the current user's role). */
  activeRole: UserRole | null;
  loading: boolean;
  error: string | null;

  fetchPermissions: () => Promise<void>;
  /**
   * Toggle a single action for a role+module and update the in-memory state
   * IMMUTABLY, preserving the reference of every other permission object so
   * that only the affected row re-renders (no full refetch, no loading flicker).
   */
  togglePermission: (
    role: UserRole,
    module: PermissionModule,
    action: PermissionAction,
    enabled: boolean,
  ) => Promise<void>;
  setRole: (role: UserRole) => void;
  /** Check whether the active role may perform `action` on `module`. */
  hasPermission: (module: PermissionModule, action: PermissionAction) => boolean;
}

export const usePermissionStore = create<PermissionState>((set, get) => ({
  permissions: [],
  activeRole: null,
  loading: false,
  error: null,

  async fetchPermissions() {
    set({ loading: true, error: null });
    try {
      const permissions = await permissionService.getAllPermissions();
      set({ permissions, loading: false });
    } catch (err) {
      set({
        loading: false,
        error:
          err instanceof Error ? err.message : "Failed to load permissions",
      });
    }
  },

  async togglePermission(role, module, action, enabled) {
    // Persist to the in-memory service first (source of truth).
    await permissionService.togglePermission(role, module, action, enabled);
    // Then update the local snapshot IMMUTABLY. Only the changed grant gets a
    // new object; every other permission keeps its reference, so memoized rows
    // for untouched modules skip re-rendering. No `loading` flicker.
    set((state) => {
      const idx = state.permissions.findIndex(
        (p) => p.role === role && p.module === module,
      );
      // The grant didn't exist in the snapshot — the service just created it.
      // Pull the fresh grant and append it without disturbing the others.
      if (idx === -1) {
        const grant = permissionService.getPermission(role, module);
        return grant
          ? { permissions: [...state.permissions, { ...grant }] }
          : state;
      }
      return {
        permissions: state.permissions.map((p, i) =>
          i === idx
            ? {
                ...p,
                actions: enabled
                  ? p.actions.includes(action)
                    ? p.actions
                    : [...p.actions, action]
                  : p.actions.filter((a) => a !== action),
              }
            : p,
        ),
      };
    });
  },

  setRole(role) {
    set({ activeRole: role });
  },

  hasPermission(module, action) {
    const { activeRole } = get();
    if (!activeRole) return false;
    return permissionService.hasPermission(activeRole, module, action);
  },
}));
