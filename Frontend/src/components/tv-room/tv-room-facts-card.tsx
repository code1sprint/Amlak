"use client";

import * as React from "react";
import {
  ArrowLeftRight,
  Building2,
  Calendar,
  Compass,
  Info,
  Layers,
  Palette,
} from "lucide-react";

import { listingFacts } from "@/lib/landing-listing";
import { dedupeTvAmenities, selectTvBottomFacts } from "@/lib/tv-room";
import type { LandingFeaturedProperty } from "@/types";
import { cn } from "@/lib/utils";

const MAX_AMENITIES = 6;
const MAX_BOTTOM_FACTS = 6;

const FACT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "سال ساخت": Calendar,
  "جهت واحد": Compass,
  "موقعیت ملک": Compass,
  "تعداد طبقات": Building2,
  طبقه: Building2,
  "نمای ساختمان": Layers,
  نما: Layers,
  "سبک معماری": Palette,
  "وضعیت ملک": ArrowLeftRight,
  تحویل: ArrowLeftRight,
};

type TvRoomFactsCardProps = {
  property: LandingFeaturedProperty;
  progress: number;
  className?: string;
};

/** Bottom-left frosted glass card displaying technical facts, amenities, and slide progress. */
export function TvRoomFactsCard({
  property,
  progress,
  className,
}: TvRoomFactsCardProps) {
  const facts = selectTvBottomFacts(listingFacts(property), MAX_BOTTOM_FACTS);
  const amenities = dedupeTvAmenities(property.amenities ?? [], MAX_AMENITIES);

  const hasFacts = facts.length > 0;
  const hasAmenities = amenities.length > 0;
  const clampedProgress = Math.max(0, Math.min(100, progress * 100));

  return (
    <section
      aria-label="جزئیات فنی و امکانات ملک"
      className={cn(
        "flex flex-col justify-between rounded-2xl border border-white/15 px-5 pt-4 pb-3 shadow-2xl backdrop-blur-xl",
        className,
      )}
      style={{
        backgroundColor:
          "color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 22%, rgba(10, 6, 8, 0.74))",
      }}
    >
      <div>
        {hasFacts ? (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
            {facts.map((fact) => {
              const Icon = FACT_ICONS[fact.label] ?? Info;
              return (
                <div key={fact.label} className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className="size-4 shrink-0 text-white/55 sm:size-[18px]"
                    aria-hidden
                  />
                  <div className="min-w-0">
                    <dt className="truncate text-[11px] text-white/55 sm:text-xs">
                      {fact.label}:
                    </dt>
                    <dd className="truncate text-xs font-bold text-white sm:text-sm">
                      {fact.value}
                    </dd>
                  </div>
                </div>
              );
            })}
          </dl>
        ) : null}

        {hasFacts && hasAmenities ? (
          <div className="my-3 h-px bg-white/10" aria-hidden />
        ) : null}

        {hasAmenities ? (
          <div className="flex min-w-0 items-baseline gap-x-2.5 text-xs sm:text-sm">
            <span
              className="shrink-0 font-semibold"
              style={{
                color:
                  "color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 32%, white)",
              }}
            >
              امکانات:
            </span>
            <p className="line-clamp-2 min-w-0 text-white/85">
              {amenities.join(" • ")}
            </p>
          </div>
        ) : null}
      </div>

      <div
        className={cn(
          "h-1 w-full overflow-hidden rounded-full bg-white/15",
          hasFacts || hasAmenities ? "mt-3.5" : "mt-0",
        )}
        aria-hidden
      >
        <div
          className="h-full rounded-full transition-none"
          style={{
            width: `${clampedProgress}%`,
            background:
              "linear-gradient(to left, color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 35%, white), var(--agency-primary, var(--brand-primary)))",
            boxShadow:
              "0 0 12px color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 80%, white)",
          }}
        />
      </div>
    </section>
  );
}
