"use client";

/**
 * SUPER_ADMIN live-location dashboard: staff map, filters, history, export.
 */

import * as React from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangleIcon,
  DownloadIcon,
  MapPinIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  RouteIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import type maplibregl from "maplibre-gl";

import { PageHeader, EmptyState, type Breadcrumb } from "@/components/shared";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { MapRef } from "@/components/map/Map";
import type { MapMarkerData } from "@/components/map/types/map";
import { DEFAULT_CENTER } from "@/components/map/lib/map-config";
import { cn } from "@/lib/utils";
import {
  getInitials,
  isLiveStatus,
  liveLocationStatusBadge,
  liveLocationStatusColor,
  liveLocationStatusLabel,
} from "@/lib/live-location";
import { useLiveLocationStore } from "@/store/live-location-store";
import {
  exportStaffHistory,
  getStaffHistory,
  listRetentionAlerts,
  listStaff,
  type HistoryPoint,
  type LiveLocationHistoryPreset,
  type PresenceBroadcast,
  type RetentionAlert,
  type StaffLocationItem,
  type StatusCounts,
} from "@/services/live-location-service";
import { formatRelativeTime } from "@/utils/format";
import { resolveMediaUrl } from "@/utils/media";
import { ApiError } from "@/services/http-client";

const StaffMap = dynamic(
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

const HISTORY_SOURCE = "live-location-history";
const HISTORY_LAYER = "live-location-history-line";
const POLL_MS = 45_000;

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "همه وضعیت‌ها" },
  { value: "LIVE", label: "زنده" },
  { value: "STALE", label: "منقضی‌شده" },
  { value: "OFFLINE", label: "آفلاین" },
  { value: "DISABLED", label: "غیرفعال" },
];

const PRESET_OPTIONS: { value: LiveLocationHistoryPreset; label: string }[] = [
  { value: "today", label: "امروز" },
  { value: "yesterday", label: "دیروز" },
  { value: "week", label: "هفته اخیر" },
  { value: "custom", label: "بازه سفارشی" },
];

const LEGEND_ITEMS = [
  { label: "زنده", color: liveLocationStatusColor("LIVE") },
  { label: "منقضی‌شده", color: liveLocationStatusColor("STALE") },
  { label: "آفلاین", color: liveLocationStatusColor("OFFLINE") },
  { label: "غیرفعال", color: liveLocationStatusColor("DISABLED") },
];

const emptyCounts: StatusCounts = {
  live: 0,
  online: 0,
  stale: 0,
  offline: 0,
  disabled: 0,
  total: 0,
};

function staffHasCoords(s: StaffLocationItem): boolean {
  return (
    typeof s.lat === "number" &&
    typeof s.lng === "number" &&
    Number.isFinite(s.lat) &&
    Number.isFinite(s.lng) &&
    !(s.lat === 0 && s.lng === 0)
  );
}

function upsertStaff(
  items: StaffLocationItem[],
  presence: PresenceBroadcast,
): StaffLocationItem[] {
  const idx = items.findIndex((i) => i.userId === presence.userId);
  if (idx < 0) return items;
  const next = [...items];
  const prev = next[idx]!;
  next[idx] = {
    ...prev,
    lat: presence.lat,
    lng: presence.lng,
    accuracy: presence.accuracy,
    lastSeen: presence.lastSeen,
    status: presence.status,
    enabled: presence.enabled,
    offlineSince:
      presence.status === "OFFLINE" ? presence.lastSeen : prev.offlineSince,
  };
  return next;
}

