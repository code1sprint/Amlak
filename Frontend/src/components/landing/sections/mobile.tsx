"use client";

import { Bell, Heart, MapPin, Search, Home, Star, Download, Apple } from "lucide-react";

import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal, Parallax } from "@/components/landing/motion/primitives";
import { MiniAreaChart } from "@/components/landing/mockup/charts";

function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-[32rem] w-[15rem] rounded-[2.75rem] border-[10px] border-foreground bg-card shadow-2xl shadow-black/30">
      {/* notch */}
      <div className="absolute left-1/2 top-0 z-10 h-6 w-28 -translate-x-1/2 rounded-b-2xl bg-foreground" />
      <div className="absolute inset-0 overflow-hidden rounded-[2rem]">{children}</div>
    </div>
  );
}

function PhoneScreen({ variant }: { variant: "discover" | "map" | "favorites" }) {
  return (
    <div className="flex h-full flex-col bg-background pt-8">
      {/* status bar */}
      <div className="flex items-center justify-between px-5 pb-2 text-[10px] text-muted-foreground">
        <span className="font-semibold">۹:۴۱</span>
        <span className="flex gap-1">
          <span className="size-2 rounded-full bg-foreground/40" />
          <span className="size-2 rounded-full bg-foreground/40" />
        </span>
      </div>

      {variant === "discover" && (
        <div className="flex flex-1 flex-col gap-2.5 px-3">
          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="text-[10px] text-muted-foreground">جستجوی ملک</p>
              <p className="text-sm font-bold text-foreground">خانهٔ بعدی شما</p>
            </div>
            <span className="relative flex size-8 items-center justify-center rounded-full bg-muted">
              <Bell className="size-3.5 text-muted-foreground" />
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-destructive" />
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-muted/60 px-2.5 py-2">
            <Search className="size-3.5 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground">جستجوی املاک…</span>
          </div>
          {/* featured card */}
          <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
            <div className="relative h-20 bg-gradient-to-br from-[var(--brand-primary)]/60 to-[var(--brand-secondary)]/60">
              <div className="landing-dotgrid absolute inset-0 opacity-30" />
              <span className="absolute right-2 top-2 rounded-full bg-background/85 px-1.5 py-0.5 text-[8px] font-semibold text-foreground">
                ویژه
              </span>
            </div>
            <div className="p-2">
              <p className="text-[10px] font-bold text-foreground">ویلا نیاوران</p>
              <p className="text-[9px] text-muted-foreground">۲۵ میلیارد · ۵ خواب</p>
            </div>
          </div>
          <div className="rounded-xl bg-card p-2 ring-1 ring-foreground/10">
            <p className="mb-1 text-[9px] text-muted-foreground">بازدید روزانه</p>
            <div className="h-12">
              <MiniAreaChart values={[4, 6, 5, 8, 7, 10, 12]} color="var(--chart-blue)" height={48} duration={1.2} />
            </div>
          </div>
        </div>
      )}

      {variant === "map" && (
        <div className="flex flex-1 flex-col px-3">
          <p className="mb-2 pt-1 text-sm font-bold text-foreground">نقشهٔ املاک</p>
          <div className="relative flex-1 overflow-hidden rounded-xl bg-muted/40 landing-dotgrid">
            {[
              [30, 35],
              [55, 50],
              [70, 30],
            ].map(([x, y], i) => (
              <span key={i} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
                <span
                  className="flex size-3 rounded-full ring-2 ring-background"
                  style={{ background: ["var(--chart-blue)", "var(--chart-emerald)", "var(--chart-amber)"][i] }}
                />
              </span>
            ))}
          </div>
        </div>
      )}

      {variant === "favorites" && (
        <div className="flex flex-1 flex-col gap-2 px-3">
          <p className="mb-1 pt-1 text-sm font-bold text-foreground">علاقه‌مندی‌ها</p>
          {["آپارتمان سعادت‌آباد", "ویلا فرمانیه", "دفتر میرداماد"].map((t, i) => (
            <div key={t} className="flex items-center gap-2 rounded-xl bg-card p-2 ring-1 ring-foreground/10">
              <span
                className="flex size-8 items-center justify-center rounded-lg text-white"
                style={{ background: ["var(--chart-blue)", "var(--chart-rose)", "var(--chart-emerald)"][i] }}
              >
                <Home className="size-3.5" />
              </span>
              <div className="flex-1">
                <p className="text-[10px] font-medium text-foreground">{t}</p>
                <p className="flex items-center gap-0.5 text-[9px] text-muted-foreground">
                  <Star className="size-2 fill-[var(--chart-amber)] text-[var(--chart-amber)]" /> {["۸٫۲", "۱۸", "۲۲"][i]} میلیارد
                </p>
              </div>
              <Heart className="size-3.5 fill-destructive text-destructive" />
            </div>
          ))}
        </div>
      )}

      {/* bottom nav */}
      <div className="mt-auto flex items-center justify-around border-t border-border/60 py-2.5">
        {[Home, MapPin, Heart, Bell].map((Icon, i) => (
          <span key={i} className={i === 0 ? "text-[var(--chart-blue)]" : "text-muted-foreground"}>
            <Icon className="size-4" />
          </span>
        ))}
      </div>
    </div>
  );
}

