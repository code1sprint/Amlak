"use client";

import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem, TiltCard } from "@/components/landing/motion/primitives";
import { WHY_ITEMS, WHY_SECONDARY } from "@/components/landing/data/content";

export function WhySection() {
  return (
    <section id="why" className="relative overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow="چرا املاک پالیز؟"
            eyebrowAccent="var(--chart-emerald)"
            title={
              <>
                خرید و اجاره با{" "}
                <span className="text-gradient-accent [--accent:var(--chart-emerald)]">اطمینان کامل</span>
              </>
            }
            description="از تأیید اسناد تا پشتیبانی حقوقی و معاملهٔ امن؛ هر آنچه برای یک تجربهٔ بی‌دردسر املاک نیاز دارید، کنار شماست."
          />
        </Reveal>

        {/* feature cards */}
        <StaggerGroup className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" stagger={0.07}>
          {WHY_ITEMS.map(({ title, desc, icon: Icon, accent }) => (
            <StaggerItem key={title} className="group h-full" style={{ transformStyle: "preserve-3d" }}>
              <TiltCard className="h-full" max={6}>
                <div
                  className="landing-gradient-border relative flex h-full flex-col rounded-2xl border border-border/60 bg-card p-6 transition-shadow duration-300 group-hover:shadow-xl group-hover:shadow-black/5"
                  style={{ ["--accent" as string]: accent }}
                >
                  <div
                    className="mb-5 flex size-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110"
                    style={{ background: `color-mix(in oklab, ${accent} 14%, transparent)`, color: accent, transform: "translateZ(40px)" }}
                  >
                    <Icon className="size-6" />
                  </div>
                  <h3
                    className="mb-2 font-heading text-lg font-bold tracking-tight text-foreground"
                    style={{ transform: "translateZ(28px)" }}
                  >
                    {title}
                  </h3>
                  <p className="text-sm leading-7 text-muted-foreground" style={{ transform: "translateZ(18px)" }}>
                    {desc}
                  </p>

                  <div className="mt-6 flex-1" />
                  <div
                    className="h-1 w-0 rounded-full transition-all duration-500 group-hover:w-full"
                    style={{ background: `linear-gradient(to left, ${accent}, transparent)` }}
                  />
                </div>
              </TiltCard>
            </StaggerItem>
          ))}
        </StaggerGroup>

        {/* secondary compact features */}
        <Reveal delay={0.1}>
          <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-border/50 bg-muted/30 p-4 lg:grid-cols-4">
            {WHY_SECONDARY.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-center gap-3 px-2 py-2">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card text-foreground ring-1 ring-foreground/10">
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{title}</p>
                  <p className="truncate text-xs text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
