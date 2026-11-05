/**
 * KaraPardaz Ticket API Client (Server-side Only)
 * -----------------------------------------------
 * Securely communicates with KaraPardaz Multi-Tenant Ticketing Engine
 * using the project's secret API key.
 */

const BASE_URL = process.env.KARAPARDAZ_API_URL || "http://localhost:3000";
const PROJECT_ID = process.env.KARAPARDAZ_PROJECT_ID || "amlak";
const PROJECT_KEY = process.env.KARAPARDAZ_PROJECT_KEY || "kp_live_amlak_secret123";

export async function forwardToKaraPardaz(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const url = `${BASE_URL.replace(/\/$/, "")}${path}`;

  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  headers.set("x-project-id", PROJECT_ID);
  headers.set("x-project-key", PROJECT_KEY);

  return fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });
}
