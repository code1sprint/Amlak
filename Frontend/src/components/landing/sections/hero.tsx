"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Search, Sparkles, Star, MapPin, Building2 } from "lucide-react";

import { CTAButton, Eyebrow } from "@/components/landing/ui/blocks";
import { Reveal, Counter } from "@/components/landing/motion/primitives";
import { AuroraBackground, GridBackdrop, NoiseOverlay } from "@/components/landing/effects/ambient";
import { MiniPropertyCard } from "@/components/landing/mockup/property-card";
import { useLandingContent } from "@/components/landing-content-provider";
import { resolveMediaUrl } from "@/utils/media";

const AVATAR_COLORS = [
  "var(--brand-primary)",
  "var(--brand-secondary)",
  "var(--chart-amber)",
  "var(--chart-emerald)",
];

/** Radial glow that softly follows the cursor across the hero stage. */
function CursorGlow() {
  const ref = React.useRef<HTMLDivElement>(null);
  const x = useMotionValue(50);
  const y = useMotionValue(50);
  const sx = useSpring(x, { stiffness: 120, damping: 20 });
  const sy = useSpring(y, { stiffness: 120, damping: 20 });
  const background = useTransform(
    [sx, sy],
    ([vx, vy]) =>
      `radial-gradient(380px circle at ${vx}% ${vy}%, color-mix(in oklab, var(--brand-secondary) 14%, transparent), transparent 70%)`,
  );

  React.useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      x.set(((e.clientX - r.left) / r.width) * 100);
      y.set(((e.clientY - r.top) / r.height) * 100);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [x, y]);

  return (
    <motion.div
      ref={ref}
      aria-hidden
      style={{ background }}
      className="pointer-events-none absolute inset-0 z-[1] hidden md:block"
    />
  );
}

/** Compact hero search bar with Buy/Rent tabs. */
function HeroSearch() {
  const router = useRouter();
  const { content } = useLandingContent();
  const hero = content.hero;
  const tabs = content.smartSearch.tabs?.length
    ? content.smartSearch.tabs
    : [
        { id: "buy", label: "خرید" },
        { id: "rent", label: "اجاره" },
      ];
  const [tab, setTab] = React.useState(tabs[0]?.id ?? "buy");
  const [place, setPlace] = React.useState("");
  const [typeQuery, setTypeQuery] = React.useState("");

  function goListings(extra?: { city?: string; type?: string; tab?: string }) {
    const q = new URLSearchParams();
    const nextTab = extra?.tab ?? tab;
    if (nextTab) q.set("tab", nextTab);
    const city = (extra?.city ?? place).trim();
    if (city) q.set("city", city);
    const type = (extra?.type ?? typeQuery).trim();
    if (type) q.set("type", type);
    const s = q.toString();
    router.push(s ? `/listings?${s}` : "/listings");
  }

  return (
    <div className="relative z-10 mx-auto mt-9 w-full max-w-3xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="overflow-hidden rounded-2xl border border-border/60 bg-card/80 shadow-xl shadow-black/5 backdrop-blur-xl"
      >
        <div className="flex items-center gap-1 border-b border-border/60 px-3 pt-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="relative rounded-t-lg px-4 py-2 text-sm font-medium transition-colors"
              style={{ color: tab === t.id ? "var(--foreground)" : "var(--muted-foreground)" }}
            >
              {tab === t.id ? (
                <motion.span
                  layoutId="hero-search-tab"
                  className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary"
                />
              ) : null}
              {t.label}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            goListings();
          }}
          className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center"
        >
          <label className="flex flex-1 items-center gap-2 rounded-xl bg-muted/50 px-3 py-2.5">
            <MapPin className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder={hero.searchPlaceholder1}
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
          <label className="flex flex-1 items-center gap-2 rounded-xl bg-muted/50 px-3 py-2.5">
            <Building2 className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={typeQuery}
              onChange={(e) => setTypeQuery(e.target.value)}
              placeholder={hero.searchPlaceholder2}
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
          <button
            type="submit"
            className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:shadow-md"
          >
            <Search className="size-4 transition-transform group-hover:scale-110" />
            {hero.searchButtonLabel}
          </button>
        </form>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.6 }}
        className="mt-3 flex flex-wrap items-center justify-center gap-2"
      >
        <span className="text-xs text-muted-foreground">{hero.popularLabel}</span>
        {hero.popularSearches.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => goListings({ city: s })}
            className="rounded-full border border-border/60 bg-card/50 px-2.5 py-1 text-xs text-muted-foreground backdrop-blur-sm transition-colors hover:border-foreground/20 hover:text-foreground"
          >
            {s}
          </button>
        ))}
      </motion.div>
    </div>
  );
}

