"use client";

import { ArrowLeft } from "lucide-react";

import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/motion/primitives";
import { CATEGORIES } from "@/components/landing/data/content";

export function CategoriesSection() {
  return (
    <section id="categories" className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-10 h-72 w-72 -translate-x-1/2 rounded-full bg-[var(--chart-violet)] opacity-10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow="دسته‌بندی املاک"
            eyebrowAccent="var(--chart-violet)"
            title={
              <>
                بر اساس{" "}
                <span className="text-gradient-accent [--accent:var(--chart-violet)]">نیاز شما</span> انتخاب کنید
              </>
            }
            description="از آپارتمان‌های مدرن تا ویلاهای لوکس و فرصت‌های سرمایه‌گذاری؛ دسته‌بندی هوشمند، جستجو را آسان می‌کند."
          />
        </Reveal>

        <StaggerGroup
          className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
          stagger={0.06}
        >
          {CATEGORIES.map(({ label, count, icon: Icon, accent }) => (
            <StaggerItem key={label} className="group h-full">
              <a
                href="#featured"
                className="landing-gradient-border relative flex h-full flex-col items-start gap-4 overflow-hidden rounded-2xl border border-border/60 bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/15 hover:shadow-xl hover:shadow-black/5"
                style={{ ["--accent" as string]: accent }}
              >
                {/* decorative blurred glow */}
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
                <div className="mt-auto">
                  <h3 className="font-heading text-base font-bold tracking-tight text-foreground">{label}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">{count}</p>
                </div>
                <span
                  className="absolute bottom-4 left-4 flex size-7 translate-y-2 items-center justify-center rounded-full bg-foreground text-background opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"
                  aria-hidden
                >
                  <ArrowLeft className="size-3.5" />
                </span>
              </a>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