/** A faux QR-code built from a deterministic grid pattern. */
function QrPlaceholder({ className }: { className?: string }) {
  const cells = Array.from({ length: 121 }, (_, i) => {
    // pseudo-random but deterministic pattern
    const v = (i * 7 + (i % 5) * 13 + ((i * 3) % 11)) % 7;
    return v < 3;
  });
  return (
    <div className={className} aria-label="QR اپلیکیشن املاک پالیز" role="img">
      <div className="grid size-full grid-cols-11 gap-px rounded-lg bg-foreground p-1.5">
        {cells.map((on, i) => (
          <span key={i} className={on ? "rounded-[1px] bg-background" : "bg-transparent"} />
        ))}
      </div>
    </div>
  );
}

export function MobileSection() {
  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          {/* copy */}
          <Reveal>
            <SectionHeading
              align="start"
              eyebrow="اپلیکیشن موبایل"
              eyebrowAccent="var(--chart-violet)"
              title={
                <>
                  خانهٔ رویایی‌تان،{" "}
                  <span className="text-gradient-accent [--accent:var(--chart-violet)]">در جیب شما</span>
                </>
              }
              description="جستجو، بازدید و پیگیری املاک را هر زمان و هر کجا انجام دهید. اپلیکیشن املاک پالیز برای اندروید و iOS آمادهٔ دانلود است."
            />

            {/* feature pills */}
            <div className="mt-6 flex flex-wrap gap-2">
              {["جستجوی سریع", "بازدید مجازی", "اعلان لحظه‌ای", "ذخیرهٔ علاقه‌مندی‌ها"].map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-xs text-muted-foreground"
                >
                  <Star className="size-3 fill-[var(--chart-violet)] text-[var(--chart-violet)]" /> {t}
                </span>
              ))}
            </div>

            {/* download row */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <div className="flex gap-3">
                <a
                  href="#"
                  className="group inline-flex items-center gap-2.5 rounded-xl bg-foreground px-4 py-2.5 text-background transition-transform hover:-translate-y-0.5"
                >
                  <Apple className="size-5" />
                  <span className="flex flex-col leading-none">
                    <span className="text-[9px] opacity-80">دانلود از</span>
                    <span className="text-sm font-semibold">App Store</span>
                  </span>
                </a>
                <a
                  href="#"
                  className="group inline-flex items-center gap-2.5 rounded-xl bg-foreground px-4 py-2.5 text-background transition-transform hover:-translate-y-0.5"
                >
                  <Download className="size-5" />
                  <span className="flex flex-col leading-none">
                    <span className="text-[9px] opacity-80">دریافت از</span>
                    <span className="text-sm font-semibold">Google Play</span>
                  </span>
                </a>
              </div>

              {/* QR */}
              <div className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-card p-2">
                <QrPlaceholder className="size-14" />
                <span className="text-[11px] leading-tight text-muted-foreground">
                  با دوربین <br /> گوشی اسکن کنید
                </span>
              </div>
            </div>
          </Reveal>

          {/* phones */}
          <div className="relative flex h-[34rem] items-center justify-center">
            <Parallax speed={0.12} className="absolute right-[14%] top-4 z-20 rotate-[-8deg]">
              <PhoneFrame>
                <PhoneScreen variant="discover" />
              </PhoneFrame>
            </Parallax>
            <div className="relative z-30">
              <PhoneFrame>
                <PhoneScreen variant="favorites" />
              </PhoneFrame>
            </div>
            <Parallax speed={0.16} className="absolute left-[14%] bottom-4 z-10 rotate-[8deg]">
              <PhoneFrame>
                <PhoneScreen variant="map" />
              </PhoneFrame>
            </Parallax>
          </div>
        </div>
      </div>
    </section>
  );
}
