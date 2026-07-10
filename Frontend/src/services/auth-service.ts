/**
 * AMLAK CRM — Auth Service (Simulated)
 * ------------------------------------
 * Mock authentication layer. Credentials are validated against the in-memory
 * user store seeded from `mock/users.json`. Since this is a demo, a single
 * universal demo password (`DEMO_PASSWORD`) is accepted for every user.
 *
 * In a production build, this module would call a real authentication API
 * (e.g. JWT/OAuth) without changing the consuming store/UI signatures.
 */

import { getAllUsers } from "@/services/user-service";
import type { User, UserRole } from "@/types";
import { simulateDelay } from "@/services/api-client";

/** Universal demo password accepted for all seeded accounts. */
export const DEMO_PASSWORD = "123456";

/** localStorage key persisting the authenticated session (user id). */
export const SESSION_KEY = "amlak-auth-session";

/**
 * Validate an email/password pair against the seeded users.
 *
 * @returns the matched `User` on success, or `null` if credentials are wrong
 *          or the account is disabled (`isActive === false`).
 */
export async function authenticate(
  email: string,
  password: string,
): Promise<User | null> {
  await simulateDelay();
  const users = await getAllUsers();
  const match = users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
  );
  if (!match) return null;
  if (!match.isActive) return null;
  if (password !== DEMO_PASSWORD) return null;
  return match;
}

/**
 * Resolve a user by id (used to restore a persisted session on reload).
 * @returns the user, or `null` if not found / disabled.
 */
export async function resolveSession(userId: string): Promise<User | null> {
  await simulateDelay();
  const users = await getAllUsers();
  const match = users.find((u) => u.id === userId);
  if (!match || !match.isActive) return null;
  return match;
}

/**
 * Find a representative demo account for a given role. Used by the
 * "quick login" cards on the login page.
 */
export async function getDemoUserForRole(role: UserRole): Promise<User | null> {
  const users = await getAllUsers();
  return users.find((u) => u.role === role && u.isActive) ?? null;
}

/* ------------------------------------------------------------------ */
/* localStorage session persistence helpers (browser-only)            */
/* ------------------------------------------------------------------ */

/** Persist the authenticated user id to localStorage. */
export function saveSession(userId: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }));
}

/** Clear any persisted session. */
export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_KEY);
}

/** Read a persisted session user id, or `null` if none. */
export function readSession(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { userId?: string };
    return parsed.userId ?? null;
  } catch {
    return null;
  }
}
