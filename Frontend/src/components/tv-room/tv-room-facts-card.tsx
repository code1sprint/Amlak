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
import { selectTvBottomFacts } from "@/lib/tv-room";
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
  const amenities = (property.amenities ?? [])
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, MAX_AMENITIES);

  const hasFacts = facts.length > 0;
  const hasAmenities = amenities.length > 0;
  const clampedProgress = Math.max(0, Math.min(100, progress * 100));

  return (
    <section
      aria-label="جزئیات فنی و امکانات ملک"
      className={cn(
        "flex flex-col justify-between rounded-2xl border border-white/15 bg-[#071318]/75 px-5 pt-4 pb-3 shadow-2xl backdrop-blur-xl",
        className,
      )}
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
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm">
            <span className="font-semibold text-amber-300">امکانات:</span>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-white/85">
              {amenities.map((amenity, idx) => (
                <React.Fragment key={amenity}>
                  {idx > 0 ? (
                    <span className="text-white/35" aria-hidden>
                      •
                    </span>
                  ) : null}
                  <span>{amenity}</span>
                </React.Fragment>
              ))}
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
          className="h-full rounded-full bg-gradient-to-l from-amber-200 via-amber-400 to-amber-500 shadow-[0_0_12px_rgba(251,191,36,0.8)] transition-none"
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
    </section>
  );
}
