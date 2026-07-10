/**
 * AMLAK CRM — Archive Store (Zustand)
 * -----------------------------------
 * Holds the full archive collection (client-side filtered) plus CRUD actions.
 */

import { create } from "zustand";

import type {
  ArchiveCategory,
  ArchiveItem,
  CreateArchiveItemInput,
} from "@/types";
import * as archiveService from "@/services/archive-service";

interface ArchiveState {
  items: ArchiveItem[];
  loading: boolean;
  error: string | null;
  search: string;
  activeCategory: ArchiveCategory | "ALL";
  activeTag: string | null;

  fetchArchive: () => Promise<void>;
  setSearch: (search: string) => void;
  setCategory: (category: ArchiveCategory | "ALL") => void;
  setTag: (tag: string | null) => void;
  uploadItem: (data: CreateArchiveItemInput) => Promise<ArchiveItem>;
  renameItem: (id: string, name: string) => Promise<void>;
  deleteItem: (id: string) => Promise<boolean>;
}

export const useArchiveStore = create<ArchiveState>((set, get) => ({
  items: [],
  loading: false,
  error: null,
  search: "",
  activeCategory: "ALL",
  activeTag: null,

  async fetchArchive() {
    set({ loading: true, error: null });
    try {
      const res = await archiveService.getArchiveItems({ limit: 9999 });
      set({ items: res.data, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load archive",
      });
    }
  },

  setSearch(search) {
    set({ search });
  },
  setCategory(activeCategory) {
    set({ activeCategory });
  },
  setTag(activeTag) {
    set({ activeTag });
  },

  async uploadItem(data) {
    const record = await archiveService.createArchiveItem(data);
    set({ items: [record, ...get().items] });
    return record;
  },

  async renameItem(id, name) {
    const updated = await archiveService.updateArchiveItem(id, { name });
    set({
      items: get().items.map((it) => (it.id === id ? updated : it)),
    });
  },

  async deleteItem(id) {
    const ok = await archiveService.deleteArchiveItem(id);
    if (ok) set({ items: get().items.filter((it) => it.id !== id) });
    return ok;
  },
}));
