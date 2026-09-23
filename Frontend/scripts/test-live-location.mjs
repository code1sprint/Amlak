/**
 * Minimal Node test for live-location pure helpers.
 * Run: node --test scripts/test-live-location.mjs
 *
 * (No vitest/jest in Frontend package.json.)
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

/** Mirrors src/lib/live-location.ts — keep in sync when changing helpers. */
const LIVE_LOCATION_STATUS_LABELS = {
  LIVE: "زنده",
  ONLINE: "آنلاین",
  STALE: "منقضی‌شده",
  OFFLINE: "آفلاین",
  DISABLED: "غیرفعال",
  PERMISSION_DENIED: "بدون مجوز",
  CONNECTING: "در حال اتصال",
};

function liveLocationStatusLabel(status) {
  if (!status) return "نامشخص";
  return LIVE_LOCATION_STATUS_LABELS[status] ?? status;
}

function isLiveStatus(status) {
  return status === "LIVE" || status === "ONLINE";
}

function buildLiveLocationWsUrl(
  token,
  wsPath = "/api/v1/live-location/ws",
  apiBase = "http://localhost:8080",
) {
  const path = wsPath.trim() || "/api/v1/live-location/ws";
  const absolute =
    path.startsWith("http://") || path.startsWith("https://")
      ? path
      : `${apiBase.replace(/\/$/, "")}${path.startsWith("/") ? "" : "/"}${path}`;
  const url = new URL(absolute);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("token", token);
  return url.toString();
}

describe("liveLocationStatusLabel", () => {
  it("maps known statuses to Persian", () => {
    assert.equal(liveLocationStatusLabel("LIVE"), "زنده");
    assert.equal(liveLocationStatusLabel("STALE"), "منقضی‌شده");
  });

  it("falls back for unknown / empty", () => {
    assert.equal(liveLocationStatusLabel("XYZ"), "XYZ");
    assert.equal(liveLocationStatusLabel(""), "نامشخص");
    assert.equal(liveLocationStatusLabel(null), "نامشخص");
  });
});

describe("isLiveStatus", () => {
  it("treats LIVE and ONLINE as live", () => {
    assert.equal(isLiveStatus("LIVE"), true);
    assert.equal(isLiveStatus("ONLINE"), true);
    assert.equal(isLiveStatus("STALE"), false);
  });
});

describe("buildLiveLocationWsUrl", () => {
  it("switches http → ws and appends token", () => {
    const url = buildLiveLocationWsUrl("tok123", "/api/v1/live-location/ws", "http://api.example:8080");
    assert.equal(
      url,
      "ws://api.example:8080/api/v1/live-location/ws?token=tok123",
    );
  });

  it("switches https → wss", () => {
    const url = buildLiveLocationWsUrl("abc", "/api/v1/live-location/ws", "https://crm.example.com");
    assert.equal(
      url,
      "wss://crm.example.com/api/v1/live-location/ws?token=abc",
    );
  });
});
