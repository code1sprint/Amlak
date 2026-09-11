/**
 * AMLAK CRM — Auth token persistence
 */

const TOKEN_KEY = "amlak-auth-tokens";
const USER_KEY = "amlak-auth-user";

export type StoredTokens = {
  accessToken: string;
  refreshToken: string;
};

function canUseStorage(): boolean {
  return typeof window !== "undefined";
}

export function saveTokens(accessToken: string, refreshToken: string): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(
    TOKEN_KEY,
    JSON.stringify({ accessToken, refreshToken } satisfies StoredTokens),
  );
}

export function getAccessToken(): string | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTokens;
    return parsed.accessToken ?? null;
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTokens;
    return parsed.refreshToken ?? null;
  } catch {
    return null;
  }
}

export function clearTokens(): void {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(TOKEN_KEY);
}

export function saveStoredUser(userJson: string): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(USER_KEY, userJson);
}

export function readStoredUserJson(): string | null {
  if (!canUseStorage()) return null;
  return window.localStorage.getItem(USER_KEY);
}

export function clearStoredUser(): void {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(USER_KEY);
}

/** Clear tokens + cached user. */
export function clearAuthStorage(): void {
  clearTokens();
  clearStoredUser();
}
