/**
 * Helper to construct WebSocket URL for the Chat Hub
 */

import { getAccessToken } from "@/services/auth-token";
import { getApiBase } from "@/services/http-client";

export function getChatWsUrl(): string | null {
  const token = getAccessToken();
  if (!token) return null;

  const base =
    (getApiBase() && getApiBase().replace(/\/$/, "")) ||
    (typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "")
      : undefined) ||
    (typeof window !== "undefined" ? window.location.origin : undefined) ||
    "http://localhost:8080";

  const path = "/api/v1/chat/ws";
  const absolute = `${base}${path}`;
  const url = new URL(absolute);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("token", token);
  return url.toString();
}
