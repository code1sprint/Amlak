"use client";

import * as React from "react";
import {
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

import { toFa } from "@/components/landing/data/content";
import { listingHighlights } from "@/lib/landing-listing";
import { resolveTvPriceDisplay } from "@/lib/tv-room";
import type { LandingFeaturedProperty } from "@/types";
import { cn } from "@/lib/utils";

const HIGHLIGHT_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  parking: Car,
  elevator: ChevronUp,
  warehouse: Warehouse,
  guard: Shield,
};

type TvRoomPropertyCardProps = {
  property: LandingFeaturedProperty;
  className?: string;
};

/** Right-side floating glass card summarizing the featured property for TV viewers. */
export function TvRoomPropertyCard({
  property,
  className,
}: TvRoomPropertyCardProps) {
  const { primary: primaryPrice, secondary: secondaryPrice } =
    resolveTvPriceDisplay(property);

  const secondaryTags = [property.type, property.usage, property.district]
    .map((v) => v?.trim())
    .filter((v): v is string => Boolean(v))
    .filter((v, idx, arr) => arr.indexOf(v) === idx)
    .slice(0, 3);

  const specs: { id: string; icon: React.ReactNode; label: string }[] = [];
  if (property.area > 0) {
    specs.push({
      id: "area",
      icon: <Ruler className="size-4 shrink-0 text-white/70" aria-hidden />,
      label: `${toFa(property.area)} متر`,
    });
  }
  if (property.landArea && property.landArea > 0) {
    specs.push({
      id: "landArea",
      icon: <Layers className="size-4 shrink-0 text-white/70" aria-hidden />,
      label: `زمین ${toFa(property.landArea)} متر`,
    });
  }
  if (property.rooms > 0) {
    specs.push({
      id: "rooms",
      icon: <BedDouble className="size-4 shrink-0 text-white/70" aria-hidden />,
      label: `${toFa(property.rooms)} خوابه`,
    });
  }
  if (property.floor && property.floor > 0 && !property.villaStructureType) {
    const floorLabel =
      property.buildingFloors && property.buildingFloors > 0
        ? `طبقه ${toFa(property.floor)} از ${toFa(property.buildingFloors)}`
        : `طبقه ${toFa(property.floor)}`;
    specs.push({
      id: "floor",
      icon: <Building2 className="size-4 shrink-0 text-white/70" aria-hidden />,
      label: floorLabel,
    });
  }

  const highlights = listingHighlights(property).filter((h) => h.on);

  return (
    <section
      aria-label="مشخصات اصلی ملک"
      className={cn(
        "rounded-3xl border border-white/15 bg-neutral-950/55 p-4 shadow-2xl backdrop-blur-xl sm:p-5 xl:p-6",
        className,
      )}
    >
      {/* Status & metadata tags */}
      {property.status || secondaryTags.length > 0 ? (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {property.status ? (
            <span className="inline-flex items-center rounded-lg bg-gradient-to-l from-amber-300 to-amber-500 px-3 py-1 text-xs font-bold text-neutral-950 shadow-sm sm:text-sm">
              {property.status}
            </span>
          ) : null}
          {secondaryTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/85 sm:text-sm"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      {/* Title & address */}
      <h1 className="line-clamp-2 text-2xl font-bold leading-snug text-white drop-shadow-sm sm:text-3xl lg:text-[2.15rem]">
        {property.title}
      </h1>
      {property.place ? (
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-white/75 sm:text-base">
          <MapPin className="size-4 shrink-0 text-amber-300/80" aria-hidden />
          <span className="line-clamp-1">{property.place}</span>
        </p>
      ) : null}

      {/* Gold-accented price box */}
      <div className="mt-4 rounded-2xl border border-amber-300/35 bg-gradient-to-br from-amber-400/25 via-amber-500/15 to-amber-900/20 px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
        {secondaryPrice ? (
          <p className="mb-1 text-xs font-medium text-amber-100/90 sm:text-sm">
            {secondaryPrice}
          </p>
        ) : null}
        <p className="text-2xl font-extrabold tracking-tight text-white tabular-nums sm:text-3xl lg:text-[2rem]">
          {primaryPrice}
        </p>
      </div>

      {/* Primary spec pills */}
      {specs.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {specs.map((spec) => (
            <li
              key={spec.id}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs font-medium text-white/95 sm:text-sm"
            >
              {spec.icon}
              <span className="tabular-nums">{spec.label}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Highlight feature pills */}
      {highlights.length > 0 ? (
        <ul className="mt-2.5 flex flex-wrap gap-2">
          {highlights.map((h) => {
            const Icon = HIGHLIGHT_ICONS[h.id];
            return (
              <li
                key={h.id}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs font-medium text-white/90 sm:text-sm"
              >
                {Icon ? (
                  <Icon className="size-4 shrink-0 text-white/70" aria-hidden />
                ) : null}
                <span>{h.label}</span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
