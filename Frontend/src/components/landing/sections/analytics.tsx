"use client";

import { TrendingUp } from "lucide-react";

import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem, Counter } from "@/components/landing/motion/primitives";
import { MiniAreaChart, MiniBarChart } from "@/components/landing/mockup/charts";
import { useLandingContent } from "@/components/landing-content-provider";
import { HighlightTitle } from "@/lib/landing-icons";

export function AnalyticsSection() {
  const { content } = useLandingContent();
  const a = content.analytics;

  return (
    <section id="stats" className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute right-1/4 top-10 h-72 w-72 rounded-full bg-[var(--chart-emerald)] opacity-10 blur-[120px]" />
        <div className="absolute left-1/4 bottom-10 h-72 w-72 rounded-full bg-[var(--chart-blue)] opacity-10 blur-[120px]" />
      </div>
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow={a.eyebrow}
            eyebrowAccent="var(--chart-emerald)"
            title={
              <HighlightTitle
                  title={a.title}
                  highlight={a.titleHighlight}
                  accent="var(--chart-emerald)"
                />
            }
            description={a.description}
          />
        </Reveal>

        <StaggerGroup className="mt-14 grid grid-cols-2 gap-4 lg:grid-cols-4" stagger={0.1}>
          {a.stats.map((s) => (
            <StaggerItem key={s.label}>
              <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card p-6">
                <div
                  aria-hidden
                  className="absolute -right-6 -top-6 size-24 rounded-full opacity-10 blur-2xl"
                  style={{ background: s.color }}
                />
                <p className="font-heading text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                  <Counter value={s.value} suffix={s.suffix} />
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{s.label}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>

        <Reveal delay={0.1}>
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border border-border/60 bg-card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-heading text-base font-bold tracking-tight text-foreground">{a.chartTitle}</h3>
                  <p className="text-sm text-muted-foreground">{a.chartSubtitle}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
                  <TrendingUp className="size-3.5" /> {a.chartTrend}
                </span>
              </div>
              <div className="h-52">
                <MiniAreaChart values={[20, 28, 24, 40, 36, 52, 48, 68]} color="var(--chart-blue)" height={208} duration={1.6} />
              </div>
            </div>
            <div className="rounded-2xl border border-border/60 bg-card p-5">
              <div className="mb-4">
                <h3 className="font-heading text-base font-bold tracking-tight text-foreground">{a.barTitle}</h3>
                <p className="text-sm text-muted-foreground">{a.barSubtitle}</p>
              </div>
              <div className="h-52">
                <MiniBarChart
                  values={[42, 58, 35, 70, 48, 64]}
                  colors={[
                    "var(--chart-blue)",
                    "var(--chart-emerald)",
                    "var(--chart-amber)",
                    "var(--chart-violet)",
                    "var(--chart-rose)",
                    "var(--chart-cyan)",
                  ]}
                  height={208}
                />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
