"use client";

import * as React from "react";
import { useUserStore } from "@/store/user-store";
import {
  canTriggerManualInstall,
  createPwaUiStore,
  executeNativeInstallPrompt,
  shouldShowAutoInstallBanner,
  type PwaUiSnapshot,
} from "@/lib/pwa-install-state";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface PwaInstallStorageData {
  visitCount: number;
  lastVisitDate: string;
  dismissed: boolean;
  installed: boolean;
}

export const INSTALL_PROMPT_VISIT_THRESHOLD = 3;
export const PWA_STORAGE_KEY = "amlak_pwa_install_v1";

const pwaUiStore = createPwaUiStore();
const SERVER_UI_SNAPSHOT: PwaUiSnapshot = { canShow: false, activeGuide: null };

function readStorage(): PwaInstallStorageData {
  if (typeof window === "undefined") {
    return { visitCount: 0, lastVisitDate: "", dismissed: false, installed: false };
  }
  try {
    const raw = localStorage.getItem(PWA_STORAGE_KEY);
    if (!raw) {
      return { visitCount: 0, lastVisitDate: "", dismissed: false, installed: false };
    }
    const parsed = JSON.parse(raw) as Partial<PwaInstallStorageData>;
    return {
      visitCount: typeof parsed.visitCount === "number" ? parsed.visitCount : 0,
      lastVisitDate: typeof parsed.lastVisitDate === "string" ? parsed.lastVisitDate : "",
      dismissed: Boolean(parsed.dismissed),
      installed: Boolean(parsed.installed),
    };
  } catch {
    return { visitCount: 0, lastVisitDate: "", dismissed: false, installed: false };
  }
}

function writeStorage(data: PwaInstallStorageData) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PWA_STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* storage quota / private browsing error tolerance */
  }
}

function subscribeToNoop() {
  return () => {};
}

function getIsIOSSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: boolean }).MSStream;
}

function subscribeToStandalone(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener?.("change", callback);
  return () => media.removeEventListener?.("change", callback);
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
    document.referrer.includes("android-app://")
  );
}

function subscribeToPrompt(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("pwa-prompt-available", callback);
  window.addEventListener("appinstalled", callback);
  return () => {
    window.removeEventListener("pwa-prompt-available", callback);
    window.removeEventListener("appinstalled", callback);
  };
}

function getPromptSnapshot(): BeforeInstallPromptEvent | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent }).__PWA_DEFERRED_PROMPT__ || null;
}

