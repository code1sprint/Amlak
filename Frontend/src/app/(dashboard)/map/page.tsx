"use client";

/**
 * AMLAK CRM — Property Map Page
 * -----------------------------
 * Interactive MapLibre GL map plotting every property as a colour-coded
 * marker with clustering and popups. The map component is loaded with
 * `next/dynamic` (ssr: false) because MapLibre requires `window`.
 * Clicking a marker opens a preview card with quick details and a link
 * to the property.
 *
 * Layout: desktop keeps a side panel; on smaller screens the map is
 * viewport-tall and the MapLibre tooltip uses a compact responsive card.
 */

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  BedDoubleIcon,
  MapPinIcon,
  MaximizeIcon,
  SlidersHorizontalIcon,
  XIcon,
} from "lucide-react";

import {
  IRAN_PROVINCE_NAMES,
  PROPERTY_STATUS_COLORS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  getCitiesForProvince,
} from "@/constants";
import type { Property } from "@/types";
import { PropertyStatus } from "@/types";
import { getAllProperties } from "@/services/property-service";
import { PageHeader, EmptyState, type Breadcrumb } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SelectField } from "@/components/ui/select-field";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/utils/format";
import { resolveMediaUrl } from "@/utils/media";
import { propertyHasUsage } from "@/lib/property-usage";
import { cn } from "@/lib/utils";

import type { MapRef } from "@/components/map/Map";
import { STATUS_COLORS } from "@/components/map/lib/map-config";
import type { MapMarkerData } from "@/components/map/types/map";
import { MapPlaceSearch } from "@/components/map/MapPlaceSearch";
import {
  ActivePropertyFilterBadge,
} from "@/modules/properties/property-filters";
import {
  DEFAULT_MAP_FILTERS,
  MAP_FILTER_ALL,
  MapFiltersDialog,
  countActiveMapFilters,
  type MapFilters,
} from "@/modules/properties/map-filters-dialog";
import type { PlaceSearchResult } from "@/services/property-service";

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

function propertyPriceLabel(property: Property): string {
  if (property.price > 0) return formatCurrency(property.price, true);
  if (property.rent > 0) return formatCurrency(property.rent, true);
  if (property.mortgage > 0) return formatCurrency(property.mortgage, true);
  return "—";
}

function propertyCoverUrl(property: Property): string | undefined {
  const coverIndex = property.coverImageIndex ?? 0;
  return resolveMediaUrl(property.images[coverIndex] ?? property.images[0]);
}

function propertyMetaLabel(property: Property): string {
  const parts = [
    PROPERTY_TYPE_LABELS[property.propertyType],
    property.area > 0
      ? `${property.area.toLocaleString("fa-IR")} م²`
      : null,
    property.rooms > 0
      ? `${property.rooms.toLocaleString("fa-IR")} خواب`
      : null,
  ].filter(Boolean);
  return parts.join(" · ");
}

function isAllFilter(value?: string | null): boolean {
  return (
    !value ||
    value === MAP_FILTER_ALL ||
    value === "__all__" ||
    value === "همه"
  );
}

function hasMapCoordinates(property: Property): boolean {
  const coords = property.coordinates;
  if (!coords) return false;
  const { lat, lng } = coords;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  // (0,0) is the zero-value for unset coordinates in the API.
  return !(lat === 0 && lng === 0);
}

