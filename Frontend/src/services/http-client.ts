/**
 * AMLAK CRM — HTTP Client
 * -----------------------
 * Thin fetch wrapper for the Go API. Handles base URL, JSON, bearer tokens,
 * and a single refresh retry on 401 (with cross-tab coordination).
 *
 * Refresh uses HttpOnly cookie (credentials: "include") + CSRF header.
 * Access token remains in localStorage / Authorization Bearer.
 */

import {
  clearAuthStorage,
  getAccessToken,
  getRefreshToken,
  saveTokens,
  stripStoredRefreshToken,
} from "@/services/auth-token";

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL;
const API_BASE_ENV =
  typeof rawApiUrl === "string" ? rawApiUrl.replace(/\/$/, "").trim() : "";

/**
 * Resolve API origin for the current browser.
 * Explicit NEXT_PUBLIC_API_URL wins (VPS: https://api.…).
 * On localhost → local API. Otherwise same-origin (Next rewrites / reverse proxy).
 */
export function resolveApiBase(): string {
  if (API_BASE_ENV) return API_BASE_ENV;
  if (typeof window === "undefined") return "http://127.0.0.1:8080";
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") {
    return "http://127.0.0.1:8080";
  }
  return window.location.origin;
}

const API_BASE = API_BASE_ENV || "http://127.0.0.1:8080";

/** Browser event fired when the server rejects the session (revoked / expired). */
export const SESSION_EXPIRED_EVENT = "amlak:auth-expired";
/** @deprecated legacy event name kept for one release during transition */
const LEGACY_SESSION_EXPIRED_EVENT = "amlak:session-expired";

const REFRESH_LOCK = "amlak-auth-refresh";
const REFRESH_CHANNEL = "amlak-auth-refresh";

/** Custom header required by the API for cookie-auth mutating endpoints (CSRF). */
const CSRF_HEADER = "X-Requested-With";
const CSRF_VALUE = "XMLHttpRequest";

function notifySessionExpired(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
  window.dispatchEvent(new CustomEvent(LEGACY_SESSION_EXPIRED_EVENT));
}

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  /** Skip refresh retry (used by refresh itself). */
  skipRefresh?: boolean;
  query?: Record<string, string | number | boolean | undefined | null>;
  /** Extra request headers (e.g. X-Session-Key). */
  headers?: Record<string, string>;
  /** Send cookies (refresh HttpOnly). Default true. */
  credentials?: RequestCredentials;
  /** Optional AbortSignal for cancellable requests (e.g. search). */
  signal?: AbortSignal;
};

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const base = typeof window !== "undefined" ? resolveApiBase() : API_BASE;
  const url = new URL(
    path.startsWith("http")
      ? path
      : `${base}${path.startsWith("/") ? "" : "/"}${path}`,
  );
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function parseBody(res: Response): Promise<unknown> {
  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function errorMessage(status: number, body: unknown): string {
  if (typeof body === "string" && body.trim()) return body;
  if (body && typeof body === "object") {
    const o = body as Record<string, unknown>;
    if (typeof o.message === "string") return o.message;
    if (typeof o.error === "string") return o.error;
  }
  return `Request failed (${status})`;
}

let refreshPromise: Promise<boolean> | null = null;

async function performRefresh(): Promise<boolean> {
  // Prefer legacy localStorage refresh once (migration), else rely on HttpOnly cookie.
  const legacyRefresh = getRefreshToken();
  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
      [CSRF_HEADER]: CSRF_VALUE,
    };
    const res = await fetch(buildUrl("/api/v1/auth/refresh"), {
      method: "POST",
      headers,
      credentials: "include",
      body: JSON.stringify(
        legacyRefresh ? { refreshToken: legacyRefresh } : {},
      ),
    });
    const body = await parseBody(res);
    if (!res.ok) {
      clearAuthStorage();
      notifySessionExpired();
      return false;
    }
    const data = body as {
      accessToken: string;
      refreshToken?: string;
    };
    if (!data.accessToken) {
      clearAuthStorage();
      notifySessionExpired();
      return false;
    }
    saveTokens(data.accessToken);
    stripStoredRefreshToken();
    try {
      const bc = new BroadcastChannel(REFRESH_CHANNEL);
      bc.postMessage({ type: "refreshed" });
      bc.close();
    } catch {
      /* BroadcastChannel unavailable */
    }
    return true;
  } catch {
    // Transient network failure — keep local tokens; do not force logout.
    return false;
  }
}

