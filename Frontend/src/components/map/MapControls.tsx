"use client";

import * as React from "react";
import maplibregl from "maplibre-gl";
import { Plus, Minus, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEFAULT_CENTER, DEFAULT_ZOOM } from "./lib/map-config";

export interface MapControlsProps {
  map: React.MutableRefObject<maplibregl.Map | null>;
  className?: string;
}

/**
 * Custom floating zoom + reset controls.
 *
 * A vertical button group anchored to the right edge of the map. Replaces
 * MapLibre's default `NavigationControl` (which is hidden via globals.css).
 */
export function MapControls({ map, className }: MapControlsProps) {
  const zoomIn = () => {
    map.current?.zoomIn({ duration: 300 });
  };

  const zoomOut = () => {
    map.current?.zoomOut({ duration: 300 });
  };

  const reset = () => {
    map.current?.flyTo({
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      duration: 800,
      essential: true,
    });
  };

  return (
    <div
      className={cn(
        "absolute top-3 z-10 flex flex-col gap-1.5",
        // Anchor to the right edge; in RTL the physical right is still the
        // conventional zoom-control location.
        "right-3",
        className,
      )}
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={zoomIn}
        aria-label="بزرگ‌نمایی"
        className="h-8 w-8 rounded-xl bg-background shadow-sm sm:h-9 sm:w-9"
      >
        <Plus className="size-4" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={zoomOut}
        aria-label="کوچک‌نمایی"
        className="h-8 w-8 rounded-xl bg-background shadow-sm sm:h-9 sm:w-9"
      >
        <Minus className="size-4" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={reset}
        aria-label="بازنشانی نمای نقشه"
        className="h-8 w-8 rounded-xl bg-background shadow-sm sm:h-9 sm:w-9"
      >
        <LocateFixed className="size-4" />
      </Button>
    </div>
  );
}

export default MapControls;
