"use client";

import * as React from "react";
import { useUserStore } from "@/store/user-store";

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

export function usePwaInstall() {
  const currentUser = useUserStore((s) => s.currentUser);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const [canShow, setCanShow] = React.useState(false);
  const [showIosGuide, setShowIosGuide] = React.useState(false);
  const [showDesktopGuide, setShowDesktopGuide] = React.useState(false);

  const isIOS = React.useSyncExternalStore(subscribeToNoop, getIsIOSSnapshot, () => false);
  const isStandalone = React.useSyncExternalStore(subscribeToStandalone, getStandaloneSnapshot, () => false);
  const deferredPrompt = React.useSyncExternalStore(subscribeToPrompt, getPromptSnapshot, () => null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    // Listen for Chrome/Android beforeinstallprompt to update global store
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent }).__PWA_DEFERRED_PROMPT__ = e as BeforeInstallPromptEvent;
      window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
    };

    const handleAppInstalled = () => {
      const data = readStorage();
      data.installed = true;
      writeStorage(data);
      (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent | null }).__PWA_DEFERRED_PROMPT__ = null;
      window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
      setCanShow(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    // Expose developer/tester triggers in window for easy testing
    (window as unknown as { showAmlakPwaInstall?: () => void }).showAmlakPwaInstall = () => setCanShow(true);
    (window as unknown as { resetAmlakPwaInstall?: () => void }).resetAmlakPwaInstall = () => {
      localStorage.removeItem(PWA_STORAGE_KEY);
      setCanShow(true);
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

        // Count max 1 visit per day (unless force URL)
        if (storage.lastVisitDate !== today || isForcedByUrl) {
          storage.visitCount += 1;
          storage.lastVisitDate = today;
          writeStorage(storage);
        }

        const isDismissed = isForcedByUrl ? false : storage.dismissed;
        const isAlreadyInstalled = storage.installed || isStandalone;

        if (!isAlreadyInstalled && !isDismissed && storage.visitCount >= threshold) {
          setCanShow(true);
        } else {
          setCanShow(false);
        }
      } else {
        setCanShow(false);
      }
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [currentUser, isAuthenticated, isStandalone]);

  const dismiss = React.useCallback(() => {
    const data = readStorage();
    data.dismissed = true;
    writeStorage(data);
    setCanShow(false);
    setShowIosGuide(false);
    setShowDesktopGuide(false);
  }, []);

  const install = React.useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        const data = readStorage();
        data.installed = true;
        writeStorage(data);
        setCanShow(false);
      }
      (window as unknown as { __PWA_DEFERRED_PROMPT__?: BeforeInstallPromptEvent | null }).__PWA_DEFERRED_PROMPT__ = null;
      window.dispatchEvent(new CustomEvent("pwa-prompt-available"));
    } else if (isIOS) {
      setShowIosGuide(true);
    } else {
      setShowDesktopGuide(true);
    }
  }, [deferredPrompt, isIOS]);

  return {
    canShow,
    isIOS,
    showIosGuide,
    setShowIosGuide,
    showDesktopGuide,
    setShowDesktopGuide,
    install,
    dismiss,
    hasNativePrompt: Boolean(deferredPrompt),
  };
}
