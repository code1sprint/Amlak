"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Star, Quote, ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { SectionHeading, Marquee } from "@/components/landing/ui/blocks";
import { Reveal } from "@/components/landing/motion/primitives";
import { useLandingContent } from "@/components/landing-content-provider";
import { HighlightTitle } from "@/lib/landing-icons";
import type { LandingTestimonial } from "@/types";

const COLORS = ["var(--chart-blue)", "var(--chart-violet)", "var(--chart-emerald)", "var(--chart-amber)", "var(--chart-rose)"];

function FeaturedSlider({ items }: { items: LandingTestimonial[] }) {
  const [index, setIndex] = React.useState(0);
  const [dir, setDir] = React.useState(1);
  const count = items.length || 1;
  const reduce = useReducedMotion();

  const go = React.useCallback(
    (next: number) => {
      setDir(next > index || (index === count - 1 && next === 0) ? 1 : -1);
      setIndex((next + count) % count);
    },
    [count, index],
  );

  React.useEffect(() => {
    if (reduce || items.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 5500);
    return () => clearInterval(id);
  }, [count, items.length, reduce]);

  const t = items[index];
  if (!t) return null;
  const color = COLORS[index % COLORS.length];

  return (
    <div className="relative mx-auto max-w-3xl">
      <div className="relative overflow-hidden rounded-[2rem] border border-border/60 bg-card p-8 shadow-xl shadow-black/5 sm:p-12">
        <Quote className="size-10" style={{ color }} />

        <div className="relative mt-4 min-h-[10rem]">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.figure
              key={index}
              custom={dir}
              initial={{ opacity: 0, x: dir * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -24 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <blockquote className="text-pretty text-lg font-medium leading-9 text-foreground sm:text-xl">
                «{t.quote}»
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-4">
                <span
                  className="flex size-14 items-center justify-center rounded-full bg-cover bg-center text-base font-bold text-white shadow-md ring-2 ring-background"
                  style={{ background: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color} 60%, black))` }}
                >
                  {t.name.charAt(0)}
                </span>
                <div className="flex-1">
                  <p className="font-heading text-base font-bold text-foreground">{t.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {t.role} · {t.city}
                  </p>
                </div>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="size-4 fill-[var(--chart-amber)] text-[var(--chart-amber)]" />
                  ))}
                </div>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        <div className="mt-8 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {items.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`نظر ${i + 1}`}
                onClick={() => go(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === index ? "w-6 bg-foreground" : "w-1.5 bg-border hover:bg-muted-foreground/50",
                )}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="قبلی"
              onClick={() => go(index - 1)}
              className="flex size-9 items-center justify-center rounded-full border border-border/60 bg-card text-foreground transition-colors hover:bg-muted"
            >
              <ChevronRight className="size-4" />
            </button>
            <button
              type="button"
              aria-label="بعدی"
              onClick={() => go(index + 1)}
              className="flex size-9 items-center justify-center rounded-full border border-border/60 bg-card text-foreground transition-colors hover:bg-muted"
            >
              <ChevronLeft className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniCard({ quote, name, role, index }: { quote: string; name: string; role: string; rating: number; index: number }) {
  const color = COLORS[index % COLORS.length];
  return (
    <figure className="mx-2 flex w-[20rem] shrink-0 flex-col rounded-2xl border border-border/60 bg-card p-5 transition-shadow duration-300 hover:shadow-xl hover:shadow-black/5">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className="size-3 fill-[var(--chart-amber)] text-[var(--chart-amber)]" />
        ))}
      </div>
      <blockquote className="mt-3 line-clamp-3 flex-1 text-sm leading-7 text-foreground">{quote}</blockquote>
      <figcaption className="mt-4 flex items-center gap-2.5 border-t border-border/60 pt-3">
        <span className="flex size-8 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: color }}>
          {name.charAt(0)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-foreground">{name}</p>
          <p className="truncate text-[11px] text-muted-foreground">{role}</p>
        </div>
      </figcaption>
    </figure>
  );
}

export function TestimonialsSection() {
  const { content } = useLandingContent();
  const section = content.testimonials;
  const items = section.items ?? [];
  const half = Math.ceil(items.length / 2) || 1;
  const row1 = items.slice(0, half);
  const row2 = items.slice(half).concat(items.slice(0, 1));

  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow={section.eyebrow}
            eyebrowAccent="var(--chart-amber)"
            title={
              <HighlightTitle
                  title={section.title}
                  highlight={section.titleHighlight}
                  accent="var(--chart-amber)"
                />
            }
            description={section.description}
          />
        </Reveal>
      </div>

      <Reveal delay={0.1} className="mt-14">
        <FeaturedSlider items={items} />
      </Reveal>

      <div className="mt-14 space-y-4">
        <Marquee duration={48}>
          {row1.map((t, i) => (
            <MiniCard key={t.name} {...t} index={i} />
          ))}
        </Marquee>
        <Marquee duration={54} reverse>
          {row2.map((t, i) => (
            <MiniCard key={t.name + i} {...t} index={i + 2} />
          ))}
        </Marquee>
      </div>
    </section>
  );
}