function matchesMapFilters(property: Property, filters: MapFilters): boolean {
  // Province / city on «همه» → no location restriction; show every listing.
  if (!isAllFilter(filters.province)) {
    if (property.province) {
      if (property.province !== filters.province) return false;
    } else {
      // Legacy rows without province: keep if city belongs to the province.
      const cities = getCitiesForProvince(filters.province);
      if (!property.city || !cities.includes(property.city)) return false;
    }
  }
  if (!isAllFilter(filters.city) && property.city !== filters.city) {
    return false;
  }
  if (filters.status && property.status !== filters.status) return false;
  if (
    filters.propertyType &&
    property.propertyType !== filters.propertyType
  ) {
    return false;
  }
  if (filters.usageType && !propertyHasUsage(property, filters.usageType)) {
    return false;
  }
  if (
    filters.minPrice !== undefined &&
    property.price < filters.minPrice
  ) {
    return false;
  }
  if (
    filters.maxPrice !== undefined &&
    property.price > filters.maxPrice
  ) {
    return false;
  }
  if (
    filters.minMortgage !== undefined &&
    (property.mortgage ?? 0) < filters.minMortgage
  ) {
    return false;
  }
  if (
    filters.maxMortgage !== undefined &&
    (property.mortgage ?? 0) > filters.maxMortgage
  ) {
    return false;
  }
  if (
    filters.minRent !== undefined &&
    (property.rent ?? 0) < filters.minRent
  ) {
    return false;
  }
  if (
    filters.maxRent !== undefined &&
    (property.rent ?? 0) > filters.maxRent
  ) {
    return false;
  }
  if (filters.rooms !== undefined) {
    if (filters.rooms >= 4) {
      if (property.rooms < 4) return false;
    } else if (property.rooms !== filters.rooms) {
      return false;
    }
  }
  if (filters.minArea !== undefined && property.area < filters.minArea) {
    return false;
  }
  if (filters.maxArea !== undefined && property.area > filters.maxArea) {
    return false;
  }
  return true;
}

function PropertyPreviewCard({
  property,
  coverUrl,
  onClose,
  compact,
}: {
  property: Property;
  coverUrl?: string;
  onClose: () => void;
  /** Tighter image / padding for the mobile bottom sheet. */
  compact?: boolean;
}) {
  return (
    <Card className={cn("overflow-hidden", compact && "border-0 shadow-none")}>
      <div
        className={cn(
          "relative bg-gradient-to-br from-primary/20 to-primary/5",
          compact ? "aspect-[16/9]" : "aspect-[16/10]",
        )}
      >
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={property.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="text-3xl font-bold text-primary/40">
              {property.code}
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-2 top-2 rounded-full bg-background/80 p-1.5 hover:bg-background"
          aria-label="بستن"
        >
          <XIcon className="h-4 w-4" />
        </button>
      </div>
      <div className={cn("space-y-3", compact ? "p-3 pb-1" : "p-4")}>
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight">{property.title}</h3>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-xs",
              PROPERTY_STATUS_COLORS[property.status],
            )}
          >
            {PROPERTY_STATUS_LABELS[property.status]}
          </span>
        </div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="line-clamp-1">
            {[property.district, property.city, property.province]
              .filter(Boolean)
              .join(" - ")}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <BedDoubleIcon className="h-3.5 w-3.5" /> {property.rooms} خواب
          </span>
          <span className="flex items-center gap-1">
            <MaximizeIcon className="h-3.5 w-3.5" /> {property.area} م²
          </span>
        </div>
        <div className="rounded-lg bg-muted/50 p-3">
          <div className="text-xs text-muted-foreground">قیمت</div>
          <div className="text-lg font-bold text-primary">
            {propertyPriceLabel(property)}
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary" className="text-xs">
            {PROPERTY_TYPE_LABELS[property.propertyType]}
          </Badge>
        </div>
        {!compact ? (
          <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-muted-foreground">
            <div>عرض جغرافیایی: {property.coordinates.lat.toFixed(4)}</div>
            <div>طول جغرافیایی: {property.coordinates.lng.toFixed(4)}</div>
          </div>
        ) : null}
        <Link href={`/properties/${property.id}`} className="block">
          <Button className="w-full">مشاهده جزئیات ملک</Button>
        </Link>
      </div>
    </Card>
  );
}

