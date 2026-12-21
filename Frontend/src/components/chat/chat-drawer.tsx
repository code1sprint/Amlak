"use client";

/**
 * Staff Colleague Chat as a shell drawer.
 *
 * Desktop (lg+): non-modal left drawer so the layout reads as three columns —
 * chat drawer | main panel | sidebar (RTL). Main content is inset via AppShell.
 * Mobile: modal bottom sheet with swipe handle.
 */

import * as React from "react";
import Link from "next/link";
import { Maximize2Icon, XIcon } from "lucide-react";

import { ChatShell } from "@/components/chat/chat-shell";
import { useAgency } from "@/components/agency-provider";
import { Badge } from "@/components/ui/badge";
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
import { useChatStore } from "@/store/chat-store";
import { usePermissionStore } from "@/store/permission-store";
import { PermissionAction, PermissionModule } from "@/constants";

const CHAT_DRAWER_WIDTH_MIN = 380;
const CHAT_DRAWER_WIDTH_MAX = 760;

function ChatResizeHandle() {
  const width = useChatStore((s) => s.chatDrawerWidth);
  const setWidth = useChatStore((s) => s.setChatDrawerWidth);
  const [dragging, setDragging] = React.useState(false);
  const dragRef = React.useRef<{ startX: number; startWidth: number } | null>(null);

  React.useEffect(() => {
    if (!dragging) return;

    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      // Drawer is on physical left: drag right → wider.
      setWidth(drag.startWidth + (e.clientX - drag.startX));
    };

    const onUp = () => {
      dragRef.current = null;
      setDragging(false);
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
  }, [dragging, setWidth]);

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="تغییر عرض چت همکاران"
      aria-valuemin={CHAT_DRAWER_WIDTH_MIN}
      aria-valuemax={CHAT_DRAWER_WIDTH_MAX}
      aria-valuenow={width}
      tabIndex={0}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        dragRef.current = { startX: e.clientX, startWidth: width };
        setDragging(true);
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
      }}
      className={cn(
        "absolute inset-y-3 -right-1 z-20 w-2 cursor-col-resize touch-none",
        "after:absolute after:inset-y-0 after:right-1 after:w-0.5 after:rounded-full after:transition-colors",
        "hover:after:bg-primary/50 focus-visible:outline-none focus-visible:after:bg-primary",
        dragging && "after:bg-primary",
      )}
    />
  );
}

export function ChatDrawer() {
  const { agency } = useAgency();
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canAccessChat = hasPermission(PermissionModule.CHAT, PermissionAction.VIEW);
  const open = useChatStore((s) => s.isChatDrawerOpen);
  const setOpen = useChatStore((s) => s.setChatDrawerOpen);
  const widthPx = useChatStore((s) => s.chatDrawerWidth);
  const totalUnread = useChatStore((s) => s.totalUnread);
  const isMobile = useIsMobile();

  React.useEffect(() => {
    if (!canAccessChat && open) {
      setOpen(false);
    }
  }, [canAccessChat, open, setOpen]);

  if (!canAccessChat) return null;

  function goToFullPage() {
    setOpen(false);
  }

  return (
    <Drawer
      open={open}
      onOpenChange={(isOpen) => setOpen(isOpen)}
      showSwipeHandle={isMobile}
      swipeDirection={isMobile ? "down" : "left"}
      modal={isMobile}
      disablePointerDismissal={!isMobile}
    >
      <DrawerContent
        className={
          isMobile
            ? "h-dvh max-h-dvh rounded-none border-0 p-0 data-[swipe-axis=y]:[--drawer-content-max-height:100dvh]"
            : cn(
                "data-[swipe-axis=x]:[--drawer-inset:var(--shell-gap)]",
                "data-[swipe-axis=x]:[--drawer-content-height:calc(100dvh-2*var(--shell-gap))]",
                "data-[swipe-axis=x]:[--drawer-content-width:var(--chat-drawer-width)]",
                "data-[swipe-axis=x]:sm:[--drawer-content-width:var(--chat-drawer-width)]",
                "data-[swipe-axis=x]:h-[calc(100dvh-2*var(--shell-gap))] data-[swipe-axis=x]:max-h-[calc(100dvh-2*var(--shell-gap))]",
                "data-[swipe-axis=x]:bg-card",
                "data-[swipe-direction=left]:rounded-[var(--shell-radius)]! data-[swipe-direction=left]:border! data-[swipe-direction=left]:border-border!",
                "data-[swipe-axis=x]:[--bleed:0px]",
                "overflow-hidden",
              )
        }
        style={
          {
            "--chat-drawer-width": `${widthPx}px`,
          } as React.CSSProperties
        }
      >
        {!isMobile ? <ChatResizeHandle /> : null}
        <DrawerHeader className="flex flex-row items-center justify-between gap-3 pb-3 text-right">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-2">
              <DrawerTitle>چت همکاران {agency.name}</DrawerTitle>
              {totalUnread > 0 && (
                <Badge variant="destructive" className="text-[10px] h-4.5 px-1.5 font-mono">
                  {totalUnread} پیام جدید
                </Badge>
              )}
            </div>
            <DrawerDescription className="text-xs">
              گفتگوی بلادرنگ، ارسال وویس، اسناد و کارت‌های ملکی
            </DrawerDescription>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              nativeButton={false}
              render={<Link href="/chat" onClick={goToFullPage} />}
              aria-label="صفحه کامل چت"
              title="صفحه کامل"
            >
              <Maximize2Icon className="h-4 w-4" />
            </Button>
            <DrawerClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="بستن چت"
                />
              }
            >
              <XIcon className="h-4 w-4" />
            </DrawerClose>
          </div>
        </DrawerHeader>

        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <ChatShell isCompact className="border-0 rounded-none shadow-none h-full flex-1" />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
