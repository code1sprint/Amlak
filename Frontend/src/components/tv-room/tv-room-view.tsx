"use client";

/**
 * TV Room — fullscreen digital signage for office displays.
 * Rotates public featured listings from the landing CMS. No CRM ids or addresses.
 */

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  Car,
  ChevronUp,
  Layers,
  MapPin,
  Ruler,
  Shield,
  Warehouse,
} from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { useAgency } from "@/components/agency-provider";
import { useLandingContent } from "@/components/landing-content-provider";
import { toFa } from "@/components/landing/data/content";
import {
  landingListingPath,
  listingFacts,
  listingGallery,
  listingHighlights,
} from "@/lib/landing-listing";
import type { LandingFeaturedProperty } from "@/types";
import { resolveMediaUrl } from "@/utils/media";
import { cn } from "@/lib/utils";

/** Dwell per gallery frame (multi-image properties). */
const IMAGE_MS = 5_000;
/** Longer dwell when a property has only one photo — time to read the overlay. */
const SINGLE_IMAGE_MS = 12_000;
const MAX_GALLERY_IMAGES = 6;
const REFRESH_MS = 5 * 60_000;
const CURSOR_HIDE_MS = 3_000;
const MAX_FACTS = 8;
const MAX_AMENITIES = 6;

function tvGallery(property: LandingFeaturedProperty): string[] {
  return listingGallery(property).slice(0, MAX_GALLERY_IMAGES);
}

function frameDwellMs(imageCount: number): number {
  if (imageCount <= 1) return SINGLE_IMAGE_MS;
  return IMAGE_MS;
}

function PropertyImagePlaceholder({
  accent,
  className,
}: {
  accent?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex size-full items-center justify-center bg-neutral-900",
        className,
      )}
      style={
        accent
          ? {
              background: `linear-gradient(135deg, color-mix(in oklab, ${accent} 45%, #0a0a0a), color-mix(in oklab, ${accent} 18%, #050505))`,
            }
          : undefined
      }
      aria-hidden
    >
      <Building2 className="size-24 text-white/70 drop-shadow-sm sm:size-32" />
    </div>
  );
}

function CoverImage({
  src,
  accent,
  priority,
  className,
}: {
  src?: string;
  accent?: string;
  priority?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);
  const resolved = src ? resolveMediaUrl(src) : undefined;

  React.useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!resolved || failed) {
    return <PropertyImagePlaceholder accent={accent} className={className} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote upload URLs; TV needs simple full-bleed cover
    <img
      src={resolved}
      alt=""
      className={cn("size-full object-cover", className)}
      draggable={false}
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      onError={() => setFailed(true)}
    />
  );
}

