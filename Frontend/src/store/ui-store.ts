/**
 * AMLAK CRM — UI / Shell Store (Zustand)
 * --------------------------------------
 * Holds ephemeral application-shell state (sidebar collapse + mobile drawer)
 * that is shared across the Sidebar, TopNav, and layout components.
 *
 * Persisted to localStorage so the user's collapse preference survives reloads.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UIState {
  /** Desktop sidebar collapsed (icon-only) state. */
  collapsed: boolean;
  /** Mobile sidebar drawer open state. */
  mobileOpen: boolean;

  toggleCollapsed: () => void;
  setCollapsed: (collapsed: boolean) => void;
  setMobileOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      collapsed: false,
      mobileOpen: false,
      toggleCollapsed: () => set((s) => ({ collapsed: !s.collapsed })),
      setCollapsed: (collapsed) => set({ collapsed }),
      setMobileOpen: (mobileOpen) => set({ mobileOpen }),
    }),
    { name: "amlak-ui" },
  ),
);
