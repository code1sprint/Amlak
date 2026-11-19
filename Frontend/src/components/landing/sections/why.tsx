"use client";

import { Check } from "lucide-react";
import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem, TiltCard } from "@/components/landing/motion/primitives";
import { useLandingContent } from "@/components/landing-content-provider";
import { HERO_STATS, toFa } from "@/components/landing/data/content";
import { HighlightTitle, resolveLandingIcon } from "@/lib/landing-icons";
import { cn } from "@/lib/utils";

/**
 * Bento footprints for 6 cards on lg:grid-cols-4 (3 rows × 4 cols = 12 cells):
 *   [ 0 hero 2×2 ][ 1 ][ 2 ]
 *   [            ][ 3 wide  ]
 *   [ 4 wide     ][ 5 wide  ]
 * sm (2-col): hero+one wide full-width; tiles pair; last pair side-by-side.
 * mobile: single column, all spans collapse to 1.
 */
const BENTO = [
  { span: "sm:col-span-2 lg:col-span-2 lg:row-span-2", kind: "hero" as const },
  { span: "sm:col-span-1 lg:col-span-1", kind: "tile" as const },
  { span: "sm:col-span-1 lg:col-span-1", kind: "tile" as const },
  { span: "sm:col-span-2 lg:col-span-2", kind: "wide" as const },
  { span: "sm:col-span-1 lg:col-span-2", kind: "wide" as const },
  { span: "sm:col-span-1 lg:col-span-2", kind: "wide" as const },
] as const;

/** Reuse hero marketing inventory figure; label tuned for verification card. */
const HERO_TRUST_STAT = {
  value: `${toFa(HERO_STATS[0].value)}+`,
  label: "ملک بررسی‌شده",
} as const;

/** Compact verification checklist — tone matches why.desc / workflow / secondary. */
const HERO_TRUST_CHECKS = ["بررسی سند", "بازدید حضوری", "قیمت به‌روز"] as const;

export function WhySection() {
  const { content } = useLandingContent();
  const why = content.why;

  return (
    <section id="why" className="relative overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow={why.eyebrow}
            eyebrowAccent="var(--chart-emerald)"
            title={
              <HighlightTitle
                  title={why.title}
                  highlight={why.titleHighlight}
                  accent="var(--chart-emerald)"
                />
            }
            description={why.description}
          />
        </Reveal>

        <StaggerGroup
          className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:auto-rows-[minmax(11rem,auto)]"
          stagger={0.07}
        >
          {why.items.map(({ title, desc, icon, accent }, index) => {
            const Icon = resolveLandingIcon(icon);
            const bento = BENTO[index] ?? BENTO[1];
            const isHero = bento.kind === "hero";
            const isWide = bento.kind === "wide";

            return (
              <StaggerItem
                key={title}
                className={cn("group h-full min-h-0", bento.span)}
                style={{ transformStyle: "preserve-3d" }}
              >
                <TiltCard className="h-full" max={6}>
                  <div
                    className={cn(
                      "landing-gradient-border relative flex h-full rounded-2xl border border-border/60 bg-card transition-shadow duration-300 group-hover:shadow-xl group-hover:shadow-black/5",
                      isWide
                        ? "flex-col gap-4 p-6 sm:flex-row sm:items-start sm:gap-5"
                        : "flex-col p-6",
                      isHero && "lg:p-8",
                    )}
                    style={{ ["--accent" as string]: accent }}
                  >
                    <div
                      className={cn(
                        "flex shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110",
                        isHero ? "mb-6 size-14" : isWide ? "size-12 sm:mt-0.5" : "mb-5 size-12",
                      )}
                      style={{
                        background: `color-mix(in oklab, ${accent} 14%, transparent)`,
                        color: accent,
                        transform: "translateZ(40px)",
                      }}
                    >
                      <Icon className={isHero ? "size-7" : "size-6"} />
                    </div>

                    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                      <h3
                        className={cn(
                          "mb-2 font-heading font-bold tracking-tight text-foreground",
                          isHero ? "text-xl lg:text-2xl" : "text-lg",
                        )}
                        style={{ transform: "translateZ(28px)" }}
                      >
                        {title}
                      </h3>
                      <p
                        className={cn(
                          "leading-7 text-muted-foreground",
                          isHero ? "text-sm lg:text-base" : "text-sm",
                        )}
                        style={{ transform: "translateZ(18px)" }}
                      >
                        {desc}
                      </p>

                      {isHero ? (
                        <div
                          className="mt-5 flex flex-1 flex-col justify-end gap-4 lg:mt-8 lg:gap-5"
                          style={{ transform: "translateZ(14px)" }}
                        >
                          <div>
                            <p
                              className="font-heading text-4xl font-bold tracking-tight tabular-nums lg:text-5xl"
                              style={{ color: accent }}
                            >
                              {HERO_TRUST_STAT.value}
                            </p>
                            <p className="mt-1 text-sm font-medium text-muted-foreground">
                              {HERO_TRUST_STAT.label}
                            </p>
                          </div>

                          <ul className="flex flex-wrap gap-x-3 gap-y-2 lg:gap-x-4">
                            {HERO_TRUST_CHECKS.map((item) => (
                              <li
                                key={item}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/80 sm:text-[13px]"
                              >
                                <span
                                  className="flex size-4 shrink-0 items-center justify-center rounded-full"
                                  style={{
                                    background: `color-mix(in oklab, ${accent} 16%, transparent)`,
                                    color: accent,
                                  }}
                                  aria-hidden
                                >
                                  <Check className="size-2.5 stroke-[2.5]" />
                                </span>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <div className="mt-6 flex-1" />
                      )}

                      <div
                        className="mt-5 h-1 w-0 rounded-full transition-all duration-500 group-hover:w-full lg:mt-6"
                        style={{ background: `linear-gradient(to left, ${accent}, transparent)` }}
                      />
                    </div>
                  </div>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </StaggerGroup>

        <Reveal delay={0.1}>
          <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-border/50 bg-muted/30 p-4 lg:grid-cols-4">
            {why.secondary.map(({ icon, title, desc }) => {
              const Icon = resolveLandingIcon(icon);
              return (
                <div key={title} className="flex items-center gap-3 px-2 py-2">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card text-foreground ring-1 ring-foreground/10">
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{title}</p>
                    <p className="truncate text-xs text-muted-foreground">{desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
