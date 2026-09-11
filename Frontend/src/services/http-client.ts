/**
 * AMLAK CRM — HTTP Client
 * -----------------------
 * Thin fetch wrapper for the Go API. Handles base URL, JSON, bearer tokens,
 * and a single refresh retry on 401.
 */

import {
  clearAuthStorage,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from "@/services/auth-token";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8080";

/** Browser event fired when the server rejects the session (revoked / expired). */
export const SESSION_EXPIRED_EVENT = "amlak:session-expired";

function notifySessionExpired(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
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
  /** Extra request headers (e.g. X-Refresh-Token). */
  headers?: Record<string, string>;
};

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(
    path.startsWith("http") ? path : `${API_BASE}${path.startsWith("/") ? "" : "/"}${path}`,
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

async function tryRefresh(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;
    try {
      const res = await fetch(buildUrl("/api/v1/auth/refresh"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      const body = await parseBody(res);
      if (!res.ok) {
        clearAuthStorage();
        notifySessionExpired();
        return false;
      }
      const data = body as {
        accessToken: string;
        refreshToken: string;
      };
      saveTokens(data.accessToken, data.refreshToken);
      return true;
    } catch {
      clearAuthStorage();
      notifySessionExpired();
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, auth = true, skipRefresh = false, query, headers: extraHeaders } =
    options;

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

export function getApiBase(): string {
  return API_BASE;
}