function setHistoryPolyline(
  map: maplibregl.Map | null,
  points: HistoryPoint[],
) {
  if (!map) return;

  const apply = () => {
    try {
      if (!map.isStyleLoaded()) {
        map.once("load", apply);
        return;
      }
      const data: GeoJSON.FeatureCollection = {
        type: "FeatureCollection",
        features:
          points.length >= 2
            ? [
                {
                  type: "Feature",
                  properties: {},
                  geometry: {
                    type: "LineString",
                    coordinates: points.map((p) => [p.lng, p.lat]),
                  },
                },
              ]
            : [],
      };

      const source = map.getSource(HISTORY_SOURCE) as
        | maplibregl.GeoJSONSource
        | undefined;
      if (source) {
        source.setData(data);
      } else {
        map.addSource(HISTORY_SOURCE, { type: "geojson", data });
        if (!map.getLayer(HISTORY_LAYER)) {
          map.addLayer({
            id: HISTORY_LAYER,
            type: "line",
            source: HISTORY_SOURCE,
            layout: { "line-join": "round", "line-cap": "round" },
            paint: {
              "line-color": "#3D5A80",
              "line-width": 3.5,
              "line-opacity": 0.85,
            },
          });
        }
      }

      if (points.length >= 2) {
        const lons = points.map((p) => p.lng);
        const lats = points.map((p) => p.lat);
        map.fitBounds(
          [
            [Math.min(...lons), Math.min(...lats)],
            [Math.max(...lons), Math.max(...lats)],
          ],
          { padding: 64, duration: 800 },
        );
      }
    } catch {
      /* Map style not ready / source race — ignore to avoid crashing the page */
    }
  };

  apply();
}

function CountPill({
  label,
  value,
  active,
  onClick,
}: {
  label: string;
  value: number;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg border px-2.5 py-1.5 text-start transition-colors",
        active
          ? "border-primary/40 bg-primary/10"
          : "border-border bg-card hover:bg-muted/50",
      )}
    >
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold tabular-nums">
        {value.toLocaleString("fa-IR")}
      </div>
    </button>
  );
}

function StaffCard({
  staff,
  selected,
  onSelect,
  onHistory,
}: {
  staff: StaffLocationItem;
  selected: boolean;
  onSelect: () => void;
  onHistory: () => void;
}) {
  const avatarUrl = resolveMediaUrl(staff.avatar);
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full rounded-xl border p-3 text-start transition-colors",
        selected
          ? "border-primary/50 bg-primary/5"
          : "border-border bg-card hover:bg-muted/40",
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar className="size-10 shrink-0">
          {avatarUrl ? <AvatarImage src={avatarUrl} alt={staff.name} /> : null}
          <AvatarFallback>{getInitials(staff.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-sm font-medium">{staff.name}</p>
            <Badge className={cn("shrink-0", liveLocationStatusBadge(staff.status))}>
              {liveLocationStatusLabel(staff.status)}
            </Badge>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {staff.roleLabel || staff.role}
            {staff.phone ? ` · ${staff.phone}` : ""}
          </p>
          <p className="text-xs text-muted-foreground">
            {staff.lastSeen
              ? `آخرین مشاهده: ${formatRelativeTime(staff.lastSeen)}`
              : "هنوز موقعیتی ثبت نشده"}
          </p>
          {staffHasCoords(staff) ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-1 px-2 text-xs md:h-7"
              onClick={(e) => {
                e.stopPropagation();
                onHistory();
              }}
            >
              <RouteIcon className="size-3.5" />
              مسیر / تاریخچه
            </Button>
          ) : null}
        </div>
      </div>
    </button>
  );
}

function StaffDetailPanel({
  staff,
  onClose,
  onHistory,
}: {
  staff: StaffLocationItem;
  onClose: () => void;
  onHistory: () => void;
}) {
  const avatarUrl = resolveMediaUrl(staff.avatar);
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-3">
          <Avatar className="size-12">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt={staff.name} /> : null}
            <AvatarFallback>{getInitials(staff.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1">
            <h3 className="font-semibold leading-tight">{staff.name}</h3>
            <p className="text-xs text-muted-foreground" dir="ltr">
              {staff.phone || "—"}
            </p>
            <Badge className={liveLocationStatusBadge(staff.status)}>
              {liveLocationStatusLabel(staff.status)}
            </Badge>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="بستن"
        >
          <XIcon className="size-4" />
        </Button>
      </div>
      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">نقش</dt>
          <dd>{staff.roleLabel || staff.role}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">آخرین مشاهده</dt>
          <dd>
            {staff.lastSeen ? formatRelativeTime(staff.lastSeen) : "—"}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">از زمان آفلاین</dt>
          <dd>
            {staff.offlineSince
              ? formatRelativeTime(staff.offlineSince)
              : "—"}
          </dd>
        </div>
      </dl>
      <Button type="button" className="w-full" onClick={onHistory}>
        <RouteIcon className="size-4" />
        مشاهده مسیر / تاریخچه
      </Button>
    </div>
  );
}

