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
  Building2Icon,
  EyeIcon,
  LayoutGridIcon,
  PencilIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  TableIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";

import {
  PROPERTY_STATUS_COLORS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from "@/constants";
import {
  PermissionAction,
  PermissionModule,
  type Property,
} from "@/types";
import { usePropertyStore } from "@/store/property-store";
import { useUserStore } from "@/store/user-store";
import { useCustomerStore } from "@/store/customer-store";
import { usePermissionStore } from "@/store/permission-store";
import {
  DataTable,
  EmptyState,
  PageHeader,
  SearchBar,
  StatusBadge,
  type DataTablePaginationConfig,
} from "@/components/shared";
import { DataTablePagination } from "@/components/shared/data-table-pagination";
import { Skeleton } from "@/components/shared/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatCompact, formatCurrency } from "@/utils/format";
import { PropertyCard } from "@/modules/properties/property-card";
import { PropertyForm } from "@/modules/properties/property-form";
import {
  ActivePropertyFilterBadge,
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
  const deleteProperty = usePropertyStore((s) => s.deleteProperty);

  const users = useUserStore((s) => s.users);
  const fetchUsers = useUserStore((s) => s.fetchUsers);
  const currentUser = useUserStore((s) => s.currentUser);
  const customers = useCustomerStore((s) => s.customers);
  const fetchCustomers = useCustomerStore((s) => s.fetchCustomers);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  const canView = hasPermission(PermissionModule.PROPERTIES, PermissionAction.VIEW);
  const canCreate = hasPermission(PermissionModule.PROPERTIES, PermissionAction.CREATE);
  const canUpdate = hasPermission(PermissionModule.PROPERTIES, PermissionAction.UPDATE);
  const canDelete = hasPermission(PermissionModule.PROPERTIES, PermissionAction.DELETE);

  // --- Bootstrap data + permissions -------------------------------------
  React.useEffect(() => {
    void fetchUsers();
    void fetchPermissions();
    void fetchCustomers();
  }, [fetchUsers, fetchPermissions, fetchCustomers]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  React.useEffect(() => {
    if (canView) void fetchProperties();
  }, [fetchProperties, canView]);

  const userById = React.useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => map.set(u.id, u.name));
    return map;
  }, [users]);

  // --- Search box (local + debounce via store) --------------------------
  const [searchBox, setSearchBox] = React.useState(search);
  React.useEffect(() => {
    setSearchBox(search);
  }, [search]);

  // --- Create / Edit dialog ---------------------------------------------
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Property | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (property: Property) => {
    setEditing(property);
    setFormOpen(true);
  };

  // --- Delete flow ------------------------------------------------------
  const [deleteTarget, setDeleteTarget] = React.useState<Property | null>(null);
  const handleConfirmDelete = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!target) return;
    try {
      await deleteProperty(target.id);
      toast.success("ملک حذف شد");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "حذف ملک ناموفق بود",
      );
    }
  };

  // --- Filters panel ----------------------------------------------------
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const activeCount = countActivePropertyFilters(advancedFilters);

  // --- Sorting (table view) --------------------------------------------
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);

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
          <span className="line-clamp-1 max-w-[180px]">{row.original.title}</span>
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
        cell: ({ row }) => (
          <Badge variant="outline">
            {PROPERTY_TYPE_LABELS[row.original.propertyType]}
          </Badge>
        ),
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
        cell: ({ row }) => row.original.rooms ?? "—",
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
          return (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                nativeButton={false}
                render={<Link href={`/properties/${p.id}`} aria-label="مشاهده" />}
              >
                <EyeIcon />
              </Button>
              {canUpdate ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="ویرایش"
                  onClick={() => openEdit(p)}
                >
                  <PencilIcon />
                </Button>
              ) : null}
              {canDelete ? (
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
          );
        },
      },
    ],
    [userById, canUpdate, canDelete],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="املاک"
        description="مدیریت آگهی‌ها — آپارتمان، خانه، ویلا، اداری، مغازه و زمین."
        breadcrumbs={[{ label: "خانه", href: "/dashboard" }, { label: "املاک" }]}
        actions={
          canCreate ? (
            <Button onClick={openCreate}>
              <PlusIcon />
              افزودن ملک
            </Button>
          ) : null
        }
      />

      {/* Search + view toggle + filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={searchBox}
          onChange={setSearchBox}
          onDebouncedChange={setSearch}
          onClear={() => setSearch("")}
          placeholder="جستجو بر اساس کد، عنوان، آدرس یا شهر…"
          className="sm:max-w-md"
        />
        <div className="flex items-center gap-2 sm:ml-auto">
          {/* View toggle (segmented control) */}
          <div className="inline-flex items-center rounded-lg border border-border/60 bg-card p-0.5">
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
          <Button
            variant={filtersOpen ? "default" : "outline"}
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <SlidersHorizontalIcon />
            فیلترها
            <ActivePropertyFilterBadge count={activeCount} />
          </Button>
        </div>
      </div>

      <PropertyFilters
        consultants={users}
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
      />

      {search ? (
        <p className="text-sm text-muted-foreground">
          نمایش نتایج برای{" "}
          <span className="font-medium text-foreground">«{search}»</span>
        </p>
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
                    <Button onClick={openCreate}>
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
                const consultant = users.find(
                  (u) => u.id === property.consultantId,
                );
                return (
                  <Link key={property.id} href={`/properties/${property.id}`}>
                    <PropertyCard
                      property={property}
                      consultant={consultant}
                      index={index}
                      className="h-full"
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
            onSortingChange={setSorting}
            pagination={paginationConfig}
            onPaginationChange={handlePaginationChange}
            emptyStateProps={{
              icon: Building2Icon,
              title: "ملکی یافت نشد",
              description: "جستجو یا فیلترها را تغییر دهید، یا ملک جدیدی افزوده کنید.",
            }}
          />
        </motion.div>
      )}

      {/* Create / Edit dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "ویرایش ملک" : "افزودن ملک"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "جزئیات ملک را در زیر به‌روزرسانی کنید."
                : "برای افزودن ملک جدید، اطلاعات را تکمیل کنید."}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto pr-1">
            <PropertyForm
              property={editing ?? undefined}
              owners={customers}
              consultants={users}
              onSuccess={() => setFormOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        title="حذف ملک؟"
        description={
          deleteTarget
            ? `«${deleteTarget.title}» برای همیشه حذف خواهد شد.`
            : ""
        }
        confirmText="حذف"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
