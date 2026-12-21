"use client";

/**
 * Staff assistant as a shell drawer.
 *
 * Desktop (lg+): non-modal left drawer so the layout reads as three columns —
 * chatbot | main panel | sidebar (RTL). Main content is inset via AppShell.
 * Mobile: modal bottom sheet with swipe handle.
 */

import * as React from "react";
import Link from "next/link";
import { Maximize2Icon, XIcon } from "lucide-react";

import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { useAgency } from "@/components/agency-provider";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import {
  ASSISTANT_DRAWER_WIDTH_MAX,
  ASSISTANT_DRAWER_WIDTH_MIN,
  clampAssistantDrawerWidth,
  useUIStore,
} from "@/store/ui-store";

/** CSS length for AppShell inset — keep in sync with store width. */
export function assistantDrawerWidthCss(widthPx: number): string {
  return `${widthPx}px`;
}

function AssistantResizeHandle() {
  const width = useUIStore((s) => s.assistantDrawerWidth);
  const setWidth = useUIStore((s) => s.setAssistantDrawerWidth);
  const setResizing = useUIStore((s) => s.setAssistantResizing);
  const dragging = useUIStore((s) => s.assistantResizing);
  const dragRef = React.useRef<{ startX: number; startWidth: number } | null>(null);

  React.useEffect(() => {
    if (!dragging) return;

    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      // Drawer is on the physical left: drag right → wider.
      setWidth(drag.startWidth + (e.clientX - drag.startX));
    };

    const onUp = () => {
      dragRef.current = null;
      setResizing(false);
      document.body.style.removeProperty("cursor");
      document.body.style.removeProperty("user-select");
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragging, setResizing, setWidth]);

  // Re-clamp after viewport resize so width never exceeds ~55vw.
  React.useEffect(() => {
    const onResize = () => {
      const next = clampAssistantDrawerWidth(useUIStore.getState().assistantDrawerWidth);
      if (next !== useUIStore.getState().assistantDrawerWidth) {
        setWidth(next);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [setWidth]);

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="تغییر عرض دستیار"
      aria-valuemin={ASSISTANT_DRAWER_WIDTH_MIN}
      aria-valuemax={ASSISTANT_DRAWER_WIDTH_MAX}
      aria-valuenow={width}
      tabIndex={0}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        dragRef.current = { startX: e.clientX, startWidth: width };
        setResizing(true);
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 32 : 16;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          setWidth(width + step);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          setWidth(width - step);
        } else if (e.key === "Home") {
          e.preventDefault();
          setWidth(ASSISTANT_DRAWER_WIDTH_MIN);
        } else if (e.key === "End") {
          e.preventDefault();
          setWidth(ASSISTANT_DRAWER_WIDTH_MAX);
        }
      }}
      className={cn(
        // Physical right edge of the left-side drawer (meets main content).
        "absolute inset-y-3 -right-1 z-20 w-2 cursor-col-resize touch-none",
        "after:absolute after:inset-y-0 after:right-1 after:w-0.5 after:rounded-full after:transition-colors",
        "hover:after:bg-primary/50 focus-visible:outline-none focus-visible:after:bg-primary",
        dragging && "after:bg-primary",
      )}
    />
  );
}

export function AssistantDrawer() {
  const { agency } = useAgency();
  const assistantTitle = `دستیار هوشمند ${agency.shortName || agency.name}`;
  const open = useUIStore((s) => s.assistantOpen);
  const setOpen = useUIStore((s) => s.setAssistantOpen);
  const widthPx = useUIStore((s) => s.assistantDrawerWidth);
  const isMobile = useIsMobile();
  const widthCss = assistantDrawerWidthCss(widthPx);

  function goToFullPage() {
    setOpen(false);
  }

  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
      showSwipeHandle={isMobile}
      swipeDirection={isMobile ? "down" : "left"}
      modal={isMobile}
      disablePointerDismissal={!isMobile}
    >
      <DrawerContent
        className={
          isMobile
            ? "h-[min(92dvh,720px)] data-[swipe-axis=y]:[--drawer-content-max-height:92dvh]"
            : cn(
                // Floating desktop panel: inset + radius match shell chrome
                "data-[swipe-axis=x]:[--drawer-inset:var(--shell-gap)]",
                "data-[swipe-axis=x]:[--drawer-content-height:calc(100dvh-2*var(--shell-gap))]",
                "data-[swipe-axis=x]:[--drawer-content-width:var(--assistant-drawer-width)]",
                "data-[swipe-axis=x]:sm:[--drawer-content-width:var(--assistant-drawer-width)]",
                "data-[swipe-axis=x]:h-[calc(100dvh-2*var(--shell-gap))] data-[swipe-axis=x]:max-h-[calc(100dvh-2*var(--shell-gap))]",
                "data-[swipe-axis=x]:bg-card",
                // ! overrides base rounded-r-xl / border-r-only for a full floating card
                "data-[swipe-direction=left]:rounded-[var(--shell-radius)]! data-[swipe-direction=left]:border! data-[swipe-direction=left]:border-border!",
                "data-[swipe-axis=x]:[--bleed:0px]",
                "overflow-hidden",
              )
        }
        style={
          {
            "--assistant-drawer-width": widthCss,
          } as React.CSSProperties
        }
      >
        {!isMobile ? <AssistantResizeHandle /> : null}
        <DrawerHeader className="flex flex-row items-center justify-between gap-3 pb-3 text-right w-full min-w-0 shrink-0">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-2">
              <DrawerTitle>{assistantTitle}</DrawerTitle>
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                آنلاین
              </span>
            </div>
            <DrawerDescription className="text-xs">
              پرسش روی لید، فایل، معامله و پیگیری‌های قابل‌مشاهدهٔ شما
            </DrawerDescription>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              nativeButton={false}
              render={<Link href="/assistant" onClick={goToFullPage} />}
              aria-label="صفحه کامل دستیار"
              title="صفحه کامل"
            >
              <Maximize2Icon />
            </Button>
            <DrawerClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="بستن دستیار"
                />
              }
            >
              <XIcon />
            </DrawerClose>
          </div>
        </DrawerHeader>
        <div className="flex-1 min-h-0 min-w-0 w-full max-w-full overflow-hidden flex flex-col">
          <AssistantPanel variant="drawer" />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
