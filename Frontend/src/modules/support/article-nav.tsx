"use client";

/**
 * AMLAK CRM — Article ScrollSpy Navbar & Table of Contents
 * --------------------------------------------------------
 * Dynamically highlights the active section as the user scrolls through the
 * article content. Supports both desktop (<main> container scroll) and mobile
 * (window scroll) layouts, smooth scrolling on click, auto-centering active
 * pills on mobile, and reading progress indicators.
 */

import * as React from "react";
import { ListFilterIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NavSectionItem {
  id: string;
  title: string;
}

/**
 * Strips leading numbering (e.g. "۱.", "2.", "۳-", "۴)") from section titles
 * so the counter badge is not duplicated in text.
 */
export function cleanSectionTitle(title: string): string {
  if (!title) return "";
  return title.replace(/^[\s(]*[۰-۹0-9٠-٩]+[\s)]*[.:\-–—ـ]\s*/, "").trim();
}

/**
 * Custom hook for bulletproof ScrollSpy detection and smooth scrolling
 * across different layout containers (AppShell <main> element vs window).
 */
export function useArticleScrollSpy(sections: NavSectionItem[]) {
  const [selectedId, setSelectedId] = React.useState<string>(sections[0]?.id || "");
  const [readingProgress, setReadingProgress] = React.useState<number>(0);

  const isManualScrollRef = React.useRef(false);
  const manualScrollTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Derive activeId: fallback to first section if selectedId is not in current sections
  const activeId =
    sections.length > 0 && sections.some((s) => s.id === selectedId)
      ? selectedId
      : (sections[0]?.id || "");

  const handleScroll = React.useCallback(() => {
    if (isManualScrollRef.current) return;
    if (!sections || sections.length === 0) return;

    const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1024;
    const mainEl = isDesktop ? document.querySelector("main") : null;
    const isMainScrollable = Boolean(
      mainEl && mainEl.scrollHeight > mainEl.clientHeight + 1,
    );
    const winScrollTop = window.scrollY || document.documentElement.scrollTop;

    let scrollTop = 0;
    let scrollHeight = 0;
    let clientHeight = 0;
    let isMain = false;

    if (isDesktop && isMainScrollable && mainEl) {
      scrollTop = mainEl.scrollTop;
      scrollHeight = mainEl.scrollHeight;
      clientHeight = mainEl.clientHeight;
      isMain = true;
    } else {
      scrollTop = winScrollTop;
      scrollHeight = document.documentElement.scrollHeight;
      clientHeight = window.innerHeight;
      isMain = false;
    }

    // 1. Reading progress calculation
    const totalScrollable = scrollHeight - clientHeight;
    if (totalScrollable > 0) {
      const progress = Math.min(
        100,
        Math.max(0, (scrollTop / totalScrollable) * 100),
      );
      setReadingProgress(progress);
    } else {
      setReadingProgress(0);
    }

    // 2. Active section detection
    // If at the very top of the article
    if (scrollTop <= 20) {
      setSelectedId(sections[0]?.id || "");
      return;
    }

    // If reached the bottom of the article (within 40px buffer)
    if (totalScrollable > 0 && scrollTop >= totalScrollable - 40) {
      setSelectedId(sections[sections.length - 1].id);
      return;
    }

    const mainRectTop = isMain && mainEl ? mainEl.getBoundingClientRect().top : 0;
    // Offset threshold: when section heading approaches the top of visible area
    // Mobile: TopNav (~64px) + ArticleMobileNav (~48px) = ~112px, triggerOffset = 130
    // Desktop: TopNav is static, triggerOffset = 120
    const triggerOffset = isMain ? 120 : 130;

    let currentId = sections[0]?.id || "";

    for (const section of sections) {
      const el = document.getElementById(section.id);
      if (!el) continue;

      const rect = el.getBoundingClientRect();
      const relativeTop = isMain ? rect.top - mainRectTop : rect.top;

      if (relativeTop <= triggerOffset) {
        currentId = section.id;
      }
    }

    setSelectedId(currentId);
  }, [sections]);

  // Smooth scroll to target section whether inside <main> container or window
  const scrollToSection = React.useCallback(
    (id: string) => {
      setSelectedId(id);

      isManualScrollRef.current = true;
      if (manualScrollTimeoutRef.current) {
        clearTimeout(manualScrollTimeoutRef.current);
      }
      manualScrollTimeoutRef.current = setTimeout(() => {
        isManualScrollRef.current = false;
        handleScroll();
      }, 800);

      const element = document.getElementById(id);
      if (!element) return;

      const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1024;
      const mainEl = isDesktop ? document.querySelector("main") : null;
      const isMainScrollable = Boolean(
        mainEl && mainEl.scrollHeight > mainEl.clientHeight + 1,
      );

      if (isDesktop && isMainScrollable && mainEl) {
        const mainRect = mainEl.getBoundingClientRect();
        const elRect = element.getBoundingClientRect();
        const targetScrollTop =
          elRect.top - mainRect.top + mainEl.scrollTop - 24;
        mainEl.scrollTo({
          top: Math.max(0, targetScrollTop),
          behavior: "smooth",
        });
      } else {
        // Mobile offset accounts for sticky TopNav (64px) + sticky ArticleMobileNav (~48px) + buffer (16px)
        const yOffset = -128;
        const y =
          element.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({
          top: Math.max(0, y),
          behavior: "smooth",
        });
      }
    },
    [handleScroll],
  );

  // Bind scroll listeners on both <main> and window (including capture phase)
  React.useEffect(() => {
    const mainEl = document.querySelector("main");
    let ticking = false;

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          handleScroll();
          ticking = false;
        });
        ticking = true;
      }
    };

    mainEl?.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // Initial check
    onScroll();
    const initialTimer = setTimeout(onScroll, 100);

    return () => {
      mainEl?.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onScroll);
      clearTimeout(initialTimer);
      if (manualScrollTimeoutRef.current) {
        clearTimeout(manualScrollTimeoutRef.current);
      }
    };
  }, [sections, handleScroll]);

  // Support initial hash navigation (once on mount)
  const hasScrolledToHashRef = React.useRef(false);
  React.useEffect(() => {
    if (hasScrolledToHashRef.current) return;
    if (typeof window !== "undefined" && window.location.hash) {
      const hash = window.location.hash.replace("#", "");
      if (sections.some((s) => s.id === hash)) {
        hasScrolledToHashRef.current = true;
        const hashTimer = setTimeout(() => {
          scrollToSection(hash);
        }, 300);
        return () => clearTimeout(hashTimer);
      }
    }
  }, [sections, scrollToSection]);

  return {
    activeId,
    setActiveId: setSelectedId,
    readingProgress,
    scrollToSection,
  };
}

