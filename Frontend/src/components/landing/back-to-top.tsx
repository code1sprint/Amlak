"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { EASE } from "@/components/landing/motion/primitives";

const SHOW_AFTER_PX = 320;

/** Floating control that smoothly scrolls the page back to the top. */
export function BackToTop({ className }: { className?: string }) {
  const [visible, setVisible] = React.useState(false);
  const reduceMotion = useReducedMotion();

  React.useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > SHOW_AFTER_PX);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          type="button"
          aria-label="بازگشت به بالا"
          onClick={scrollTop}
          initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.94 }}
          transition={{ duration: 0.28, ease: EASE.out }}
          className={cn(
            "fixed bottom-5 left-4 z-40 flex size-11 items-center justify-center rounded-full border border-border/70 bg-card/90 text-foreground shadow-lg backdrop-blur-md transition-colors hover:border-foreground/20 hover:bg-card hover:text-foreground sm:bottom-7 sm:left-6",
            className,
          )}
        >
          <ArrowUp className="size-5" strokeWidth={2.25} />
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}
