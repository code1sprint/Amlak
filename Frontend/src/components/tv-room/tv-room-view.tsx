"use client";

/**
 * TV Room — fullscreen digital signage for office displays.
 * Rotates public featured listings from the landing CMS. No CRM ids or addresses.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Building2 } from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { useAgency } from "@/components/agency-provider";
import { useLandingContent } from "@/components/landing-content-provider";
import { listingGallery } from "@/lib/landing-listing";
import { resolveTvCity } from "@/lib/tv-room";
import type { LandingFeaturedProperty } from "@/types";
import { resolveMediaUrl } from "@/utils/media";
import { cn } from "@/lib/utils";
import { TvRoomFactsCard } from "./tv-room-facts-card";
import { TvRoomHeader } from "./tv-room-header";
import { TvRoomPropertyCard } from "./tv-room-property-card";
import { TvRoomQrCard } from "./tv-room-qr-card";

/** Dwell per gallery frame (multi-image properties). */
const IMAGE_MS = 5_000;
/** Longer dwell when a property has only one photo — time to read the overlay. */
const SINGLE_IMAGE_MS = 12_000;
const MAX_GALLERY_IMAGES = 6;
const REFRESH_MS = 5 * 60_000;
const CURSOR_HIDE_MS = 3_000;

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
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const resolved = src ? resolveMediaUrl(src) : undefined;
  const failed = Boolean(src && failedSrc === src);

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
      onError={() => setFailedSrc(src ?? null)}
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
  const [imageState, setImageState] = React.useState<{ key: string; index: number }>({
    key: "",
    index: 0,
  });
  const [playNonce, setPlayNonce] = React.useState(0);
  const [progress, setProgress] = React.useState(0);
  const [cursorHidden, setCursorHidden] = React.useState(false);
  const hideTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const count = items.length;
  const safeIndex = count > 0 ? index % count : 0;
  const current = count > 0 ? items[safeIndex] : null;
  const next = count > 1 ? items[(safeIndex + 1) % count] : null;
  const propertyKey = `${safeIndex}-${current?.id ?? ""}`;

  const gallery = React.useMemo(
    () => (current ? tvGallery(current) : []),
    [current],
  );
  const imageCount = Math.max(gallery.length, 1);
  const currentImageIndex =
    imageState.key === propertyKey ? imageState.index : 0;
  const safeImageIndex = currentImageIndex % imageCount;
  const frameMs = frameDwellMs(imageCount);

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
      return;
    }

    const started = performance.now();
    let raf = 0;
    let frameTimer: ReturnType<typeof setTimeout> | null = null;

    const tick = (now: number) => {
      const local = Math.min(1, Math.max(0, (now - started) / frameMs));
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
          setImageState({ key: propertyKey, index: 0 });
          setPlayNonce((n) => n + 1);
        }
      } else {
        setImageState((prev) => ({
          key: propertyKey,
          index: (prev.key === propertyKey ? prev.index : 0) + 1,
        }));
      }
    }, frameMs);

    return () => {
      cancelAnimationFrame(raf);
      if (frameTimer) clearTimeout(frameTimer);
    };
  }, [
    current,
    count,
    propertyKey,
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

  const currentThumbSrc = gallery[safeImageIndex] ?? current?.img;
  const hasQrCard = Boolean(current?.id?.trim() || agency.website?.trim());

  return (
    <div
      dir="rtl"
      className={cn(
        "relative min-h-dvh overflow-x-hidden overflow-y-auto text-white select-none lg:overflow-hidden",
        cursorHidden && "cursor-none",
      )}
      style={{
        backgroundColor:
          "color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 20%, #070405)",
      }}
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
            {/* Subtle right-edge theme backdrop only behind the right column; keep the photo clear */}
            <div
              className="pointer-events-none absolute inset-y-0 right-0 hidden w-[32%] lg:block"
              style={{
                background:
                  "linear-gradient(to left, color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 58%, #070405) 0%, color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 24%, transparent) 55%, transparent 100%)",
              }}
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

      <div className="pointer-events-none relative z-20 mx-auto flex min-h-dvh max-w-[1920px] flex-col justify-between gap-3 p-4 sm:p-5 lg:h-dvh lg:gap-3 lg:p-6 xl:gap-4 xl:p-8">
        <TvRoomHeader
          propertyIndex={safeIndex}
          propertyCount={count}
          imageIndex={safeImageIndex}
          imageCount={gallery.length}
          currentThumbSrc={currentThumbSrc}
          city={current ? resolveTvCity(current) : undefined}
        />

        {current ? (
          <div className="mt-auto flex flex-col gap-3 lg:flex-row lg:items-end lg:gap-4">
            {/* Right column (RTL start): Property card directly above QR card with matching width */}
            <div className="flex w-full shrink-0 flex-col gap-3 lg:w-[370px] xl:w-[430px] lg:gap-4">
              <TvRoomPropertyCard property={current} className="w-full" />
              {hasQrCard ? (
                <TvRoomQrCard
                  propertyId={current.id}
                  website={agency.website}
                  className="w-full"
                />
              ) : null}
            </div>

            {/* Bottom-left (RTL end): Technical facts & amenities aligned to bottom */}
            <TvRoomFactsCard
              property={current}
              progress={count === 0 ? 0 : progress}
              className="min-w-0 flex-1"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
