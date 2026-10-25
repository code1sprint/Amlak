"use client";

import * as React from "react";
import { toast } from "sonner";

// Early global capture of beforeinstallprompt so dynamic chunks never miss it
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    (window as unknown as { __PWA_DEFERRED_PROMPT__?: Event }).__PWA_DEFERRED_PROMPT__ = e;
    window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
  });
}

/**
 * Client component to register the hybrid PWA Service Worker in production
 * and notify the user via Sonner when a new application version is ready.
 */
export function ServiceWorkerRegister() {
  React.useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    let refreshing = false;
    const handleControllerChange = () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);

    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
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

    function promptUserToUpdate(worker: ServiceWorker) {
      toast("نسخه جدید سامانه آماده است", {
        description: "جهت اعمال آخرین تغییرات، دکمه به‌روزرسانی را بزنید.",
        action: {
          label: "به‌روزرسانی",
          onClick: () => {
            worker.postMessage({ type: "SKIP_WAITING" });
          },
        },
        duration: Infinity,
      });
    }

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
    };
  }, []);

  return null;
}
