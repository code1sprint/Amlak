"use client";

/**
 * AMLAK CRM — Property Card
 * --------------------------
 * Premium property card for the grid view. Shows a gradient/image header with
 * code & status overlays, key specs, price, and the assigned consultant.
 * Clicking the card navigates to the property detail page.
 */

import { motion } from "framer-motion";
import * as React from "react";
import {
  BedDoubleIcon,
  CarIcon,
  GlobeIcon,
  LayersIcon,
  MapPinIcon,
  MaximizeIcon,
} from "lucide-react";
import { toast } from "sonner";
import { togglePropertyPublishToSite } from "@/services/property-service";
import { usePropertyStore } from "@/store/property-store";

import {
  PROPERTY_STATUS_COLORS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  commercialRentInvolvesGoodwill,
} from "@/constants";
import { DealType, ListingMode, type Property, type User } from "@/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatCompact, formatCurrency, getInitials } from "@/utils/format";
import { resolveMediaUrl } from "@/utils/media";
import { propertyGradient, propertyIcon } from "./property-visuals";
import { PropertyCompletenessBadge } from "./property-completeness-badge";

export interface PropertyCardProps {
  property: Property;
  /** Optional consultant (user) to display as the avatar. */
  consultant?: User;
  /** Optional index for staggered entrance animation. */
  index?: number;
  /** Extra actions (e.g. Divar copy). Clicks are isolated from card navigation. */
  actions?: React.ReactNode;
  selectable?: boolean;
  selected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  className?: string;
}

