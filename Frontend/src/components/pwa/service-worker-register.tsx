"use client";

import * as React from "react";
import { toast } from "sonner";
import { getLatestRelease } from "@/constants/changelog";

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

    const currentLocalVersion = getLatestRelease()?.version ?? "1.0.0";
    let isPromptActive = false;
    let waitingWorker: ServiceWorker | null = null;

    async function applyUpdateAndReload() {
      try {
        // Clear runtime browser caches
        if ("caches" in window) {
          const keys = await window.caches.keys();
          await Promise.all(keys.map((k) => window.caches.delete(k)));
        }
      } catch {
        // ignore cache clearing error
      }

      // Notify service worker to skip waiting if waiting
      if (waitingWorker) {
        waitingWorker.postMessage({ type: "SKIP_WAITING" });
      }

      // Trigger hard reload
      window.location.reload();
    }

    function promptUserToUpdate(worker?: ServiceWorker | null) {
      if (isPromptActive) return;
      isPromptActive = true;
      if (worker) {
        waitingWorker = worker;
      }

      toast("نسخه جدید سامانه آماده است", {
        description: "جهت اعمال آخرین تغییرات و بهبود عملکرد، دکمه به‌روزرسانی را بزنید.",
        action: {
          label: "به‌روزرسانی",
          onClick: () => {
            void applyUpdateAndReload();
          },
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
          promptUserToUpdate();
        }
      } catch {
        // Offline or temporary network glitch
      }
    }

    // Check version once on mount
    void checkServerVersion();

    // 2. Service Worker Registration & Update Lifecycle
    let swRegistration: ServiceWorkerRegistration | null = null;
    let refreshing = false;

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
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      }
    };
  }, []);

  return null;
}