export function usePwaInstall(options?: { trackBanner?: boolean }) {
  const trackBanner = options?.trackBanner ?? true;
  const currentUser = useUserStore((s) => s.currentUser);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const trackedVisitRef = React.useRef(false);

  const uiState = React.useSyncExternalStore(
    pwaUiStore.subscribe,
    pwaUiStore.getSnapshot,
    () => SERVER_UI_SNAPSHOT,
  );
  const isIOS = React.useSyncExternalStore(subscribeToNoop, getIsIOSSnapshot, () => false);
  const isStandalone = React.useSyncExternalStore(subscribeToStandalone, getStandaloneSnapshot, () => false);
  const deferredPrompt = React.useSyncExternalStore(subscribeToPrompt, getPromptSnapshot, () => null);

  React.useEffect(() => {
    if (typeof window === "undefined" || !trackBanner) return;

    // Listen for Chrome/Android beforeinstallprompt to update global store
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent }).__PWA_DEFERRED_PROMPT__ = e as BeforeInstallPromptEvent;
      const data = readStorage();
      if (data.installed) {
        data.installed = false;
        writeStorage(data);
      }
      window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
    };

    const handleAppInstalled = () => {
      const data = readStorage();
      data.installed = true;
      writeStorage(data);
      (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent | null }).__PWA_DEFERRED_PROMPT__ = null;
      window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
      pwaUiStore.setCanShow(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    // Expose developer/tester triggers in window for easy testing
    (window as unknown as { showAmlakPwaInstall?: () => void }).showAmlakPwaInstall = () => pwaUiStore.setCanShow(true);
    (window as unknown as { resetAmlakPwaInstall?: () => void }).resetAmlakPwaInstall = () => {
      localStorage.removeItem(PWA_STORAGE_KEY);
      pwaUiStore.setCanShow(true);
    };

    // Evaluate display conditions asynchronously
    queueMicrotask(() => {
      const isDevOrLocal =
        process.env.NODE_ENV !== "production" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";
      const isForcedByUrl =
        window.location.search.includes("pwa_install") ||
        window.location.search.includes("test_pwa");

      // In development or when URL forces testing, allow on visit 1
      const threshold = isDevOrLocal || isForcedByUrl ? 1 : INSTALL_PROMPT_VISIT_THRESHOLD;
      const userEligible = Boolean(currentUser || isAuthenticated || isDevOrLocal || isForcedByUrl);

      if (userEligible) {
        const storage = readStorage();
        const today = new Date().toISOString().split("T")[0]!;

        // Clear stale installed flag if browser explicitly offered a fresh install prompt
        if (deferredPrompt && storage.installed) {
          storage.installed = false;
          writeStorage(storage);
        }

        // Count max 1 visit per day (unless force URL, once per mount)
        if (
          storage.lastVisitDate !== today ||
          (isForcedByUrl && !trackedVisitRef.current)
        ) {
          storage.visitCount += 1;
          storage.lastVisitDate = today;
          trackedVisitRef.current = true;
          writeStorage(storage);
        }

        pwaUiStore.setCanShow(
          shouldShowAutoInstallBanner({
            isUserEligible: userEligible,
            isStandalone,
            isDismissed: storage.dismissed,
            isMarkedInstalled: storage.installed,
            hasNativePrompt: Boolean(deferredPrompt),
            isForcedByUrl,
            visitCount: storage.visitCount,
            threshold,
          }),
        );
      } else {
        pwaUiStore.setCanShow(false);
      }
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [trackBanner, currentUser, isAuthenticated, isStandalone, deferredPrompt]);

  const dismiss = React.useCallback(() => {
    const data = readStorage();
    data.dismissed = true;
    writeStorage(data);
    pwaUiStore.setCanShow(false);
    pwaUiStore.closeGuides();
  }, []);

  const setShowIosGuide = React.useCallback((open: boolean) => {
    if (open) {
      pwaUiStore.openGuide("ios");
    } else {
      pwaUiStore.closeGuides();
    }
  }, []);

  const setShowDesktopGuide = React.useCallback((open: boolean) => {
    if (open) {
      pwaUiStore.openGuide("desktop");
    } else {
      pwaUiStore.closeGuides();
    }
  }, []);

  const install = React.useCallback(async () => {
    const guideKind = isIOS ? "ios" : "desktop";
    if (deferredPrompt) {
      await executeNativeInstallPrompt(deferredPrompt, {
        onConsume: () => {
          (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent | null }).__PWA_DEFERRED_PROMPT__ = null;
          window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
        },
        onAccepted: () => {
          const data = readStorage();
          data.installed = true;
          writeStorage(data);
          pwaUiStore.setCanShow(false);
        },
        onFallbackToGuide: () => {
          pwaUiStore.openGuide(guideKind);
        },
      });
    } else {
      pwaUiStore.openGuide(guideKind);
    }
  }, [deferredPrompt, isIOS]);

  return {
    canShow: uiState.canShow,
    canInstallManually: canTriggerManualInstall(isStandalone),
    isStandalone,
    isIOS,
    showIosGuide: uiState.activeGuide === "ios",
    setShowIosGuide,
    showDesktopGuide: uiState.activeGuide === "desktop",
    setShowDesktopGuide,
    install,
    dismiss,
    hasNativePrompt: Boolean(deferredPrompt),
  };
}
