"use client";

/**
 * AMLAK CRM — Property List Page
 * -------------------------------
 * Full property management screen with a card/table view toggle, search,
 * advanced filters, create/edit dialog, and delete confirmation.
 *
 * All data flows through the property store; permissions are enforced via the
 * permission store (PROPERTIES module).
 */

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import {
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  Building2Icon,
  DownloadIcon,
  EyeIcon,
  ImagesIcon,
  LayoutGridIcon,
  MegaphoneIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PrinterIcon,
  ChevronDownIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  TableIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  PROPERTY_STATUS_COLORS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from "@/constants";
import { toPersianDigits } from "@/lib/jalali";
import { formatRoomsBreakdown } from "@/lib/property-rooms";
import { formatUsageLabel } from "@/lib/property-usage";
import {
  PermissionAction,
  PermissionModule,
  UserRole,
  type Property,
} from "@/types";
import { usePropertyStore } from "@/store/property-store";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import * as propertyService from "@/services/property-service";
import {
  DataTable,
  EmptyState,
  PageHeader,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  SearchBar,
  StatusBadge,
  type DataTablePaginationConfig,
} from "@/components/shared";
import { useIsMobile } from "@/hooks/use-mobile";
import { DataTablePagination } from "@/components/shared/data-table-pagination";
import { Skeleton } from "@/components/shared/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatCompact, formatCurrency } from "@/utils/format";
import { PropertyCard } from "@/modules/properties/property-card";
import { DivarAdDialog } from "@/modules/properties/divar-ad-dialog";
import {
  SHEET_TABLE_MAX_FILTER_ROWS,
  SHEET_TABLE_MAX_IDS,
  buildSheetFilterHref,
} from "@/modules/properties/property-sheet-data";
import {
  ActivePropertyFilterBadge,
  PropertyActiveFilterChips,
  PropertyFilters,
  countActivePropertyFilters,
} from "@/modules/properties/property-filters";

export default function PropertiesPage() {
  const properties = usePropertyStore((s) => s.properties);
  const loading = usePropertyStore((s) => s.loading);
  const pagination = usePropertyStore((s) => s.pagination);
  const advancedFilters = usePropertyStore((s) => s.advancedFilters);
  const search = usePropertyStore((s) => s.search);
  const page = usePropertyStore((s) => s.page);
  const limit = usePropertyStore((s) => s.limit);
  const viewMode = usePropertyStore((s) => s.viewMode);
  const fetchProperties = usePropertyStore((s) => s.fetchProperties);
  const setSearch = usePropertyStore((s) => s.setSearch);
  const setPage = usePropertyStore((s) => s.setPage);
  const setLimit = usePropertyStore((s) => s.setLimit);
  const setViewMode = usePropertyStore((s) => s.setViewMode);
  const setAdvancedFilters = usePropertyStore((s) => s.setAdvancedFilters);
  const deleteProperty = usePropertyStore((s) => s.deleteProperty);
  const sortBy = usePropertyStore((s) => s.sortBy);
  const sortOrder = usePropertyStore((s) => s.sortOrder);
  const setSort = usePropertyStore((s) => s.setSort);

  const users = useUserStore((s) => s.assignees);
  const isMobile = useIsMobile();
  const fetchUsers = useUserStore((s) => s.fetchAssignees);
  const currentUser = useUserStore((s) => s.currentUser);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  const canView = hasPermission(PermissionModule.PROPERTIES, PermissionAction.VIEW);
  const canCreate = hasPermission(PermissionModule.PROPERTIES, PermissionAction.CREATE);
  const canUpdate = hasPermission(PermissionModule.PROPERTIES, PermissionAction.UPDATE);
  const canDelete = hasPermission(PermissionModule.PROPERTIES, PermissionAction.DELETE);
  const canDownload = hasPermission(PermissionModule.PROPERTIES, PermissionAction.DOWNLOAD);
  const canPrint = hasPermission(PermissionModule.PROPERTIES, PermissionAction.PRINT);
  const canExport = hasPermission(PermissionModule.PROPERTIES, PermissionAction.EXPORT);
  const isManager =
    currentUser?.role === UserRole.MANAGER ||
    currentUser?.role === UserRole.SUPER_ADMIN;

  // --- Bootstrap data + permissions -------------------------------------
  React.useEffect(() => {
    void fetchUsers();
    void fetchPermissions();
  }, [fetchUsers, fetchPermissions]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  React.useEffect(() => {
    if (canView) void fetchProperties();
  }, [fetchProperties, canView]);

  const userById = React.useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => map.set(u.id, u.name));
    if (currentUser) map.set(currentUser.id, currentUser.name);
    return map;
  }, [users, currentUser]);

  // --- Search box (local + debounce via store) --------------------------
  const [searchBox, setSearchBox] = React.useState(search);
  React.useEffect(() => {
    setSearchBox(search);
  }, [search]);

  const [divarTarget, setDivarTarget] = React.useState<Property | null>(null);
  const [exporting, setExporting] = React.useState(false);
  const [zipping, setZipping] = React.useState(false);
  const [selected, setSelected] = React.useState<
    Map<string, { hasImages: boolean }>
  >(() => new Map());

  const canSelect = canExport || canDownload || canPrint;
  const selectableOnPage = React.useMemo(
    () => properties.filter((p) => p.canFullManage),
    [properties],
  );
  const selectedCount = selected.size;
  const selectedIds = React.useMemo(() => Array.from(selected.keys()), [selected]);
  const selectedHasImages = React.useMemo(
    () => Array.from(selected.values()).some((item) => item.hasImages),
    [selected],
  );
  const allPageSelected =
    selectableOnPage.length > 0 &&
    selectableOnPage.every((p) => selected.has(p.id));

  const toggleSelected = React.useCallback((property: Property, next: boolean) => {
    if (!property.canFullManage) return;
    setSelected((prev) => {
      const nextMap = new Map(prev);
      if (next) {
        nextMap.set(property.id, {
          hasImages: (property.images?.length ?? 0) > 0,
        });
      } else {
        nextMap.delete(property.id);
      }
      return nextMap;
    });
  }, []);

  const togglePageSelection = React.useCallback(
    (next: boolean) => {
      setSelected((prev) => {
        const nextMap = new Map(prev);
        for (const property of selectableOnPage) {
          if (next) {
            nextMap.set(property.id, {
              hasImages: (property.images?.length ?? 0) > 0,
            });
          } else {
            nextMap.delete(property.id);
          }
        }
        return nextMap;
      });
    },
    [selectableOnPage],
  );

  const handleExport = async (scope: "mine" | "filters") => {
    if (!currentUser) return;
    setExporting(true);
    try {
      await propertyService.exportPropertiesCsv({
        search,
        sortBy: "createdAt",
        sortOrder: "desc",
        filters: {
          ...advancedFilters,
          consultantId:
            scope === "mine" ? currentUser.id : advancedFilters.consultantId,
        },
      });
      toast.success("خروجی Excel آماده شد");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "خروجی فایل‌ها ناموفق بود",
      );
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadImages = async (property: Property) => {
    try {
      await propertyService.downloadPropertyImagesZip(property.id, property.code);
      toast.success("عکس‌های فایل دانلود شد");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "دانلود عکس‌ها ناموفق بود",
      );
    }
  };

  const handleFilterPdf = () => {
    if (pagination.total === 0) {
      toast.error("فایلی برای خروجی PDF نیست");
      return;
    }
    if (pagination.total > SHEET_TABLE_MAX_FILTER_ROWS) {
      toast.message(
        `فقط ${toPersianDigits(SHEET_TABLE_MAX_FILTER_ROWS)} فایل اول در فهرست PDF می‌آید. برای همه ردیف‌ها از Excel استفاده کنید.`,
      );
    }
    window.location.assign(
      buildSheetFilterHref({
        search,
        sortBy: "createdAt",
        sortOrder: "desc",
        filters: advancedFilters,
      }),
    );
  };

  const handleExportSelected = async () => {
    if (selectedIds.length === 0) return;
    setExporting(true);
    try {
      await propertyService.exportPropertiesCsv({ ids: selectedIds });
      toast.success("خروجی Excel فایل‌های انتخاب‌شده آماده شد");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "خروجی فایل‌ها ناموفق بود",
      );
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadSelectedImages = async () => {
    if (selectedIds.length === 0) return;
    if (selectedIds.length > 40) {
      toast.error("حداکثر ۴۰ فایل را می‌توانید یکجا برای عکس انتخاب کنید");
      return;
    }
    setZipping(true);
    try {
      await propertyService.downloadPropertyImagesZipMany(selectedIds);
      toast.success("عکس‌های فایل‌های انتخاب‌شده دانلود شد");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "دانلود عکس‌ها ناموفق بود",
      );
    } finally {
      setZipping(false);
    }
  };

  // --- Delete flow ------------------------------------------------------
  const [deleteTarget, setDeleteTarget] = React.useState<Property | null>(null);
  const handleConfirmDelete = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!target) return;
    try {
      await deleteProperty(target.id);
      toast.success("به سطل زباله منتقل شد");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "حذف ملک ناموفق بود",
      );
    }
  };

  // --- Filters panel ----------------------------------------------------
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const activeCount = countActivePropertyFilters(advancedFilters);
  const hasActiveChips = activeCount > 0 || Boolean(search.trim());

  const listScopeHint =
    activeCount > 0 || search.trim()
      ? "نتایج مطابق جستجو و فیلترهای اعمال‌شده"
      : "همه فایل‌هایی که دسترسی مشاهده دارید";

  const showListExports = canExport || (canPrint && isManager);

  // --- Sorting & price filter -----------------------------------------
  type SortOptionValue = "newest" | "priceDesc" | "priceAsc" | "oldest";

  const currentSortValue: SortOptionValue = React.useMemo(() => {
    if (sortBy === "price") {
      return sortOrder === "asc" ? "priceAsc" : "priceDesc";
    }
    if (sortBy === "createdAt" && sortOrder === "asc") {
      return "oldest";
    }
    return "newest";
  }, [sortBy, sortOrder]);

  const handleSortChange = (value: string) => {
    switch (value) {
      case "priceDesc":
        setSort("price", "desc");
        break;
      case "priceAsc":
        setSort("price", "asc");
        break;
      case "oldest":
        setSort("createdAt", "asc");
        break;
      case "newest":
      default:
        setSort("createdAt", "desc");
        break;
    }
  };

  const sorting = React.useMemo<SortingState>(
    () => (sortBy ? [{ id: sortBy, desc: sortOrder === "desc" }] : []),
    [sortBy, sortOrder],
  );

  const handleSortingChange: React.Dispatch<React.SetStateAction<SortingState>> =
    React.useCallback(
      (updater) => {
        const next =
          typeof updater === "function" ? updater(sorting) : updater;
        const first = next[0];
        if (first) {
          setSort(first.id, first.desc ? "desc" : "asc");
        } else {
          setSort("createdAt", "desc");
        }
      },
      [sorting, setSort],
    );

  const paginationConfig: DataTablePaginationConfig = {
    pageIndex: page - 1,
    pageSize: limit,
    total: pagination.total,
    pageCount: Math.max(pagination.totalPages, 1),
  };

  const handlePaginationChange = (pageIndex: number, pageSize: number) => {
    if (pageSize !== limit) {
      setLimit(pageSize);
    } else {
      setPage(pageIndex + 1);
    }
  };

  // --- Columns ----------------------------------------------------------
  const columns = React.useMemo<ColumnDef<Property>[]>(
    () => [
      ...(canSelect
        ? [
            {
              id: "select",
              enableSorting: false,
              size: 48,
              header: () => (
                <Checkbox
                  checked={allPageSelected}
                  disabled={selectableOnPage.length === 0}
                  aria-label="انتخاب همه در این صفحه"
                  onCheckedChange={(value) => togglePageSelection(Boolean(value))}
                />
              ),
              cell: ({ row }) =>
                row.original.canFullManage ? (
                  <Checkbox
                    checked={selected.has(row.original.id)}
                    aria-label={`انتخاب ${row.original.code}`}
                    onCheckedChange={(value) =>
                      toggleSelected(row.original, Boolean(value))
                    }
                  />
                ) : null,
            } satisfies ColumnDef<Property>,
          ]
        : []),
      {
        accessorKey: "code",
        header: "کد",
        cell: ({ row }) => (
          <Link
            href={`/properties/${row.original.id}`}
            className="font-medium text-foreground hover:underline"
          >
            {row.original.code}
          </Link>
        ),
      },
      {
        accessorKey: "title",
        header: "عنوان",
        cell: ({ row }) => (
          <div className="flex max-w-[220px] items-center gap-1.5">
            <span className="line-clamp-1">{row.original.title}</span>
          </div>
        ),
      },
      {
        id: "location",
        header: "City / District",
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.original.city}
            {row.original.district ? ` · ${row.original.district}` : ""}
          </span>
        ),
      },
      {
        accessorKey: "propertyType",
        header: "نوع",
        cell: ({ row }) => {
          const usage = formatUsageLabel(row.original);
          return (
            <div className="space-y-0.5">
              <Badge variant="outline">
                {PROPERTY_TYPE_LABELS[row.original.propertyType]}
              </Badge>
              {usage ? (
                <p className="text-[11px] text-muted-foreground">{usage}</p>
              ) : null}
            </div>
          );
        },
      },
      {
        accessorKey: "price",
        header: "قیمت",
        cell: ({ row }) => (
          <span title={formatCurrency(row.original.price, false)}>
            {formatCompact(row.original.price)}
          </span>
        ),
      },
      {
        accessorKey: "mortgage",
        header: "رهن",
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.original.mortgage ? formatCompact(row.original.mortgage) : "—"}
          </span>
        ),
      },
      {
        accessorKey: "rent",
        header: "اجاره",
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.original.rent ? formatCompact(row.original.rent) : "—"}
          </span>
        ),
      },
      {
        accessorKey: "rooms",
        header: "اتاق",
        cell: ({ row }) =>
          formatRoomsBreakdown(row.original.rooms, row.original.masterRooms),
      },
      {
        accessorKey: "area",
        header: "متراژ",
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {formatCompact(row.original.area)} m²
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "وضعیت",
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.status}
            label={PROPERTY_STATUS_LABELS[row.original.status]}
            colorClassName={PROPERTY_STATUS_COLORS[row.original.status]}
          />
        ),
      },
      {
        id: "consultantId",
        header: "مشاور",
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {userById.get(row.original.consultantId) ?? "—"}
          </span>
        ),
      },
      {
        id: "actions",
        header: "عملیات",
        enableSorting: false,
        cell: ({ row }) => {
          const p = row.original;
          const hasShareActions = Boolean(p.canFullManage);
          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`عملیات ${p.code}`}
                  >
                    <MoreHorizontalIcon />
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="min-w-48">
                <DropdownMenuItem render={<Link href={`/properties/${p.id}`} />}>
                  <EyeIcon />
                  مشاهده
                </DropdownMenuItem>
                {canUpdate && p.canManage ? (
                  <DropdownMenuItem
                    render={<Link href={`/properties/${p.id}/edit`} />}
                  >
                    <PencilIcon />
                    ویرایش
                  </DropdownMenuItem>
                ) : null}
                {hasShareActions ? <DropdownMenuSeparator /> : null}
                {p.canFullManage ? (
                  <DropdownMenuItem onClick={() => setDivarTarget(p)}>
                    <MegaphoneIcon />
                    کپی آگهی دیوار
                  </DropdownMenuItem>
                ) : null}
                {canDownload &&
                p.canFullManage &&
                (p.images?.length ?? 0) > 0 ? (
                  <DropdownMenuItem onClick={() => void handleDownloadImages(p)}>
                    <ImagesIcon />
                    دانلود عکس‌ها
                  </DropdownMenuItem>
                ) : null}
                {canPrint && p.canFullManage ? (
                  <DropdownMenuItem
                    render={<Link href={`/properties/${p.id}/sheet`} />}
                  >
                    <PrinterIcon />
                    برگه PDF
                  </DropdownMenuItem>
                ) : null}
                {canDelete && p.canFullManage ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setDeleteTarget(p)}
                    >
                      <Trash2Icon />
                      حذف
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [
      userById,
      canUpdate,
      canDelete,
      canDownload,
      canPrint,
      canSelect,
      allPageSelected,
      selectableOnPage.length,
      selected,
      togglePageSelection,
      toggleSelected,
      handleDownloadImages,
    ],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="املاک"
        description="مدیریت آگهی‌ها — آپارتمان، خانه، ویلا، اداری، مغازه و زمین."
        breadcrumbs={[{ label: "خانه", href: "/dashboard" }, { label: "املاک" }]}
        actions={
          canCreate ? (
            <Button nativeButton={false} render={<Link href="/properties/new" />}>
              <PlusIcon />
              افزودن ملک
            </Button>
          ) : null
        }
      />

      <section className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <div className="border-b border-border/60 p-4">
          <SearchBar
            value={searchBox}
            onChange={setSearchBox}
            onDebouncedChange={setSearch}
            onClear={() => setSearch("")}
            placeholder="جستجو بر اساس کد، عنوان، آدرس یا شهر…"
            className="w-full max-w-none"
          />
        </div>

        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-semibold text-foreground">
              {loading ? (
                "در حال بارگذاری…"
              ) : (
                <>
                  {toPersianDigits(pagination.total)} فایل
                  {pagination.totalPages > 1 ? (
                    <span className="ms-1 text-xs font-normal text-muted-foreground">
                      (صفحه {toPersianDigits(page)} از{" "}
                      {toPersianDigits(pagination.totalPages)})
                    </span>
                  ) : null}
                </>
              )}
            </p>
            <p className="text-xs text-muted-foreground">{listScopeHint}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-border/60 bg-muted/30 p-0.5">
              <Button
                variant={viewMode === "card" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("card")}
                aria-label="نمایش کارتی"
                aria-pressed={viewMode === "card"}
              >
                <LayoutGridIcon />
                کارتی
              </Button>
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                aria-label="نمایش جدولی"
                aria-pressed={viewMode === "table"}
              >
                <TableIcon />
                جدولی
              </Button>
            </div>

            {canSelect && viewMode === "card" && selectableOnPage.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => togglePageSelection(!allPageSelected)}
              >
                {allPageSelected ? "لغو انتخاب صفحه" : "انتخاب این صفحه"}
              </Button>
            ) : null}

            {/* گزینه‌های فیلتر/مرتب‌سازی سریع بر اساس بیشترین/کمترین قیمت */}
            <div className="inline-flex max-w-full items-center overflow-x-auto rounded-lg border border-border/60 bg-muted/30 p-0.5">
              <Button
                variant={currentSortValue === "newest" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => handleSortChange("newest")}
                aria-pressed={currentSortValue === "newest"}
                className={currentSortValue === "newest" ? "font-semibold" : "text-muted-foreground"}
              >
                جدیدترین
              </Button>
              <Button
                variant={currentSortValue === "priceDesc" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => handleSortChange(currentSortValue === "priceDesc" ? "newest" : "priceDesc")}
                aria-pressed={currentSortValue === "priceDesc"}
                className={currentSortValue === "priceDesc" ? "font-semibold text-primary" : "text-muted-foreground"}
              >
                <ArrowDownWideNarrowIcon className="size-3.5" />
                بیشترین قیمت
              </Button>
              <Button
                variant={currentSortValue === "priceAsc" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => handleSortChange(currentSortValue === "priceAsc" ? "newest" : "priceAsc")}
                aria-pressed={currentSortValue === "priceAsc"}
                className={currentSortValue === "priceAsc" ? "font-semibold text-primary" : "text-muted-foreground"}
              >
                <ArrowUpNarrowWideIcon className="size-3.5" />
                کمترین قیمت
              </Button>
            </div>

            <Button
              variant={filtersOpen ? "default" : "outline"}
              size="sm"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
            >
              <SlidersHorizontalIcon />
              فیلتر پیشرفته
              <ActivePropertyFilterBadge count={activeCount} />
            </Button>

            {showListExports ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline" size="sm" disabled={exporting}>
                      <DownloadIcon />
                      خروجی و چاپ
                      <ChevronDownIcon className="size-4 opacity-60" />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end" className="w-[min(18rem,calc(100vw-1.5rem))]">
                  {isManager && (canExport || canPrint) ? (
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                        همان {toPersianDigits(pagination.total)} فایلی که در لیست می‌بینید
                        {search.trim() || activeCount > 0
                          ? " (با جستجو و فیلتر فعال)"
                          : ""}
                      </DropdownMenuLabel>
                      {canExport ? (
                        <DropdownMenuItem
                          disabled={exporting || pagination.total === 0}
                          onClick={() => void handleExport("filters")}
                        >
                          <DownloadIcon />
                          <span className="flex flex-col gap-0.5">
                            <span>Excel — لیست فعلی</span>
                            <span className="text-xs font-normal text-muted-foreground">
                              همه ردیف‌های مطابق فیلتر، نه فقط این صفحه
                            </span>
                          </span>
                        </DropdownMenuItem>
                      ) : null}
                      {canPrint ? (
                        <DropdownMenuItem
                          disabled={pagination.total === 0}
                          onClick={handleFilterPdf}
                        >
                          <PrinterIcon />
                          <span className="flex flex-col gap-0.5">
                            <span>PDF — فهرست چاپی</span>
                            <span className="text-xs font-normal text-muted-foreground">
                              حداکثر {toPersianDigits(SHEET_TABLE_MAX_FILTER_ROWS)} ردیف در
                              یک فایل
                            </span>
                          </span>
                        </DropdownMenuItem>
                      ) : null}
                    </DropdownMenuGroup>
                  ) : null}
                  {isManager && (canExport || canPrint) && canExport ? (
                    <DropdownMenuSeparator />
                  ) : null}
                  {canExport ? (
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                        فقط فایل‌های ثبت‌شده توسط شما
                      </DropdownMenuLabel>
                      <DropdownMenuItem
                        disabled={exporting || !currentUser}
                        onClick={() => void handleExport("mine")}
                      >
                        <DownloadIcon />
                        Excel — فایل‌های من
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>

        {hasActiveChips ? (
          <div className="border-t border-border/60 bg-muted/20">
            <PropertyActiveFilterChips
              filters={advancedFilters}
              consultants={users}
              search={search}
              onUpdateFilters={setAdvancedFilters}
              onClearSearch={() => {
                setSearch("");
                setSearchBox("");
              }}
            />
          </div>
        ) : null}

        {!isMobile ? (
          <PropertyFilters
            consultants={users}
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
          />
        ) : null}
      </section>

      {isMobile ? (
        <ResponsiveDialog
          open={filtersOpen}
          onOpenChange={(next) => setFiltersOpen(next)}
        >
          <ResponsiveDialogContent className="flex h-[88dvh] max-h-[88dvh] w-full flex-col gap-0 overflow-hidden p-0">
            <ResponsiveDialogHeader className="m-0 mb-0 shrink-0 border-b border-border/60 px-4 py-3">
              <ResponsiveDialogTitle>فیلتر پیشرفته املاک</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>
                فیلترها را انتخاب و روی «اعمال فیلترها» بزنید.
              </ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <PropertyFilters
                consultants={users}
                open={filtersOpen}
                onClose={() => setFiltersOpen(false)}
              />
            </div>
          </ResponsiveDialogContent>
        </ResponsiveDialog>
      ) : null}

      {canSelect && selectedCount > 0 ? (
        <div className="flex flex-col gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">
              {toPersianDigits(selectedCount)} فایل برای خروجی انتخاب شده
            </p>
            <p className="text-xs text-muted-foreground">
              خروجی فقط روی موارد تیک‌خورده اعمال می‌شود، نه کل لیست
              {selectableOnPage.length > 0 ? (
                <>
                  {" · "}
                  <button
                    type="button"
                    className="underline-offset-2 hover:underline"
                    onClick={() => togglePageSelection(!allPageSelected)}
                  >
                    {allPageSelected ? "لغو انتخاب این صفحه" : "انتخاب این صفحه"}
                  </button>
                </>
              ) : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canExport ? (
              <Button
                size="sm"
                variant="outline"
                disabled={exporting}
                onClick={() => void handleExportSelected()}
              >
                <DownloadIcon />
                Excel ({toPersianDigits(selectedCount)} فایل)
              </Button>
            ) : null}
            {canDownload ? (
              <Button
                size="sm"
                variant="outline"
                disabled={zipping || !selectedHasImages}
                onClick={() => void handleDownloadSelectedImages()}
              >
                <ImagesIcon />
                عکس انتخاب‌شده
              </Button>
            ) : null}
            {canPrint ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (selectedIds.length > SHEET_TABLE_MAX_IDS) {
                    toast.error(
                      `حداکثر ${toPersianDigits(SHEET_TABLE_MAX_IDS)} فایل را می‌توانید در یک فهرست PDF بگیرید`,
                    );
                    return;
                  }
                  window.location.assign(
                    `/properties/sheets?ids=${selectedIds.join(",")}`,
                  );
                }}
              >
                <PrinterIcon />
                PDF انتخاب‌شده
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelected(new Map())}
            >
              <XIcon />
              پاک کردن
            </Button>
          </div>
        </div>
      ) : null}

      {/* Card view */}
      {viewMode === "card" ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-4"
        >
          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
                >
                  <Skeleton className="aspect-[4/3] w-full rounded-none" />
                  <div className="space-y-2 p-3">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-6 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : properties.length === 0 ? (
            <div className="rounded-xl bg-card ring-1 ring-foreground/10">
              <EmptyState
                icon={Building2Icon}
                title="ملکی یافت نشد"
                description="جستجو یا فیلترها را تغییر دهید، یا ملک جدیدی افزوده کنید."
                action={
                  canCreate ? (
                    <Button nativeButton={false} render={<Link href="/properties/new" />}>
                      <PlusIcon />
                      افزودن ملک
                    </Button>
                  ) : null
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {properties.map((property, index) => {
                const consultant =
                  users.find((u) => u.id === property.consultantId) ??
                  (currentUser?.id === property.consultantId
                    ? currentUser
                    : undefined);
                return (
                  <Link key={property.id} href={`/properties/${property.id}`}>
                    <PropertyCard
                      property={property}
                      consultant={consultant}
                      index={index}
                      className="h-full"
                      selectable={canSelect && Boolean(property.canFullManage)}
                      selected={selected.has(property.id)}
                      onSelectedChange={(next) => toggleSelected(property, next)}
                      actions={
                        property.canFullManage ? (
                          <div className="flex w-full flex-col gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full"
                              onClick={() => setDivarTarget(property)}
                            >
                              <MegaphoneIcon />
                              کپی آگهی دیوار
                            </Button>
                            {canDownload && (property.images?.length ?? 0) > 0 ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full"
                                onClick={() => void handleDownloadImages(property)}
                              >
                                <ImagesIcon />
                                دانلود عکس‌ها
                              </Button>
                            ) : null}
                            {canPrint ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full"
                                onClick={() => {
                                  window.location.assign(
                                    `/properties/${property.id}/sheet`,
                                  );
                                }}
                              >
                                <PrinterIcon />
                                برگه PDF
                              </Button>
                            ) : null}
                          </div>
                        ) : null
                      }
                    />
                  </Link>
                );
              })}
            </div>
          )}

          {!loading && properties.length > 0 ? (
            <div className="rounded-xl bg-card ring-1 ring-foreground/10">
              <DataTablePagination
                pageIndex={paginationConfig.pageIndex}
                pageSize={limit}
                total={pagination.total}
                pageCount={paginationConfig.pageCount}
                onPageChange={(i) => setPage(i + 1)}
                onPageSizeChange={setLimit}
              />
            </div>
          ) : null}
        </motion.div>
      ) : (
        /* Table view */
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <DataTable
            columns={columns}
            data={properties}
            loading={loading}
            sorting={sorting}
            onSortingChange={handleSortingChange}
            pagination={paginationConfig}
            onPaginationChange={handlePaginationChange}
            emptyStateProps={{
              icon: Building2Icon,
              title: "ملکی یافت نشد",
              description: "جستجو یا فیلترها را تغییر دهید، یا ملک جدیدی افزوده کنید.",
            }}
            renderMobileCard={(p) => (
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/properties/${p.id}`} className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="secondary" className="text-[11px]">
                        {p.code}
                      </Badge>
                      <StatusBadge
                        status={p.status}
                        label={PROPERTY_STATUS_LABELS[p.status]}
                        colorClassName={PROPERTY_STATUS_COLORS[p.status]}
                      />
                    </div>
                    <p className="mt-1 truncate font-semibold text-foreground">
                      {p.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[PROPERTY_TYPE_LABELS[p.propertyType], p.city, p.district]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </Link>
                  <div className="shrink-0 text-end">
                    <p className="text-sm font-semibold text-foreground tabular-nums">
                      {p.price ? formatCompact(p.price) : p.mortgage ? formatCompact(p.mortgage) : "—"}
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {formatCompact(p.area)} متر
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2">
                  <span className="text-xs text-muted-foreground">
                    مشاور: {userById.get(p.consultantId) ?? "—"}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      nativeButton={false}
                      render={<Link href={`/properties/${p.id}`} />}
                    >
                      <EyeIcon />
                      مشاهده
                    </Button>
                    {canUpdate && p.canManage ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="ویرایش"
                        nativeButton={false}
                        render={<Link href={`/properties/${p.id}/edit`} />}
                      >
                        <PencilIcon />
                      </Button>
                    ) : null}
                    {canDelete && p.canFullManage ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="حذف"
                        onClick={() => setDeleteTarget(p)}
                      >
                        <Trash2Icon className="text-destructive" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            )}
          />
        </motion.div>
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        title="حذف ملک؟"
        description={
          deleteTarget
            ? `«${deleteTarget.title}» به سطل زباله منتقل می‌شود و تا ۳۰ روز قابل بازیابی است.`
            : ""
        }
        confirmText="حذف"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
      <DivarAdDialog
        property={divarTarget}
        open={Boolean(divarTarget)}
        onOpenChange={(next) => {
          if (!next) setDivarTarget(null);
        }}
      />
    </div>
  );
}
