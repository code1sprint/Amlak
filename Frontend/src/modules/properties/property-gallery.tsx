"use client";

/**
 * AMLAK CRM — Property Gallery
 * -----------------------------
 * Image gallery for the property detail page. Renders a large main image with
 * a thumbnail strip, prev/next navigation, and a fullscreen lightbox. Falls
 * back to a branded gradient + property-type icon when no images exist.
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
}

export function PropertyGallery({
  images,
  title,
  propertyType,
  className,
}: PropertyGalleryProps) {
  const [active, setActive] = React.useState(0);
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
  const clamp = (i: number) => (count === 0 ? 0 : (i + count) % count);

  const go = React.useCallback(
    (dir: number) => setActive((prev) => clamp(prev + dir)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [count],
  );

  // Reset selection when the image set changes.
  React.useEffect(() => {
    setActive(0);
  }, [resolved]);

  // Keyboard nav inside the lightbox.
  React.useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight") go(-1);
      if (e.key === "ArrowLeft") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, go]);

  return (
    <div className={cn("flex flex-col gap-3 lg:h-[calc(100%-19px)]", className)}>
      {/* Main image */}
      <div className="group relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-muted ring-1 ring-foreground/10 lg:aspect-auto lg:min-h-0 lg:flex-1">
        {count > 0 ? (
          <AnimatePresence mode="wait">
            <motion.img
              key={active}
              src={resolved[active]}
              alt={`${title} — image ${active + 1}`}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="size-full object-cover"
            />
          </AnimatePresence>
        ) : (
          <div
            className={cn(
              "flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br text-white",
              gradient,
            )}
          >
            <Icon className="size-14" />
            <p className="text-sm font-medium">
              {PROPERTY_TYPE_LABELS[propertyType]}
            </p>
          </div>
        )}

        {/* Nav arrows */}
        {count > 1 ? (
          <>
            <Button
              variant="secondary"
              size="icon-sm"
              className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 shadow transition-opacity group-hover:opacity-100"
              onClick={() => go(-1)}
              aria-label="تصویر قبلی"
            >
              <ChevronLeftIcon className="rtl:rotate-180" />
            </Button>
            <Button
              variant="secondary"
              size="icon-sm"
              className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 shadow transition-opacity group-hover:opacity-100"
              onClick={() => go(1)}
              aria-label="تصویر بعدی"
            >
              <ChevronRightIcon className="rtl:rotate-180" />
            </Button>
          </>
        ) : null}

        {/* Expand */}
        {count > 0 ? (
          <Button
            variant="secondary"
            size="icon-sm"
            className="absolute right-2 top-2 opacity-0 shadow transition-opacity group-hover:opacity-100"
            onClick={() => setLightbox(true)}
            aria-label="نمایش تمام‌صفحه"
          >
            <ExpandIcon />
          </Button>
        ) : null}

        {/* Counter */}
        {count > 0 ? (
          <span className="absolute bottom-2 right-2 rounded-md bg-black/55 px-2 py-0.5 text-xs text-white backdrop-blur-sm">
            {active + 1} / {count}
          </span>
        ) : null}
      </div>

      {/* Thumbnails */}
      {count > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {resolved.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              className={cn(
                "relative size-16 shrink-0 overflow-hidden rounded-lg ring-2 transition",
                i === active
                  ? "ring-primary"
                  : "ring-transparent opacity-70 hover:opacity-100",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={`${title} thumbnail ${i + 1}`}
                className="size-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      ) : null}

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
            onClick={() => setLightbox(false)}
          >
            <Button
              variant="secondary"
              size="icon"
              className="absolute right-4 top-4"
              onClick={() => setLightbox(false)}
              aria-label="بستن"
            >
              <XIcon />
            </Button>
            {count > 1 ? (
              <>
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute left-4 top-1/2 -translate-y-1/2"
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
                  className="absolute right-4 top-1/2 -translate-y-1/2"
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
              alt={`${title} — image ${active + 1}`}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
