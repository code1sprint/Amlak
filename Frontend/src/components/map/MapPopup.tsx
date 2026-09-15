"use client";

import * as React from "react";
import { createRoot, type Root } from "react-dom/client";
import { motion } from "framer-motion";
import {
  MapPin,
  Maximize,
  BedDouble,
  Eye,
  Navigation,
  Copy,
  Check,
} from "lucide-react";
import type { PropertyStatus } from "@/types";
import { PROPERTY_STATUS_LABELS } from "@/constants";
import { cn } from "@/lib/utils";

export interface MapPopupContentProps {
  /** Property code / ID, e.g. "P-011". Shown in the header strip. */
  code: string;
  /** Property name / title. The secondary headline of the popup. */
  title?: string;
  /**
   * Compact currency label, e.g. "۶٫۸ میلیارد تومان".
   * Split into a large figure + a smaller currency unit for hierarchy.
   */
  priceLabel?: string;
  status: PropertyStatus;
  statusColor: string;
  /** Optional cover image shown above the header. */
  imageUrl?: string;
  address?: string;
  area?: number;
  rooms?: number;
  onViewDetails?: () => void;
  onNavigate?: () => void;
  onCopyLocation?: () => void;
  /**
   * Force a denser layout (narrow map / phone). When omitted, layout adapts via
   * CSS based on the popup's own width.
   */
  compact?: boolean;
}

/**
 * Splits a formatted currency label into its numeric figure and trailing unit,
 * e.g. "۶٫۸ میلیارد تومان" → { figure: "۶٫۸ میلیارد", unit: "تومان" }.
 * The figure is rendered large/bold; the unit stays smaller — the core of the
 * popup's price hierarchy. Falls back gracefully when no unit is present.
 */
function splitPriceLabel(
  priceLabel: string,
): { figure: string; unit?: string } {
  const trimmed = priceLabel.trim();
  const separator = trimmed.lastIndexOf(" ");
  if (separator === -1) return { figure: trimmed };
  return {
    figure: trimmed.slice(0, separator),
    unit: trimmed.slice(separator + 1),
  };
}

/**
 * The inner popup content — a shadcn-style Card rendered inside a MapLibre
 * Popup via a React portal. Animations use framer-motion (fade + scale + slide).
 *
 * Width is driven by the MapLibre popup `maxWidth` (set from the map container).
 * Below ~360px the card switches to a denser layout so it stays readable on
 * phones and narrow map panes.
 */
