"use client";

/**
 * Public landing listing detail — editorial, quiet, ownership-safe.
 * Uses only sanitized featured-card fields (no CRM id or exact address).
 */

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  MessageCircle,
  Phone,
  Ruler,
  Share2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAgency } from "@/components/agency-provider";
import { useLandingContent } from "@/components/landing-content-provider";
import { BackToTop } from "@/components/landing/back-to-top";
import { toFa } from "@/components/landing/data/content";
import { NoiseOverlay, ScrollProgress } from "@/components/landing/effects/ambient";
import { SmoothScroll } from "@/components/landing/effects/smooth-scroll";
import { PropertyCard } from "@/components/landing/mockup/property-card";
import { Reveal } from "@/components/landing/motion/primitives";
import { SiteFooter } from "@/components/landing/sections/footer";
import { SiteNav } from "@/components/landing/site-nav";
import { CTAButton, Eyebrow } from "@/components/landing/ui/blocks";
import {
  landingListingPath,
  listingEditorial,
  listingFacts,
  listingGallery,
  listingHighlights,
  listingShareText,
  similarLandingProperties,
} from "@/lib/landing-listing";
import { cn } from "@/lib/utils";
import type { AgencyProfile, LandingFeaturedProperty } from "@/types";
import { resolveMediaUrl } from "@/utils/media";

function whatsappHref(agency: AgencyProfile, property: LandingFeaturedProperty) {
  const raw = (agency.whatsapp || "").trim();
  if (!raw) return null;
  const text = encodeURIComponent(
    `سلام، دربارهٔ «${property.title}» در ${property.place} اطلاعات می‌خواستم.`,
  );
  if (raw.startsWith("http")) {
    const sep = raw.includes("?") ? "&" : "?";
    return `${raw}${sep}text=${text}`;
  }
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${text}`;
}

function telHref(agency: AgencyProfile) {
  const phone = (agency.phone || agency.mobile || "").trim();
  if (!phone) return null;
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

async function shareListing(property: LandingFeaturedProperty) {
  const path = landingListingPath(property.id);
  const url =
    typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
  const text = listingShareText(property);
  const payload = { title: property.title, text, url };

  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share(payload);
      return;
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return;
  }

  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast.success("لینک ملک کپی شد");
  } catch {
    toast.error("اشتراک‌گذاری ممکن نشد");
  }
}

function ListingHeroImage({
  property,
  src,
  onOpen,
}: {
  property: LandingFeaturedProperty;
  src?: string;
  onOpen?: () => void;
}) {
  const [failed, setFailed] = React.useState(false);
  const reduceMotion = useReducedMotion();
  const imgSrc = resolveMediaUrl(src) ?? (src?.trim() ? src.trim() : undefined);
  const showImage = Boolean(imgSrc) && !failed;

  React.useEffect(() => {
    setFailed(false);
  }, [imgSrc]);

  return (
    <div className="absolute inset-0">
      {showImage ? (
        <button
          type="button"
          onClick={onOpen}
          className="absolute inset-0 cursor-zoom-in overflow-hidden"
          aria-label="بزرگ‌نمایی تصویر"
        >
          <motion.img
            src={imgSrc}
            alt={property.title}
            initial={{ scale: reduceMotion ? 1 : 1.06 }}
            animate={{ scale: reduceMotion ? 1 : 1.14 }}
            transition={{
              duration: 26,
              repeat: reduceMotion ? 0 : Infinity,
              repeatType: "reverse",
              ease: "linear",
            }}
            className="size-full object-cover object-center"
            onError={() => setFailed(true)}
          />
        </button>
      ) : (
        <div
          className="flex size-full items-center justify-center"
          style={{
            background: `linear-gradient(145deg, color-mix(in oklab, ${property.accent} 42%, #14110f), color-mix(in oklab, ${property.accent} 12%, #0c0a09))`,
          }}
        >
          <span className="pointer-events-none select-none font-heading text-[22vw] font-black leading-none text-white/[0.07] sm:text-[9rem]">
            {property.type}
          </span>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/45 to-black/20" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-background/50 via-transparent to-transparent" />
      <NoiseOverlay className="opacity-[0.05]" />
    </div>
  );
}

