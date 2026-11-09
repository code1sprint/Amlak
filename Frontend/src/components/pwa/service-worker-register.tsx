"use client";

import * as React from "react";
import { toast } from "sonner";
import { getLatestRelease } from "@/constants/changelog";

const UPDATE_VERSION_KEY = "amlak_updating_version";
const UPDATE_TIMESTAMP_KEY = "amlak_update_timestamp";
const DISMISSED_VERSION_KEY = "amlak_update_dismissed_version";

// Early global capture of beforeinstallprompt so dynamic chunks never miss it
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    (window as unknown as { __PWA_DEFERRED_PROMPT__?: Event }).__PWA_DEFERRED_PROMPT__ = e;
    window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
  });

  // Auto-recovery for ChunkLoadError when a new version deploys and replaces chunk hashes
  window.addEventListener("error", (event: ErrorEvent) => {
    const msg = event?.message || "";
    if (
      msg.includes("Loading chunk") ||
      msg.includes("Failed to fetch dynamically imported module")
    ) {
      try {
        const lastChunkReload = window.sessionStorage.getItem("amlak_chunk_reload_ts");
        const now = Date.now();
        // Prevent infinite reload loops with a 10s cooldown
        if (!lastChunkReload || now - Number(lastChunkReload) > 10000) {
          window.sessionStorage.setItem("amlak_chunk_reload_ts", String(now));
          window.location.reload();
        }
      } catch {
        window.location.reload();
      }
    }
  });
}

/**
 * Client component to register the hybrid PWA Service Worker in production,
 * periodically check for updates (/api/version and registration.update()),
 * and notify the user via Sonner when a new application version is ready.
 */
export function ServiceWorkerRegister() {
  React.useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    // Clean up any cache-busting `?v=` parameter from URL on page load
    try {
      if (window.location.search.includes("v=")) {
        const url = new URL(window.location.href);
        url.searchParams.delete("v");
        const cleanUrl = url.pathname + (url.search ? url.search : "") + url.hash;
        window.history.replaceState({}, "", cleanUrl);
      }
    } catch {
      // Ignore URL cleanup error
    }

    const currentLocalVersion = getLatestRelease()?.version ?? "1.0.0";
    let isPromptActive = false;
    let waitingWorker: ServiceWorker | null = null;
    let swRegistration: ServiceWorkerRegistration | null = null;
    let refreshing = false;

    async function applyUpdateAndReload(targetVersion?: string) {
      if (refreshing) return;
      refreshing = true;

      if (targetVersion) {
        try {
          window.sessionStorage.setItem(UPDATE_VERSION_KEY, targetVersion);
          window.sessionStorage.setItem(UPDATE_TIMESTAMP_KEY, String(Date.now()));
        } catch {
          // Ignore sessionStorage error
        }
      }

      try {
        // Clear all runtime caches in CacheStorage
        if ("caches" in window) {
          const keys = await window.caches.keys();
          await Promise.all(keys.map((k) => window.caches.delete(k)));
        }
      } catch {
        // Ignore cache deletion error
      }

      const reg = swRegistration || (await navigator.serviceWorker?.getRegistration("/sw.js"));
      const worker = waitingWorker || reg?.waiting;

      let reloaded = false;
      const navigateFresh = () => {
        if (!reloaded) {
          reloaded = true;
          // Use query string to force browser to bypass HTTP disk cache on reload
          try {
            const url = new URL(window.location.href);
            url.searchParams.set("v", String(Date.now()));
            window.location.replace(url.toString());
          } catch {
            window.location.reload();
          }
        }
      };

      if (worker) {
        // Wait for the new service worker to take control, then navigate
        navigator.serviceWorker.addEventListener("controllerchange", navigateFresh, { once: true });
        worker.postMessage({ type: "SKIP_WAITING" });

        // Fallback timeout in case controllerchange does not fire
        setTimeout(navigateFresh, 800);
      } else {
        if (reg) {
          void reg.update();
        }
        navigateFresh();
      }
    }

    function promptUserToUpdate(worker?: ServiceWorker | null, targetVersion?: string) {
      if (isPromptActive) return;

      const ver = targetVersion || "new";

      // 1. Prevent loop: Check if an update to this version was already attempted recently (within 45s)
      try {
        const lastAttemptVersion = window.sessionStorage.getItem(UPDATE_VERSION_KEY);
        const lastAttemptTime = Number(window.sessionStorage.getItem(UPDATE_TIMESTAMP_KEY) || "0");
        if (lastAttemptVersion === ver && Date.now() - lastAttemptTime < 45000) {
          return;
        }

        // 2. Prevent nuisance: Check if user already dismissed this version during this session
        const dismissed = window.sessionStorage.getItem(DISMISSED_VERSION_KEY);
        if (dismissed === ver) {
          return;
        }
      } catch {
        // Ignore storage access error
      }

      isPromptActive = true;
      if (worker) {
        waitingWorker = worker;
      }

      toast("نسخه جدید سامانه آماده است", {
        id: "amlak-pwa-update-toast",
        description: "جهت اعمال آخرین تغییرات و بهبود عملکرد، دکمه به‌روزرسانی را بزنید.",
        action: {
          label: "به‌روزرسانی",
          onClick: () => {
            void applyUpdateAndReload(ver);
          },
        },
        onDismiss: () => {
          isPromptActive = false;
          try {
            window.sessionStorage.setItem(DISMISSED_VERSION_KEY, ver);
          } catch {
            // Ignore
          }
        },
        duration: Infinity,
      });
    }

    // 1. Version polling against /api/version
    async function checkServerVersion() {
      try {
        const res = await fetch("/api/version", {
          cache: "no-store",
          headers: { Pragma: "no-cache" },
        });
        if (!res.ok) return;
        const data = (await res.json()) as { version?: string };
        if (data.version && data.version !== currentLocalVersion) {
          promptUserToUpdate(swRegistration?.waiting || waitingWorker, data.version);
        }
      } catch {
        // Offline or temporary network glitch
      }
    }

    // Delay check slightly so initial render and hydration finish cleanly
    const initialCheckTimer = window.setTimeout(() => {
      void checkServerVersion();
    }, 1500);

    // 2. Service Worker Registration & Update Lifecycle
    const handleControllerChange = () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    };

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);

      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          swRegistration = registration;

          // If a new worker is already waiting to activate
          if (registration.waiting) {
            promptUserToUpdate(registration.waiting);
            return;
          }

          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing;
            if (!newWorker) return;

            newWorker.addEventListener("statechange", () => {
              if (
                newWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                promptUserToUpdate(newWorker);
              }
            });
          });
        })
        .catch((error) => {
          console.warn("[PWA] Service worker registration failed:", error);
        });
    }

    // 3. Periodic update triggers: check SW & version every 10 minutes and on tab visibility
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void checkServerVersion();
        if (swRegistration) {
          void swRegistration.update();
        }
      }
    };

    const intervalId = window.setInterval(() => {
      void checkServerVersion();
      if (swRegistration) {
        void swRegistration.update();
      }
    }, 10 * 60 * 1000);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearTimeout(initialCheckTimer);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      }
    };
  }, []);

  return null;
}
