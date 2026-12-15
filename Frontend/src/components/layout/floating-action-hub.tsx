"use client";

/**
 * Desktop Floating Action Hub (Clockwise Radial Speed-Dial)
 *
 * Requirements:
 * - Hidden on mobile screens.
 * - Static "+" main icon (does not rotate on hover).
 * - On hover, sub-icons appear sequentially in a clockwise arc.
 * - Text labels only appear via sleek tooltips when hovering over each sub-icon.
 */

import * as React from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, MessageSquare } from "lucide-react";
import { toast } from "sonner";

import { useChatStore } from "@/store/chat-store";
import { useUIStore } from "@/store/ui-store";
import { usePermissionStore } from "@/store/permission-store";
import { PermissionAction, PermissionModule } from "@/constants";
import { cn } from "@/lib/utils";

/** Minimalist futuristic AI Assistant glyph */
function AssistantGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="6" width="18" height="13" rx="5" />
      <circle cx="8.5" cy="12.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="12.5" r="1.2" fill="currentColor" stroke="none" />
      <path d="M10 15.5c.6.4 1.3.6 2 .6s1.4-.2 2-.6" />
      <path d="M12 2v4" />
      <circle cx="12" cy="2" r="1" fill="currentColor" />
    </svg>
  );
}

export function FloatingActionHub() {
  const pathname = usePathname();
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canAccessChat = hasPermission(PermissionModule.CHAT, PermissionAction.VIEW);

  const onDedicatedPage =
    pathname === "/chat" ||
    pathname.startsWith("/chat/") ||
    pathname === "/assistant" ||
    pathname.startsWith("/assistant/");

  const setChatOpen = useChatStore((s) => s.setChatDrawerOpen);
  const totalUnread = useChatStore((s) => s.totalUnread);

  const setAssistantOpen = useUIStore((s) => s.setAssistantOpen);

  const [isHovered, setIsHovered] = React.useState(false);
  const [hoveredItem, setHoveredItem] = React.useState<"chat" | "assistant" | null>(null);
  const [hasOpenModal, setHasOpenModal] = React.useState(false);

  React.useEffect(() => {
    const checkModal = () => {
      const activeModal = Boolean(
        document.querySelector(
          '[data-slot="dialog-portal"], [data-slot="dialog-popup"]',
        ) || document.documentElement.hasAttribute("data-base-ui-scroll-locked"),
      );
      setHasOpenModal(activeModal);
    };

    checkModal();
    const observer = new MutationObserver(checkModal);
    // Portals mount as direct children of document.body, and Base UI toggles
    // data-base-ui-scroll-locked on <html>. Avoid subtree: true on body so
    // routine page/clock DOM updates don't trigger full-DOM queries.
    observer.observe(document.body, { childList: true, subtree: false });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-base-ui-scroll-locked"],
    });
    return () => observer.disconnect();
  }, []);

  if (onDedicatedPage || hasOpenModal) return null;

  const handleOpenChat = () => {
    setAssistantOpen(false);
    setChatOpen(true);
    setIsHovered(false);
    setHoveredItem(null);
  };

  const handleOpenAssistant = () => {
    setChatOpen(false);
    setAssistantOpen(true);
    setIsHovered(false);
    setHoveredItem(null);
  };

  return (
    // Desktop only: hidden on mobile per requirement
    <div
      className="hidden lg:block fixed bottom-7 left-7 z-40 select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setHoveredItem(null);
      }}
    >
      {/* Invisible hover bridge connecting the main button and radial sub-buttons */}
      {isHovered && (
        <div className="absolute -top-24 -right-8 -left-4 -bottom-4 pointer-events-auto" />
      )}

      <div className="relative">
        {/* Sub-Buttons (Radial Clockwise Fan-out) */}
        <AnimatePresence>
          {isHovered && (
            <>
              {/* Item 1: Colleague Chat (Only if permitted) */}
              {canAccessChat && (
                <motion.div
                  key="chat-action"
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.6 }}
                  animate={{ opacity: 1, x: 0, y: -64, scale: 1 }}
                  exit={{ opacity: 0, x: 0, y: 0, scale: 0.6 }}
                  transition={{
                    type: "spring",
                    stiffness: 450,
                    damping: 24,
                    delay: 0.04, // First in clockwise sequence
                  }}
                  className="absolute inset-0 flex items-center justify-center z-20 pointer-events-auto"
                  onMouseEnter={() => setHoveredItem("chat")}
                  onMouseLeave={() => setHoveredItem(null)}
                >
                  <div className="relative">
                    <motion.button
                      type="button"
                      onClick={handleOpenChat}
                      whileHover={{ scale: 1.12 }}
                      whileTap={{ scale: 0.92 }}
                      className={cn(
                        "relative flex size-11 items-center justify-center rounded-2xl cursor-pointer",
                        "bg-card/90 dark:bg-card/75 backdrop-blur-xl",
                        "border border-white/30 dark:border-white/15",
                        "shadow-[0_8px_20px_-4px_rgba(0,0,0,0.15)] dark:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.4)]",
                        "hover:border-primary/50 hover:shadow-[0_10px_24px_-4px_color-mix(in_oklab,var(--brand-primary)_30%,transparent)]",
                        "text-primary transition-colors",
                      )}
                      aria-label="چت همکاران"
                    >
                      <MessageSquare className="size-5" />
                      {totalUnread > 0 && (
                        <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white ring-2 ring-card font-mono">
                          {totalUnread > 99 ? "99+" : totalUnread}
                        </span>
                      )}
                    </motion.button>

                    {/* Tooltip on Hover */}
                    <AnimatePresence>
                      {hoveredItem === "chat" && (
                        <motion.div
                          initial={{ opacity: 0, x: -6, scale: 0.95 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={{ opacity: 0, x: -6, scale: 0.95 }}
                          transition={{ duration: 0.15 }}
                          className="absolute left-full top-1/2 -translate-y-1/2 ms-3 z-50 whitespace-nowrap pointer-events-none"
                          dir="rtl"
                        >
                          <div className="flex items-center gap-2  mb-8 rounded-xl bg-popover/95 backdrop-blur-md px-3 py-1.5 shadow-xl border border-border text-popover-foreground text-xs font-semibold">
                            <span>چت همکاران</span>
                            {totalUnread > 0 && (
                              <span className="rounded-full bg-primary/10 text-primary px-1.5 py-0.2 text-[10px] font-mono font-bold">
                                {totalUnread} پیام جدید
                              </span>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}

              {/* Item 2: AI Assistant (Position 2: Clockwise Step toward Right or centered if chat disabled) */}
              <motion.div
                key="assistant-action"
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.6 }}
                animate={{
                  opacity: 1,
                  x: canAccessChat ? 58 : 0,
                  y: canAccessChat ? -38 : -64,
                  scale: 1,
                }}
                exit={{ opacity: 0, x: 0, y: 0, scale: 0.6 }}
                transition={{
                  type: "spring",
                  stiffness: 450,
                  damping: 24,
                  delay: canAccessChat ? 0.12 : 0.04,
                }}
                className="absolute inset-0 flex items-center justify-center z-20 pointer-events-auto"
                onMouseEnter={() => setHoveredItem("assistant")}
                onMouseLeave={() => setHoveredItem(null)}
              >
                <div className="relative">
                  <motion.button
                    type="button"
                    onClick={handleOpenAssistant}
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.92 }}
                    className={cn(
                      "relative flex size-11 items-center justify-center rounded-2xl cursor-pointer",
                      "bg-card/90 dark:bg-card/75 backdrop-blur-xl",
                      "border border-white/30 dark:border-white/15",
                      "shadow-[0_8px_20px_-4px_rgba(0,0,0,0.15)] dark:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.4)]",
                      "hover:border-amber-500/50 hover:shadow-[0_10px_24px_-4px_rgba(245,158,11,0.25)]",
                      "text-amber-600 dark:text-amber-400 transition-colors",
                    )}
                    aria-label="دستیار هوشمند"
                  >
                    <AssistantGlyph className="size-5" />
                  </motion.button>

                  {/* Tooltip on Hover */}
                  <AnimatePresence>
                    {hoveredItem === "assistant" && (
                      <motion.div
                        initial={{ opacity: 0, x: -6, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -6, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-full top-1/2 -translate-y-1/2 ms-3 z-50 whitespace-nowrap pointer-events-none"
                        dir="rtl"
                      >
                        <div className="flex items-center gap-2 rounded-xl bg-popover/95 backdrop-blur-md px-3 py-1.5 shadow-xl border border-border text-popover-foreground text-xs font-semibold">
                          <span>دستیار هوشمند</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Main Static "+" Button */}
        <motion.button
          type="button"
          aria-label="منوی گفتگو و دستیار"
          className={cn(
            "relative flex size-13 items-center justify-center rounded-2xl cursor-pointer z-10",
            // Glassmorphic styling
            "bg-card/90 dark:bg-card/75 backdrop-blur-md",
            "border border-white/30 dark:border-white/12",
            "shadow-[0_10px_30px_-6px_rgba(0,0,0,0.15)] dark:shadow-[0_12px_32px_-6px_rgba(0,0,0,0.5)]",
            "hover:shadow-[0_14px_36px_-6px_color-mix(in_oklab,var(--brand-primary)_28%,transparent)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
            "transition-all duration-300",
            isHovered && "ring-2 ring-primary/30 border-primary/40",
          )}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {/* Ambient radial glow background */}
          <span className="pointer-events-none absolute inset-0 rounded-2xl bg-[radial-gradient(circle_at_35%_30%,color-mix(in_oklab,var(--brand-tint-strong)_70%,transparent),transparent_70%)]" />

          {/* Unread beacon pulse ring */}
          {totalUnread > 0 && !isHovered && (
            <span className="pointer-events-none absolute -inset-0.5 rounded-2xl bg-primary/20 animate-ping opacity-60" />
          )}

          {/* Static "+" Icon (Does not rotate on hover per user request) */}
          <Plus className="relative size-6 text-foreground/80 stroke-[2.3]" />

          {/* Global Unread Badge on main button */}
          {totalUnread > 0 && !isHovered && (
            <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-background font-mono shadow-sm">
              {totalUnread > 99 ? "99+" : totalUnread}
            </span>
          )}
        </motion.button>
      </div>
    </div>
  );
}
