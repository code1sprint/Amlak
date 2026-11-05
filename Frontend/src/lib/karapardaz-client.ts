/**
 * KaraPardaz Ticket API Client (Server-side Only)
 * -----------------------------------------------
 * Securely communicates with KaraPardaz Multi-Tenant Ticketing Engine
 * using the project's secret API key.
 */

const DEFAULT_BASE_URL = process.env.KARAPARDAZ_API_URL || "http://localhost:3001";
const PROJECT_ID = process.env.KARAPARDAZ_PROJECT_ID || "amlak";
const PROJECT_KEY = process.env.KARAPARDAZ_PROJECT_KEY || "kp_live_amlak_secret123";

export async function forwardToKaraPardaz(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  // Candidate URLs in local dev in case port 3001 or 3000 swapped
  const candidateUrls = [
    DEFAULT_BASE_URL,
    "http://localhost:3001",
    "http://localhost:3000",
    "http://localhost:3005",
  ];
  const uniqueUrls = Array.from(new Set(candidateUrls));

  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  headers.set("x-project-id", PROJECT_ID);
  headers.set("x-project-key", PROJECT_KEY);

  let lastError: unknown;

  for (const baseUrl of uniqueUrls) {
    const url = `${baseUrl.replace(/\/$/, "")}${path}`;
    try {
      const res = await fetch(url, {
        ...options,
        headers,
        cache: "no-store",
      });

      // If we got an actual HTTP response from KaraPardaz endpoint, return it
      if (res.status !== 404 || !baseUrl.includes("3000")) {
        return res;
      }
    } catch (err) {
      lastError = err;
      // Connection refused or network error on this port, try next candidate
    }
  }

  console.error(`[FORWARD_TO_KARAPARDAZ_FAILED] All candidate URLs failed for path: ${path}`, lastError);
  throw lastError;
}
