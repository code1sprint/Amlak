"use client";

/**
 * AMLAK CRM — Property Map Page
 * -----------------------------
 * Interactive MapLibre GL map plotting every property as a colour-coded
 * marker with clustering and popups. The map component is loaded with
 * `next/dynamic` (ssr: false) because MapLibre requires `window`.
 * Clicking a marker opens a preview card with quick details and a link
 * to the property.
 */

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { BedDoubleIcon, MapPinIcon, MaximizeIcon, XIcon } from "lucide-react";

import {
  PROPERTY_STATUS_COLORS,
  PROPERTY_TYPE_LABELS,
  PropertyStatus,
} from "@/constants";
import type { Property } from "@/types";
import { getProperties } from "@/services/property-service";
import { PageHeader, EmptyState, type Breadcrumb } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SelectField } from "@/components/ui/select-field";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/utils/format";
import { cn } from "@/lib/utils";

import type { MapRef } from "@/components/map/Map";
import { STATUS_COLORS } from "@/components/map/lib/map-config";
import type { MapMarkerData } from "@/components/map/types/map";

// MapLibre touches `window`; load it client-side only.
const PropertyMap = dynamic(
  () => import("@/components/map/Map").then((m) => m.Map),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
    ),
  },
);

/** Hex colour per status (keeps map markers in sync with the status palette). */
function statusHex(status: PropertyStatus): string {
  return STATUS_COLORS[status] ?? "#94a3b8";
}

