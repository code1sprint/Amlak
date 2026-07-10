/**
 * AMLAK CRM — Simulated API Client
 * --------------------------------
 * Provides a network-free stand-in for a real REST backend. It simulates
 * latency, exposes a generic CRUD factory, and performs pagination,
 * filtering and sorting at the "API" level so the UI layer never touches
 * raw JSON directly.
 *
 * Swapping to a real backend later means rewriting ONLY this module
 * (and the per-entity services); stores and components are unaffected
 * as long as the function signatures stay the same.
 */

import type {
  ISODateString,
  PaginatedResponse,
  QueryParams,
  SortOrder,
} from "@/types";

/* ============================================================================
 * Latency simulation
 * ========================================================================== */

/** Minimum simulated network latency in milliseconds. */
const MIN_DELAY = 200;
/** Maximum simulated network latency in milliseconds. */
const MAX_DELAY = 500;

/**
 * Resolve after a random delay to mimic network round-trip time.
 * @returns a promise that resolves once the delay elapses.
 */
export function simulateDelay(): Promise<void> {
  const delay =
    Math.floor(Math.random() * (MAX_DELAY - MIN_DELAY + 1)) + MIN_DELAY;
  return new Promise((resolve) => setTimeout(resolve, delay));
}

/* ============================================================================
 * Identifier & timestamp helpers
 * ========================================================================== */

/**
 * Generate a reasonably-unique identifier for new records.
 * @param prefix - entity prefix, e.g. "c" for customer.
 */
