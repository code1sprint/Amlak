"use client";

/**
 * Floating assistant launcher — cute robot that bobs at the bottom of the shell.
 */

import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";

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
  const toggle = useUIStore((s) => s.toggleAssistantOpen);
  const onAssistantPage = pathname === "/assistant" || pathname.startsWith("/assistant/");

  if (open || onAssistantPage) return null;

  return (
    <motion.button
      type="button"
      aria-label="دستیار هوشمند املاک بزرگ پالیز"
      title="دستیار هوشمند املاک بزرگ پالیز"
      onClick={toggle}
      initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.9 }}
      animate={
        reduceMotion
          ? { opacity: 1 }
          : {
              opacity: 1,
              y: [0, -8, 0],
              scale: 1,
            }
      }
      transition={
        reduceMotion
          ? { duration: 0.2 }
          : {
              opacity: { duration: 0.35 },
              scale: { duration: 0.35 },
              y: { duration: 2.8, repeat: Infinity, ease: "easeInOut" },
            }
      }
      whileHover={reduceMotion ? undefined : { scale: 1.06 }}
      whileTap={reduceMotion ? undefined : { scale: 0.96 }}
      className={cn(
        "fixed z-[55] flex size-[4.25rem] items-center justify-center rounded-full",
        // Physical bottom-left — opposite RTL sidebar, clear of drawer edge
        "bottom-5 left-5 sm:bottom-7 sm:left-7",
        "bg-background/90 shadow-[0_10px_30px_-8px_color-mix(in_oklab,var(--brand-primary)_45%,transparent)]",
        "ring-1 ring-border/70 backdrop-blur-md",
        "transition-shadow hover:shadow-[0_14px_36px_-8px_color-mix(in_oklab,var(--brand-primary)_55%,transparent)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      <span className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,color-mix(in_oklab,var(--brand-tint)_80%,transparent),transparent_55%)]" />
      <CuteRobotSvg className="relative size-12 drop-shadow-sm" />
    </motion.button>
  );
}