export default function PropertyMapPage() {
  const [properties, setProperties] = React.useState<Property[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selected, setSelected] = React.useState<Property | null>(null);
  const [cityFilter, setCityFilter] = React.useState<string>("ALL");

  React.useEffect(() => {
    let active = true;
    getProperties({ limit: 9999 }).then((res) => {
      if (active) {
        setProperties(res.data);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const cities = React.useMemo(() => {
    const set = new Set(properties.map((p) => p.city));
    return ["ALL", ...Array.from(set)];
  }, [properties]);

  const visible = React.useMemo(
    () =>
      properties.filter(
        (p) =>
          cityFilter === "ALL" || p.city === cityFilter,
      ),
    [properties, cityFilter],
  );

  const markers = React.useMemo<MapMarkerData[]>(
    () =>
      visible
        .filter((p) => p.coordinates && isFinite(p.coordinates.lat) && isFinite(p.coordinates.lng))
        .map((p) => ({
          id: p.id,
          lat: p.coordinates.lat,
          lng: p.coordinates.lng,
          color: STATUS_COLORS[p.status] ?? "#94a3b8",
          code: p.code,
          priceLabel: formatCurrency(p.price, true),
          title: p.title,
          status: p.status,
        })),
    [visible],
  );

  const legendItems = React.useMemo(
    () =>
      Object.values(PropertyStatus).map((s) => ({
        label: statusLabel(s),
        color: STATUS_COLORS[s] ?? "#94a3b8",
      })),
    [],
  );

  const mapRef = React.useRef<MapRef>(null);

  const resolvePopup = React.useCallback(
    (id: string) => {
      const property = visible.find((p) => p.id === id);
      if (!property) return undefined;
      return {
        address: `${property.city} - ${property.district}`,
        area: property.area,
        rooms: property.rooms,
        onViewDetails: () => window.open(`/properties/${property.id}`, "_self"),
        onNavigate: () => {
          const url = `https://www.google.com/maps/dir/?api=1&destination=${property.coordinates.lat},${property.coordinates.lng}`;
          window.open(url, "_blank");
        },
        onCopyLocation: () => {
          navigator.clipboard.writeText(
            `${property.coordinates.lat},${property.coordinates.lng}`,
          );
        },
      };
    },
    [visible],
  );

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "نقشه املاک" },
  ];

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader
        title="نقشه املاک"
        description="مشاهده تمام املاک روی نقشه با مختصات جغرافیایی"
        breadcrumbs={breadcrumbs}
        actions={
          <SelectField
            value={cityFilter}
            onValueChange={setCityFilter}
            triggerClassName="h-9 w-[160px]"
            options={cities.map((c) => ({
              value: c,
              label: c === "ALL" ? "همه شهرها" : c,
            }))}
          />
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* Map canvas */}
        <Card className="relative aspect-square overflow-hidden p-0 lg:aspect-auto lg:min-h-[600px]">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-muted border-t-primary" />
            </div>
          ) : visible.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <EmptyState icon={MapPinIcon} title="ملکی روی نقشه نیست" />
            </div>
          ) : (
            <PropertyMap
              ref={mapRef}
              markers={markers}
              selectedId={selected?.id ?? null}
              onMarkerClick={(id) =>
                setSelected(visible.find((p) => p.id === id) ?? null)
              }
              onMapClick={() => setSelected(null)}
              legendItems={legendItems}
              showLegend={true}
              showControls={true}
              clustering={true}
              resolvePopup={resolvePopup}
            />
          )}
        </Card>

        {/* Side panel / preview */}
        <div className="space-y-3">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Card className="overflow-hidden">
                  <div className="relative flex h-28 items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                    <span className="text-3xl font-bold text-primary/40">
                      {selected.code}
                    </span>
                    <button
                      onClick={() => setSelected(null)}
                      className="absolute right-2 top-2 rounded-full bg-background/80 p-1 hover:bg-background"
                    >
                      <XIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold leading-tight">{selected.title}</h3>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs", PROPERTY_STATUS_COLORS[selected.status])}>
                        {statusLabel(selected.status)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPinIcon className="h-3.5 w-3.5" />
                      {selected.city} - {selected.district}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <BedDoubleIcon className="h-3.5 w-3.5" /> {selected.rooms} خواب
                      </span>
                      <span className="flex items-center gap-1">
                        <MaximizeIcon className="h-3.5 w-3.5" /> {selected.area} م²
                      </span>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3">
                      <div className="text-xs text-muted-foreground">قیمت</div>
                      <div className="text-lg font-bold text-primary">
                        {formatCurrency(selected.price)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <Badge variant="secondary" className="text-xs">
                        {PROPERTY_TYPE_LABELS[selected.propertyType]}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-muted-foreground">
                      <div>عرض جغرافیایی: {selected.coordinates.lat.toFixed(4)}</div>
                      <div>طول جغرافیایی: {selected.coordinates.lng.toFixed(4)}</div>
                    </div>
                    <Link href={`/properties/${selected.id}`} className="block">
                      <Button className="w-full">مشاهده جزئیات ملک</Button>
                    </Link>
                  </div>
                </Card>
              </motion.div>
            ) : (
              <Card className="p-6">
                <div className="text-center text-sm text-muted-foreground">
                  <MapPinIcon className="mx-auto mb-2 h-8 w-8 opacity-50" />
                  یک نشانگر روی نقشه را انتخاب کنید تا جزئیات ملک نمایش داده شود.
                </div>
              </Card>
            )}
          </AnimatePresence>

          {/* Summary */}
          <Card className="p-4">
            <h4 className="mb-2 text-sm font-semibold">خلاصه</h4>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">تعداد املاک:</span>
                <span className="font-medium">{visible.length}</span>
              </div>
              {Object.values(PropertyStatus).map((s) => {
                const count = visible.filter((p) => p.status === s).length;
                return (
                  <div key={s} className="flex justify-between">
                    <span className="text-muted-foreground">{statusLabel(s)}:</span>
                    <span className="font-medium">{count}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function statusLabel(status: PropertyStatus): string {
  const map: Record<PropertyStatus, string> = {
    [PropertyStatus.AVAILABLE]: "موجود",
    [PropertyStatus.RESERVED]: "رزرو شده",
    [PropertyStatus.SOLD]: "فروخته شده",
    [PropertyStatus.RENTED]: "اجاره داده شده",
    [PropertyStatus.ARCHIVED]: "آرشیو",
  };
  return map[status];
}
