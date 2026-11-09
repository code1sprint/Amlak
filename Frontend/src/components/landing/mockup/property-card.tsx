"use client";

import * as React from "react";
import Link from "next/link";
import {
  Share2,
  BedDouble,
  Bath,
  Ruler,
  MapPin,
  Images,
  BadgeCheck,
  Building2,
  User,
} from "lucide-react";

import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { toFa } from "@/components/landing/data/content";
import { landingListingPath, listingShareText } from "@/lib/landing-listing";
import type { LandingFeaturedProperty } from "@/types";
import { resolveMediaUrl } from "@/utils/media";

async function shareProperty(property: LandingFeaturedProperty) {
  const path = property.id ? landingListingPath(property.id) : "/listings";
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
        "flex size-full items-center justify-center bg-gradient-to-br from-muted to-muted/60",
        className,
      )}
      style={
        accent
          ? {
              background: `linear-gradient(135deg, color-mix(in oklab, ${accent} 55%, #1a1a1a), color-mix(in oklab, ${accent} 25%, #0f0f0f))`,
            }
          : undefined
      }
      aria-hidden
    >
      <Building2 className="size-12 text-white/85 drop-shadow-sm" />
    </div>
  );
}

/* ============================================================================
 * PropertyCard — premium real-estate listing card.
 *   • large image with hover zoom + gallery count
 *   • status chip & share action
 *   • price, location, area / beds / baths specs
 * ========================================================================== */
export function PropertyCard({
  property,
  className,
  priority = false,
}: {
  property: LandingFeaturedProperty;
  className?: string;
  priority?: boolean;
}) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const { accent } = property;
  const imgSrc =
    resolveMediaUrl(property.img) ??
    (property.img?.trim() ? property.img.trim() : undefined);
  const showImage = Boolean(imgSrc) && !imgFailed;

  React.useEffect(() => {
    setImgFailed(false);
  }, [imgSrc]);

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-foreground/15 hover:shadow-2xl hover:shadow-black/10",
        className,
      )}
    >
      {property.id ? (
        <Link
          href={landingListingPath(property.id)}
          className="absolute inset-0 z-10"
          aria-label={property.title}
        />
      ) : null}
      {/* ---- image stage ---- */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imgSrc}
            alt={property.title}
            loading={priority ? "eager" : "lazy"}
            onError={() => setImgFailed(true)}
            className={cn(
              "size-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110",
            )}
          />
        ) : (
          <PropertyImagePlaceholder accent={accent} />
        )}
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

        {/* Sold / Rented badge */}
        {property.isSold || property.isRented || property.status === "SOLD" || property.status === "RENTED" ? (
          <span className="absolute right-3 top-10 inline-flex items-center gap-1 rounded-full bg-rose-600/95 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-md backdrop-blur-sm">
            {property.isRented || property.status === "RENTED" ? "واگذار شد (اجاره)" : "واگذار شد (فروخته شد)"}
          </span>
        ) : null}

        {/* type chip */}
        <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-background/85 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur-sm">
          {property.type}
        </span>

        {/* share */}
        <div className="absolute bottom-3 left-3 z-20 opacity-0 transition-all duration-300 translate-y-1 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            type="button"
            aria-label="اشتراک‌گذاری"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void shareProperty(property);
            }}
            className="relative z-20 flex size-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm backdrop-blur-sm transition-transform hover:scale-110"
          >
            <Share2 className="size-3.5" />
          </button>
        </div>

        {/* gallery count */}
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
          <Images className="size-3" />
          {toFa(property.gallery)}
        </span>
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

        {/* specs & consultant */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <Spec icon={Ruler} value={`${toFa(property.area)} متر`} />
            <Spec icon={BedDouble} value={`${toFa(property.rooms)} خواب`} />
            {property.baths > 0 ? (
              <Spec icon={Bath} value={`${toFa(property.baths)} حمام`} />
            ) : null}
          </div>
          {property.consultantName ? (
            <span
              className="inline-flex max-w-[140px] items-center gap-1.5 rounded-full bg-muted/70 px-2.5 py-0.5 text-[11px] font-medium text-foreground/90 transition-colors"
              title={`مشاور: ${property.consultantName}`}
            >
              <User className="size-3 shrink-0 text-primary" />
              <span className="truncate">مشاور: {property.consultantName}</span>
            </span>
          ) : null}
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
  const [imgFailed, setImgFailed] = React.useState(false);
  const imgSrc =
    resolveMediaUrl(property.img) ??
    (property.img?.trim() ? property.img.trim() : undefined);
  const showImage = Boolean(imgSrc) && !imgFailed;

  return (
    <div
      className={cn(
        "flex w-60 items-center gap-3 rounded-2xl border border-border/60 bg-card/90 p-2.5 shadow-xl shadow-black/10 backdrop-blur-md",
        className,
      )}
    >
      <div className="relative size-14 shrink-0 overflow-hidden rounded-xl">
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imgSrc}
            alt={property.title}
            className="size-full object-cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <PropertyImagePlaceholder accent={property.color} />
        )}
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
