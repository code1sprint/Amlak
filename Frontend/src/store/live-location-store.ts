/**
 * AMLAK CRM — Live Location Store
 * Shared source of truth for Navbar toggle + Settings + tracker.
 */

import { create } from "zustand";

import type {
  MyStatusResponse,
  PresenceBroadcast,
} from "@/services/live-location-service";
import * as liveLocationService from "@/services/live-location-service";
import { ApiError } from "@/services/http-client";

export type GeoPermissionState =
  | "unknown"
  | "prompt"
  | "granted"
  | "denied"
  | "unsupported"
  | "insecure";

type PresenceHandler = (presence: PresenceBroadcast) => void;

interface LiveLocationState {
  enabled: boolean;
  status: string;
  lastSeen: string | null;
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  updateIntervalSec: number;
  staleAfterSec: number;
  offlineAfterSec: number;
  retentionMonths: number;
  wsPath: string;

  permission: GeoPermissionState;
  isOnline: boolean;
  wsConnected: boolean;
  /** Client clock ms of last successful location push. */
  lastUpdate: number | null;
  synced: boolean;
  loading: boolean;
  mutating: boolean;
  error: string | null;

  applyMyStatus: (res: MyStatusResponse) => void;
  syncFromServer: () => Promise<void>;
  setEnabled: (enabled: boolean) => Promise<MyStatusResponse>;
  setPermission: (permission: GeoPermissionState) => void;
  setIsOnline: (online: boolean) => void;
  setWsConnected: (connected: boolean) => void;
  setLastUpdate: (ms: number | null) => void;
  setLocalStatus: (status: string) => void;
  /** Optimistic update after a successful GPS push (WS or REST). */
  applyLocalFix: (fix: {
    lat: number;
    lng: number;
    accuracy: number;
    timestamp: number;
  }) => void;
  subscribePresence: (handler: PresenceHandler) => () => void;
  emitPresence: (presence: PresenceBroadcast) => void;
  reset: () => void;
}

const presenceHandlers = new Set<PresenceHandler>();

const DEFAULTS = {
  enabled: false,
  status: "DISABLED",
  lastSeen: null as string | null,
  lat: null as number | null,
  lng: null as number | null,
  accuracy: null as number | null,
  updateIntervalSec: 30,
  staleAfterSec: 90,
  offlineAfterSec: 180,
  retentionMonths: 3,
  wsPath: "/api/v1/live-location/ws",
  permission: "unknown" as GeoPermissionState,
  isOnline: true,
  wsConnected: false,
  lastUpdate: null as number | null,
  synced: false,
  loading: false,
  mutating: false,
  error: null as string | null,
};

export const useLiveLocationStore = create<LiveLocationState>((set, get) => ({
  ...DEFAULTS,

  applyMyStatus: (res) => {
    const current = get();
    const enabled = Boolean(res.enabled);
    let status = res.status || (enabled ? "OFFLINE" : "DISABLED");
    // Don't let a slow /me poll wipe a fresh local fix to OFFLINE.
    if (
      enabled &&
      current.lastUpdate &&
      Date.now() - current.lastUpdate < 90_000 &&
      (status === "OFFLINE" || status === "CONNECTING")
    ) {
      status = "LIVE";
    }
    set({
      enabled,
      status,
      lastSeen: res.lastSeen ?? current.lastSeen ?? null,
      lat: res.lat ?? current.lat ?? null,
      lng: res.lng ?? current.lng ?? null,
      accuracy: res.accuracy ?? current.accuracy ?? null,
      updateIntervalSec: res.updateIntervalSec || 30,
      staleAfterSec: res.staleAfterSec || 90,
      offlineAfterSec: res.offlineAfterSec || 180,
      retentionMonths: res.retentionMonths || 3,
      wsPath: res.wsPath || "/api/v1/live-location/ws",
      synced: true,
      error: null,
    });
  },

  syncFromServer: async () => {
    set({ loading: true, error: null });
    try {
      const res = await liveLocationService.getMyStatus();
      get().applyMyStatus(res);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "بارگذاری وضعیت موقعیت ناموفق بود";
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  setEnabled: async (enabled) => {
    set({ mutating: true, error: null });
    try {
      const res = await liveLocationService.setMyEnabled(enabled);
      get().applyMyStatus(res);
      return res;
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : enabled
            ? "فعال‌سازی موقعیت ناموفق بود"
            : "غیرفعال‌سازی موقعیت ناموفق بود";
      set({ error: message });
      throw err instanceof Error ? err : new Error(message);
    } finally {
      set({ mutating: false });
    }
  },

  setPermission: (permission) => set({ permission }),
  setIsOnline: (isOnline) => set({ isOnline }),
  setWsConnected: (wsConnected) => set({ wsConnected }),
  setLastUpdate: (lastUpdate) => set({ lastUpdate }),
  setLocalStatus: (status) => set({ status }),

  applyLocalFix: (fix) => {
    set({
      lat: fix.lat,
      lng: fix.lng,
      accuracy: fix.accuracy,
      lastUpdate: fix.timestamp,
      lastSeen: new Date(fix.timestamp).toISOString(),
      status: "LIVE",
      permission: "granted",
      error: null,
    });
  },

  subscribePresence: (handler) => {
    presenceHandlers.add(handler);
    return () => {
      presenceHandlers.delete(handler);
    };
  },

  emitPresence: (presence) => {
    for (const handler of presenceHandlers) {
      try {
        handler(presence);
      } catch {
        /* ignore listener errors */
      }
    }
  },

  reset: () => set({ ...DEFAULTS, isOnline: typeof navigator !== "undefined" ? navigator.onLine : true }),
}));