async function tryRefresh(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  const run = async (): Promise<boolean> => {
    if (typeof navigator !== "undefined" && "locks" in navigator) {
      return navigator.locks.request(REFRESH_LOCK, performRefresh);
    }
    return performRefresh();
  };

  refreshPromise = run().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    auth = true,
    skipRefresh = false,
    query,
    headers: extraHeaders,
    credentials = "include",
    signal,
  } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...extraHeaders,
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (auth) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(buildUrl(path, query), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials,
    signal,
  }).catch(() => {
    throw new ApiError(0, "اتصال به سرور برقرار نشد. اتصال اینترنت را بررسی کنید.");
  });

  if (res.status === 401 && auth && !skipRefresh) {
    const ok = await tryRefresh();
    if (ok) {
      return apiRequest<T>(path, { ...options, skipRefresh: true });
    }
    notifySessionExpired();
  }

  const parsed = await parseBody(res);
  if (!res.ok) {
    throw new ApiError(res.status, errorMessage(res.status, parsed), parsed);
  }
  return parsed as T;
}

/** Multipart upload (FormData). Does not set Content-Type so the browser sets the boundary. */
export async function apiUpload<T>(
  path: string,
  formData: FormData,
  options: { method?: string; auth?: boolean; skipRefresh?: boolean } = {},
): Promise<T> {
  const { method = "POST", auth = true, skipRefresh = false } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (auth) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(buildUrl(path), {
    method,
    headers,
    body: formData,
    credentials: "include",
  });

  if (res.status === 401 && auth && !skipRefresh) {
    const ok = await tryRefresh();
    if (ok) {
      return apiUpload<T>(path, formData, { ...options, skipRefresh: true });
    }
    notifySessionExpired();
  }

  const parsed = await parseBody(res);
  if (!res.ok) {
    throw new ApiError(res.status, errorMessage(res.status, parsed), parsed);
  }
  return parsed as T;
}

/** Authenticated GET of a binary/media URL (e.g. private deal documents). */
export async function fetchAuthenticatedBlob(
  pathOrUrl: string,
  query?: RequestOptions["query"],
): Promise<Blob> {
  const url = pathOrUrl.startsWith("http")
    ? pathOrUrl
    : buildUrl(pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`, query);

  const headers: Record<string, string> = {};
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res = await fetch(url, {
    method: "GET",
    headers,
    credentials: "include",
  });
  if (res.status === 401) {
    const ok = await tryRefresh();
    if (!ok) {
      notifySessionExpired();
      throw new ApiError(401, "unauthorized");
    }
    const retryHeaders: Record<string, string> = {};
    const next = getAccessToken();
    if (next) retryHeaders.Authorization = `Bearer ${next}`;
    res = await fetch(url, {
      method: "GET",
      headers: retryHeaders,
      credentials: "include",
    });
  }
  if (!res.ok) {
    throw new ApiError(res.status, `download failed (${res.status})`);
  }
  return res.blob();
}

/** Open a private media URL in a new tab using the current access token. */
export async function openAuthenticatedMedia(pathOrUrl: string): Promise<void> {
  const blob = await fetchAuthenticatedBlob(pathOrUrl);
  const objectUrl = URL.createObjectURL(blob);
  const opened = window.open(objectUrl, "_blank", "noopener,noreferrer");
  if (!opened) {
    // Popup blocked — fall back to same-tab navigation.
    window.location.assign(objectUrl);
    return;
  }
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

export function getApiBase(): string {
  return typeof window !== "undefined" ? resolveApiBase() : API_BASE;
}

/** CSRF header pair for cookie-authenticated auth mutations (logout / refresh). */
export function csrfHeaders(): Record<string, string> {
  return { [CSRF_HEADER]: CSRF_VALUE };
}