export function generateId(prefix: string): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${stamp}${rand}`;
}

/** Current time as an ISO-8601 timestamp string. */
export function now(): ISODateString {
  return new Date().toISOString();
}

/* ============================================================================
 * Querying primitives
 * ========================================================================== */

/**
 * Apply server-side-style filtering using the `filters` map of `QueryParams`.
 * Each entry is compared against the corresponding record field; array fields
 * are treated as "contains" checks, everything else uses strict equality.
 */
export function applyFilters<T extends object>(
  records: T[],
  filters?: Record<string, unknown>,
): T[] {
  if (!filters) return records;

  return records.filter((record) => {
    const rec = record as Record<string, unknown>;
    return Object.entries(filters).every(([key, value]) => {
      if (value === undefined || value === null || value === "") return true;

      const fieldValue = rec[key];

      // Array "contains" semantics (e.g. tags).
      if (Array.isArray(fieldValue)) {
        return fieldValue.includes(value);
      }

      // Fuzzy string match for text fields.
      if (typeof fieldValue === "string" && typeof value === "string") {
        return fieldValue.toLowerCase().includes(value.toLowerCase());
      }

      return fieldValue === value;
    });
  });
}

/**
 * Apply a free-text `search` term across all string-like fields of a record.
 */
export function applySearch<T extends object>(
  records: T[],
  search?: string,
): T[] {
  if (!search) return records;
  const term = search.toLowerCase().trim();
  return records.filter((record) =>
    Object.values(record as Record<string, unknown>).some((value) => {
      if (typeof value === "string") return value.toLowerCase().includes(term);
      if (typeof value === "number") return String(value).includes(term);
      if (Array.isArray(value))
        return value.some((v) =>
          typeof v === "string" ? v.toLowerCase().includes(term) : false,
        );
      return false;
    }),
  );
}

/**
 * Sort records by a given field and direction.
 */
export function applySort<T extends object>(
  records: T[],
  sortBy?: string,
  sortOrder: SortOrder = "asc",
): T[] {
  if (!sortBy) return records;
  const dir = sortOrder === "asc" ? 1 : -1;

  return [...records].sort((a, b) => {
    const ra = a as Record<string, unknown>;
    const rb = b as Record<string, unknown>;
    const av = ra[sortBy];
    const bv = rb[sortBy];

    if (av === bv) return 0;
    if (av === undefined || av === null) return 1;
    if (bv === undefined || bv === null) return -1;
    if (typeof av === "number" && typeof bv === "number") {
      return (av - bv) * dir;
    }
    return String(av).localeCompare(String(bv)) * dir;
  });
}

/**
 * Run the full query pipeline (search → filters → sort → paginate) and return
 * a `PaginatedResponse`.
 */
export function runQuery<T extends object>(
  records: T[],
  params: QueryParams = {},
): PaginatedResponse<T> {
  const {
    page = 1,
    limit = 10,
    search,
    sortBy,
    sortOrder,
    filters,
  } = params;

  const processed = applySort(
    applyFilters(applySearch(records, search), filters),
    sortBy,
    sortOrder,
  );

  const total = processed.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * limit;
  const data = processed.slice(startIndex, startIndex + limit);

  return {
    data,
    pagination: {
      page: currentPage,
      limit,
      total,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1,
    },
  };
}

/* ============================================================================
 * Generic CRUD factory
 * ========================================================================== */

/** Any record that carries an `id`. */
export interface Identifiable {
  id: string;
}

/** Options for the CRUD factory. */
export interface CrudFactoryOptions<T extends Identifiable> {
  /** Entity id prefix used when generating new ids. */
  idPrefix: string;
  /**
   * Determines whether the entity is timestamped (createdAt/updatedAt).
   * When true, timestamps are auto-managed by the factory.
   */
  timestamped?: boolean;
}

/** The standard CRUD contract returned by the factory. */
export interface CrudService<T extends Identifiable, CreateInput, UpdateInput> {
  getAll(params?: QueryParams): Promise<PaginatedResponse<T>>;
  getById(id: string): Promise<T | null>;
  create(input: CreateInput): Promise<T>;
  update(id: string, input: UpdateInput): Promise<T>;
  remove(id: string): Promise<boolean>;
  /** Return ALL records (no pagination) — useful for analytics / counts. */
  raw(): T[];
}

/**
 * Build a complete CRUD service around an in-memory mutable collection.
 *
 * The returned service keeps a private mutable copy of the seed data so that
 * create/update/delete operations persist for the lifetime of the JS module
 * (i.e. the browser session).
 *
 * @typeParam T - the full entity type.
 * @typeParam CreateInput - payload accepted by `create`.
 * @typeParam UpdateInput - partial payload accepted by `update`.
 */
export function createCrudService<
  T extends Identifiable & object,
  CreateInput,
  UpdateInput,
>(
  seed: readonly T[],
  options: CrudFactoryOptions<T>,
): CrudService<T, CreateInput, UpdateInput> & {
  /** Direct accessor for custom query methods (e.g. byCustomerId). */
  store: T[];
} {
  const { idPrefix, timestamped = true } = options;
  // Mutable in-memory store seeded from JSON. Sliced to detach reference.
  const store: T[] = [...seed];

  const getAll = async (params?: QueryParams): Promise<PaginatedResponse<T>> => {
    await simulateDelay();
    return runQuery(store, params);
  };

  const getById = async (id: string): Promise<T | null> => {
    await simulateDelay();
    return store.find((item) => item.id === id) ?? null;
  };

  const create = async (input: CreateInput): Promise<T> => {
    await simulateDelay();
    const ts = now();
    const record = {
      ...(input as Record<string, unknown>),
      id: generateId(idPrefix),
      ...(timestamped ? { createdAt: ts, updatedAt: ts } : {}),
    } as unknown as T;
    store.push(record);
    return record;
  };

  const update = async (id: string, input: UpdateInput): Promise<T> => {
    await simulateDelay();
    const index = store.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new Error(`Record with id "${id}" not found.`);
    }
    const updated = {
      ...store[index],
      ...(input as Record<string, unknown>),
      ...(timestamped ? { updatedAt: now() } : {}),
    } as T;
    store[index] = updated;
    return updated;
  };

  const remove = async (id: string): Promise<boolean> => {
    await simulateDelay();
    const index = store.findIndex((item) => item.id === id);
    if (index === -1) return false;
    store.splice(index, 1);
    return true;
  };

  return {
    getAll,
    getById,
    create,
    update,
    remove,
    raw: () => store,
    store,
  };
}
