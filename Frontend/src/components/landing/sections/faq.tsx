"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlusIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal } from "@/components/landing/motion/primitives";
import { FAQ } from "@/components/landing/data/content";

export function FaqSection() {
  const [open, setOpen] = React.useState<number | null>(0);

  return (
    <section id="faq" className="relative overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-3xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow="سؤالات متداول"
            eyebrowAccent="var(--chart-blue)"
            title={
              <>
                هر آنچه پیش از{" "}
                <span className="text-gradient-accent [--accent:var(--chart-blue)]">انتخاب</span> باید بدانید
              </>
            }
            description="پاسخ پرسش‌های رایج دربارهٔ جستجو، بازدید، معامله و ثبت ملک در املاک پالیز را اینجا بیابید."
          />
        </Reveal>

        <Reveal delay={0.1} className="mt-12">
          <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/60 bg-card">
            {FAQ.map((item, i) => {
              const isOpen = open === i;
              return (
                <div key={i}>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start transition-colors hover:bg-muted/40"
                  >
                    <span className={cn("text-sm font-semibold transition-colors sm:text-base", isOpen ? "text-foreground" : "text-foreground/90")}>
                      {item.q}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 135 : 0 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", isOpen ? "bg-[var(--chart-blue)]/10 text-[var(--chart-blue)]" : "bg-muted text-muted-foreground")}
                    >
                      <PlusIcon className="size-4" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-5 text-sm leading-7 text-muted-foreground">{item.a}</p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
