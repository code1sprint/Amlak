/**
 * AMLAK CRM — Local property-wizard draft
 * ---------------------------------------
 * Persists an in-progress *create* wizard on this browser only:
 *   - form fields + step → localStorage (keyed by userId)
 *   - compressed image Files → IndexedDB
 * Survives refresh, power loss, and session expiry on the same device.
 * Not used for edit, and does not touch server DRAFT status.
 */

import { IMAGE_MAX_COUNT } from "@/lib/image";
import type { PropertyImage } from "@/modules/properties/property-image-upload";
import {
  propertyDefaultValues,
  type PropertyFormValues,
} from "@/modules/properties/property-schema";

export const WIZARD_DRAFT_SCHEMA_VERSION = 1;
export const WIZARD_DRAFT_TTL_MS = 14 * 24 * 60 * 60 * 1000;

const LS_PREFIX = "amlak:property-wizard-draft:";
const IDB_NAME = "amlak-property-wizard";
const IDB_STORE = "images";
const IDB_VERSION = 1;

export type WizardDraftPeek = {
  savedAt: string;
};

export type WizardDraftRestored = {
  savedAt: string;
  step: number;
  values: PropertyFormValues;
  images: PropertyImage[];
};

export type DraftSaveResult =
  | { ok: true; imagesFailed?: boolean }
  | { ok: false; reason: "quota" | "empty" | "error" };

type DraftImageMeta = {
  id: string;
  name: string;
  size: number;
  fileType: string;
  remoteUrl?: string;
};

type DraftRecord = {
  version: number;
  userId: string;
  savedAt: string;
  step: number;
  values: PropertyFormValues;
  images: DraftImageMeta[];
};

type ImageRecord = {
  id: string;
  userId: string;
  name: string;
  type: string;
  blob: Blob;
};

const fileIds = new WeakMap<File, string>();

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function idForFile(file: File): string {
  let id = fileIds.get(file);
  if (!id) {
    id = newId();
    fileIds.set(file, id);
  }
  return id;
}

function storageKey(userId: string): string {
  return `${LS_PREFIX}${userId}`;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const name = "name" in err ? String(err.name) : "";
  const code = "code" in err ? Number(err.code) : 0;
  return (
    name === "QuotaExceededError" ||
    name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    code === 22
  );
}

function persistableValues(
  values: PropertyFormValues,
  images: PropertyImage[],
): PropertyFormValues {
  const remote = images
    .map((img) => img.url)
    .filter((url) => url && !url.startsWith("blob:") && !url.startsWith("data:"));
  return { ...values, images: remote };
}

/** True when the wizard has more than empty defaults (worth persisting). */
export function isMeaningfulDraft(
  values: PropertyFormValues,
  images: PropertyImage[],
  step: number,
): boolean {
  if (images.length > 0) return true;
  if (step > 0) return true;
  if (values.title?.trim()) return true;
  if (values.propertyType) return true;
  if (values.city?.trim()) return true;
  if (values.district?.trim()) return true;
  if (values.ownerName?.trim()) return true;
  if ((values.area ?? 0) > 0) return true;
  if ((values.rooms ?? 0) > 0) return true;
  if (values.fullAddress?.trim()) return true;
  if (values.publicNotes?.trim()) return true;
  if (values.participation?.fileRange?.trim()) return true;
  return false;
}

function mergeDraftValues(raw: unknown): PropertyFormValues | null {
  if (!raw || typeof raw !== "object") return null;
  const partial = raw as Partial<PropertyFormValues>;
  const participation = {
    ...propertyDefaultValues.participation!,
    ...(partial.participation ?? {}),
    owners: partial.participation?.owners ?? [],
    documents: partial.participation?.documents ?? [],
  } as PropertyFormValues["participation"];
  return {
    ...propertyDefaultValues,
    ...partial,
    participation,
    images: Array.isArray(partial.images) ? partial.images : [],
    amenities: Array.isArray(partial.amenities) ? partial.amenities : [],
    deedStatuses: Array.isArray(partial.deedStatuses)
      ? partial.deedStatuses
      : [],
    followerIds: Array.isArray(partial.followerIds) ? partial.followerIds : [],
    additionalUsageTypes: Array.isArray(partial.additionalUsageTypes)
      ? partial.additionalUsageTypes
      : [],
    usageSections: Array.isArray(partial.usageSections)
      ? partial.usageSections.map((section) => ({
          name: typeof section?.name === "string" ? section.name : "",
          usage: typeof section?.usage === "string" ? section.usage : "",
          area:
            typeof section?.area === "number" && Number.isFinite(section.area) && section.area > 0
              ? section.area
              : undefined,
        }))
      : [],
  };
}

function parseRecord(raw: string | null, userId: string): DraftRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as DraftRecord;
    if (parsed?.version !== WIZARD_DRAFT_SCHEMA_VERSION) return null;
    if (parsed.userId !== userId) return null;
    if (!parsed.savedAt || !parsed.values) return null;
    const age = Date.now() - new Date(parsed.savedAt).getTime();
    if (!Number.isFinite(age) || age < 0 || age > WIZARD_DRAFT_TTL_MS) {
      return null;
    }
    const values = mergeDraftValues(parsed.values);
    if (!values) return null;
    return {
      ...parsed,
      values,
      step: Math.max(0, Number(parsed.step) || 0),
      images: Array.isArray(parsed.images) ? parsed.images : [],
    };
  } catch {
    return null;
  }
}

