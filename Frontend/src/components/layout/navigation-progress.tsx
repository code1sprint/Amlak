"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/**
 * Thin top progress bar for App Router navigations.
 *
 * Next.js does not emit routeChangeStart events; we start on internal link
 * clicks and finish when the pathname updates. Combined with `loading.tsx`,
 * this covers the gap before the Suspense fallback paints (e.g. unfinished
 * prefetch on Next 16).
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const [visible, setVisible] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const activeRef = React.useRef(false);
  const tickRef = React.useRef<number | null>(null);
  const hideRef = React.useRef<number | null>(null);

  const clearTimers = React.useCallback(() => {
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (hideRef.current !== null) {
      window.clearTimeout(hideRef.current);
      hideRef.current = null;
    }
  }, []);

  const finish = React.useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearTimers();
    setProgress(100);
    hideRef.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 180);
  }, [clearTimers]);

  const start = React.useCallback(() => {
    activeRef.current = true;
    clearTimers();
    setVisible(true);
    setProgress(14);
    tickRef.current = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 88) return p;
        return Math.min(88, p + 6 + Math.random() * 10);
      });
    }, 280);
  }, [clearTimers]);

  React.useEffect(() => {
    finish();
  }, [pathname, finish]);

  React.useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }

      start();
    }

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimers();
    };
  }, [start, clearTimers]);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      aria-label="در حال بارگذاری صفحه"
    >
      <div
        className="h-full bg-primary transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
