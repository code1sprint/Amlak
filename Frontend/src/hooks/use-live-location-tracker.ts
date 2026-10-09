"use client";

/**
 * Geolocation + WebSocket tracker for live location.
 * Mounted once from AppShell for authenticated users.
 */

import * as React from "react";
import { toast } from "sonner";

import { UserRole } from "@/types";
import { useUserStore } from "@/store/user-store";
import { useLiveLocationStore } from "@/store/live-location-store";
import {
  getLiveLocationWsUrl,
  postMyUpdate,
  type PresenceBroadcast,
} from "@/services/live-location-service";
import {
  GEO_OPTIONS_WATCH,
  getCurrentPositionReliable,
} from "@/lib/live-location";

const DEFAULT_INTERVAL_MS = 30_000;
const MAX_BACKOFF_MS = 30_000;

type PermissionNameCompat = "geolocation";

async function queryGeoPermission(): Promise<PermissionState | "unsupported"> {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) {
    return "unsupported";
  }
  try {
    const result = await navigator.permissions.query({
      name: "geolocation" as PermissionNameCompat,
    });
    return result.state;
  } catch {
    return "unsupported";
  }
}

function secureContextOk(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return (
    window.isSecureContext ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]"
  );
}

function hasGeolocation(): boolean {
  return typeof navigator !== "undefined" && "geolocation" in navigator;
}

function geoErrorMessage(err: GeolocationPositionError): string {
  if (err.code === err.PERMISSION_DENIED) {
    return "دسترسی موقعیت مکانی مرورگر فعال نیست. از آیکون قفل کنار آدرس، Location را Allow کنید.";
  }
  if (err.code === err.POSITION_UNAVAILABLE) {
    return "موقعیت مکانی در دسترس نیست. Location سرویس‌های سیستم‌عامل را روشن کنید.";
  }
  if (err.code === err.TIMEOUT) {
    return "دریافت موقعیت کمی طول کشید؛ در حال تلاش دوباره با دقت شبکه…";
  }
  return "خطا در دریافت موقعیت مکانی.";
}

/**
 * Keeps WS + geolocation in sync with store.enabled.
 * SUPER_ADMIN also keeps a WS open (when disabled) to receive presence.
 */
