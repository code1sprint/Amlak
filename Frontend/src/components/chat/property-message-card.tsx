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
    <div className="rounded-xl overflow-hidden border bg-card text-card-foreground shadow-sm max-w-[280px] my-1">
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
        <div className="flex items-center justify-center h-20 bg-muted/50 text-muted-foreground">
          <Building2 className="h-8 w-8 opacity-40" />
        </div>
      )}

      <div className="p-2.5 flex flex-col gap-1.5">
        <h4 className="text-xs font-semibold line-clamp-1">
          {propertyTitle || "فایل ملکی"}
        </h4>
        <p className="text-[11px] font-medium text-primary">
          {formattedPrice}
        </p>

        <Link
          href={`/properties/${propertyId}`}
          target="_blank"
          className="mt-1 flex items-center justify-center gap-1.5 w-full rounded-md bg-secondary text-secondary-foreground py-1 text-[11px] font-medium hover:bg-secondary/80 transition-colors"
        >
          <span>مشاهده جزئیات ملک</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
