"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, ExternalLink } from "lucide-react";
import type { ChatMessageMetadata } from "@/types";
import { resolveMediaUrl } from "@/utils/media";

interface PropertyMessageCardProps {
  metadata: ChatMessageMetadata;
  isMe?: boolean;
}

export function PropertyMessageCard({ metadata, isMe }: PropertyMessageCardProps) {
  const { propertyId, propertyCode, propertyTitle, propertyPrice, propertyImage } =
    metadata;

  if (!propertyId) return null;

  const formattedPrice = propertyPrice
    ? new Intl.NumberFormat("fa-IR").format(propertyPrice) + " تومان"
    : "قیمت توافقی";

  return (
    <div className="rounded-2xl overflow-hidden border bg-background text-foreground border-border/80 shadow-sm w-full max-w-[320px] sm:max-w-[340px] my-1 text-right transition-all hover:shadow-md">
      {propertyImage ? (
        <div className="relative h-32 w-full bg-muted overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolveMediaUrl(propertyImage)}
            alt={propertyTitle || "تصویر ملک"}
            className="h-full w-full object-cover transition-transform hover:scale-105 duration-200"
          />
          {propertyCode && (
            <span className="absolute top-2 right-2 bg-black/60 backdrop-blur-md text-white text-[10px] px-2 py-0.5 rounded font-mono">
              کد: {propertyCode}
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-center h-24 bg-muted/40 text-muted-foreground relative">
          <Building2 className="h-8 w-8 opacity-40" />
          {propertyCode && (
            <span className="absolute top-2 right-2 bg-black/60 backdrop-blur-md text-white text-[10px] px-2 py-0.5 rounded font-mono">
              کد: {propertyCode}
            </span>
          )}
        </div>
      )}

      <div className="p-3 flex flex-col gap-1.5">
        <h4 className="text-xs font-semibold line-clamp-1">
          {propertyTitle || "فایل ملکی"}
        </h4>
        <p className="text-[11px] font-bold text-primary">
          {formattedPrice}
        </p>

        <Link
          href={`/properties/${propertyId}`}
          target="_blank"
          className="mt-1 flex items-center justify-center gap-1.5 w-full rounded-xl bg-secondary text-secondary-foreground py-1.5 text-[11px] font-medium hover:bg-secondary/80 transition-colors shadow-2xs"
        >
          <span>مشاهده جزئیات ملک</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
