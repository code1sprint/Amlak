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

/** Default / bounds for the desktop assistant drawer width (px). */
export const ASSISTANT_DRAWER_WIDTH_DEFAULT = 416;
export const ASSISTANT_DRAWER_WIDTH_MIN = 320;
export const ASSISTANT_DRAWER_WIDTH_MAX = 720;

export function clampAssistantDrawerWidth(width: number): number {
  const viewportCap =
    typeof window !== "undefined"
      ? Math.floor(window.innerWidth * 0.55)
      : ASSISTANT_DRAWER_WIDTH_MAX;
  const max = Math.min(ASSISTANT_DRAWER_WIDTH_MAX, Math.max(ASSISTANT_DRAWER_WIDTH_MIN, viewportCap));
  return Math.round(Math.min(max, Math.max(ASSISTANT_DRAWER_WIDTH_MIN, width)));
}

interface UIState {
  /** Desktop sidebar collapsed (icon-only) state. */
  collapsed: boolean;
  /** Mobile sidebar drawer open state. */
  mobileOpen: boolean;
  /** Staff assistant chatbot drawer open state. */
  assistantOpen: boolean;
  /** Keyboard shortcuts help dialog open state. */
  shortcutsModalOpen: boolean;
  /** Desktop assistant drawer width in pixels. */
  assistantDrawerWidth: number;
  /** True while the user is drag-resizing the assistant drawer. */
  assistantResizing: boolean;

  toggleCollapsed: () => void;
  setCollapsed: (collapsed: boolean) => void;
  setMobileOpen: (open: boolean) => void;
  setAssistantOpen: (open: boolean) => void;
  toggleAssistantOpen: () => void;
  setShortcutsModalOpen: (open: boolean) => void;
  toggleShortcutsModalOpen: () => void;
  setAssistantDrawerWidth: (width: number) => void;
  setAssistantResizing: (resizing: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      collapsed: false,
      mobileOpen: false,
      assistantOpen: false,
      shortcutsModalOpen: false,
      assistantDrawerWidth: ASSISTANT_DRAWER_WIDTH_DEFAULT,
      assistantResizing: false,
      toggleCollapsed: () => set((s) => ({ collapsed: !s.collapsed })),
      setCollapsed: (collapsed) => set({ collapsed }),
      setMobileOpen: (mobileOpen) => set({ mobileOpen }),
      setAssistantOpen: (assistantOpen) => set({ assistantOpen }),
      toggleAssistantOpen: () => set((s) => ({ assistantOpen: !s.assistantOpen })),
      setShortcutsModalOpen: (shortcutsModalOpen) => set({ shortcutsModalOpen }),
      toggleShortcutsModalOpen: () =>
        set((s) => ({ shortcutsModalOpen: !s.shortcutsModalOpen })),
      setAssistantDrawerWidth: (width) =>
        set({ assistantDrawerWidth: clampAssistantDrawerWidth(width) }),
      setAssistantResizing: (assistantResizing) => set({ assistantResizing }),
    }),
    {
      name: "amlak-ui",
      partialize: (state) => ({
        collapsed: state.collapsed,
        assistantDrawerWidth: state.assistantDrawerWidth,
      }),
    },
  ),
);
