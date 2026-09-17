"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Compass,
  Globe,
  Handshake,
  Headphones,
  HeartHandshake,
  MapPin,
  Smile,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";

import { useAgency } from "@/components/agency-provider";
import { SmoothScroll } from "@/components/landing/effects/smooth-scroll";
import {
  AuroraBackground,
  NoiseOverlay,
  ScrollProgress,
} from "@/components/landing/effects/ambient";
import {
  Counter,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from "@/components/landing/motion/primitives";
import { SiteNav } from "@/components/landing/site-nav";
import { SiteFooter } from "@/components/landing/sections/footer";
import { BackToTop } from "@/components/landing/back-to-top";
import { CTAButton, Eyebrow, SectionHeading } from "@/components/landing/ui/blocks";
import { useLandingContent } from "@/components/landing-content-provider";
import { HighlightTitle, resolveLandingIcon } from "@/lib/landing-icons";
import { resolveMediaUrl } from "@/utils/media";
import { toFa } from "@/components/landing/data/content";

const MISSION_PILLARS = [
  {
    title: "ماموریت ما",
    desc: "تجربهٔ خرید، فروش و اجاره را شفاف، سریع و امن کنیم تا هر تصمیم ملکی با اطمینان گرفته شود.",
    icon: Target,
    accent: "var(--chart-amber)",
  },
  {
    title: "چشم‌انداز ما",
    desc: "مرجع اعتماد بازار املاک باشیم؛ جایی که فناوری، تخصص مشاوران و استاندارد حقوقی در یک مسیر هم‌راستا شوند.",
    icon: Compass,
    accent: "var(--chart-emerald)",
  },
  {
    title: "تعهد ما",
    desc: "از اولین جستجو تا تحویل کلید کنار شما می‌مانیم و هر معامله را با دقت سندی و انسانی پیش می‌بریم.",
    icon: HeartHandshake,
    accent: "var(--brand-secondary)",
  },
] as const;

function AboutHero() {
  const { agency } = useAgency();
  const { content } = useLandingContent();
  const heroImg =
    resolveMediaUrl(content.hero?.backgroundImage) ??
    content.hero?.backgroundImage ??
    "/Images/939-1600x900.webp";

  return (
    <section className="relative isolate min-h-[88vh] overflow-hidden">
      <div className="absolute inset-0 -z-20">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroImg}
          alt=""
          className="size-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-background/35" />
        <div className="absolute inset-0 bg-gradient-to-l from-background/80 via-transparent to-background/40" />
      </div>
      <AuroraBackground variant="soft" className="opacity-40" />
      <NoiseOverlay />

      <div className="mx-auto flex min-h-[88vh] max-w-6xl flex-col justify-end px-4 pb-16 pt-36 sm:pb-24 sm:pt-40">
        <Reveal y={30}>
          <Eyebrow accent="var(--brand-secondary)">درباره ما</Eyebrow>
          <p className="mt-5 font-heading text-sm font-semibold tracking-[0.2em] text-primary sm:text-base">
            {agency.englishName || agency.shortName}
          </p>
          <h1 className="mt-3 max-w-3xl text-balance font-heading text-4xl font-extrabold leading-[1.15] tracking-tight text-foreground sm:text-5xl md:text-6xl">
            {agency.name}
          </h1>
          <p className="mt-5 max-w-xl text-pretty text-base leading-8 text-muted-foreground sm:text-lg">
            {agency.tagline ||
              "خرید، فروش و اجارهٔ املاک با استانداردی لوکس و حرفه‌ای"}
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <CTAButton href="/listings" size="lg">
              مشاهده املاک ویژه
            </CTAButton>
            <CTAButton href="#contact" variant="outline" size="lg" icon={false}>
              تماس با ما
            </CTAButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function StorySection() {
  const { agency } = useAgency();

  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/4 top-10 h-72 w-72 rounded-full bg-[var(--brand-primary)] opacity-[0.07] blur-[120px]" />
        <div className="absolute bottom-0 right-1/5 h-64 w-64 rounded-full bg-[var(--chart-amber)] opacity-10 blur-[100px]" />
      </div>

      <div className="mx-auto grid max-w-6xl gap-12 px-4 lg:grid-cols-12 lg:items-center lg:gap-16">
        <Reveal className="lg:col-span-5">
          <SectionHeading
            align="start"
            eyebrow="داستان ما"
            eyebrowAccent="var(--brand-secondary)"
            title={
              <>
                خانه‌ای که پیدا می‌کنید،{" "}
                <span className="text-primary">نتیجهٔ یک استاندارد</span> است
              </>
            }
            description={`در ${agency.shortName || agency.name} باور داریم معاملهٔ ملک نباید مبهم، پراکنده یا پرریسک باشد. ما جستجو، مشاوره، بازدید و انتقال سند را در یک مسیر منسجم جمع کرده‌ایم.`}
          />
        </Reveal>

        <div className="space-y-5 lg:col-span-7">
          {MISSION_PILLARS.map((item, i) => (
            <Reveal key={item.title} delay={0.08 * (i + 1)} y={18}>
              <div className="flex gap-4 border-r-2 border-border/70 pr-5 sm:gap-5 sm:pr-6">
                <span
                  className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    background: `color-mix(in oklab, ${item.accent} 14%, transparent)`,
                    color: item.accent,
                  }}
                >
                  <item.icon className="size-5" />
                </span>
                <div>
                  <h3 className="font-heading text-lg font-bold tracking-tight text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground sm:text-base">
                    {item.desc}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function ValuesSection() {
  const { content } = useLandingContent();
  const why = content.why;
  const items = why.items?.slice(0, 6) ?? [];

  if (items.length === 0) return null;

  return (
    <section className="relative overflow-hidden border-y border-border/50 bg-muted/20 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow="ارزش‌های ما"
            eyebrowAccent="var(--chart-emerald)"
            title={
              <HighlightTitle
                title="چیزی که هر روز برایش کار می‌کنیم"
                highlight="هر روز"
                accent="var(--chart-emerald)"
              />
            }
            description={why.description}
          />
        </Reveal>

        <StaggerGroup
          className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          stagger={0.07}
        >
          {items.map(({ title, desc, icon, accent }) => {
            const Icon = resolveLandingIcon(icon);
            return (
              <StaggerItem key={title}>
                <div className="group h-full">
                  <div className="flex h-full flex-col gap-4">
                    <span
                      className="flex size-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110"
                      style={{
                        background: `color-mix(in oklab, ${accent} 14%, transparent)`,
                        color: accent,
                      }}
                    >
                      <Icon className="size-6" />
                    </span>
                    <h3 className="font-heading text-lg font-bold tracking-tight text-foreground">
                      {title}
                    </h3>
                    <p className="text-sm leading-7 text-muted-foreground">{desc}</p>
                    <div
                      className="mt-auto h-px w-12 transition-all duration-500 group-hover:w-full"
                      style={{
                        background: `linear-gradient(to left, ${accent}, transparent)`,
                      }}
                    />
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}

const STAT_ICONS: LucideIcon[] = [Building2, Users, Handshake, Smile];

function resolveStatIcon(label: string, index: number): LucideIcon {
  if (label.includes("ملک")) return Building2;
  if (label.includes("مشتری راضی") || (label.includes("مشتری") && !label.includes("رضایت")))
    return Users;
  if (label.includes("معامله")) return Handshake;
  if (label.includes("رضایت")) return Smile;
  return STAT_ICONS[index % STAT_ICONS.length] ?? Building2;
}

function StatsSection() {
  const { content } = useLandingContent();
  const stats = content.analytics?.stats ?? [];
  if (stats.length === 0) return null;

  return (
    <section className="relative overflow-hidden py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-4 lg:gap-6">
            {stats.map((s, i) => {
              const Icon = resolveStatIcon(s.label, i);
              return (
                <div
                  key={s.label}
                  dir="ltr"
                  className="flex items-center justify-center gap-2.5 lg:justify-start"
                >
                  <span
                    className="flex size-11 shrink-0 items-center justify-center rounded-2xl sm:size-12"
                    style={{
                      background: `color-mix(in oklab, ${s.color} 14%, transparent)`,
                      color: s.color,
                    }}
                  >
                    <Icon className="size-5 sm:size-6" />
                  </span>
                  <div className="min-w-0 text-start" dir="rtl">
                    <p
                      className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl"
                      style={{ color: s.color }}
                    >
                      <Counter
                        value={s.value}
                        suffix={s.suffix}
                        delay={0.1 * i}
                      />
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                      {s.label}
                    </p>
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

function TeamPreview() {
  const { content } = useLandingContent();
  const agents = content.agents;
  const team = (agents.items ?? []).slice(0, 3);

  if (team.length === 0) return null;

  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              align="start"
              eyebrow={agents.eyebrow || "تیم ما"}
              eyebrowAccent="var(--chart-amber)"
              title={
                <HighlightTitle
                  title={agents.title || "مشاورانی که کنار شما هستند"}
                  highlight={agents.titleHighlight}
                  accent="var(--chart-amber)"
                />
              }
              description={agents.description}
            />
            <Link
              href="/#agents"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              مشاهده همه مشاوران
              <ArrowLeft className="size-3.5" />
            </Link>
          </div>
        </Reveal>

        <StaggerGroup
          className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3"
          stagger={0.08}
        >
          {team.map((a) => {
            const avatarSrc = resolveMediaUrl(a.avatar) ?? a.avatar;
            return (
              <StaggerItem key={a.id}>
                <article className="group">
                  <div className="relative mb-4 aspect-[4/5] overflow-hidden rounded-2xl bg-muted">
                    {avatarSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarSrc}
                        alt={a.name}
                        className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center text-3xl font-bold text-muted-foreground">
                        {a.name.slice(0, 1)}
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/90 via-background/40 to-transparent p-4 pt-16">
                      <h3 className="font-heading text-base font-bold text-foreground">
                        {a.name}
                      </h3>
                      <p className="text-xs" style={{ color: a.accent }}>
                        {a.role}
                      </p>
                    </div>
                  </div>
                  {a.rating > 0 ? (
                    <p className="text-xs text-muted-foreground">
                      امتیاز {toFa(+a.rating.toFixed(1))}
                      {a.experience ? ` · ${a.experience}` : ""}
                    </p>
                  ) : null}
                </article>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}

function ContactSection() {
  const { agency } = useAgency();
  const rows = [
    agency.address
      ? { icon: MapPin, label: agency.address, href: undefined as string | undefined }
      : null,
    agency.phone
      ? {
          icon: Headphones,
          label: agency.phone,
          href: `tel:${agency.phone.replace(/[^\d+]/g, "")}`,
        }
      : null,
    agency.supportEmail || agency.email
      ? {
          icon: Globe,
          label: agency.supportEmail || agency.email,
          href: `mailto:${agency.supportEmail || agency.email}`,
        }
      : null,
  ].filter(Boolean) as { icon: typeof MapPin; label: string; href?: string }[];

  return (
    <section id="contact" className="relative scroll-mt-28 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] border border-border/60 bg-card px-6 py-14 shadow-2xl shadow-black/5 sm:px-12 sm:py-16">
            <AuroraBackground variant="soft" />
            <NoiseOverlay />
            <div className="relative z-10 grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <Eyebrow accent="var(--brand-secondary)">همراهی نزدیک</Eyebrow>
                <h2 className="mt-5 text-balance font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                  آماده‌ایم از جستجو تا کلید، کنار شما باشیم
                </h2>
                <p className="mt-4 max-w-xl text-pretty text-base leading-8 text-muted-foreground">
                  برای مشاورهٔ رایگان، هماهنگی بازدید یا ثبت ملک خودتان با ما در تماس باشید.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <CTAButton href="/listings" size="lg">
                    جستجوی املاک
                  </CTAButton>
                  <CTAButton href="/" variant="outline" size="lg" icon={false}>
                    <span className="inline-flex items-center gap-1.5">
                      <ArrowRight className="size-4" />
                      بازگشت به صفحه اصلی
                    </span>
                  </CTAButton>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-5">
                {rows.map((row) => {
                  const Inner = (
                    <>
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted/60 text-foreground">
                        <row.icon className="size-4" />
                      </span>
                      <span className="text-sm leading-6 text-foreground">{row.label}</span>
                    </>
                  );
                  return row.href ? (
                    <a
                      key={row.label}
                      href={row.href}
                      className="flex items-start gap-3 rounded-xl border border-border/50 bg-background/50 p-4 transition-colors hover:border-foreground/15"
                    >
                      {Inner}
                    </a>
                  ) : (
                    <div
                      key={row.label}
                      className="flex items-start gap-3 rounded-xl border border-border/50 bg-background/50 p-4"
                    >
                      {Inner}
                    </div>
                  );
                })}
                {rows.length === 0 ? (
                  <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-background/50 p-4 text-sm text-muted-foreground">
                    <Building2 className="size-4" />
                    اطلاعات تماس به‌زودی تکمیل می‌شود.
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** Public About page — brand story, values, team, and contact. */
export function AboutPageView() {
  return (
    <SmoothScroll>
      <ScrollProgress />
      <SiteNav />
      <main className="relative">
        <AboutHero />
        <StorySection />
        <ValuesSection />
        <StatsSection />
        <TeamPreview />
        <ContactSection />
      </main>
      <SiteFooter />
      <BackToTop />
    </SmoothScroll>
  );
}
