"use client";

import { ArrowLeft } from "lucide-react";

import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/motion/primitives";
import { useLandingContent } from "@/components/landing-content-provider";
import { HighlightTitle, resolveLandingIcon } from "@/lib/landing-icons";

export function CategoriesSection() {
  const { content } = useLandingContent();
  const cat = content.categories;

  return (
    <section id="categories" className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-10 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--chart-violet)] opacity-10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow={cat.eyebrow}
            eyebrowAccent="var(--chart-violet)"
            title={
              <HighlightTitle
                  title={cat.title}
                  highlight={cat.titleHighlight}
                  accent="var(--chart-violet)"
                />
            }
            description={cat.description}
          />
        </Reveal>

        <StaggerGroup
          className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
          stagger={0.06}
        >
          {cat.items.map(({ label, count, icon, accent }) => {
            const Icon = resolveLandingIcon(icon);
            return (
              <StaggerItem key={label} className="group h-full">
                <a
                  href="#featured"
                  className="landing-gradient-border relative flex h-full flex-col items-start gap-4 overflow-hidden rounded-2xl border border-border/60 bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/15 hover:shadow-xl hover:shadow-black/5"
                  style={{ ["--accent" as string]: accent }}
                >
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-15"
                    style={{ background: accent }}
                  />
                  <span
                    className="flex size-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110"
                    style={{ background: `color-mix(in oklab, ${accent} 14%, transparent)`, color: accent }}
                  >
                    <Icon className="size-6" />
                  </span>
                  <div>
                    <p className="font-heading text-base font-bold tracking-tight text-foreground">{label}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{count}</p>
                  </div>
                  <ArrowLeft className="mt-auto size-4 translate-x-1 text-muted-foreground transition-all duration-300 group-hover:-translate-x-0 group-hover:text-foreground" />
                </a>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}
