"use client";

import * as React from "react";
import {
  Heart,
  Share2,
  Maximize2,
  BedDouble,
  Bath,
  Ruler,
  MapPin,
  Images,
  BadgeCheck,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { toFa } from "@/components/landing/data/content";
import type { FeaturedProperty } from "@/components/landing/data/content";

/* ============================================================================
 * PropertyCard — premium real-estate listing card.
 *   • large image with hover zoom + gallery count
 *   • status chip, favorite & share actions
 *   • quick-view overlay button
 *   • price, location, area / beds / baths specs
 * ========================================================================== */
export function PropertyCard({
  property,
  className,
  priority = false,
}: {
  property: FeaturedProperty;
  className?: string;
  priority?: boolean;
}) {
  const [fav, setFav] = React.useState(false);
  const { accent } = property;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-foreground/15 hover:shadow-2xl hover:shadow-black/10",
        className,
      )}
    >
      {/* ---- image stage ---- */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={property.img}
          alt={property.title}
          loading={priority ? "eager" : "lazy"}
          className={cn(
            "size-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110",
          )}
        />
        {/* gradient legibility veil */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/15" />

        {/* status chip */}
        <span
          className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm"
          style={{ background: `color-mix(in oklab, ${accent} 92%, black 8%)` }}
        >
          {property.status === "فروش" ? <BadgeCheck className="size-3" /> : null}
          {property.status}
        </span>

        {/* type chip */}
        <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-background/85 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur-sm">
          {property.type}
        </span>

        {/* actions */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 translate-y-1">
          <button
            type="button"
            aria-label="افزودن به علاقه‌مندی"
            onClick={() => setFav((v) => !v)}
            className="flex size-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm backdrop-blur-sm transition-transform hover:scale-110"
          >
            <Heart className={cn("size-3.5 transition-colors", fav ? "fill-destructive text-destructive" : "")} />
          </button>
          <button
            type="button"
            aria-label="اشتراک‌گذاری"
            className="flex size-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm backdrop-blur-sm transition-transform hover:scale-110"
          >
            <Share2 className="size-3.5" />
          </button>
        </div>

        {/* gallery count */}
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
          <Images className="size-3" />
          {toFa(property.gallery)}
        </span>

        {/* quick view (desktop hover) */}
        <button
          type="button"
          className="absolute inset-0 hidden items-center justify-center md:flex"
          aria-hidden
          tabIndex={-1}
        >
          <span className="flex translate-y-3 items-center gap-1.5 rounded-full bg-background/90 px-4 py-2 text-xs font-semibold text-foreground opacity-0 shadow-lg backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <Maximize2 className="size-3.5" /> مشاهدهٔ سریع
          </span>
        </button>
      </div>

      {/* ---- body ---- */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-1 font-heading text-base font-bold tracking-tight text-foreground">
            {property.title}
          </h3>
          <span
            className="mt-0.5 size-2 shrink-0 rounded-full"
            style={{ background: accent }}
            aria-hidden
          />
        </div>

        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" />
          <span className="line-clamp-1">{property.place}</span>
        </p>

        {/* price */}
        <div className="mt-3">
          <p className="font-heading text-lg font-extrabold tracking-tight text-foreground">
            {property.price}
          </p>
          {property.subPrice ? (
            <p className="text-xs text-muted-foreground">{property.subPrice}</p>
          ) : null}
        </div>

        {/* specs */}
        <div className="mt-4 flex items-center gap-4 border-t border-border/60 pt-3 text-xs text-muted-foreground">
          <Spec icon={Ruler} value={`${toFa(property.area)} متر`} />
          <Spec icon={BedDouble} value={`${toFa(property.rooms)} خواب`} />
          <Spec icon={Bath} value={`${toFa(property.baths)} حمام`} />
        </div>
      </div>
    </article>
  );
}

function Spec({
  icon: Icon,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="size-3.5" />
      {value}
    </span>
  );
}

/* ============================================================================
 * MiniPropertyCard — compact floating card for the hero stage & map previews.
 * ========================================================================== */
export function MiniPropertyCard({
  property,
  className,
}: {
  property: { title: string; place: string; price: string; tag: string; color: string; img: string };
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-60 items-center gap-3 rounded-2xl border border-border/60 bg-card/90 p-2.5 shadow-xl shadow-black/10 backdrop-blur-md",
        className,
      )}
    >
      <div className="relative size-14 shrink-0 overflow-hidden rounded-xl">
        <img src={property.img} alt={property.title} className="size-full object-cover" />
        <span
          className="absolute inset-x-0 bottom-0 h-1"
          style={{ background: property.color }}
          aria-hidden
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-1 text-xs font-bold text-foreground">{property.title}</p>
        <p className="mt-0.5 line-clamp-1 text-[10px] text-muted-foreground">{property.place}</p>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-xs font-extrabold text-foreground">{property.price}</span>
          <span
            className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold text-white"
            style={{ background: property.color }}
          >
            {property.tag}
          </span>
        </div>
      </div>
    </div>
  );
}
