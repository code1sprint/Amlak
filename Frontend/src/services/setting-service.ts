/**
 * AMLAK CRM — Setting Service
 * ----------------------------
 * Simulated async data-access layer for application/system settings. Built on
 * top of the generic `createCrudService` factory so create/update/delete state
 * persists for the lifetime of the browser session.
 *
 * Components must import from here (or the Zustand store) and never touch the
 * raw JSON.
 */

import settingsData from "@/mock/settings.json";
import {
  applySort,
  createCrudService,
  runQuery,
  simulateDelay,
} from "./api-client";
import type {
  CreateSettingInput,
  PaginatedResponse,
  QueryParams,
  Setting,
  SettingCategory,
  UpdateSettingInput,
} from "@/types";

/** Mutable in-memory store seeded from the mock JSON. */
const store: Setting[] = settingsData as unknown as Setting[];

/** Generic CRUD service handling pagination, filtering, sort & mutations. */
const crud = createCrudService<Setting, CreateSettingInput, UpdateSettingInput>(
  store,
  { idPrefix: "st" },
);

/**
 * Fetch a paginated, filterable, sortable list of settings.
 * @param params - query params (page, limit, search, filters, sortBy, sortOrder).
 */
export async function getSettings(
  params?: QueryParams,
): Promise<PaginatedResponse<Setting>> {
  return crud.getAll(params);
}

/**
 * Fetch a single setting by id.
 * @param id - the setting identifier.
 * @returns the setting, or `null` if not found.
 */
export async function getSettingById(id: string): Promise<Setting | null> {
  return crud.getById(id);
}

/**
 * Create a new setting.
 * @param data - setting payload (without id/timestamps).
 */
export async function createSetting(data: CreateSettingInput): Promise<Setting> {
  return crud.create(data);
}

/**
 * Update an existing setting.
 * @param id - the setting identifier.
 * @param data - partial setting payload.
 * @throws if no setting matches `id`.
 */
export async function updateSetting(
  id: string,
  data: UpdateSettingInput,
): Promise<Setting> {
  return crud.update(id, data);
}

/**
 * Delete a setting.
 * @param id - the setting identifier.
 * @returns `true` if removed, `false` if not found.
 */
export async function deleteSetting(id: string): Promise<boolean> {
  return crud.remove(id);
}

/**
 * Return all settings belonging to a given category, newest first.
 * @param category - the category to filter by.
 */
export async function getSettingsByCategory(
  category: SettingCategory,
): Promise<Setting[]> {
  await simulateDelay();
  return applySort(
    store.filter((s) => s.category === category),
    "createdAt",
    "desc",
  );
}

/**
 * Return all settings without pagination (useful for analytics / counts).
 */
export async function getAllSettings(): Promise<Setting[]> {
  await simulateDelay();
  // Ensure `runQuery` is referenced to keep the import meaningful; it is the
  // canonical query pipeline used elsewhere in the app.
  return runQuery(store, { limit: Number.MAX_SAFE_INTEGER }).data;
}
