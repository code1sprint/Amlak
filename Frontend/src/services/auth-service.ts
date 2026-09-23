/**
 * AMLAK CRM — Auth Service (real API)
 */

import type { User, UserRole } from "@/types";
import { apiRequest, ApiError, csrfHeaders } from "@/services/http-client";
import {
  clearAuthStorage,
  getAccessToken,
  getRefreshToken,
  readStoredUserJson,
  saveStoredUser,
  saveTokens,
  stripStoredRefreshToken,
} from "@/services/auth-token";

/** Demo password for seeded accounts (development only; stripped from production builds). */
export const DEMO_PASSWORD =
  process.env.NODE_ENV === "production" ? "" : "123456";

/** @deprecated kept for compatibility — session is token-based now. */
export const SESSION_KEY = "amlak.session.legacy";

export type AuthTokenResponse = {
  accessToken: string;
  /** Present in JSON for API clients; browser session uses HttpOnly cookie. */
  refreshToken?: string;
  expiresAt: string;
  user: User;
};

/** Seeded demo emails per role (development). */
const DEMO_EMAILS: Record<UserRole, string> = {
  SUPER_ADMIN: "farshad.mokamel@paliz.ir",
  MANAGER: "habib.nouri@paliz.ir",
  CONSULTANT: "araz.gholivand@paliz.ir",
  ASSISTANT: "assistant@paliz.ir",
};

function persistSession(res: AuthTokenResponse): User {
  // Access only in localStorage; refresh is Set-Cookie HttpOnly from the API.
  saveTokens(res.accessToken);
  stripStoredRefreshToken();
  saveStoredUser(JSON.stringify(res.user));
  return res.user;
}

/**
 * Authenticate against the backend. Throws on failure.
 */
export async function authenticate(
  email: string,
  password: string,
): Promise<User> {
  try {
    const res = await apiRequest<AuthTokenResponse>("/api/v1/auth/login", {
      method: "POST",
      body: { email: email.trim(), password },
      auth: false,
    });
    return persistSession(res);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 400)) {
      throw new Error("Invalid credentials");
    }
    throw err;
  }
}

/**
 * Restore session from persisted tokens + cached user.
 * Validates the access token via `/permissions/me` (or refresh).
 */
export async function resolveSession(): Promise<User | null> {
  const access = getAccessToken();
  const cached = readStoredUserJson();
  if (!access || !cached) {
    clearAuthStorage();
    return null;
  }

  let user: User;
  try {
    user = JSON.parse(cached) as User;
  } catch {
    clearAuthStorage();
    return null;
  }

  try {
    await apiRequest("/api/v1/permissions/me", { method: "GET" });
    if (!user.isActive) {
      clearAuthStorage();
      return null;
    }
    // Always prefer server identity; never keep a stale role from localStorage alone.
    const fresh = await apiRequest<User>("/api/v1/users/me", { method: "GET" });
    saveStoredUser(JSON.stringify(fresh));
    return fresh;
  } catch (err) {
    // Network blips must not wipe a valid local session (login bounce).
    if (err instanceof ApiError && err.status === 0) {
      return user.isActive ? user : null;
    }
    clearAuthStorage();
    return null;
  }
}

/** Quick-login helper: returns a stub user shape for the demo email. */
export async function getDemoUserForRole(role: UserRole): Promise<User | null> {
  const email = DEMO_EMAILS[role];
  if (!email) return null;
  return {
    id: "",
    name: "",
    email,
    phone: "",
    role,
    avatar: "",
    department: "",
    isActive: true,
    createdAt: new Date().toISOString(),
  };
}

export async function logoutRemote(): Promise<void> {
  const legacyRefresh = getRefreshToken();
  try {
    await apiRequest<{ ok: boolean }>("/api/v1/auth/logout", {
      method: "POST",
      body: legacyRefresh ? { refreshToken: legacyRefresh } : {},
      auth: false,
      skipRefresh: true,
      headers: csrfHeaders(),
    });
  } catch {
    /* always clear local session even if API fails */
  } finally {
    clearAuthStorage();
  }
}

/** Invalidate every session for the current user (requires access token). */
export async function logoutAllRemote(): Promise<void> {
  try {
    await apiRequest<{ ok: boolean }>("/api/v1/auth/logout-all", {
      method: "POST",
      body: {},
      skipRefresh: true,
    });
  } catch {
    /* fall through to local clear */
  } finally {
    clearAuthStorage();
  }
}

/**
 * Change own password. Requires current password.
 * Server revokes other sessions and returns a fresh token pair for this device.
 */
export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<User> {
  const res = await apiRequest<AuthTokenResponse>(
    "/api/v1/auth/change-password",
    {
      method: "POST",
      body: { currentPassword, newPassword },
    },
  );
  return persistSession(res);
}

export type AuthSession = {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

/** List active refresh sessions for the current user. */
export async function listSessions(): Promise<AuthSession[]> {
  // Current session is detected server-side via the HttpOnly refresh cookie.
  const res = await apiRequest<{ sessions: AuthSession[] }>(
    "/api/v1/auth/sessions",
    {
      method: "GET",
    },
  );
  return res.sessions ?? [];
}

/** Revoke a single session by id. If it is the current device, clear local auth + cookie. */
export async function revokeSession(
  sessionId: string,
  isCurrent: boolean,
): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/v1/auth/sessions/${sessionId}`, {
    method: "DELETE",
  });
  if (isCurrent) {
    // Session row is already gone; still hit logout to clear the HttpOnly refresh cookie.
    try {
      await apiRequest<{ ok: boolean }>("/api/v1/auth/logout", {
        method: "POST",
        body: {},
        auth: false,
        skipRefresh: true,
        headers: csrfHeaders(),
      });
    } catch {
      /* ignore */
    }
    clearAuthStorage();
  }
}

export function saveSession(_userId: string): void {
  /* no-op: tokens are saved in authenticate/persistSession */
}

export function clearSession(): void {
  clearAuthStorage();
}

/** Persist the current user cache (profile / avatar updates). */
export function saveStoredUserJson(user: User): void {
  saveStoredUser(JSON.stringify(user));
}

export function readSession(): string | null {
  const raw = readStoredUserJson();
  if (!raw) return null;
  try {
    return (JSON.parse(raw) as User).id ?? null;
  } catch {
    return null;
  }
}
