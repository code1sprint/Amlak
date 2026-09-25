"use client";

/**
 * AMLAK CRM — Property Gallery
 * -----------------------------
 * Uniform image tiles on the property detail page, with prev/next navigation
 * and a true fullscreen viewer (object-contain at viewport size).
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExpandIcon,
  XIcon,
} from "lucide-react";

import { PROPERTY_TYPE_LABELS } from "@/constants";
import type { PropertyType } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl } from "@/utils/media";
import { propertyGradient, propertyIcon } from "./property-visuals";

export interface PropertyGalleryProps {
  images: string[];
  title: string;
  propertyType: PropertyType;
  className?: string;
  /** Image used as the listing preview; gallery opens on this tile. */
  coverIndex?: number;
  /** Stretch the cover to fill the parent column instead of a fixed aspect. */
  fillHeight?: boolean;
}

function clampCoverIndex(index: number, count: number): number {
  if (count <= 0 || !Number.isFinite(index) || index < 0) return 0;
  return Math.min(Math.trunc(index), count - 1);
}

export function PropertyGallery({
  images,
  title,
  propertyType,
  className,
  coverIndex = 0,
  fillHeight = false,
}: PropertyGalleryProps) {
  const [lightbox, setLightbox] = React.useState(false);
  const Icon = propertyIcon(propertyType);
  const gradient = propertyGradient(propertyType);

  const resolved = React.useMemo(
    () =>
      images
        .map((src) => resolveMediaUrl(src))
        .filter((src): src is string => Boolean(src)),
    [images],
  );

  const count = resolved.length;
  const [active, setActive] = React.useState(() =>
    clampCoverIndex(coverIndex, count),
  );
  const clamp = React.useCallback(
    (i: number) => (count === 0 ? 0 : ((i % count) + count) % count),
    [count],
  );

  const go = React.useCallback(
    (dir: number) => setActive((prev) => clamp(prev + dir)),
    [clamp],
  );

  const openAt = React.useCallback((index: number) => {
    setActive(index);
    setLightbox(true);
  }, []);

  React.useEffect(() => {
    setActive(clampCoverIndex(coverIndex, count));
  }, [resolved, coverIndex, count]);

  React.useEffect(() => {
    if (!lightbox) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight") go(-1);
      if (e.key === "ArrowLeft") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox, go]);

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-2 sm:gap-3",
        fillHeight && "h-full",
        className,
      )}
    >
      <div
        className={cn(
          "group relative w-full overflow-hidden rounded-2xl bg-muted ring-1 ring-foreground/10",
          fillHeight
            ? "min-h-[280px] flex-1 sm:min-h-[360px]"
            : "aspect-[4/3] sm:aspect-[16/10]",
        )}
      >
        {count > 0 ? (
          <button
            type="button"
            className="absolute inset-0 cursor-zoom-in"
            onClick={() => openAt(active)}
            aria-label="مشاهده تصویر"
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={active}
                src={resolved[active]}
                alt={`${title} — تصویر ${active + 1}`}
                initial={{ opacity: 0, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="size-full object-cover"
              />
            </AnimatePresence>
          </button>
        ) : (
          <div
            className={cn(
              "flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br text-white",
              gradient,
            )}
          >
            <Icon className="size-10 sm:size-14" />
            <p className="text-sm font-medium">
              {PROPERTY_TYPE_LABELS[propertyType]}
            </p>
          </div>
        )}

        {count > 1 ? (
          <>
            <Button
              variant="secondary"
              size="icon-sm"
              className="absolute left-2 top-1/2 z-10 -translate-y-1/2 opacity-100 shadow transition-opacity md:opacity-0 md:group-hover:opacity-100"
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
              aria-label="تصویر قبلی"
            >
              <ChevronLeftIcon className="rtl:rotate-180" />
            </Button>
            <Button
              variant="secondary"
              size="icon-sm"
              className="absolute right-2 top-1/2 z-10 -translate-y-1/2 opacity-100 shadow transition-opacity md:opacity-0 md:group-hover:opacity-100"
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
              aria-label="تصویر بعدی"
            >
              <ChevronRightIcon className="rtl:rotate-180" />
            </Button>
          </>
        ) : null}

        {count > 0 ? (
          <Button
            variant="secondary"
            size="sm"
            className="absolute right-2 top-2 z-10 gap-1.5 opacity-100 shadow transition-opacity md:opacity-0 md:group-hover:opacity-100"
            onClick={() => openAt(active)}
            aria-label="مشاهده تصویر"
          >
            <ExpandIcon className="size-4" />
            مشاهده
          </Button>
        ) : null}

        {count > 0 ? (
          <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-black/55 px-2 py-0.5 text-xs text-white backdrop-blur-sm">
            {active + 1} / {count}
          </span>
        ) : null}
      </div>

      {/* Thumbnails — identical square tiles */}
      {count > 1 ? (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {resolved.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              onDoubleClick={() => openAt(i)}
              aria-label={`تصویر ${i + 1}`}
              className={cn(
                "relative aspect-square size-14 shrink-0 overflow-hidden rounded-lg ring-2 transition sm:size-16",
                i === active
                  ? "ring-primary"
                  : "ring-transparent opacity-70 hover:opacity-100",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={`${title} تصویر کوچک ${i + 1}`}
                className="size-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      ) : null}

      {/* Fullscreen viewer */}
      <AnimatePresence>
        {lightbox && count > 0 ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="نمایش تمام‌صفحه تصویر"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-black"
            onClick={() => setLightbox(false)}
          >
            <Button
              variant="secondary"
              size="icon"
              className="absolute right-3 top-3 z-20 sm:right-5 sm:top-5"
              onClick={() => setLightbox(false)}
              aria-label="بستن"
            >
              <XIcon />
            </Button>

            <span className="absolute left-3 top-3 z-20 rounded-md bg-black/50 px-2.5 py-1 text-xs text-white sm:left-5 sm:top-5">
              {active + 1} / {count}
            </span>

            {count > 1 ? (
              <>
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute left-3 top-1/2 z-20 -translate-y-1/2 sm:left-5"
                  onClick={(e) => {
                    e.stopPropagation();
                    go(-1);
                  }}
                  aria-label="تصویر قبلی"
                >
                  <ChevronLeftIcon className="rtl:rotate-180" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute right-3 top-1/2 z-20 -translate-y-1/2 sm:right-5"
                  onClick={(e) => {
                    e.stopPropagation();
                    go(1);
                  }}
                  aria-label="تصویر بعدی"
                >
                  <ChevronRightIcon className="rtl:rotate-180" />
                </Button>
              </>
            ) : null}

            <motion.img
              key={active}
              src={resolved[active]}
              alt={`${title} — تصویر ${active + 1}`}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
              className="max-h-[100dvh] max-w-[100vw] object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
