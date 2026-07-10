"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { MapPin, Layers, Navigation, ArrowLeft, Home } from "lucide-react";

import { cn } from "@/lib/utils";
import { SectionHeading, CTAButton } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem, Counter } from "@/components/landing/motion/primitives";
import { MAP_STATS, MAP_HOTSPOTS } from "@/components/landing/data/content";

const HEAT = [
  { x: "20%", y: "30%", color: "var(--chart-blue)", size: 180 },
  { x: "55%", y: "45%", color: "var(--chart-emerald)", size: 220 },
  { x: "75%", y: "28%", color: "var(--chart-amber)", size: 150 },
  { x: "35%", y: "70%", color: "var(--chart-rose)", size: 170 },
];

export function MapSection() {
  const [active, setActive] = React.useState<number | null>(0);

  return (
    <section id="map" className="relative overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* copy */}
          <div className="lg:col-span-4">
            <Reveal>
              <SectionHeading
                align="start"
                eyebrow="نقشهٔ تعاملی"
                eyebrowAccent="var(--chart-emerald)"
                title={
                  <>
                    محلهٔ بعدی‌تان را{" "}
                    <span className="text-gradient-accent [--accent:var(--chart-emerald)]">روی نقشه</span> ببینید
                  </>
                }
                description="مارکرهای پویا، خوشه‌بندی هوشمند و نقشهٔ حرارتی مناطق داغ بازار؛ مناسب‌ترین ملک را در چند ثانیه روی نقشه پیدا کنید."
              />
            </Reveal>

            <StaggerGroup className="mt-8 space-y-4" stagger={0.1}>
              {MAP_STATS.map((s) => (
                <StaggerItem key={s.label}>
                  <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-card px-4 py-3">
                    <span className="size-2.5 rounded-full" style={{ background: s.color }} />
                    <span className="text-sm text-muted-foreground">{s.label}</span>
                    <span className="ms-auto text-lg font-bold text-foreground">
                      <Counter value={s.value} />
                    </span>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>

            <Reveal delay={0.2}>
              <div className="mt-6 flex flex-wrap gap-2">
                {["نقشهٔ حرارتی", "خوشه‌بندی", "فیلتر منطقه", "مسیریابی"].map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-xs text-muted-foreground"
                  >
                    <MapPin className="size-3" /> {t}
                  </span>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.25}>
              <div className="mt-6">
                <CTAButton href="#featured" icon>
                  کاوش روی نقشه
                </CTAButton>
              </div>
            </Reveal>
          </div>

          {/* map canvas */}
          <Reveal className="lg:col-span-8" delay={0.1} amount={0.1}>
            <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl shadow-black/10">
              {/* header */}
              <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Layers className="size-4 text-[var(--chart-blue)]" />
                  نقشهٔ املاک تهران
                </div>
                <span className="flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                  <Navigation className="size-3" /> نمای پیش‌فرض
                </span>
              </div>

              {/* canvas */}
              <div className="relative h-[28rem] overflow-hidden bg-muted/30">
                <div className="landing-dotgrid absolute inset-0 opacity-60" />
                {/* heat blobs */}
                {HEAT.map((h, i) => (
                  <div
                    key={i}
                    aria-hidden
                    className="absolute rounded-full opacity-40 blur-3xl animate-landing-drift"
                    style={{ left: h.x, top: h.y, width: h.size, height: h.size, background: h.color, animationDelay: `${i * 2}s` }}
                  />
                ))}
                {/* roads */}
                <svg className="absolute inset-0 h-full w-full opacity-30" preserveAspectRatio="none">
                  <path d="M 0,40% Q 30%,30% 60%,50% T 100%,45%" stroke="var(--border)" strokeWidth="2" fill="none" />
                  <path d="M 20%,0 Q 30%,40% 25%,70% T 35%,100%" stroke="var(--border)" strokeWidth="2" fill="none" />
                  <path d="M 0,75% Q 40%,65% 70%,80% T 100%,72%" stroke="var(--border)" strokeWidth="1.5" fill="none" />
                </svg>

                {/* cluster chip (decorative) */}
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  whileInView={{ scale: 1, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.8, type: "spring", stiffness: 300, damping: 18 }}
                  className="absolute left-[18%] top-[58%] z-10 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-lg ring-4 ring-background"
                >
                  ۲۴
                </motion.div>

                {/* markers */}
                {MAP_HOTSPOTS.map((m, i) => (
                  <motion.button
                    key={i}
                    type="button"
                    className="group absolute z-20 -translate-x-1/2 -translate-y-1/2"
                    style={{ left: m.x, top: m.y }}
                    initial={{ scale: 0, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 + i * 0.12, type: "spring", stiffness: 300, damping: 18 }}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    aria-label={`منطقه ${m.label}`}
                  >
                    <span className="relative flex size-5">
                      <span
                        className={cn("absolute inline-flex h-full w-full rounded-full opacity-30", active === i && "animate-ping")}
                        style={{ background: m.color }}
                      />
                      <span
                        className="relative flex size-5 items-center justify-center rounded-full ring-2 ring-background transition-transform group-hover:scale-125"
                        style={{ background: m.color }}
                      >
                        <Home className="size-2.5 text-white" />
                      </span>
                    </span>

                    {/* live preview card on hover */}
                    {active === i ? (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        className="absolute bottom-7 left-1/2 z-30 w-44 -translate-x-1/2 rounded-xl border border-border/60 bg-card p-2.5 shadow-xl shadow-black/15"
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex size-8 items-center justify-center rounded-lg" style={{ background: `color-mix(in oklab, ${m.color} 16%, transparent)`, color: m.color }}>
                            <Home className="size-4" />
                          </span>
                          <div>
                            <p className="text-xs font-bold text-foreground">{m.label}</p>
                            <p className="text-[10px] text-muted-foreground">{m.count}</p>
                          </div>
                        </div>
                        <span className="mt-2 flex items-center justify-center gap-1 rounded-lg bg-primary py-1.5 text-[10px] font-medium text-primary-foreground">
                          مشاهده املاک <ArrowLeft className="size-3" />
                        </span>
                      </motion.div>
                    ) : null}
                  </motion.button>
                ))}

                {/* corner legend */}
                <div className="absolute bottom-3 right-3 rounded-xl border border-border/60 bg-background/85 px-3 py-2 text-[10px] text-muted-foreground backdrop-blur-md">
                  <div className="mb-1 font-semibold text-foreground">تراکم املاک</div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-10 rounded-full bg-gradient-to-l from-[var(--chart-rose)] via-[var(--chart-amber)] to-[var(--chart-blue)]" />
                  </div>
                  <div className="mt-1 flex justify-between"><span>کم</span><span>زیاد</span></div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

