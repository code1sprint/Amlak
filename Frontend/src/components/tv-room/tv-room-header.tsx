"use client";

import * as React from "react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { useAgency } from "@/components/agency-provider";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import { toFa } from "@/components/landing/data/content";
import { formatTvClock } from "@/lib/tv-room";
import { resolveMediaUrl } from "@/utils/media";
import { cn } from "@/lib/utils";

type TvRoomHeaderProps = {
  propertyIndex: number;
  propertyCount: number;
  imageIndex: number;
  imageCount: number;
  currentThumbSrc?: string;
  city?: string;
};

function CounterThumbnail({ src }: { src?: string }) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const resolved = src ? resolveMediaUrl(src) : undefined;
  const failed = Boolean(src && failedSrc === src);

  if (!resolved || failed) {
    return (
      <span
        className="size-7 shrink-0 rounded-lg border border-white/20 bg-white/10"
        aria-hidden
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- small dynamic CMS thumbnail on TV signage
    <img
      src={resolved}
      alt=""
      draggable={false}
      onError={() => setFailedSrc(src ?? null)}
      className="size-7 shrink-0 rounded-lg border border-white/20 object-cover"
    />
  );
}

/** Top header for the TV Room: agency brand + clock, slide dots, and thumbnail counters. */
export function TvRoomHeader({
  propertyIndex,
  propertyCount,
  imageIndex,
  imageCount,
  currentThumbSrc,
  city,
}: TvRoomHeaderProps) {
  const { agency } = useAgency();
  const [clock, setClock] = React.useState("");

  React.useEffect(() => {
    const updateClock = () => setClock(formatTvClock(new Date()));
    updateClock();
    const id = window.setInterval(updateClock, 15_000);
    return () => window.clearInterval(id);
  }, []);

  const agencyName = agency.name || DEFAULT_AGENCY.name;
  const cleanCity = city?.trim() ?? "";

  return (
    <header className="pointer-events-none flex flex-wrap items-center justify-between gap-3 sm:gap-4">
      {/* Right (RTL start): Brand + TV ROOM badge + live clock & city */}
      <div className="pointer-events-auto flex items-center gap-3">
        <BrandLogo
          size={46}
          variant="light"
          inverted
          className="[&_span:first-child]:ring-white/35"
          nameClassName="text-white"
        />
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="font-heading text-base font-bold tracking-tight text-white drop-shadow-sm sm:text-lg">
              {agencyName}
            </span>
            <span
              dir="ltr"
              className="rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wider text-white backdrop-blur-sm"
              style={{
                borderColor:
                  "color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 55%, rgba(255,255,255,0.45))",
                background:
                  "linear-gradient(to left, color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 82%, transparent), color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 48%, transparent))",
                boxShadow:
                  "0 0 18px color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 55%, transparent)",
              }}
            >
              TV ROOM
            </span>
          </div>
          {clock || cleanCity ? (
            <div className="flex items-center gap-2 text-xs font-medium text-white/75 tabular-nums sm:text-sm">
              {clock ? <span>{clock}</span> : null}
              {clock && cleanCity ? (
                <span className="text-white/35" aria-hidden>
                  |
                </span>
              ) : null}
              {cleanCity ? <span>{cleanCity}</span> : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Center: Gallery slide pagination pill */}
      {imageCount > 1 ? (
        <div
          className="order-3 mx-auto flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-3.5 py-2 backdrop-blur-md lg:order-2"
          aria-hidden
        >
          {Array.from({ length: imageCount }).map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-1.5 rounded-full transition-all duration-500",
                i === imageIndex
                  ? "w-7 bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)]"
                  : i < imageIndex
                    ? "w-1.5 bg-white/55"
                    : "w-1.5 bg-white/30",
              )}
            />
          ))}
        </div>
      ) : null}

      {/* Left (RTL end): Property & image counters with thumbnail previews */}
      {propertyCount > 0 ? (
        <div className="order-2 flex items-center gap-3 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-xs font-medium text-white/90 shadow-lg backdrop-blur-xl sm:text-sm lg:order-3">
          {imageCount > 1 ? (
            <>
              <div className="flex items-center gap-2">
                <CounterThumbnail src={currentThumbSrc} />
                <span className="whitespace-nowrap tabular-nums">
                  تصویر {toFa(imageIndex + 1)} از {toFa(imageCount)}
                </span>
              </div>
              <span className="h-5 w-px bg-white/15" aria-hidden />
            </>
          ) : null}
          <div className="flex items-center gap-2">
            <CounterThumbnail src={currentThumbSrc} />
            <span className="whitespace-nowrap tabular-nums">
              ملک {toFa(propertyIndex + 1)} از {toFa(propertyCount)}
            </span>
          </div>
        </div>
      ) : null}
    </header>
  );
}