export function PropertyCard({
  property,
  consultant,
  index = 0,
  actions,
  selectable = false,
  selected = false,
  onSelectedChange,
  className,
}: PropertyCardProps) {
  const Icon = propertyIcon(property.propertyType);
  const gradient = propertyGradient(property.propertyType);
  const coverIndex = property.coverImageIndex ?? 0;
  const cover =
    resolveMediaUrl(property.images[coverIndex] ?? property.images[0]) ??
    undefined;
  const hasRental =
    property.dealType === DealType.RENT ||
    property.mortgage > 0 ||
    property.rent > 0;
  const isPreSale =
    property.dealType === DealType.PRE_SALE ||
    property.listingMode === ListingMode.PRE_SALE;
  const isRentDeal = property.dealType === DealType.RENT;

  const location = [property.district, property.city]
    .filter(Boolean)
    .join("، ");

  const [published, setPublished] = React.useState(property.publishToSite !== false);
  const [toggling, setToggling] = React.useState(false);

  React.useEffect(() => {
    setPublished(property.publishToSite !== false);
  }, [property.publishToSite]);

  const handleTogglePublish = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (toggling) return;
    setToggling(true);
    const next = !published;
    setPublished(next);
    try {
      await togglePropertyPublishToSite(property.id, next);
      usePropertyStore.getState().setPropertyPublishToSite(property.id, next);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("landing:refresh"));
      }
      toast.success(next ? "ملک در وب‌سایت منتشر شد" : "ملک از وب‌سایت برداشته شد");
    } catch {
      setPublished(!next);
      toast.error("تغییر وضعیت انتشار در سایت با خطا مواجه شد");
    } finally {
      setToggling(false);
    }
  };

  const rentPriceLine = (() => {
    if (!hasRental) return null;
    const mortgage = property.mortgage ?? 0;
    const rent = property.rent ?? 0;
    const goodwill = commercialRentInvolvesGoodwill(property.commercialRentSubject);
    if (mortgage > 0 && rent <= 0) {
      return {
        primary: `${goodwill ? "رهن سرقفلی" : "رهن کامل"} ${formatCurrency(mortgage)}`,
        secondary: null as string | null,
      };
    }
    if (mortgage > 0 && rent > 0) {
      return {
        primary: `${goodwill ? "رهن سرقفلی" : "رهن"} ${formatCurrency(mortgage)}`,
        secondary: `${goodwill ? "اجاره سرقفلی" : "اجاره"} ${formatCurrency(rent, false)}`,
      };
    }
    if (rent > 0) {
      return {
        primary: `${goodwill ? "اجاره سرقفلی" : "اجاره"} ${formatCurrency(rent)}`,
        secondary: null as string | null,
      };
    }
    return { primary: "رهن و اجاره", secondary: null as string | null };
  })();

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.3) }}
      whileHover={{ y: -4 }}
      className={cn(
        "group relative flex cursor-pointer flex-col overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10 transition-shadow hover:shadow-lg",
        selected && "ring-2 ring-primary/60",
        className,
      )}
      role={selectable ? "checkbox" : undefined}
      aria-checked={selectable ? selected : undefined}
      tabIndex={selectable ? 0 : undefined}
    >
      {/* Media */}
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt={property.title}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div
            className={cn(
              "flex size-full items-center justify-center bg-gradient-to-br",
              gradient,
            )}
          >
            <Icon className="size-12 text-white/90" />
          </div>
        )}

        {selectable ? (
          <div
            className="absolute left-2 top-2 z-10"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <Checkbox
              checked={selected}
              aria-label={`انتخاب ${property.code}`}
              className="size-5 border-white/70 bg-black/45 data-checked:border-primary"
              onCheckedChange={(value) => onSelectedChange?.(Boolean(value))}
            />
          </div>
        ) : null}

        {/* Code badge */}
        <Badge
          variant="secondary"
          className={cn(
            "absolute top-2 bg-black/55 text-white backdrop-blur-sm",
            selectable ? "left-9" : "left-2",
          )}
        >
          {property.code}
        </Badge>

        {/* Status badge */}
        <span
          className={cn(
            "absolute right-2 top-2 rounded-full px-2 py-0.5 text-xs font-medium backdrop-blur-sm",
            PROPERTY_STATUS_COLORS[property.status],
          )}
        >
          {PROPERTY_STATUS_LABELS[property.status]}
        </span>

        {/* Type + deal chips */}
        <div className="absolute bottom-2 left-2 flex flex-wrap items-center gap-1">
          <span className="rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            {PROPERTY_TYPE_LABELS[property.propertyType]}
          </span>
          {isPreSale ? (
            <span className="rounded-md bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
              پیش‌فروش
            </span>
          ) : null}
          {isRentDeal ? (
            <span className="rounded-md bg-sky-600/90 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
              رهن و اجاره
            </span>
          ) : null}
        </div>

        {/* Site publish toggle badge */}
        <button
          type="button"
          onClick={handleTogglePublish}
          disabled={toggling}
          title={published ? "کلیک برای عدم انتشار در سایت" : "کلیک برای انتشار در سایت"}
          className={cn(
            "absolute bottom-2 right-2 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium backdrop-blur-sm transition-all hover:scale-105 active:scale-95 cursor-pointer z-10",
            published
              ? "bg-emerald-600/90 text-white shadow-xs"
              : "bg-black/60 text-muted-foreground line-through hover:text-white",
          )}
        >
          <GlobeIcon className="size-3" />
          <span>{published ? "در سایت" : "عدم انتشار"}</span>
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="line-clamp-1 font-heading text-sm font-semibold text-foreground">
          {property.title}
        </h3>

        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPinIcon className="size-3 shrink-0" />
          <span className="line-clamp-1">{location || "—"}</span>
        </p>

        {/* Specs */}
        <div className="mt-1 grid grid-cols-4 gap-1 text-[11px] text-muted-foreground">
          <Spec icon={BedDoubleIcon} value={String(property.rooms ?? 0)} label="اتاق" />
          <Spec icon={MaximizeIcon} value={`${formatCompact(property.area)} م²`} label="متراژ" />
          <Spec icon={LayersIcon} value={String(property.floor ?? 0)} label="طبقه" />
          <Spec icon={CarIcon} value={property.parking ? "✓" : "—"} label="پارکینگ" />
        </div>

        {/* Price */}
        <div className="mt-auto pt-2">
          {rentPriceLine ? (
            <div className="space-y-0.5">
              <p className="font-heading text-base font-bold text-foreground">
                {rentPriceLine.primary}
              </p>
              {rentPriceLine.secondary ? (
                <p className="text-[11px] text-muted-foreground">
                  {rentPriceLine.secondary}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="font-heading text-base font-bold text-foreground">
              {formatCurrency(property.price)}
            </p>
          )}
        </div>

        {/* Footer: Consultant & Completeness */}
        <div className="flex items-center justify-between gap-1 border-t border-border/60 pt-2">
          {consultant ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <Avatar className="size-5 shrink-0">
                <AvatarFallback className="text-[9px]">
                  {getInitials(consultant.name)}
                </AvatarFallback>
              </Avatar>
              <span className="truncate text-[11px] text-muted-foreground">
                {consultant.name}
              </span>
            </div>
          ) : (
            <div />
          )}
          <PropertyCompletenessBadge property={property} className="shrink-0 text-[10px]" />
        </div>

        {actions ? (
          <div
            className={cn(
              "mt-2 border-t border-border/60 pt-2.5",
              "[@media(hover:hover)]:absolute [@media(hover:hover)]:inset-x-0 [@media(hover:hover)]:bottom-0 [@media(hover:hover)]:z-20 [@media(hover:hover)]:mt-0 [@media(hover:hover)]:border-t-0 [@media(hover:hover)]:bg-card/95 [@media(hover:hover)]:p-3 [@media(hover:hover)]:shadow-[0_-8px_24px_rgba(0,0,0,0.08)] [@media(hover:hover)]:backdrop-blur-sm",
              "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:transition-opacity [@media(hover:hover)]:duration-200",
              "[@media(hover:hover)]:group-hover:pointer-events-auto [@media(hover:hover)]:group-hover:opacity-100",
              "[@media(hover:hover)]:group-focus-within:pointer-events-auto [@media(hover:hover)]:group-focus-within:opacity-100",
            )}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
            onKeyDown={(event) => event.stopPropagation()}
          >
            {actions}
          </div>
        ) : null}
      </div>
    </motion.article>
  );
}

function Spec({
  icon: Icon,
  value,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-0.5 rounded-md bg-muted/50 py-1">
      <Icon className="size-3" />
      <span className="font-medium text-foreground">{value}</span>
      <span className="sr-only">{label}</span>
    </div>
  );
}
