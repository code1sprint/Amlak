/**
 * AMLAK CRM — Auth token persistence
 *
 * Access token stays in localStorage (short-lived; XSS window is limited).
 * Refresh token is HttpOnly Secure SameSite cookie set by the API — never stored here.
 * Storage key is intentionally opaque (does not advertise "token"/"refresh").
 */

const TOKEN_KEY = "amlak.sid.v1";
const LEGACY_TOKEN_KEY = "amlak-auth-tokens";
const USER_KEY = "amlak.profile.v1";
const LEGACY_USER_KEY = "amlak-auth-user";

export type StoredTokens = {
  accessToken: string;
  /** @deprecated refresh lives in HttpOnly cookie; ignored if present from older clients */
  refreshToken?: string;
};

function canUseStorage(): boolean {
  return typeof window !== "undefined";
}

function readRawTokens(): string | null {
  if (!canUseStorage()) return null;
  const current = window.localStorage.getItem(TOKEN_KEY);
  if (current) return current;
  const legacy = window.localStorage.getItem(LEGACY_TOKEN_KEY);
  if (legacy) {
    window.localStorage.setItem(TOKEN_KEY, legacy);
    window.localStorage.removeItem(LEGACY_TOKEN_KEY);
    return legacy;
  }
  return null;
}

/** Persist access token only. Refresh is delivered via Set-Cookie from the API. */
export function saveTokens(accessToken: string, _refreshToken?: string): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(
    TOKEN_KEY,
    JSON.stringify({ accessToken } satisfies StoredTokens),
  );
  window.localStorage.removeItem(LEGACY_TOKEN_KEY);
}

export function getAccessToken(): string | null {
  try {
    const raw = readRawTokens();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTokens;
    return parsed.accessToken ?? null;
  } catch {
    return null;
  }
}

/**
 * Legacy localStorage refresh (pre-cookie migration). Used once to rotate into a cookie session.
 * Returns null for new sessions — refresh uses credentials: "include".
 */
export function getRefreshToken(): string | null {
  try {
    const raw = readRawTokens();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTokens;
    const refresh = parsed.refreshToken?.trim();
    return refresh || null;
  } catch {
    return null;
  }
}

/** Drop any leftover refresh field from localStorage after a successful cookie refresh. */
export function stripStoredRefreshToken(): void {
  if (!canUseStorage()) return;
  try {
    const raw = readRawTokens();
    if (!raw) return;
    const parsed = JSON.parse(raw) as StoredTokens;
    if (!parsed.refreshToken) return;
    window.localStorage.setItem(
      TOKEN_KEY,
      JSON.stringify({
        accessToken: parsed.accessToken,
      } satisfies StoredTokens),
    );
  } catch {
    /* ignore */
  }
}

export function clearTokens(): void {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(LEGACY_TOKEN_KEY);
}

export function saveStoredUser(userJson: string): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(USER_KEY, userJson);
  window.localStorage.removeItem(LEGACY_USER_KEY);
}

export function readStoredUserJson(): string | null {
  if (!canUseStorage()) return null;
  const current = window.localStorage.getItem(USER_KEY);
  if (current) return current;
  const legacy = window.localStorage.getItem(LEGACY_USER_KEY);
  if (legacy) {
    window.localStorage.setItem(USER_KEY, legacy);
    window.localStorage.removeItem(LEGACY_USER_KEY);
    return legacy;
  }
  return null;
}

export function clearStoredUser(): void {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(USER_KEY);
  window.localStorage.removeItem(LEGACY_USER_KEY);
}

/** Clear tokens + cached user. */
export function clearAuthStorage(): void {
  clearTokens();
  clearStoredUser();
}