export function MapPopupContent({
  code,
  title,
  priceLabel,
  status,
  statusColor,
  imageUrl,
  address,
  area,
  rooms,
  onViewDetails,
  onNavigate,
  onCopyLocation,
  compact = false,
}: MapPopupContentProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = React.useCallback(async () => {
    onCopyLocation?.();
    try {
      await navigator.clipboard.writeText(address ? `${address}` : code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be unavailable */
    }
  }, [onCopyLocation, address, code]);

  const price = priceLabel ? splitPriceLabel(priceLabel) : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 4 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      dir="rtl"
      data-compact={compact ? "true" : undefined}
      className={cn(
        "amlak-popup-card w-full max-w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xl",
        compact && "amlak-popup-card--compact",
      )}
    >
      {imageUrl ? (
        <div className="amlak-popup-card__media relative w-full overflow-hidden bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={title || code}
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      {/* Header strip — Property ID + Availability badge */}
      <div
        className="amlak-popup-card__header flex items-center justify-between gap-2"
        style={{
          background: `linear-gradient(135deg, ${statusColor}26 0%, ${statusColor}0d 100%)`,
        }}
      >
        <span className="amlak-popup-card__code text-label tabular-nums text-foreground/80 truncate">
          {code}
        </span>
        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 font-semibold leading-tight sm:px-2"
          style={{
            backgroundColor: `${statusColor}1a`,
            color: statusColor,
            fontSize: "var(--popup-caption-size)",
            lineHeight: "var(--popup-caption-lh)",
          }}
        >
          <span
            className="inline-block size-1.5 rounded-full"
            style={{ backgroundColor: statusColor }}
            aria-hidden
          />
          <span className="max-w-[7rem] truncate sm:max-w-none">
            {PROPERTY_STATUS_LABELS[status]}
          </span>
        </span>
      </div>

      {/* Body */}
      <div className="amlak-popup-card__body">
        {title ? (
          <h3 className="amlak-popup-card__title line-clamp-2 font-heading font-semibold leading-tight text-foreground sm:line-clamp-1">
            {title}
          </h3>
        ) : null}

        {address ? (
          <p className="amlak-popup-card__meta flex items-center gap-1 text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="line-clamp-1">{address}</span>
          </p>
        ) : null}

        {price ? (
          <div className="amlak-popup-card__price flex flex-wrap items-baseline gap-x-1.5 gap-y-0 pt-0.5">
            <span className="text-display leading-none text-foreground break-words">
              {price.figure}
            </span>
            {price.unit ? (
              <span className="font-medium leading-tight text-muted-foreground">
                {price.unit}
              </span>
            ) : null}
          </div>
        ) : null}

        {area !== undefined || rooms !== undefined ? (
          <div className="amlak-popup-card__specs flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-2">
            {area !== undefined ? (
              <span className="inline-flex items-center gap-1">
                <Maximize className="size-3.5 text-muted-foreground" aria-hidden />
                <span className="font-medium tabular-nums text-foreground">
                  {area.toLocaleString("fa-IR")}
                </span>
                <span className="text-muted-foreground">م²</span>
              </span>
            ) : null}
            {rooms !== undefined ? (
              <span className="inline-flex items-center gap-1">
                <BedDouble className="size-3.5 text-muted-foreground" aria-hidden />
                <span className="font-medium tabular-nums text-foreground">
                  {rooms.toLocaleString("fa-IR")}
                </span>
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Footer actions */}
      <div className="amlak-popup-card__actions grid grid-cols-3 gap-1 border-t border-border bg-muted/30 sm:gap-1.5">
        <PopupAction
          icon={<Eye className="size-3.5 sm:size-4" />}
          label="مشاهده"
          onClick={onViewDetails}
        />
        <PopupAction
          icon={<Navigation className="size-3.5 sm:size-4" />}
          label="مسیریابی"
          onClick={onNavigate}
        />
        <PopupAction
          icon={
            copied ? (
              <Check className="size-3.5 text-success sm:size-4" />
            ) : (
              <Copy className="size-3.5 sm:size-4" />
            )
          }
          label={copied ? "کپی شد" : "کپی"}
          onClick={handleCopy}
          active={copied}
        />
      </div>
    </motion.div>
  );
}

interface PopupActionProps {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  active?: boolean;
}

function PopupAction({ icon, label, onClick, active }: PopupActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1.5 text-label transition-colors sm:gap-1 sm:px-1 sm:py-2",
        "hover:bg-background hover:shadow-sm",
        active
          ? "text-success"
          : "text-muted-foreground hover:text-foreground",
      )}
      style={{
        fontSize: "var(--popup-meta-size)",
        lineHeight: "var(--popup-meta-lh)",
      }}
    >
      {icon}
      <span className="w-full truncate text-center leading-tight">{label}</span>
    </button>
  );
}

/** Result of mounting popup content into a detached DOM node. */
export interface PopupContentHandle {
  element: HTMLDivElement;
  cleanup: () => void;
}

/**
 * Creates a container div, mounts `MapPopupContent` into it via a React root,
 * and returns the element (to pass to `Popup.setDOMContent`) plus a cleanup fn.
 *
 * The caller MUST invoke `cleanup()` when the popup is removed to unmount the
 * React tree and avoid leaking the root.
 */
export function createPopupContent(props: MapPopupContentProps): PopupContentHandle {
  const element = document.createElement("div");
  element.className = "amlak-popup-root";
  const root: Root = createRoot(element);
  root.render(<MapPopupContent {...props} />);

  return {
    element,
    cleanup: () => {
      // Defer unmount to allow exit animations; flush on next tick.
      window.setTimeout(() => root.unmount(), 0);
    },
  };
}

export default MapPopupContent;
