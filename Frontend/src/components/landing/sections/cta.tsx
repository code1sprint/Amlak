"use client";

import { ArrowLeft } from "lucide-react";

import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/motion/primitives";
import { CTAButton } from "@/components/landing/ui/blocks";
import { AuroraBackground, NoiseOverlay } from "@/components/landing/effects/ambient";
import { useLandingContent } from "@/components/landing-content-provider";
import { HighlightTitle, resolveLandingIcon } from "@/lib/landing-icons";

export function CtaSection() {
  const { content } = useLandingContent();
  const cta = content.cta;

  return (
    <section id="cta" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <StaggerGroup className="grid grid-cols-2 gap-4 lg:grid-cols-4" stagger={0.08}>
          {cta.cards.map(({ title, desc, href, icon, accent }) => {
            const Icon = resolveLandingIcon(icon);
            return (
              <StaggerItem key={title} className="h-full">
                <a
                  href={href}
                  className="group flex h-full flex-col gap-3 rounded-2xl border border-border/60 bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/15 hover:shadow-xl hover:shadow-black/5"
                >
                  <span
                    className="flex size-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110"
                    style={{ background: `color-mix(in oklab, ${accent} 14%, transparent)`, color: accent }}
                  >
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <p className="font-heading text-sm font-bold tracking-tight text-foreground">{title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
                  </div>
                  <ArrowLeft className="mt-auto size-4 translate-x-1 text-muted-foreground transition-all duration-300 group-hover:-translate-x-0 group-hover:text-foreground" />
                </a>
              </StaggerItem>
            );
          })}
        </StaggerGroup>

        <Reveal delay={0.1} className="mt-12 sm:mt-16">
          <div className="relative overflow-hidden rounded-[2rem] border border-border/60 bg-card px-6 py-16 text-center shadow-2xl shadow-black/10 sm:px-12 sm:py-20">
            <AuroraBackground variant="soft" />
            <NoiseOverlay />

            <div aria-hidden className="pointer-events-none absolute inset-0">
              {[
                { l: "12%", t: "20%", c: "var(--chart-blue)" },
                { l: "82%", t: "28%", c: "var(--chart-violet)" },
                { l: "22%", t: "75%", c: "var(--chart-emerald)" },
                { l: "75%", t: "72%", c: "var(--chart-amber)" },
              ].map((d, i) => (
                <span
                  key={i}
                  className="absolute size-2 rounded-full animate-landing-float"
                  style={{ left: d.l, top: d.t, background: d.c, animationDelay: `${i * 0.6}s` }}
                />
              ))}
            </div>

            <div className="relative z-10 mx-auto max-w-2xl">
              <h2 className="text-balance text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl md:text-5xl">
                <HighlightTitle
                  title={cta.title}
                  highlight={cta.titleHighlight}
                  accent="var(--chart-blue)"
                />
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-8 text-muted-foreground sm:text-lg">
                {cta.description}
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <CTAButton href={cta.primaryHref || "#featured"} size="lg">
                  {cta.primaryLabel}
                </CTAButton>
                <CTAButton href={cta.secondaryHref || "#agents"} variant="outline" size="lg" icon={false}>
                  {cta.secondaryLabel}
                </CTAButton>
              </div>
              <p className="mt-5 text-xs text-muted-foreground">{cta.footnote}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
