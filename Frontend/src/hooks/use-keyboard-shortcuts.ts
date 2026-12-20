"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";

import { useUIStore } from "@/store/ui-store";

function isEditableElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return (
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select" ||
    target.isContentEditable ||
    target.getAttribute("role") === "textbox"
  );
}

export function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
}

function emptySubscribe() {
  return () => {};
}

export function useIsMac(): boolean {
  return React.useSyncExternalStore(emptySubscribe, isMacPlatform, () => false);
}

/**
 * Global Keyboard Shortcuts Hook
 * ------------------------------
 * Handles keyboard shortcuts across the application.
 *
 * Uses physical `e.code` so shortcuts function seamlessly across Persian/Arabic/English
 * keyboard layouts.
 */
export function useKeyboardShortcuts() {
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme, forcedTheme } = useTheme();

  const toggleCollapsed = useUIStore((s) => s.toggleCollapsed);
  const toggleAssistantOpen = useUIStore((s) => s.toggleAssistantOpen);
  const toggleShortcutsModalOpen = useUIStore((s) => s.toggleShortcutsModalOpen);
  const setShortcutsModalOpen = useUIStore((s) => s.setShortcutsModalOpen);
  const shortcutsModalOpen = useUIStore((s) => s.shortcutsModalOpen);

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;
      const isAlt = e.altKey;
      const inInput = isEditableElement(e.target);

      // 1. Form Save: Ctrl+S / Cmd+S (allowed inside input fields)
      if (isCmdOrCtrl && e.code === "KeyS") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("crm:save-form"));
        const activeForm = document.activeElement?.closest("form");
        if (activeForm) {
          const submitBtn = activeForm.querySelector<HTMLButtonElement>(
            'button[type="submit"], input[type="submit"]',
          );
          if (submitBtn && !submitBtn.disabled) {
            submitBtn.click();
          } else {
            activeForm.requestSubmit();
          }
        }
        return;
      }

      // 2. Sidebar Toggle: Ctrl+B / Cmd+B
      if (isCmdOrCtrl && e.code === "KeyB") {
        e.preventDefault();
        toggleCollapsed();
        return;
      }

      // If user is typing in an input/textarea/editable element, skip single-key or Alt navigation shortcuts
      if (inInput) {
        return;
      }

      // 3. Open Shortcuts Cheatsheet: '?' (Shift + Slash)
      if (
        (e.key === "?" || (e.shiftKey && e.code === "Slash")) &&
        !isCmdOrCtrl &&
        !isAlt
      ) {
        e.preventDefault();
        toggleShortcutsModalOpen();
        return;
      }

      // 4. Escape: Close shortcuts modal if open
      if (e.code === "Escape") {
        if (shortcutsModalOpen) {
          e.preventDefault();
          setShortcutsModalOpen(false);
          return;
        }
      }

      // 5. Alt Key Combinations (Quick Creation & Navigation)
      if (isAlt && !isCmdOrCtrl) {
        switch (e.code) {
          // Quick actions
          case "KeyP":
            e.preventDefault();
            router.push("/properties/new");
            toast.info("انتقال به ثبت ملک جدید", { duration: 1500 });
            break;
          case "KeyC":
            e.preventDefault();
            if (pathname === "/customers") {
              window.dispatchEvent(new CustomEvent("crm:new-customer"));
            } else {
              router.push("/customers?new=1");
            }
            toast.info("افزودن مشتری جدید", { duration: 1500 });
            break;
          case "KeyL":
            e.preventDefault();
            if (pathname === "/leads") {
              window.dispatchEvent(new CustomEvent("crm:new-lead"));
            } else {
              router.push("/leads?new=1");
            }
            toast.info("افزودن لید جدید", { duration: 1500 });
            break;
          case "KeyF":
            e.preventDefault();
            if (pathname === "/follow-ups") {
              window.dispatchEvent(new CustomEvent("crm:new-followup"));
            } else {
              router.push("/follow-ups?new=1");
            }
            toast.info("ثبت پیگیری جدید", { duration: 1500 });
            break;
          case "KeyD":
            e.preventDefault();
            if (pathname === "/deals") {
              window.dispatchEvent(new CustomEvent("crm:new-deal"));
            } else {
              router.push("/deals?new=1");
            }
            toast.info("تنظیم معامله و قرارداد جدید", { duration: 1500 });
            break;

          // Navigation & Tools
          case "KeyH":
            e.preventDefault();
            router.push("/dashboard");
            toast.info("انتقال به داشبورد", { duration: 1500 });
            break;
          case "KeyM":
            e.preventDefault();
            router.push("/map");
            toast.info("انتقال به نقشه املاک", { duration: 1500 });
            break;
          case "Digit1":
          case "Numpad1":
            e.preventDefault();
            router.push("/customers");
            toast.info("انتقال به صفحه مشتری‌ها", { duration: 1500 });
            break;
          case "Digit2":
          case "Numpad2":
            e.preventDefault();
            router.push("/properties");
            toast.info("انتقال به صفحه املاک", { duration: 1500 });
            break;
          case "Digit3":
          case "Numpad3":
            e.preventDefault();
            router.push("/leads");
            toast.info("انتقال به صفحه قیف لید", { duration: 1500 });
            break;
          case "Digit4":
          case "Numpad4":
            e.preventDefault();
            router.push("/follow-ups");
            toast.info("انتقال به صفحه پیگیری‌ها", { duration: 1500 });
            break;
          case "Digit5":
          case "Numpad5":
            e.preventDefault();
            router.push("/deals");
            toast.info("انتقال به صفحه معاملات", { duration: 1500 });
            break;

          // Assistant Toggle: Alt+A
          case "KeyA":
            e.preventDefault();
            toggleAssistantOpen();
            break;

          // Theme Toggle: Alt+T
          case "KeyT":
            e.preventDefault();
            if (!forcedTheme) {
              setTheme(resolvedTheme === "dark" ? "light" : "dark");
            }
            break;

          default:
            break;
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    router,
    pathname,
    resolvedTheme,
    setTheme,
    forcedTheme,
    toggleCollapsed,
    toggleAssistantOpen,
    toggleShortcutsModalOpen,
    setShortcutsModalOpen,
    shortcutsModalOpen,
  ]);
}
