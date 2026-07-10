/**
 * AMLAK CRM — Archive Service
 * ---------------------------
 * Simulated async data-access layer for archived documents/files.
 *
 * The collection is seeded from `mock/archive.json`, but — unlike the generic
 * CRUD factory — it ALSO mirrors every mutation to `localStorage` so that items
 * uploaded at runtime (e.g. property images registered from the property form)
 * survive a full page refresh. This is browser-only: on the server the seed is
 * used as-is. All persistence is best-effort and quota-safe.
 */

import archiveData from "@/mock/archive.json";
import type {
  ArchiveItem,
  CreateArchiveItemInput,
  PaginatedResponse,
  QueryParams,
  UpdateArchiveItemInput,
} from "@/types";
import { runQuery, simulateDelay } from "./api-client";

/** localStorage key holding the user-mutated archive collection. */
const STORAGE_KEY = "amlak-archive-v1";

/** True when running in a browser environment (localStorage is available). */
function isBrowser(): boolean {
  return typeof window !== "undefined";
}

/** Fresh detached copy of the JSON seed. */
function seedData(): ArchiveItem[] {
  return (archiveData as unknown as ArchiveItem[]).map((it) => ({ ...it }));
}

// In-memory collection. On the client it is replaced by the persisted copy
// (if any) during `hydrate()`.
let store: ArchiveItem[] = seedData();
let hydrated = false;

/** Replace the in-memory store with the persisted copy (browser only). */
function hydrate(): void {
  if (hydrated || !isBrowser()) return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ArchiveItem[];
      if (Array.isArray(parsed)) store = parsed;
    }
  } catch {
    // Corrupt/unreadable storage — fall back to the seed silently.
  }
}

/** Best-effort persist of the current collection to localStorage. */
function persist(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Quota exceeded / storage unavailable — keep session-only behaviour.
  }
}

// Hydrate immediately on module evaluation (no-op on the server).
hydrate();

/** Fetch a paginated list of archive items. */
export async function getArchiveItems(
  params?: QueryParams,
): Promise<PaginatedResponse<ArchiveItem>> {
  await simulateDelay();
  return runQuery(store, params);
}

/** Get a single archive item by id. */
export async function getArchiveItemById(id: string): Promise<ArchiveItem | null> {
  await simulateDelay();
  return store.find((a) => a.id === id) ?? null;
}

/** Upload (create) a new archive item. */
export async function createArchiveItem(
  data: CreateArchiveItemInput,
): Promise<ArchiveItem> {
  await simulateDelay();
  const record: ArchiveItem = {
    ...data,
    id: `arc-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  store.push(record);
  persist();
  return record;
}

/** Rename / update an existing archive item. */
export async function updateArchiveItem(
  id: string,
  data: UpdateArchiveItemInput,
): Promise<ArchiveItem> {
  await simulateDelay();
  const index = store.findIndex((a) => a.id === id);
  if (index === -1) throw new Error(`Archive item "${id}" not found.`);
  const updated: ArchiveItem = { ...store[index], ...data };
  store[index] = updated;
  persist();
  return updated;
}

/** Delete an archive item. */
export async function deleteArchiveItem(id: string): Promise<boolean> {
  await simulateDelay();
  const index = store.findIndex((a) => a.id === id);
  if (index === -1) return false;
  store.splice(index, 1);
  persist();
  return true;
}

/** Return all items synchronously (for counts / category breakdowns). */
export function rawArchiveItems(): ArchiveItem[] {
  return store;
}

/**
 * Reset the archive back to its JSON seed and drop any persisted copy. Mainly
 * useful for demos / development to recover from a polluted localStorage.
 */
export function resetArchive(): void {
  store = seedData();
  hydrated = true;
  if (isBrowser()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}