/** Top Reading Progress Bar */
export function ArticleProgressBar({ progress }: { progress: number }) {
  return (
    <div
      className="fixed top-0 left-0 right-0 z-[70] h-1 bg-border/40 pointer-events-none"
      role="progressbar"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full bg-primary transition-[width] duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export interface ArticleSidebarNavProps {
  sections: NavSectionItem[];
  activeId: string;
  readingProgress: number;
  onSelectSection: (id: string) => void;
  className?: string;
}

/** Desktop Sticky Table of Contents (Sidebar) */
export function ArticleSidebarNav({
  sections,
  activeId,
  readingProgress,
  onSelectSection,
  className,
}: ArticleSidebarNavProps) {
  return (
    <aside
      className={cn(
        "sticky top-6 rounded-2xl border border-border/80 bg-card/80 p-4 shadow-sm backdrop-blur-md",
        className,
      )}
    >
      <div className="mb-3.5 flex items-center justify-between border-b border-border/60 pb-2.5">
        <span className="flex items-center gap-2 text-xs font-bold text-foreground">
          <ListFilterIcon className="size-4 text-primary" />
          سرفصل‌های مقاله
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">
          {Math.round(readingProgress)}٪ خوانده شده
        </span>
      </div>

      <nav className="space-y-1">
        {sections.map((section, idx) => {
          const isActive = activeId === section.id;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onSelectSection(section.id)}
              className={cn(
                "group flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-right text-xs transition-all",
                isActive
                  ? "bg-primary/10 font-bold text-primary shadow-xs ring-1 ring-primary/20"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-mono transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground font-bold"
                    : "bg-muted text-muted-foreground group-hover:bg-muted-foreground/20",
                )}
              >
                {idx + 1}
              </span>
              <span className="leading-snug">{cleanSectionTitle(section.title)}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export interface ArticleMobileNavProps {
  sections: NavSectionItem[];
  activeId: string;
  onSelectSection: (id: string) => void;
  className?: string;
}

/** Mobile / Tablet Horizontal Sticky Navigation Bar */
export function ArticleMobileNav({
  sections,
  activeId,
  onSelectSection,
  className,
}: ArticleMobileNavProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());

  // Automatically center the active pill into view when activeId changes
  // Uses horizontal scrolling on the container ONLY to prevent scrolling ancestor window
  React.useEffect(() => {
    if (!activeId) return;
    const container = containerRef.current;
    const activeBtn = itemRefs.current.get(activeId);
    if (!container || !activeBtn) return;

    const containerRect = container.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();

    const currentBtnCenter = btnRect.left + btnRect.width / 2;
    const containerCenter = containerRect.left + containerRect.width / 2;
    const diff = currentBtnCenter - containerCenter;

    if (Math.abs(diff) > 4) {
      container.scrollBy({
        left: diff,
        behavior: "smooth",
      });
    }
  }, [activeId]);

  return (
    <div
      className={cn(
        "sticky top-[calc(4rem+env(safe-area-inset-top,0px))] z-30 -mx-4 border-y border-border/70 bg-card/95 px-4 py-2 shadow-xs backdrop-blur-md",
        className,
      )}
    >
      <div
        ref={containerRef}
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth"
      >
        {sections.map((section, idx) => {
          const isActive = activeId === section.id;
          const cleanTitle = cleanSectionTitle(section.title);
          return (
            <button
              key={section.id}
              ref={(el) => {
                if (el) itemRefs.current.set(section.id, el);
                else itemRefs.current.delete(section.id);
              }}
              type="button"
              onClick={() => onSelectSection(section.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-xs transition-all",
                isActive
                  ? "bg-primary font-bold text-primary-foreground shadow-xs ring-2 ring-primary/25"
                  : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {idx + 1}. {cleanTitle.split(" ").slice(0, 3).join(" ")}…
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface ArticleNavProps {
  sections: NavSectionItem[];
  className?: string;
  variant?: "all" | "sidebar" | "mobile";
  activeId?: string;
  readingProgress?: number;
  onSelectSection?: (id: string) => void;
  showProgressBar?: boolean;
}

/**
 * Composite Article Navigation Component
 * Can be used standalone or as part of a synchronized multi-view layout.
 */
export function ArticleNav({
  sections,
  className,
  variant = "all",
  activeId: controlledActiveId,
  readingProgress: controlledProgress,
  onSelectSection: controlledSelect,
  showProgressBar = true,
}: ArticleNavProps) {
  const internalSpy = useArticleScrollSpy(sections);

  const activeId = controlledActiveId ?? internalSpy.activeId;
  const readingProgress = controlledProgress ?? internalSpy.readingProgress;
  const onSelectSection = controlledSelect ?? internalSpy.scrollToSection;

  return (
    <>
      {showProgressBar && variant !== "mobile" && (
        <ArticleProgressBar progress={readingProgress} />
      )}

      {(variant === "all" || variant === "sidebar") && (
        <div className={variant === "all" ? "hidden lg:block" : undefined}>
          <ArticleSidebarNav
            sections={sections}
            activeId={activeId}
            readingProgress={readingProgress}
            onSelectSection={onSelectSection}
            className={className}
          />
        </div>
      )}

      {(variant === "all" || variant === "mobile") && (
        <ArticleMobileNav
          sections={sections}
          activeId={activeId}
          onSelectSection={onSelectSection}
          className={variant === "all" ? "lg:hidden" : className}
        />
      )}
    </>
  );
}