function MapSummaryCard({
  visibleCount,
  markerCount,
  visible,
}: {
  visibleCount: number;
  markerCount: number;
  visible: Property[];
}) {
  return (
    <Card className="p-3 sm:p-4">
      <h4 className="mb-2 text-sm font-semibold">خلاصه</h4>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm lg:grid-cols-1">
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">تعداد املاک:</span>
          <span className="font-medium tabular-nums">{visibleCount}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">روی نقشه:</span>
          <span className="font-medium tabular-nums">{markerCount}</span>
        </div>
        {Object.values(PropertyStatus).map((s) => {
          const count = visible.filter((p) => p.status === s).length;
          return (
            <div key={s} className="flex justify-between gap-2">
              <span className="truncate text-muted-foreground">
                {PROPERTY_STATUS_LABELS[s]}:
              </span>
              <span className="font-medium tabular-nums">{count}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default function PropertyMapPage() {
  const [properties, setProperties] = React.useState<Property[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selected, setSelected] = React.useState<Property | null>(null);
  const [filters, setFilters] = React.useState<MapFilters>(DEFAULT_MAP_FILTERS);
  const [filtersOpen, setFiltersOpen] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    getAllProperties()
      .then((data) => {
        if (active) {
          setProperties(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setProperties([]);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const provinceCities = React.useMemo(
    () =>
      !isAllFilter(filters.province)
        ? getCitiesForProvince(filters.province)
        : [],
    [filters.province],
  );

  const visible = React.useMemo(
    () => properties.filter((p) => matchesMapFilters(p, filters)),
    [properties, filters],
  );

  const markers = React.useMemo<MapMarkerData[]>(
    () =>
      visible.filter(hasMapCoordinates).map((p) => ({
        id: p.id,
        lat: p.coordinates.lat,
        lng: p.coordinates.lng,
        color: STATUS_COLORS[p.status] ?? "#8A7E81",
        code: p.code,
        priceLabel: propertyPriceLabel(p),
        title: p.title,
        metaLabel: propertyMetaLabel(p),
        imageUrl: propertyCoverUrl(p),
        status: p.status,
      })),
    [visible],
  );

  const legendItems = React.useMemo(
    () =>
      Object.values(PropertyStatus).map((s) => ({
        label: PROPERTY_STATUS_LABELS[s],
        color: STATUS_COLORS[s] ?? "#8A7E81",
      })),
    [],
  );

  const mapRef = React.useRef<MapRef>(null);
  const activeFilterCount = countActiveMapFilters(filters);

  const placeBiasProvince = !isAllFilter(filters.province)
    ? filters.province
    : undefined;
  const placeBiasCity = !isAllFilter(filters.city) ? filters.city : undefined;

  const handlePlaceSelect = React.useCallback((result: PlaceSearchResult) => {
    mapRef.current?.flyToLocation(result.lng, result.lat, 16);
    mapRef.current?.setPlacePin(result.lng, result.lat);
    setSelected(null);
  }, []);

  const handlePlaceClear = React.useCallback(() => {
    mapRef.current?.clearPlacePin();
  }, []);

  const setProvince = (province: string) => {
    const next = isAllFilter(province) ? MAP_FILTER_ALL : province;
    setFilters((prev) => ({
      ...prev,
      province: next,
      city: MAP_FILTER_ALL,
    }));
    setSelected(null);
  };

  const setCity = (city: string) => {
    const next = isAllFilter(city) ? MAP_FILTER_ALL : city;
    setFilters((prev) => ({ ...prev, city: next }));
    setSelected(null);
  };

  const resolvePopup = React.useCallback(
    (id: string) => {
      const property = visible.find((p) => p.id === id);
      if (!property) return undefined;
      return {
        imageUrl: propertyCoverUrl(property),
        address: [property.district, property.city, property.province]
          .filter(Boolean)
          .join(" - "),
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

  const selectedCover = selected ? propertyCoverUrl(selected) : undefined;

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "نقشه املاک" },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="نقشه املاک"
        description="مشاهده تمام املاک روی نقشه با مختصات جغرافیایی"
        breadcrumbs={breadcrumbs}
        className="pb-4 md:pb-6"
        actions={
          <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
              <SelectField
                value={filters.province}
                onValueChange={setProvince}
                triggerClassName="w-full sm:w-[150px] md:h-9"
                options={[
                  { value: MAP_FILTER_ALL, label: "همه استان‌ها" },
                  ...IRAN_PROVINCE_NAMES.map((p) => ({ value: p, label: p })),
                ]}
              />
              <SelectField
                value={filters.city}
                onValueChange={setCity}
                disabled={isAllFilter(filters.province)}
                triggerClassName="w-full sm:w-[150px] md:h-9"
                placeholder={
                  isAllFilter(filters.province) ? "ابتدا استان" : "همه شهرها"
                }
                options={[
                  {
                    value: MAP_FILTER_ALL,
                    label: isAllFilter(filters.province)
                      ? "ابتدا استان"
                      : "همه شهرها",
                  },
                  ...provinceCities.map((c) => ({ value: c, label: c })),
                ]}
              />
            </div>
            <Button
              type="button"
              variant={
                filtersOpen || activeFilterCount > 0 ? "default" : "outline"
              }
              size="sm"
              className="w-full sm:w-auto md:h-9"
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontalIcon />
              فیلترها
              <ActivePropertyFilterBadge count={activeFilterCount} />
            </Button>
          </div>
        }
      />

      <MapFiltersDialog
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        value={filters}
        onApply={(next) => {
          setFilters({
            ...next,
            province: isAllFilter(next.province)
              ? MAP_FILTER_ALL
              : next.province,
            city: isAllFilter(next.city) ? MAP_FILTER_ALL : next.city,
          });
          setSelected(null);
        }}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* Map canvas — keep MapLibre mounted so markers reattach after ready. */}
        <Card
          className={cn(
            "relative overflow-hidden p-0",
            // Mobile / tablet: account for sticky TopNav + MobileBottomNav height.
            "h-[calc(100dvh-16rem)] min-h-[280px]",
            "sm:h-[min(62svh,560px)]",
            // Desktop: fill the side-panel column height.
            "lg:h-auto lg:min-h-[600px]",
          )}
        >
          {loading ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-muted border-t-primary" />
            </div>
          ) : null}
          {!loading && markers.length === 0 ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 p-4">
              <EmptyState
                icon={MapPinIcon}
                title="ملکی روی نقشه نیست"
                description="فیلترها را تغییر دهید یا برای املاک مختصات ثبت کنید."
              />
            </div>
          ) : null}
          {!loading ? (
            <>
              <MapPlaceSearch
                province={placeBiasProvince}
                city={placeBiasCity}
                onSelect={handlePlaceSelect}
                onClear={handlePlaceClear}
              />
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
                showPopup={true}
                clustering={true}
                resolvePopup={resolvePopup}
              />
            </>
          ) : null}
        </Card>

        {/* Desktop side panel */}
        <div className="hidden space-y-3 lg:block">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <PropertyPreviewCard
                  property={selected}
                  coverUrl={selectedCover}
                  onClose={() => setSelected(null)}
                />
              </motion.div>
            ) : (
              <Card className="p-6">
                <div className="text-center text-sm text-muted-foreground">
                  <MapPinIcon className="mx-auto mb-2 h-8 w-8 opacity-50" />
                  یک نشانگر روی نقشه را انتخاب کنید تا جزئیات ملک نمایش داده
                  شود.
                </div>
              </Card>
            )}
          </AnimatePresence>

          <MapSummaryCard
            visibleCount={visible.length}
            markerCount={markers.length}
            visible={visible}
          />
        </div>

        {/* Mobile / tablet summary under the map */}
        <div className="lg:hidden">
          <MapSummaryCard
            visibleCount={visible.length}
            markerCount={markers.length}
            visible={visible}
          />
        </div>
      </div>
    </div>
  );
}