export function HeroSection() {
  const { content } = useLandingContent();
  const hero = content.hero;
  const floating = hero.floatingCards ?? [];
  const backgroundSrc =
    resolveMediaUrl(hero.backgroundImage) ?? hero.backgroundImage;

  return (
    <section id="hero" className="relative overflow-hidden pt-32 pb-16 sm:pt-36 lg:pt-40">
      <AuroraBackground variant="hero" />
      <GridBackdrop />
      <NoiseOverlay />
      <CursorGlow />

      <div className="relative z-10 mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="flex justify-center"
          >
            <Eyebrow accent="var(--chart-violet)">
              <Sparkles className="size-3" />
              {hero.eyebrow}
            </Eyebrow>
          </motion.div>

          {/* Plain H1: visible in SSR for bots/GEO — motion must not start at opacity:0. */}
          <h1 className="mt-6 text-balance text-4xl font-bold leading-[1.12] tracking-tight text-foreground sm:text-5xl md:text-6xl lg:text-7xl">
            {hero.titleLine1}
            <br />
            <span className="text-gradient-accent [--accent:var(--brand-secondary)]">{hero.titleHighlight}</span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-8 text-foreground/80 sm:text-lg dark:text-muted-foreground"
          >
            {hero.subtitle}
          </motion.p>

          <HeroSearch />

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {AVATAR_COLORS.map((c, i) => (
                  <span
                    key={i}
                    className="flex size-8 items-center justify-center rounded-full border-2 border-background text-[10px] font-bold text-white"
                    style={{ background: c }}
                  >
                    {["ا", "م", "ل", "ک"][i]}
                  </span>
                ))}
              </div>
              <div className="flex flex-col items-center sm:items-start">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="size-3.5 fill-[var(--chart-amber)] text-[var(--chart-amber)]" />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{hero.trustLabel}</p>
              </div>
            </div>
          </motion.div>
        </div>

        <Reveal y={60} duration={1} delay={0.3} className="relative mt-14 sm:mt-16" amount={0.05}>
          <div className="relative mx-auto max-w-5xl [perspective:2200px]">
            <motion.div
              initial={{ rotateX: 14, scale: 0.96 }}
              animate={{ rotateX: 6, scale: 1 }}
              transition={{ duration: 1.1, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformStyle: "preserve-3d" }}
              className="relative"
            >
              <div
                aria-hidden
                className="absolute -inset-6 -z-10 rounded-[2rem] opacity-50 blur-3xl"
                style={{
                  background:
                    "radial-gradient(60% 60% at 50% 0%, color-mix(in oklab, var(--brand-secondary) 26%, transparent), transparent 70%)",
                }}
              />

              <div className="relative aspect-[16/9] overflow-hidden rounded-[1.5rem] border border-border/60 shadow-2xl shadow-black/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={backgroundSrc}
                  alt=""
                  width={1600}
                  height={900}
                  fetchPriority="high"
                  decoding="async"
                  className="size-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/20" />

                <div className="absolute right-4 top-4 flex items-center gap-2 rounded-full bg-background/85 px-3 py-1.5 text-xs font-medium text-foreground backdrop-blur-md">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-success" />
                  </span>
                  {hero.liveBadge}
                </div>

                <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-6 text-center sm:flex-row sm:justify-between sm:p-8">
                  <div className="text-white">
                    <p className="text-lg font-bold sm:text-xl">{hero.bannerTitle}</p>
                    <p className="text-xs text-white/80 sm:text-sm">{hero.bannerSubtitle}</p>
                  </div>
                  <CTAButton href={hero.bannerCtaHref || "#cta"} size="lg">
                    {hero.bannerCtaLabel}
                  </CTAButton>
                </div>
              </div>

              {floating[0] ? (
                <motion.div
                  initial={{ opacity: 0, x: 30, y: -10 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ duration: 0.9, delay: 1, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute -right-3 top-10 z-20 hidden animate-landing-float sm:block lg:-right-12"
                >
                  <MiniPropertyCard property={floating[0]} />
                </motion.div>
              ) : null}
              {floating[1] ? (
                <motion.div
                  initial={{ opacity: 0, x: -30, y: 10 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ duration: 0.9, delay: 1.2, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute -left-3 bottom-16 z-20 hidden animate-landing-float-slow sm:block lg:-left-14"
                >
                  <MiniPropertyCard property={floating[1]} />
                </motion.div>
              ) : null}
            </motion.div>
          </div>
        </Reveal>

        {hero.stats.length > 0 ? (
          <Reveal y={30} delay={0.2} className="mt-12">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur-md sm:gap-4 lg:grid-cols-4">
              {hero.stats.map((s) => (
                <div key={s.label} className="flex flex-col items-center gap-1 px-2 py-2 text-center">
                  <span className="flex items-center gap-1.5 font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                    <span className="size-1.5 rounded-full" style={{ background: s.color }} aria-hidden />
                    <Counter value={s.value} />
                  </span>
                  <span className="text-xs text-muted-foreground">{s.label}</span>
                </div>
              ))}
            </div>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