function readRecord(userId: string): DraftRecord | null {
  if (!isBrowser() || !userId) return null;
  try {
    return parseRecord(window.localStorage.getItem(storageKey(userId)), userId);
  } catch {
    return null;
  }
}

function writeRecord(userId: string, record: DraftRecord): DraftSaveResult {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(record));
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: isQuotaError(err) ? "quota" : "error" };
  }
}

function removeRecord(userId: string): void {
  if (!isBrowser() || !userId) return;
  try {
    window.localStorage.removeItem(storageKey(userId));
  } catch {
    /* quota / private mode */
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("indexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        const store = db.createObjectStore(IDB_STORE, { keyPath: "id" });
        store.createIndex("userId", "userId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("indexedDB open failed"));
  });
}

async function replaceUserImages(
  userId: string,
  records: ImageRecord[],
): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      const store = tx.objectStore(IDB_STORE);
      const idx = store.index("userId");
      const keep = new Set(records.map((r) => r.id));

      const keysReq = idx.getAllKeys(userId);
      keysReq.onsuccess = () => {
        for (const key of keysReq.result ?? []) {
          if (!keep.has(String(key))) store.delete(key);
        }
        for (const rec of records) store.put(rec);
      };
      keysReq.onerror = () => reject(keysReq.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function loadUserImages(userId: string): Promise<Map<string, File>> {
  const db = await openDb();
  try {
    const rows = await new Promise<ImageRecord[]>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).index("userId").getAll(userId);
      req.onsuccess = () => resolve((req.result as ImageRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    const map = new Map<string, File>();
    for (const row of rows) {
      const type = row.type || "image/webp";
      map.set(row.id, new File([row.blob], row.name || "image.webp", { type }));
    }
    return map;
  } finally {
    db.close();
  }
}

async function deleteUserImages(userId: string): Promise<void> {
  try {
    await replaceUserImages(userId, []);
  } catch {
    /* private mode / IDB blocked */
  }
}

function toImageMeta(images: PropertyImage[]): {
  meta: DraftImageMeta[];
  records: ImageRecord[];
} {
  const meta: DraftImageMeta[] = [];
  const records: ImageRecord[] = [];
  const slice = images.slice(0, IMAGE_MAX_COUNT);

  for (const img of slice) {
    if (img.file) {
      const id = idForFile(img.file);
      meta.push({
        id,
        name: img.name,
        size: img.size || img.file.size,
        fileType: img.fileType,
      });
      records.push({
        id,
        userId: "",
        name: img.name,
        type: img.file.type || "image/webp",
        blob: img.file,
      });
      continue;
    }
    const url = img.url;
    if (url && !url.startsWith("blob:") && !url.startsWith("data:")) {
      meta.push({
        id: `remote:${url}`,
        name: img.name,
        size: img.size,
        fileType: img.fileType,
        remoteUrl: url,
      });
    }
  }

  return { meta, records };
}

/** Sync peek for the restore banner (no image I/O). */
export function peekWizardDraft(userId: string): WizardDraftPeek | null {
  const record = readRecord(userId);
  if (!record) {
    if (isBrowser() && userId && window.localStorage.getItem(storageKey(userId))) {
      removeRecord(userId);
      void deleteUserImages(userId);
    }
    return null;
  }
  return { savedAt: record.savedAt };
}

export async function loadWizardDraft(
  userId: string,
): Promise<WizardDraftRestored | null> {
  const record = readRecord(userId);
  if (!record) {
    if (isBrowser() && userId) {
      removeRecord(userId);
      await deleteUserImages(userId);
    }
    return null;
  }

  let files = new Map<string, File>();
  try {
    files = await loadUserImages(userId);
  } catch {
    files = new Map();
  }

  const images: PropertyImage[] = [];
  for (const item of record.images.slice(0, IMAGE_MAX_COUNT)) {
    if (item.remoteUrl) {
      images.push({
        url: item.remoteUrl,
        name: item.name,
        size: item.size,
        fileType: item.fileType || "webp",
        isNew: false,
      });
      continue;
    }
    const file = files.get(item.id);
    if (!file) continue;
    fileIds.set(file, item.id);
    images.push({
      url: URL.createObjectURL(file),
      name: item.name || file.name,
      size: item.size || file.size,
      fileType: item.fileType || "webp",
      isNew: true,
      file,
    });
  }

  return {
    savedAt: record.savedAt,
    step: record.step,
    values: {
      ...record.values,
      images: images.map((img) => img.url),
    },
    images,
  };
}

export async function saveWizardDraft(
  userId: string,
  step: number,
  values: PropertyFormValues,
  images: PropertyImage[],
): Promise<DraftSaveResult> {
  if (!isBrowser() || !userId) return { ok: false, reason: "error" };
  if (!isMeaningfulDraft(values, images, step)) {
    return { ok: false, reason: "empty" };
  }

  const { meta, records } = toImageMeta(images);
  const record: DraftRecord = {
    version: WIZARD_DRAFT_SCHEMA_VERSION,
    userId,
    savedAt: new Date().toISOString(),
    step,
    values: persistableValues(values, images),
    images: meta,
  };

  const written = writeRecord(userId, record);
  if (!written.ok) return written;

  try {
    await replaceUserImages(
      userId,
      records.map((r) => ({ ...r, userId })),
    );
    return { ok: true };
  } catch {
    return { ok: true, imagesFailed: true };
  }
}

export async function clearWizardDraft(userId: string): Promise<void> {
  removeRecord(userId);
  await deleteUserImages(userId);
}