export function LiveLocationDashboard() {
  const mapRef = React.useRef<MapRef>(null);
  const subscribePresence = useLiveLocationStore((s) => s.subscribePresence);

  const [items, setItems] = React.useState<StaffLocationItem[]>([]);
  const [counts, setCounts] = React.useState<StatusCounts>(emptyCounts);
  const [alerts, setAlerts] = React.useState<RetentionAlert[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState("");
  const [debouncedQ, setDebouncedQ] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [historyUserId, setHistoryUserId] = React.useState<string | null>(null);
  const [preset, setPreset] =
    React.useState<LiveLocationHistoryPreset>("today");
  const [customFrom, setCustomFrom] = React.useState<Date | undefined>();
  const [customTo, setCustomTo] = React.useState<Date | undefined>();
  const [historyLoading, setHistoryLoading] = React.useState(false);
  const [historyPoints, setHistoryPoints] = React.useState<HistoryPoint[]>([]);
  const [isNarrow, setIsNarrow] = React.useState(false);

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "موقعیت زنده" },
  ];

  React.useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(query.trim()), 300);
    return () => window.clearTimeout(t);
  }, [query]);

  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const apply = () => setIsNarrow(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const loadStaff = React.useCallback(async () => {
    try {
      const res = await listStaff({
        q: debouncedQ || undefined,
        status: statusFilter === "all" ? undefined : statusFilter,
      });
      setItems(res.items ?? []);
      setCounts(res.counts ?? emptyCounts);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "بارگذاری موقعیت کارکنان ناموفق بود",
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, statusFilter]);

  const loadAlerts = React.useCallback(async () => {
    try {
      const list = await listRetentionAlerts();
      setAlerts(Array.isArray(list) ? list : []);
    } catch {
      /* non-critical */
    }
  }, []);

  React.useEffect(() => {
    setLoading(true);
    void loadStaff();
  }, [loadStaff]);

  React.useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  // Light poll fallback
  React.useEffect(() => {
    const id = window.setInterval(() => {
      void loadStaff();
      void loadAlerts();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [loadStaff, loadAlerts]);

  // WS presence merge
  React.useEffect(() => {
    return subscribePresence((presence) => {
      setItems((prev) => upsertStaff(prev, presence));
    });
  }, [subscribePresence]);

  const selected = React.useMemo(
    () => items.find((i) => i.userId === selectedId) ?? null,
    [items, selectedId],
  );

  const markers: MapMarkerData[] = React.useMemo(
    () =>
      items.filter(staffHasCoords).map((s) => ({
        id: s.userId,
        lat: s.lat as number,
        lng: s.lng as number,
        color: liveLocationStatusColor(s.status),
        title: s.name,
        priceLabel: s.name.split(/\s+/)[0] || s.name,
        metaLabel: `${s.roleLabel || s.role} · ${liveLocationStatusLabel(s.status)}`,
        imageUrl: resolveMediaUrl(s.avatar),
      })),
    [items],
  );

  const openHistory = React.useCallback((userId: string) => {
    setHistoryUserId(userId);
    setHistoryOpen(true);
    setPreset("today");
    setCustomFrom(undefined);
    setCustomTo(undefined);
    setHistoryPoints([]);
  }, []);

  const loadHistory = React.useCallback(async () => {
    if (!historyUserId) return;
    if (preset === "custom" && (!customFrom || !customTo)) {
      toast.error("بازهٔ شروع و پایان را انتخاب کنید");
      return;
    }
    setHistoryLoading(true);
    try {
      const res = await getStaffHistory(historyUserId, {
        preset,
        from:
          preset === "custom" && customFrom
            ? customFrom.toISOString()
            : undefined,
        to:
          preset === "custom" && customTo ? customTo.toISOString() : undefined,
      });
      setHistoryPoints(res.points ?? []);
      const map = mapRef.current?.getMap() ?? null;
      setHistoryPolyline(map, res.points ?? []);
      if (!res.points?.length) {
        toast.message("در این بازه نقطه‌ای ثبت نشده است");
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "بارگذاری تاریخچه ناموفق بود",
      );
    } finally {
      setHistoryLoading(false);
    }
  }, [historyUserId, preset, customFrom, customTo]);

  React.useEffect(() => {
    if (!historyOpen || !historyUserId) {
      setHistoryPolyline(mapRef.current?.getMap() ?? null, []);
      return;
    }
    if (preset !== "custom") {
      void loadHistory();
    }
  }, [historyOpen, historyUserId, preset, loadHistory]);

  async function handleExport(format: "csv" | "excel") {
    if (!historyUserId) return;
    if (preset === "custom" && (!customFrom || !customTo)) {
      toast.error("بازهٔ شروع و پایان را انتخاب کنید");
      return;
    }
    try {
      await exportStaffHistory(historyUserId, {
        format,
        preset,
        from:
          preset === "custom" && customFrom
            ? customFrom.toISOString()
            : undefined,
        to:
          preset === "custom" && customTo ? customTo.toISOString() : undefined,
      });
      toast.success(
        format === "csv" ? "خروجی CSV آماده شد" : "خروجی Excel آماده شد",
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "خروجی گرفتن ناموفق بود",
      );
    }
  }

  function handleSelectStaff(id: string) {
    setSelectedId(id);
    mapRef.current?.flyToMarker(id);
    if (isNarrow) setMobileSheetOpen(true);
  }

  const staffList = (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-3 lg:grid-cols-3">
        <CountPill
          label="زنده"
          value={counts.live || counts.online}
          active={statusFilter === "LIVE"}
          onClick={() =>
            setStatusFilter((s) => (s === "LIVE" ? "all" : "LIVE"))
          }
        />
        <CountPill
          label="منقضی"
          value={counts.stale}
          active={statusFilter === "STALE"}
          onClick={() =>
            setStatusFilter((s) => (s === "STALE" ? "all" : "STALE"))
          }
        />
        <CountPill
          label="آفلاین"
          value={counts.offline}
          active={statusFilter === "OFFLINE"}
          onClick={() =>
            setStatusFilter((s) => (s === "OFFLINE" ? "all" : "OFFLINE"))
          }
        />
      </div>
      <p className="text-xs text-muted-foreground">
        مجموع: {counts.total.toLocaleString("fa-IR")} · غیرفعال:{" "}
        {counts.disabled.toLocaleString("fa-IR")}
      </p>

      <div className="relative">
        <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جستجوی نام یا تلفن…"
          className="ps-9"
        />
      </div>
      <SelectField
        value={statusFilter}
        onValueChange={(v) => setStatusFilter(v || "all")}
        options={STATUS_FILTER_OPTIONS}
        placeholder="وضعیت"
      />

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pe-0.5">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-xl bg-muted/50"
            />
          ))
        ) : items.length === 0 ? (
          <EmptyState
            icon={MapPinIcon}
            title="کاربری یافت نشد"
            description="فیلتر یا جستجو را تغییر دهید."
          />
        ) : (
          items.map((staff) => (
            <StaffCard
              key={staff.userId}
              staff={staff}
              selected={staff.userId === selectedId}
              onSelect={() => handleSelectStaff(staff.userId)}
              onHistory={() => openHistory(staff.userId)}
            />
          ))
        )}
      </div>
    </div>
  );

  const historyPanel = historyOpen && historyUserId ? (
    <div className="space-y-3 rounded-xl border bg-card p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">تاریخچه مسیر</h4>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => {
            setHistoryOpen(false);
            setHistoryUserId(null);
            setHistoryPolyline(mapRef.current?.getMap() ?? null, []);
          }}
          aria-label="بستن تاریخچه"
        >
          <XIcon className="size-4" />
        </Button>
      </div>
      <SelectField
        value={preset}
        onValueChange={(v) =>
          setPreset((v as LiveLocationHistoryPreset) || "today")
        }
        options={PRESET_OPTIONS}
      />
      {preset === "custom" ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <DatePicker
            value={customFrom}
            onChange={setCustomFrom}
            placeholder="از تاریخ"
          />
          <DatePicker
            value={customTo}
            onChange={setCustomTo}
            placeholder="تا تاریخ"
          />
          <Button
            type="button"
            className="sm:col-span-2"
            disabled={historyLoading}
            onClick={() => void loadHistory()}
          >
            اعمال بازه
          </Button>
        </div>
      ) : null}
      <p className="text-xs text-muted-foreground">
        {historyLoading
          ? "در حال بارگذاری…"
          : `${historyPoints.length.toLocaleString("fa-IR")} نقطه`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleExport("csv")}
        >
          <DownloadIcon className="size-3.5" />
          CSV
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleExport("excel")}
        >
          <DownloadIcon className="size-3.5" />
          Excel
        </Button>
      </div>
    </div>
  ) : null;

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <PageHeader
        title="موقعیت زنده"
        description="نمایش لحظه‌ای موقعیت کارکنان برای مدیر ارشد"
        breadcrumbs={breadcrumbs}
      />

      {alerts.length > 0 ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 sm:p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-100">
            <AlertTriangleIcon className="size-4 shrink-0" />
            هشدار نگهداری تاریخچه
          </div>
          <ul className="space-y-1.5 text-sm text-amber-950/90 dark:text-amber-50/90">
            {alerts.slice(0, 5).map((a) => (
              <li key={`${a.userId}-${a.expireAt}`}>
                {a.message ||
                  `تاریخچه «${a.name}» تا ${a.daysBefore.toLocaleString("fa-IR")} روز دیگر منقضی می‌شود.`}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div
        className={cn(
          "grid gap-4",
          "lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)]",
        )}
      >
        {/* Desktop / tablet sidebar */}
        <aside
          className={cn(
            "hidden min-h-0 flex-col gap-3 lg:flex",
            !sidebarOpen && "lg:hidden",
          )}
        >
          {staffList}
          {historyPanel}
        </aside>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="hidden lg:inline-flex"
              onClick={() => setSidebarOpen((v) => !v)}
            >
              {sidebarOpen ? (
                <PanelLeftCloseIcon className="size-4" />
              ) : (
                <PanelLeftOpenIcon className="size-4" />
              )}
              {sidebarOpen ? "بستن فهرست" : "نمایش فهرست"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setMobileSheetOpen(true)}
            >
              فهرست کارکنان
            </Button>
            {selected && isLiveStatus(selected.status) ? (
              <Badge className="badge-success">
                {selected.name} · زنده
              </Badge>
            ) : null}
          </div>

          <div
            className={cn(
              "overflow-hidden rounded-xl border bg-muted/20",
              "h-[min(58svh,480px)] min-h-[280px]",
              "sm:h-[min(62svh,560px)]",
              "lg:h-[min(70vh,720px)] lg:min-h-[520px]",
            )}
          >
            <StaffMap
              ref={mapRef}
              markers={markers}
              selectedId={selectedId}
              onMarkerClick={(id) => {
                setSelectedId(id);
                if (isNarrow) setMobileSheetOpen(true);
              }}
              center={markers.length === 0 ? DEFAULT_CENTER : undefined}
              zoom={markers.length === 0 ? 11 : undefined}
              clustering={false}
              showLegend
              legendItems={LEGEND_ITEMS}
              showPopup={!isNarrow}
              resolvePopup={(id) => {
                const staff = items.find((i) => i.userId === id);
                if (!staff) return undefined;
                return {
                  imageUrl: resolveMediaUrl(staff.avatar),
                  address: [
                    staff.roleLabel || staff.role,
                    staff.phone,
                    staff.lastSeen
                      ? `آخرین: ${formatRelativeTime(staff.lastSeen)}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  onViewDetails: () => openHistory(staff.userId),
                };
              }}
            />
          </div>

          {/* Tablet collapsible list below map */}
          <div className="hidden md:block lg:hidden">
            <div className="max-h-[360px] overflow-y-auto rounded-xl border p-3">
              {staffList}
            </div>
            {historyPanel}
          </div>

          {/* Desktop detail / history when sidebar is collapsed */}
          {!sidebarOpen && !isNarrow ? (
            <div className="space-y-3">
              {selected ? (
                <div className="rounded-xl border bg-card p-4">
                  <StaffDetailPanel
                    staff={selected}
                    onClose={() => setSelectedId(null)}
                    onHistory={() => openHistory(selected.userId)}
                  />
                </div>
              ) : null}
              {historyPanel}
            </div>
          ) : null}
        </div>
      </div>

      {/* Mobile bottom sheet */}
      <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] overflow-y-auto rounded-t-2xl"
        >
          <SheetHeader>
            <SheetTitle>
              {selected ? selected.name : "موقعیت کارکنان"}
            </SheetTitle>
          </SheetHeader>
          <div className="mt-3 space-y-4 pb-4">
            {selected ? (
              <StaffDetailPanel
                staff={selected}
                onClose={() => setSelectedId(null)}
                onHistory={() => {
                  openHistory(selected.userId);
                }}
              />
            ) : null}
            <div className="max-h-[50dvh] overflow-y-auto">{staffList}</div>
            {historyPanel}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
