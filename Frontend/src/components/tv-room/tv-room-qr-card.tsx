"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Smartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { resolveTvListingUrl } from "@/lib/tv-room";
import { cn } from "@/lib/utils";

type TvRoomQrCardProps = {
  propertyId?: string;
  website?: string;
  className?: string;
};

const emptySubscribe = () => () => {};

/** Bottom-right frosted glass card with scannable listing QR code and details CTA. */
export function TvRoomQrCard({
  propertyId,
  website,
  className,
}: TvRoomQrCardProps) {
  const origin = React.useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => "",
  );

  if (!propertyId?.trim() && !website?.trim()) return null;

  const { href, qrValue, displayHost } = resolveTvListingUrl({
    origin,
    website,
    propertyId,
  });

  if (!href && !qrValue) return null;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-2xl border border-white/15 p-4 shadow-2xl backdrop-blur-xl",
        className,
      )}
      style={{
        backgroundColor:
          "color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 22%, rgba(10, 6, 8, 0.74))",
      }}
    >
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
        <div className="space-y-1">
          <div className="flex items-start gap-2 text-white">
            <Smartphone
              className="mt-0.5 size-4 shrink-0"
              style={{
                color:
                  "color-mix(in oklab, var(--agency-primary, var(--brand-primary)) 35%, white)",
              }}
              aria-hidden
            />
            <p className="text-sm font-bold leading-snug sm:text-base">
              اسکن برای جزئیات و تماس
            </p>
          </div>
          {displayHost ? (
            <p
              dir="ltr"
              className="truncate text-right font-mono text-xs text-white/60"
            >
              {displayHost}
            </p>
          ) : null}
        </div>

        {href ? (
          <Link
            href={href}
            className="pointer-events-auto inline-flex w-full items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary/60 sm:text-sm"
          >
            <span>جزئیات بیشتر</span>
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
          </Link>
        ) : null}
      </div>

      <div className="shrink-0 rounded-xl bg-white p-2 shadow-sm">
        {qrValue ? (
          <QRCodeSVG
            value={qrValue}
            size={96}
            level="M"
            bgColor="#ffffff"
            fgColor="#09090b"
          />
        ) : (
          <div className="size-24 rounded bg-neutral-200" aria-hidden />
        )}
      </div>
    </div>
  );
}