/** Full-bleed gallery with soft crossfade between frames of one property. */
function PropertyGallery({
  property,
  imageIndex,
  priority,
}: {
  property: LandingFeaturedProperty;
  imageIndex: number;
  priority?: boolean;
}) {
  const gallery = tvGallery(property);
  const safeImage =
    gallery.length > 0 ? imageIndex % gallery.length : 0;
  const src = gallery[safeImage];

  return (
    <div className="absolute inset-0">
      <AnimatePresence initial={false}>
        <motion.div
          key={`${property.id}-${safeImage}-${src ?? "empty"}`}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        >
          <CoverImage
            src={src}
            accent={property.accent}
            priority={priority && safeImage === 0}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const HIGHLIGHT_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  parking: Car,
  elevator: ChevronUp,
  warehouse: Warehouse,
  guard: Shield,
};

function PrimarySpecs({ property }: { property: LandingFeaturedProperty }) {
  const specs: { icon: React.ReactNode; label: string }[] = [];
  if (property.area > 0) {
    specs.push({
      icon: <Ruler className="size-5 sm:size-6" aria-hidden />,
      label: `${toFa(property.area)} متر`,
    });
  }
  if (property.landArea && property.landArea > 0) {
    specs.push({
      icon: <Layers className="size-5 sm:size-6" aria-hidden />,
      label: `زمین ${toFa(property.landArea)} متر`,
    });
  }
  if (property.rooms > 0) {
    specs.push({
      icon: <BedDouble className="size-5 sm:size-6" aria-hidden />,
      label: `${toFa(property.rooms)} خواب`,
    });
  }
  if (property.baths > 0) {
    specs.push({
      icon: <Bath className="size-5 sm:size-6" aria-hidden />,
      label: `${toFa(property.baths)} حمام`,
    });
  }
  if (property.masterRooms && property.masterRooms > 0) {
    specs.push({
      icon: <BedDouble className="size-5 sm:size-6" aria-hidden />,
      label: `${toFa(property.masterRooms)} مستر`,
    });
  }
  if (property.floor && property.floor > 0 && !property.villaStructureType) {
    specs.push({
      icon: <Building2 className="size-5 sm:size-6" aria-hidden />,
      label: `طبقه ${toFa(property.floor)}`,
    });
  }
  if (specs.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2.5 sm:gap-3">
      {specs.map((s) => (
        <li
          key={s.label}
          className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-base text-white/90 backdrop-blur-sm sm:px-4 sm:py-2.5 sm:text-lg"
        >
          {s.icon}
          <span>{s.label}</span>
        </li>
      ))}
    </ul>
  );
}

function FeatureChips({ property }: { property: LandingFeaturedProperty }) {
  const active = listingHighlights(property).filter((h) => h.on);
  if (active.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2 sm:gap-2.5">
      {active.map((h) => {
        const Icon = HIGHLIGHT_ICONS[h.id];
        return (
          <li
            key={h.id}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-sm font-medium text-white/90 backdrop-blur-sm sm:text-base"
          >
            {Icon ? <Icon className="size-4 sm:size-5" aria-hidden /> : null}
            {h.label}
          </li>
        );
      })}
    </ul>
  );
}

function FactsGrid({ property }: { property: LandingFeaturedProperty }) {
  const facts = listingFacts(property).slice(0, MAX_FACTS);
  if (facts.length === 0) return null;

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-3 lg:grid-cols-4">
      {facts.map((f) => (
        <div key={f.label} className="min-w-0">
          <dt className="text-xs text-white/55 sm:text-sm">{f.label}</dt>
          <dd className="truncate text-sm font-semibold text-white sm:text-base">
            {f.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function AmenityChips({ property }: { property: LandingFeaturedProperty }) {
  const amenities = (property.amenities ?? []).filter(Boolean).slice(0, MAX_AMENITIES);
  if (amenities.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2">
      {amenities.map((a) => (
        <li
          key={a}
          className="rounded-lg bg-black/35 px-2.5 py-1 text-sm text-white/85 backdrop-blur-sm sm:text-base"
        >
          {a}
        </li>
      ))}
    </ul>
  );
}

function SlideDetails({ property }: { property: LandingFeaturedProperty }) {
  const hasFacts = listingFacts(property).length > 0;
  const hasAmenities = (property.amenities ?? []).some(Boolean);
  const hasHighlights = listingHighlights(property).some((h) => h.on);

  return (
    <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:gap-4">
      <PrimarySpecs property={property} />
      {hasHighlights ? <FeatureChips property={property} /> : null}
      {hasFacts || hasAmenities ? (
        <div className="rounded-2xl border border-white/15 bg-black/40 p-3 backdrop-blur-md sm:p-4">
          {hasFacts ? <FactsGrid property={property} /> : null}
          {hasFacts && hasAmenities ? (
            <div className="my-3 h-px bg-white/10" aria-hidden />
          ) : null}
          {hasAmenities ? <AmenityChips property={property} /> : null}
        </div>
      ) : null}
    </div>
  );
}

function EmptyBoard({ agencyName }: { agencyName: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-neutral-950 px-6 text-center text-white">
      <BrandLogo
        size={72}
        variant="light"
        inverted
        showName
        showSuffix
        suffix="TV ROOM"
      />
      <div className="max-w-md space-y-3">
        <h1 className="text-2xl font-bold sm:text-3xl">هنوز ملکی برای نمایش نیست</h1>
        <p className="text-base text-white/65 sm:text-lg">
          از تنظیمات سایت، املاک ویژه را انتخاب کنید تا روی تلویزیون{" "}
          {agencyName} نمایش داده شوند.
        </p>
      </div>
    </div>
  );
}

export function TvRoomView() {
  const { agency } = useAgency();
  const { content, loading, refresh } = useLandingContent();
  const items = content.featured?.items ?? [];

  const [index, setIndex] = React.useState(0);
  const [imageIndex, setImageIndex] = React.useState(0);
  const [playNonce, setPlayNonce] = React.useState(0);
  const [progress, setProgress] = React.useState(0);
  const [cursorHidden, setCursorHidden] = React.useState(false);
  const hideTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const count = items.length;
  const safeIndex = count > 0 ? index % count : 0;
  const current = count > 0 ? items[safeIndex] : null;
  const next = count > 1 ? items[(safeIndex + 1) % count] : null;

  const gallery = current ? tvGallery(current) : [];
  const imageCount = Math.max(gallery.length, 1);
  const safeImageIndex = imageIndex % imageCount;
  const frameMs = frameDwellMs(imageCount);

  // Keep property index in range when the playlist shrinks.
  React.useEffect(() => {
    if (count === 0) {
      setIndex(0);
      setImageIndex(0);
      return;
    }
    setIndex((i) => i % count);
  }, [count]);

  // Reset gallery frame when the property changes.
  React.useEffect(() => {
    setImageIndex(0);
    setProgress(0);
    setPlayNonce((n) => n + 1);
  }, [safeIndex, current?.id]);

  // Periodic CMS refresh so the office TV picks up new featured picks.
  React.useEffect(() => {
    const id = window.setInterval(() => {
      void refresh();
    }, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [refresh]);

  // Advance gallery frames; after the last frame, go to the next property.
  React.useEffect(() => {
    if (!current || count === 0) {
      setProgress(0);
      return;
    }

    setProgress(safeImageIndex / imageCount);
    const started = performance.now();
    let raf = 0;
    let frameTimer: ReturnType<typeof setTimeout> | null = null;

    const tick = (now: number) => {
      const local = Math.min(1, (now - started) / frameMs);
      setProgress((safeImageIndex + local) / imageCount);
      if (local < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    frameTimer = setTimeout(() => {
      if (safeImageIndex + 1 >= imageCount) {
        if (count > 1) {
          setIndex((i) => (i + 1) % count);
        } else {
          // Loop the same property (restart timer even if only one frame).
          setImageIndex(0);
          setPlayNonce((n) => n + 1);
        }
      } else {
        setImageIndex((i) => i + 1);
      }
    }, frameMs);

    return () => {
      cancelAnimationFrame(raf);
      if (frameTimer) clearTimeout(frameTimer);
    };
  }, [
    current,
    count,
    safeIndex,
    safeImageIndex,
    imageCount,
    frameMs,
    playNonce,
  ]);

  // Hide cursor after idle — cleaner on a wall-mounted display.
  React.useEffect(() => {
    const bump = () => {
      setCursorHidden(false);
      if (hideTimer.current) clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setCursorHidden(true), CURSOR_HIDE_MS);
    };
    bump();
    window.addEventListener("mousemove", bump);
    window.addEventListener("keydown", bump);
    return () => {
      window.removeEventListener("mousemove", bump);
      window.removeEventListener("keydown", bump);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  // Preload upcoming frames: next image in this gallery + cover of next property.
  React.useEffect(() => {
    const urls: string[] = [];
    if (gallery.length > 1) {
      const nextFrame = gallery[(safeImageIndex + 1) % gallery.length];
      const resolved = resolveMediaUrl(nextFrame);
      if (resolved) urls.push(resolved);
    }
    if (next) {
      for (const src of tvGallery(next).slice(0, 2)) {
        const resolved = resolveMediaUrl(src);
        if (resolved) urls.push(resolved);
      }
    }
    for (const url of urls) {
      const img = new window.Image();
      img.src = url;
    }
  }, [gallery, safeImageIndex, next]);

  if (!loading && count === 0) {
    return <EmptyBoard agencyName={agency.shortName || agency.name} />;
  }

  return (
    <div
      className={cn(
        "relative min-h-dvh overflow-hidden bg-neutral-950 text-white select-none",
        cursorHidden && "cursor-none",
      )}
      role="region"
      aria-label="نمایش املاک ویژه — TV Room"
      aria-live="polite"
    >
      <AnimatePresence mode="wait" initial={false}>
        {current ? (
          <motion.div
            key={current.id || `slide-${safeIndex}`}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <PropertyGallery
              property={current}
              imageIndex={safeImageIndex}
              priority={safeIndex === 0}
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-black/20"
              aria-hidden
            />
          </motion.div>
        ) : (
          <div
            key="loading"
            className="absolute inset-0 animate-pulse bg-neutral-900"
            aria-busy
          />
        )}
      </AnimatePresence>

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 p-5 sm:p-8">
        <BrandLogo
          size={48}
          variant="light"
          inverted
          showName
          showSuffix
          suffix="TV ROOM"
          className="pointer-events-auto drop-shadow-md"
        />
        {count > 0 ? (
          <div className="flex flex-col items-end gap-2">
            <div className="rounded-full bg-black/35 px-3 py-1.5 text-sm font-medium text-white/90 backdrop-blur-sm sm:text-base">
              ملک {toFa(safeIndex + 1)} / {toFa(count)}
            </div>
            {gallery.length > 1 ? (
              <div className="rounded-full bg-black/35 px-3 py-1.5 text-sm font-medium text-white/80 backdrop-blur-sm sm:text-base">
                عکس {toFa(safeImageIndex + 1)} / {toFa(gallery.length)}
              </div>
            ) : null}
          </div>
        ) : null}
      </header>

      {current && gallery.length > 1 ? (
        <div
          className="pointer-events-none absolute inset-x-0 top-[5.5rem] z-20 flex justify-center gap-1.5 px-5 sm:top-28 sm:gap-2"
          aria-hidden
        >
          {gallery.map((src, i) => (
            <span
              key={`${src}-${i}`}
              className={cn(
                "h-1 rounded-full transition-all duration-500",
                i === safeImageIndex
                  ? "w-8 bg-white sm:w-10"
                  : i < safeImageIndex
                    ? "w-3 bg-white/55"
                    : "w-3 bg-white/25",
              )}
            />
          ))}
        </div>
      ) : null}

      {current ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-5 pb-7 sm:p-8 sm:pb-10">
          <div className="mx-auto flex max-w-6xl flex-col gap-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {current.status ? (
                <span className="inline-flex w-fit rounded-lg bg-white/15 px-3 py-1 text-sm font-semibold tracking-wide text-white backdrop-blur-sm sm:text-base">
                  {current.status}
                </span>
              ) : null}
              {current.type ? (
                <span className="inline-flex w-fit rounded-lg border border-white/25 bg-black/30 px-3 py-1 text-sm font-medium text-white/90 backdrop-blur-sm sm:text-base">
                  {current.type}
                </span>
              ) : null}
              {current.district ? (
                <span className="inline-flex w-fit rounded-lg border border-white/25 bg-black/30 px-3 py-1 text-sm font-medium text-white/90 backdrop-blur-sm sm:text-base">
                  {current.district}
                </span>
              ) : null}
              {current.usage ? (
                <span className="inline-flex w-fit rounded-lg border border-white/25 bg-black/30 px-3 py-1 text-sm font-medium text-white/90 backdrop-blur-sm sm:text-base">
                  {current.usage}
                </span>
              ) : null}
            </div>
            <h1 className="max-w-4xl text-3xl font-bold leading-tight drop-shadow-md sm:text-5xl lg:text-6xl">
              {current.title}
            </h1>
            {current.place ? (
              <p className="mt-2 flex items-center gap-2 text-lg text-white/80 sm:text-2xl">
                <MapPin className="size-5 shrink-0 sm:size-6" aria-hidden />
                <span>{current.place}</span>
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-1 sm:mt-5">
              <p className="text-3xl font-bold tabular-nums text-white sm:text-5xl">
                {current.price}
              </p>
              {current.subPrice ? (
                <p className="pb-1 text-base text-white/70 sm:text-xl">
                  {current.subPrice}
                </p>
              ) : null}
            </div>
            <SlideDetails property={current} />
            {current.id?.trim() ? (
              <div className="mt-4 sm:mt-5">
                <Link
                  href={landingListingPath(current.id)}
                  className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25 sm:px-5 sm:py-3 sm:text-base"
                >
                  جزئیات ملک
                  <ArrowLeft className="size-4 sm:size-5" aria-hidden />
                </Link>
              </div>
            ) : null}
          </div>

          <div
            className="mx-auto mt-5 h-1 max-w-6xl overflow-hidden rounded-full bg-white/20 sm:mt-6"
            aria-hidden
          >
            <div
              className="h-full rounded-full bg-white transition-none"
              style={{
                width: `${Math.min(100, progress * 100)}%`,
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