function ImageLightbox({
  images,
  index,
  alt,
  onClose,
  onIndex,
}: {
  images: string[];
  index: number;
  alt: string;
  onClose: () => void;
  onIndex: (next: number) => void;
}) {
  const src = resolveMediaUrl(images[index]) ?? images[index];
  const hasMany = images.length > 1;

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (!hasMany) return;
      if (e.key === "ArrowLeft") onIndex((index + 1) % images.length);
      if (e.key === "ArrowRight") {
        onIndex((index - 1 + images.length) % images.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasMany, images.length, index, onClose, onIndex]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="گالری ملک"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/88 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="بستن"
        className="absolute left-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <X className="size-4" />
      </button>
      {hasMany ? (
        <>
          <button
            type="button"
            aria-label="عکس بعدی"
            onClick={(e) => {
              e.stopPropagation();
              onIndex((index + 1) % images.length);
            }}
            className="absolute right-4 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <ChevronRight className="size-5" />
          </button>
          <button
            type="button"
            aria-label="عکس قبلی"
            onClick={(e) => {
              e.stopPropagation();
              onIndex((index - 1 + images.length) % images.length);
            }}
            className="absolute left-4 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <ChevronLeft className="size-5" />
          </button>
        </>
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] max-w-full rounded-2xl object-contain shadow-2xl"
      />
      {hasMany ? (
        <p className="absolute bottom-5 text-xs text-white/70">
          {toFa(index + 1)} / {toFa(images.length)}
        </p>
      ) : null}
    </motion.div>
  );
}

function SpecCell({
  value,
  label,
  icon: Icon,
}: {
  value: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex flex-col gap-1.5 px-1 py-1 sm:px-2">
      <Icon className="size-4 text-muted-foreground" />
      <p className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
        {value}
      </p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

function InquiryCard({
  property,
  agency,
}: {
  property: LandingFeaturedProperty;
  agency: AgencyProfile;
}) {
  const phone = telHref(agency);
  const wa = whatsappHref(agency, property);
  const isSoldOrRented =
    property.isSold ||
    property.isRented ||
    property.status === "SOLD" ||
    property.status === "RENTED";

  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/80 shadow-xl shadow-black/5 backdrop-blur-md">
      <div
        className="h-1"
        style={{ background: property.accent }}
        aria-hidden
      />
      <div className="p-6 sm:p-7">
        {isSoldOrRented ? (
          <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs leading-6 text-rose-700 dark:text-rose-300">
            <p className="font-bold">این ملک واگذار گردیده است.</p>
            <p className="text-[11px] opacity-90">
              این فایل جهت اطلاع‌رسانی سوابق معاملات تا ۵ روز در سایت باقی می‌ماند و سپس به صورت خودکار حذف می‌گردد.
            </p>
          </div>
        ) : null}

        <p className="text-[11px] font-medium tracking-wide text-muted-foreground">
          {property.status === "اجاره" ? "اجارهٔ ماهانه" : "قیمت فروش"}
        </p>
        <p className="mt-1 font-heading text-2xl font-extrabold tracking-tight text-foreground">
          {property.price}
        </p>
        {property.subPrice ? (
          <p className="mt-1 text-sm text-muted-foreground">{property.subPrice}</p>
        ) : null}

        {property.consultantName ? (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-border/60 bg-muted/40 px-3.5 py-2.5 text-xs">
            <span className="text-[11px] text-muted-foreground">مشاور مسئول پرونده:</span>
            <span className="font-semibold text-foreground">{property.consultantName}</span>
          </div>
        ) : null}

        <p className="mt-3 text-[11px] leading-6 text-muted-foreground">
          مبالغ نمایشی تقریبی است. برای عدد دقیق و بازدید با مشاور هماهنگ کنید.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          {phone ? (
            <CTAButton href={phone} icon={false} className="w-full">
              <Phone className="size-4" />
              تماس با مشاور
            </CTAButton>
          ) : (
            <CTAButton href="/about#contact" icon={false} className="w-full">
              هماهنگی بازدید
            </CTAButton>
          )}
          {wa ? (
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border/70 bg-background/60 text-sm font-medium text-foreground transition-colors hover:border-foreground/20"
            >
              <MessageCircle className="size-4" />
              گفتگو در واتساپ
            </a>
          ) : null}
          <button
            type="button"
            onClick={() => void shareListing(property)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Share2 className="size-4" />
            اشتراک‌گذاری این ملک
          </button>
        </div>
      </div>
    </div>
  );
}

function ListingNotFound() {
  return (
    <section className="relative overflow-hidden pb-24 pt-32">
      <div className="mx-auto flex max-w-md flex-col items-center px-4 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-border/60 bg-muted/40">
          <Building2 className="size-6 text-muted-foreground" />
        </div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          این ملک در دسترس نیست
        </h1>
        <p className="mt-2 text-sm leading-7 text-muted-foreground">
          ممکن است از فهرست املاک ویژه خارج شده باشد یا لینک تغییر کرده باشد.
        </p>
        <div className="mt-8">
          <CTAButton href="/listings">مشاهده املاک ویژه</CTAButton>
        </div>
      </div>
    </section>
  );
}

function ListingSkeleton() {
  return (
    <section className="relative pb-24">
      <div className="h-[78vh] min-h-[32rem] animate-pulse bg-muted/50" />
      <div className="mx-auto max-w-6xl px-4">
        <div className="-mt-16 h-36 animate-pulse rounded-[1.75rem] border border-border/50 bg-card" />
      </div>
    </section>
  );
}

function ListingBody({ property }: { property: LandingFeaturedProperty }) {
  const { agency } = useAgency();
  const { content } = useLandingContent();
  const [lightbox, setLightbox] = React.useState(false);
  const [active, setActive] = React.useState(0);

  const gallery = listingGallery(property);
  const heroSrc = gallery[active] ?? gallery[0];
  const highlights = listingHighlights(property);
  const facts = listingFacts(property);
  const amenities = (property.amenities ?? []).filter(Boolean);
  const similar = similarLandingProperties(content.featured?.items ?? [], property);
  const copy = listingEditorial(property, agency.shortName || agency.name);

  React.useEffect(() => {
    setActive(0);
  }, [property.id]);

  const specCells = [
    property.area > 0
      ? { value: toFa(property.area), label: "متر مربع", icon: Ruler }
      : null,
    property.rooms > 0
      ? { value: toFa(property.rooms), label: "خواب", icon: BedDouble }
      : null,
    property.baths > 0
      ? { value: toFa(property.baths), label: "حمام", icon: Bath }
      : null,
    property.parking
      ? { value: "دارد", label: "پارکینگ", icon: Car }
      : null,
    property.elevator
      ? { value: "دارد", label: "آسانسور", icon: ChevronUp }
      : null,
  ].filter(Boolean) as {
    value: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];

  return (
    <>
      <section className="relative isolate min-h-[78vh] overflow-hidden">
        <ListingHeroImage
          property={property}
          src={heroSrc}
          onOpen={heroSrc ? () => setLightbox(true) : undefined}
        />

        <div className="relative mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-end px-4 pb-28 pt-32 sm:pb-32">
          <Reveal y={28}>
            <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Link href="/" className="transition-colors hover:text-foreground">
                خانه
              </Link>
              <span className="opacity-40">/</span>
              <Link href="/listings" className="transition-colors hover:text-foreground">
                املاک ویژه
              </Link>
              <span className="opacity-40">/</span>
              <span className="text-foreground/80">{property.type}</span>
            </nav>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
                style={{
                  background: `color-mix(in oklab, ${property.accent} 88%, black 12%)`,
                }}
              >
                {property.status === "فروش" ? (
                  <BadgeCheck className="size-3" />
                ) : null}
                {property.status}
              </span>
              {property.isSold || property.isRented || property.status === "SOLD" || property.status === "RENTED" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                  {property.isRented || property.status === "RENTED" ? "واگذار شد (اجاره)" : "واگذار شد (فروخته شد)"}
                </span>
              ) : null}
              <span className="inline-flex items-center rounded-full border border-border/70 bg-background/80 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur-sm">
                {property.type}
              </span>
              {property.district ? (
                <span className="inline-flex items-center rounded-full border border-border/70 bg-background/80 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur-sm">
                  {property.district}
                </span>
              ) : null}
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <h1 className="max-w-3xl text-balance font-heading text-4xl font-bold leading-[1.15] tracking-tight text-foreground sm:text-5xl md:text-6xl">
                  {property.title}
                </h1>
                <p className="mt-4 text-base text-muted-foreground">{property.place}</p>
              </div>
              <div className="lg:col-span-4 lg:text-start">
                <p className="text-[11px] font-medium tracking-wide text-muted-foreground">
                  {property.status === "اجاره" ? "اجاره" : "قیمت"}
                </p>
                <p className="mt-1 font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  {property.price}
                </p>
                {property.subPrice ? (
                  <p className="mt-1 text-sm text-muted-foreground">{property.subPrice}</p>
                ) : null}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative z-10 -mt-16 pb-24 sm:pb-32">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div
            className="absolute right-1/4 top-10 h-64 w-64 rounded-full opacity-15 blur-[110px]"
            style={{ background: property.accent }}
          />
        </div>

        <div className="mx-auto max-w-6xl px-4">
          {specCells.length > 0 ? (
            <Reveal y={18}>
              <div className="grid grid-cols-2 gap-6 rounded-[1.75rem] border border-border/60 bg-card/90 px-5 py-6 shadow-2xl shadow-black/10 backdrop-blur-xl sm:grid-cols-3 sm:px-8 sm:py-8 lg:grid-cols-5">
                {specCells.map((cell) => (
                  <SpecCell key={cell.label} {...cell} />
                ))}
              </div>
            </Reveal>
          ) : null}

          {gallery.length > 1 ? (
            <Reveal delay={0.04} className="mt-6">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {gallery.map((src, i) => {
                  const thumb = resolveMediaUrl(src) ?? src;
                  return (
                    <button
                      key={`${src}-${i}`}
                      type="button"
                      onClick={() => setActive(i)}
                      className={cn(
                        "relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border transition-all",
                        i === active
                          ? "border-foreground/40 ring-2 ring-foreground/15"
                          : "border-border/60 opacity-70 hover:opacity-100",
                      )}
                      aria-label={`عکس ${toFa(i + 1)}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={thumb} alt="" className="size-full object-cover" />
                    </button>
                  );
                })}
              </div>
            </Reveal>
          ) : null}

          <div className="mt-16 grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-14 lg:col-span-7">
              <Reveal>
                <Eyebrow accent={property.accent}>فضا</Eyebrow>
                <h2 className="mt-4 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  نگاهی آرام به این فایل
                </h2>
                <p className="mt-5 max-w-xl text-pretty text-base leading-8 text-muted-foreground">
                  {copy}
                </p>
              </Reveal>

              <Reveal delay={0.05}>
                <div className="flex flex-wrap gap-2">
                  {highlights.map((item) => (
                    <span
                      key={item.id}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium",
                        item.on
                          ? "border-border/70 bg-card text-foreground"
                          : "border-border/40 text-muted-foreground/70",
                      )}
                    >
                      <span
                        className="size-1.5 rounded-full"
                        style={{
                          background: item.on
                            ? property.accent
                            : "var(--border)",
                        }}
                        aria-hidden
                      />
                      {item.label}
                    </span>
                  ))}
                </div>
              </Reveal>

              {facts.length > 0 ? (
                <Reveal delay={0.06}>
                  <Eyebrow accent={property.accent}>مشخصات</Eyebrow>
                  <h2 className="mt-4 font-heading text-2xl font-bold tracking-tight text-foreground">
                    جزئیات فایل
                  </h2>
                  <dl className="mt-6 divide-y divide-border/60 border-y border-border/60">
                    {facts.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-baseline justify-between gap-6 py-3"
                      >
                        <dt className="text-sm text-muted-foreground">{row.label}</dt>
                        <dd className="text-sm font-medium text-foreground">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Reveal>
              ) : null}

              {amenities.length > 0 ? (
                <Reveal delay={0.08}>
                  <Eyebrow accent={property.accent}>امکانات</Eyebrow>
                  <h2 className="mt-4 font-heading text-2xl font-bold tracking-tight text-foreground">
                    امکانات این ملک
                  </h2>
                  <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                    {amenities.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2.5 text-sm text-foreground"
                      >
                        <span
                          className="flex size-5 shrink-0 items-center justify-center rounded-full"
                          style={{
                            background: `color-mix(in oklab, ${property.accent} 16%, transparent)`,
                            color: property.accent,
                          }}
                        >
                          <Check className="size-3" />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ) : null}
            </div>

            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-28">
                <Reveal delay={0.08}>
                  <InquiryCard property={property} agency={agency} />
                  <p className="mt-4 text-center text-[11px] leading-6 text-muted-foreground">
                    موقعیت دقیق و مدارک فقط پس از هماهنگی با مشاور اعلام می‌شود.
                  </p>
                </Reveal>
              </div>
            </div>
          </div>

          {similar.length > 0 ? (
            <div className="mt-24 border-t border-border/60 pt-16">
              <Reveal>
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <Eyebrow accent={property.accent}>ادامهٔ جستجو</Eyebrow>
                    <h2 className="mt-4 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                      فایل‌های نزدیک به این انتخاب
                    </h2>
                  </div>
                  <Link
                    href="/listings"
                    className="hidden text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex sm:items-center sm:gap-1.5"
                  >
                    همه املاک
                    <ArrowLeft className="size-3.5" />
                  </Link>
                </div>
              </Reveal>
              <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {similar.map((p, i) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.35,
                      delay: i * 0.05,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="h-full"
                  >
                    <PropertyCard property={p} className="h-full" />
                  </motion.div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <AnimatePresence>
        {lightbox && gallery.length > 0 ? (
          <ImageLightbox
            images={gallery}
            index={active}
            alt={property.title}
            onClose={() => setLightbox(false)}
            onIndex={setActive}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}

export function PropertyDetailView({
  listingId,
  initialProperty = null,
}: {
  listingId: string;
  /** Server-resolved featured card — avoids skeleton-only HTML for bots. */
  initialProperty?: LandingFeaturedProperty | null;
}) {
  const { content, loading } = useLandingContent();
  const id = decodeURIComponent(listingId || "").trim();
  const property = React.useMemo(() => {
    const fromCms =
      (content.featured?.items ?? []).find((p) => p.id === id) ?? null;
    if (fromCms) return fromCms;
    // SSR seed only while client landing fetch is still in flight.
    if (loading && initialProperty?.id === id) return initialProperty;
    return null;
  }, [content.featured?.items, id, initialProperty, loading]);

  const showSkeleton = loading && !property;

  React.useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [id, loading]);

  return (
    <SmoothScroll>
      <ScrollProgress />
      <SiteNav solid />
      <main className="relative min-h-[70vh]">
        {showSkeleton ? (
          <ListingSkeleton />
        ) : property ? (
          <ListingBody property={property} />
        ) : (
          <ListingNotFound />
        )}
      </main>
      <SiteFooter />
      <BackToTop />
    </SmoothScroll>
  );
}