export function useLiveLocationTracker(): void {
  const currentUser = useUserStore((s) => s.currentUser);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  const enabled = useLiveLocationStore((s) => s.enabled);
  const synced = useLiveLocationStore((s) => s.synced);
  const updateIntervalSec = useLiveLocationStore((s) => s.updateIntervalSec);
  const wsPath = useLiveLocationStore((s) => s.wsPath);

  const syncFromServer = useLiveLocationStore((s) => s.syncFromServer);
  const setPermission = useLiveLocationStore((s) => s.setPermission);
  const setIsOnline = useLiveLocationStore((s) => s.setIsOnline);
  const setWsConnected = useLiveLocationStore((s) => s.setWsConnected);
  const applyLocalFix = useLiveLocationStore((s) => s.applyLocalFix);
  const setLocalStatus = useLiveLocationStore((s) => s.setLocalStatus);
  const emitPresence = useLiveLocationStore((s) => s.emitPresence);
  const reset = useLiveLocationStore((s) => s.reset);

  const isSuperAdmin = currentUser?.role === UserRole.SUPER_ADMIN;
  const shouldTrack = Boolean(isAuthenticated && currentUser && enabled);
  const shouldConnectWs = Boolean(
    isAuthenticated && currentUser && (enabled || isSuperAdmin),
  );

  const wsRef = React.useRef<WebSocket | null>(null);
  const reconnectTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const backoffRef = React.useRef(1000);
  const geoTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const watchIdRef = React.useRef<number | null>(null);
  const lastSentRef = React.useRef(0);
  const lastGeoToastRef = React.useRef(0);
  const intentionalCloseRef = React.useRef(false);
  const connectingRef = React.useRef(false);

  // Initial sync + online/offline listeners
  React.useEffect(() => {
    if (!isAuthenticated || !currentUser) {
      reset();
      return;
    }

    setIsOnline(navigator.onLine);
    void syncFromServer();

    const onOnline = () => setIsOnline(true);
    const onOffline = () => {
      setIsOnline(false);
      if (useLiveLocationStore.getState().enabled) {
        setLocalStatus("OFFLINE");
      }
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [
    isAuthenticated,
    currentUser?.id,
    syncFromServer,
    setIsOnline,
    reset,
    currentUser,
    setLocalStatus,
  ]);

  // Permission probe (+ listen for browser permission changes)
  React.useEffect(() => {
    if (!isAuthenticated || !currentUser) return;

    if (!secureContextOk()) {
      setPermission("insecure");
      return;
    }
    if (!hasGeolocation()) {
      setPermission("unsupported");
      return;
    }

    let cancelled = false;
    let permissionStatus: PermissionStatus | null = null;

    const apply = (state: PermissionState | "unsupported") => {
      if (cancelled) return;
      if (state === "granted") setPermission("granted");
      else if (state === "denied") setPermission("denied");
      else if (state === "prompt") setPermission("prompt");
      else setPermission("unknown");
    };

    void queryGeoPermission().then((state) => {
      apply(state);
      if (state === "unsupported" || typeof navigator.permissions?.query !== "function") {
        return;
      }
      void navigator.permissions
        .query({ name: "geolocation" as PermissionNameCompat })
        .then((status) => {
          if (cancelled) return;
          permissionStatus = status;
          status.onchange = () => apply(status.state);
        })
        .catch(() => {
          /* ignore */
        });
    });

    return () => {
      cancelled = true;
      if (permissionStatus) permissionStatus.onchange = null;
    };
  }, [isAuthenticated, currentUser?.id, setPermission, currentUser]);

  const pushLocation = React.useCallback(
    async (coords: GeolocationCoordinates) => {
      const payload = {
        lat: coords.latitude,
        lng: coords.longitude,
        accuracy: coords.accuracy || 0,
        timestamp: Date.now(),
      };

      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: "location",
            data: payload,
          }),
        );
        lastSentRef.current = payload.timestamp;
        applyLocalFix(payload);
        return;
      }

      // REST fallback when WS is down
      try {
        await postMyUpdate(payload);
        lastSentRef.current = payload.timestamp;
        applyLocalFix(payload);
      } catch {
        /* swallow — next interval retries */
      }
    },
    [applyLocalFix],
  );

  const notifyGeoError = React.useCallback(
    (err: GeolocationPositionError) => {
      const state = useLiveLocationStore.getState();
      if (err.code === err.PERMISSION_DENIED) {
        setPermission("denied");
        setLocalStatus("PERMISSION_DENIED");
      } else if (state.enabled) {
        // Timeout / unavailable: keep last good fix if fresh; otherwise CONNECTING.
        const fresh =
          state.lastUpdate != null && Date.now() - state.lastUpdate < 120_000;
        if (fresh && (state.status === "LIVE" || state.status === "ONLINE")) {
          setLocalStatus("STALE");
        } else if (!fresh) {
          setLocalStatus("CONNECTING");
        }
      }
      // Don't spam toast on repeated GPS timeouts (common on desktop).
      const toastGap = err.code === err.TIMEOUT ? 60_000 : 20_000;
      const now = Date.now();
      if (now - lastGeoToastRef.current > toastGap) {
        lastGeoToastRef.current = now;
        if (err.code === err.TIMEOUT) {
          toast.message(geoErrorMessage(err));
        } else {
          toast.error(geoErrorMessage(err));
        }
      }
    },
    [setPermission, setLocalStatus],
  );

  const sampleOnce = React.useCallback(() => {
    if (!hasGeolocation() || !secureContextOk()) return;

    void getCurrentPositionReliable()
      .then((pos) => {
        setPermission("granted");
        void pushLocation(pos.coords);
      })
      .catch((err: GeolocationPositionError) => {
        notifyGeoError(err);
      });
  }, [pushLocation, setPermission, notifyGeoError]);

  // Geolocation interval when enabled
  React.useEffect(() => {
    if (!shouldTrack || !synced) {
      if (geoTimerRef.current) {
        clearInterval(geoTimerRef.current);
        geoTimerRef.current = null;
      }
      if (watchIdRef.current != null && hasGeolocation()) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!secureContextOk()) {
      setPermission("insecure");
      setLocalStatus("PERMISSION_DENIED");
      return;
    }
    if (!hasGeolocation()) {
      setPermission("unsupported");
      return;
    }

    setLocalStatus("CONNECTING");

    const intervalMs = Math.max(
      5_000,
      (updateIntervalSec || 30) * 1000 || DEFAULT_INTERVAL_MS,
    );

    sampleOnce();
    geoTimerRef.current = setInterval(sampleOnce, intervalMs);

    // Network-based watch — high-accuracy watch times out on many desktops.
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPermission("granted");
        const now = Date.now();
        const minGap = Math.max(5_000, intervalMs * 0.8);
        if (now - lastSentRef.current >= minGap) {
          void pushLocation(pos.coords);
        }
      },
      (err) => {
        // Watch timeouts are noisy; only surface permission denial.
        if (err.code === err.PERMISSION_DENIED) notifyGeoError(err);
      },
      GEO_OPTIONS_WATCH,
    );

    // Soft re-sync so server-derived status catches up with Redis presence.
    const syncId = window.setInterval(() => {
      void syncFromServer();
    }, Math.max(45_000, intervalMs * 2));

    return () => {
      if (geoTimerRef.current) {
        clearInterval(geoTimerRef.current);
        geoTimerRef.current = null;
      }
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      window.clearInterval(syncId);
    };
  }, [
    shouldTrack,
    synced,
    updateIntervalSec,
    sampleOnce,
    pushLocation,
    setPermission,
    setLocalStatus,
    notifyGeoError,
    syncFromServer,
  ]);

  // WebSocket connect with exponential backoff
  React.useEffect(() => {
    if (!shouldConnectWs || !synced) {
      intentionalCloseRef.current = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      connectingRef.current = false;
      setWsConnected(false);
      return;
    }

    intentionalCloseRef.current = false;

    function clearReconnect() {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    }

    function scheduleReconnect() {
      clearReconnect();
      const delay = backoffRef.current;
      backoffRef.current = Math.min(MAX_BACKOFF_MS, backoffRef.current * 2);
      reconnectTimerRef.current = setTimeout(connect, delay);
    }

    function connect() {
      if (intentionalCloseRef.current) return;
      if (
        wsRef.current &&
        (wsRef.current.readyState === WebSocket.OPEN ||
          wsRef.current.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }
      if (connectingRef.current) return;

      const url = getLiveLocationWsUrl(wsPath);
      if (!url) {
        scheduleReconnect();
        return;
      }

      connectingRef.current = true;
      if (useLiveLocationStore.getState().enabled) {
        setLocalStatus("CONNECTING");
      }
      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          connectingRef.current = false;
          backoffRef.current = 1000;
          setWsConnected(true);
        };

        ws.onmessage = (event) => {
          let msg: { type?: string; data?: unknown; ts?: number };
          try {
            msg = JSON.parse(String(event.data)) as typeof msg;
          } catch {
            return;
          }
          const type = (msg.type || "").toLowerCase();
          if (type === "ping") {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "pong", ts: Date.now() }));
            }
            return;
          }
          if (type === "hello") {
            return;
          }
          if (type === "presence" && msg.data && typeof msg.data === "object") {
            emitPresence(msg.data as PresenceBroadcast);
          }
        };

        ws.onerror = () => {
          /* onclose handles reconnect */
        };

        ws.onclose = () => {
          connectingRef.current = false;
          setWsConnected(false);
          if (wsRef.current === ws) wsRef.current = null;
          if (
            !intentionalCloseRef.current &&
            useLiveLocationStore.getState().enabled
          ) {
            setLocalStatus("OFFLINE");
          }
          if (!intentionalCloseRef.current) scheduleReconnect();
        };
      } catch {
        connectingRef.current = false;
        scheduleReconnect();
      }
    }

    connect();

    return () => {
      intentionalCloseRef.current = true;
      clearReconnect();
      connectingRef.current = false;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
    };
  }, [
    shouldConnectWs,
    synced,
    wsPath,
    setWsConnected,
    emitPresence,
    setLocalStatus,
  ]);
}
