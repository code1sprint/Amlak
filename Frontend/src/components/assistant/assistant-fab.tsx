"use client";

/**
 * Floating assistant launcher — cute robot that bobs at the bottom of the shell.
 */

import * as React from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";

function CuteRobotSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      {/* Antenna */}
      <circle cx="48" cy="8" r="4.5" fill="var(--brand-secondary)" />
      <path
        d="M48 12.5V22"
        stroke="var(--brand-secondary)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Head */}
      <rect
        x="18"
        y="22"
        width="60"
        height="48"
        rx="18"
        fill="var(--brand-primary)"
      />
      {/* Face plate */}
      <rect x="26" y="32" width="44" height="28" rx="12" fill="white" fillOpacity="0.95" />
      {/* Eyes */}
      <circle cx="38" cy="46" r="5" fill="var(--brand-primary)" />
      <circle cx="58" cy="46" r="5" fill="var(--brand-primary)" />
      <circle cx="39.5" cy="44.5" r="1.6" fill="white" />
      <circle cx="59.5" cy="44.5" r="1.6" fill="white" />
      {/* Smile */}
      <path
        d="M40 54c2.2 2.4 5.2 3.6 8 3.6s5.8-1.2 8-3.6"
        stroke="var(--brand-secondary)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Ears / cheeks */}
      <circle cx="18" cy="46" r="5" fill="var(--brand-secondary)" />
      <circle cx="78" cy="46" r="5" fill="var(--brand-secondary)" />
      {/* Body */}
      <rect
        x="28"
        y="72"
        width="40"
        height="28"
        rx="12"
        fill="var(--brand-secondary)"
      />
      {/* Chest light */}
      <circle cx="48" cy="84" r="5" fill="var(--brand-tint)" />
      <circle cx="48" cy="84" r="2.5" fill="white" fillOpacity="0.85" />
      {/* Arms */}
      <rect x="14" y="76" width="12" height="8" rx="4" fill="var(--brand-primary)" />
      <rect x="70" y="76" width="12" height="8" rx="4" fill="var(--brand-primary)" />
    </svg>
  );
}

export function AssistantFab() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const open = useUIStore((s) => s.assistantOpen);
  const onAssistantPage = pathname === "/assistant" || pathname.startsWith("/assistant/");

  const [hasOpenModal, setHasOpenModal] = React.useState(false);

  React.useEffect(() => {
    const checkModal = () => {
      const activeModal = Boolean(
        document.querySelector(
          '[data-slot="drawer-portal"], [data-slot="dialog-portal"], [data-slot="sheet-portal"], [data-slot="drawer-popup"], [data-slot="dialog-popup"]'
        ) ||
        document.documentElement.hasAttribute("data-base-ui-scroll-locked")
      );
      setHasOpenModal(activeModal);
    };

    checkModal();

    const observer = new MutationObserver(checkModal);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-base-ui-scroll-locked"],
    });

    return () => observer.disconnect();
  }, []);

  if (open || onAssistantPage) return null;

  const handleClick = () => {
    toast.info("دستیار هوشمند هنوز به صورت کامل توسعه پیدا نکرده است (به زودی)");
  };

  return (
    <AnimatePresence>
      {!hasOpenModal && (
        <motion.button
          key="assistant-fab"
          type="button"
          aria-label="دستیار هوشمند (به زودی)"
          title="دستیار هوشمند (به زودی)"
          onClick={handleClick}
          initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.9 }}
          animate={
            reduceMotion
              ? { opacity: 1 }
              : {
                  opacity: 1,
                  y: [0, -6, 0],
                  scale: 1,
                }
          }
          exit={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.8, y: 16, transition: { duration: 0.2 } }
          }
          transition={
            reduceMotion
              ? { duration: 0.2 }
              : {
                  opacity: { duration: 0.35 },
                  scale: { duration: 0.35 },
                  y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                }
          }
          whileHover={reduceMotion ? undefined : { scale: 1.04 }}
          whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          className={cn(
            "fixed z-30 flex size-[4.25rem] items-center justify-center rounded-full cursor-not-allowed select-none",
            // Physical bottom-left — opposite RTL sidebar, clear of drawer edge
            "bottom-5 left-5 sm:bottom-7 sm:left-7",
            "bg-background/90 shadow-[0_10px_25px_-8px_color-mix(in_oklab,var(--brand-primary)_35%,transparent)]",
            "ring-1 ring-border/70 backdrop-blur-md opacity-85",
            "transition-shadow hover:shadow-[0_12px_28px_-8px_color-mix(in_oklab,var(--brand-primary)_40%,transparent)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <span className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,color-mix(in_oklab,var(--brand-tint)_80%,transparent),transparent_55%)]" />
          <CuteRobotSvg className="relative size-12 drop-shadow-sm grayscale-[20%]" />
          <span className="absolute -top-1.5 -end-1.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm ring-2 ring-background">
            به زودی
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
