"use client";

/**
 * AMLAK CRM — Customer List Page
 * ------------------------------
 * Full customer management screen: search, advanced filters, sortable &
 * paginated data table, create/edit dialog, and delete confirmation.
 *
 * All data flows through the customer store; permissions are enforced via the
 * permission store (CUSTOMERS module).
 */

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import {
  EyeIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  CUSTOMER_ROLE_LABELS,
} from "@/constants";
import {
  PermissionAction,
  PermissionModule,
  type Customer,
} from "@/types";
import { useCustomerStore } from "@/store/customer-store";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import {
  DataTable,
  PageHeader,
  SearchBar,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  type DataTablePaginationConfig,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { getInitials } from "@/utils/format";
import { cn } from "@/lib/utils";
import { CustomerForm } from "@/modules/customers/customer-form";
import {
  ActiveFilterBadge,
  CustomerFilters,
  countActiveFilters,
} from "@/modules/customers/customer-filters";

const AVATAR_TONES = [
  "badge-info",
  "badge-violet",
  "badge-success",
  "badge-warning",
  "badge-cyan",
];

export default function CustomersPage() {
  const customers = useCustomerStore((s) => s.customers);
  const loading = useCustomerStore((s) => s.loading);
  const pagination = useCustomerStore((s) => s.pagination);
  const filters = useCustomerStore((s) => s.filters);
  const search = useCustomerStore((s) => s.search);
  const page = useCustomerStore((s) => s.page);
  const limit = useCustomerStore((s) => s.limit);
  const sortBy = useCustomerStore((s) => s.sortBy);
  const sortOrder = useCustomerStore((s) => s.sortOrder);
  const fetchCustomers = useCustomerStore((s) => s.fetchCustomers);
  const setSearch = useCustomerStore((s) => s.setSearch);
  const setPage = useCustomerStore((s) => s.setPage);
  const setLimit = useCustomerStore((s) => s.setLimit);
  const setSort = useCustomerStore((s) => s.setSort);
  const deleteCustomer = useCustomerStore((s) => s.deleteCustomer);

  const users = useUserStore((s) => s.assignees);
  const fetchUsers = useUserStore((s) => s.fetchAssignees);
  const currentUser = useUserStore((s) => s.currentUser);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  const userById = React.useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => map.set(u.id, u.name));
    return map;
  }, [users]);

  const canView = hasPermission(PermissionModule.CUSTOMERS, PermissionAction.VIEW);
  const canCreate = hasPermission(PermissionModule.CUSTOMERS, PermissionAction.CREATE);
  const canUpdate = hasPermission(PermissionModule.CUSTOMERS, PermissionAction.UPDATE);
  const canDelete = hasPermission(PermissionModule.CUSTOMERS, PermissionAction.DELETE);

  // --- Bootstrap data + permissions -------------------------------------
  React.useEffect(() => {
    void fetchUsers();
    void fetchPermissions();
  }, [fetchUsers, fetchPermissions]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  const searchInput = useCustomerStore((s) => s.search);
  const [searchBox, setSearchBox] = React.useState(searchInput);
  React.useEffect(() => {
    setSearchBox(searchInput);
  }, [searchInput]);

  React.useEffect(() => {
    if (canView) void fetchCustomers();
    // re-fetch when permission transitions to granted
  }, [fetchCustomers, canView]);

  // --- Sorting state (TanStack -> store) --------------------------------
  const sorting: SortingState = React.useMemo(
    () =>
      sortBy
        ? [{ id: sortBy, desc: sortOrder === "desc" }]
        : [],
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

  // --- Pagination (TanStack -> store) -----------------------------------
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

  // --- Create / Edit dialog ---------------------------------------------
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Customer | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (customer: Customer) => {
    setEditing(customer);
    setFormOpen(true);
  };

  // Listen for create customer shortcut (Alt+C) or ?new=1 deep-link
  React.useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("new=1")) {
      queueMicrotask(() => {
        setEditing(null);
        setFormOpen(true);
        window.history.replaceState({}, "", window.location.pathname);
      });
    }
    const onNewCustomer = () => {
      setEditing(null);
      setFormOpen(true);
    };
    window.addEventListener("crm:new-customer", onNewCustomer);
    return () => window.removeEventListener("crm:new-customer", onNewCustomer);
  }, []);

  // --- Delete flow ------------------------------------------------------
  const [deleteTarget, setDeleteTarget] = React.useState<Customer | null>(null);
  const handleConfirmDelete = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!target) return;
    try {
      await deleteCustomer(target.id);
      toast.success("به سطل زباله منتقل شد");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "حذف مشتری ناموفق بود",
      );
    }
  };

  // --- Filters panel ----------------------------------------------------
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const activeCount = countActiveFilters(filters);

  // --- Columns ----------------------------------------------------------
  const columns = React.useMemo<ColumnDef<Customer>[]>(
    () => [
      {
        accessorKey: "name",
        header: "نام",
        cell: ({ row }) => {
          const c = row.original;
          const tone = AVATAR_TONES[
            Math.abs(hashCode(c.id)) % AVATAR_TONES.length
          ];
          return (
            <Link
              href={`/customers/${c.id}`}
              className="flex items-center gap-2"
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  tone,
                )}
              >
                {getInitials(c.name) || "?"}
              </span>
              <span className="font-medium text-foreground hover:underline">
                {c.name}
              </span>
            </Link>
          );
        },
      },
      {
        accessorKey: "phone",
        header: "تلفن",
        cell: ({ row }) =>
          row.original.contactRestricted ? (
            <span className="text-muted-foreground">محفوظ</span>
          ) : (
            <span className="tabular-nums">{row.original.phone || "—"}</span>
          ),
      },
      {
        accessorKey: "email",
        header: "ایمیل",
        cell: ({ row }) =>
          row.original.contactRestricted ? (
            <span className="text-muted-foreground">محفوظ</span>
          ) : (
            <span className="text-muted-foreground">{row.original.email || "—"}</span>
          ),
      },
      {
        accessorKey: "roles",
        header: "نقش‌ها",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.roles.map((role) => (
              <Badge key={role} variant="outline">
                {CUSTOMER_ROLE_LABELS[role]}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        accessorKey: "mobile",
        header: "موبایل",
        cell: ({ row }) =>
          row.original.contactRestricted ? (
            <span className="text-muted-foreground">محفوظ</span>
          ) : (
            <span className="tabular-nums">{row.original.mobile || "—"}</span>
          ),
      },
      {
        id: "assignedConsultantId",
        header: "مشاور",
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {userById.get(row.original.assignedConsultantId) ?? "—"}
          </span>
        ),
      },
      {
        accessorKey: "tags",
        header: "برچسب",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {row.original.tags.slice(0, 2).map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
              {row.original.tags.length > 2 ? (
                <Badge variant="secondary">+{row.original.tags.length - 2}</Badge>
              ) : null}
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: "createdAt",
        header: "تاریخ ثبت",
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {new Date(row.original.createdAt).toLocaleDateString("fa-IR")}
          </span>
        ),
      },
      {
        id: "actions",
        header: "عملیات",
        enableSorting: false,
        cell: ({ row }) => {
          const c = row.original;
          const restricted = Boolean(c.contactRestricted);
          return (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" nativeButton={false} render={
                <Link href={`/customers/${c.id}`} aria-label="مشاهده" />
              }>
                <EyeIcon />
              </Button>
              {canUpdate && !restricted ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="ویرایش"
                  onClick={() => openEdit(c)}
                >
                  <PencilIcon />
                </Button>
              ) : null}
              {canDelete && !restricted ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="حذف"
                  onClick={() => setDeleteTarget(c)}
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
        title="مشتریان"
        description="مدیریت سرنخ‌ها، خریداران، فروشندگان، مستأجران و سرمایه‌گذاران."
        breadcrumbs={[{ label: "خانه", href: "/dashboard" }, { label: "مشتریان" }]}
        actions={
          canCreate ? (
            <Button onClick={openCreate}>
              <PlusIcon />
              افزودن مشتری
            </Button>
          ) : null
        }
      />

      {/* Search + filter toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={searchBox}
          onChange={setSearchBox}
          onDebouncedChange={setSearch}
          onClear={() => setSearch("")}
          placeholder="جستجو بر اساس نام، تلفن یا ایمیل…"
          className="sm:max-w-md"
        />
        <div className="flex items-center gap-2 sm:ml-auto">
          <Button
            variant={filtersOpen ? "default" : "outline"}
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <SlidersHorizontalIcon />
            فیلترها
            <ActiveFilterBadge count={activeCount} />
          </Button>
        </div>
      </div>

      <CustomerFilters
        consultants={users}
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
      />

      {/* Active search term hint */}
      {search ? (
        <p className="text-sm text-muted-foreground">
          نمایش نتایج برای{" "}
          <span className="font-medium text-foreground">«{search}»</span>
        </p>
      ) : null}

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <DataTable
          columns={columns}
          data={customers}
          loading={loading}
          sorting={sorting}
          onSortingChange={handleSortingChange}
          pagination={paginationConfig}
          onPaginationChange={handlePaginationChange}
          emptyStateProps={{
            icon: UsersIcon,
            title: "مشتری‌ای یافت نشد",
            description: "جستجو یا فیلترها را تغییر دهید، یا مشتری جدیدی افزوده کنید.",
          }}
          renderMobileCard={(c) => {
            const restricted = Boolean(c.contactRestricted);
            const rawPhone = c.mobile || c.phone || "";
            const telHref =
              !restricted && rawPhone
                ? `tel:${rawPhone.replace(/[^\d+]/g, "")}`
                : null;
            const tone = AVATAR_TONES[Math.abs(hashCode(c.id)) % AVATAR_TONES.length];

            return (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/customers/${c.id}`}
                    className="flex min-w-0 flex-1 items-center gap-2.5"
                  >
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                        tone,
                      )}
                    >
                      {getInitials(c.name) || "?"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">
                        {c.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        مشاور: {userById.get(c.assignedConsultantId) ?? "—"}
                      </p>
                    </div>
                  </Link>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {new Date(c.createdAt).toLocaleDateString("fa-IR")}
                  </span>
                </div>

                {c.roles.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {c.roles.map((role) => (
                      <Badge key={role} variant="outline">
                        {CUSTOMER_ROLE_LABELS[role]}
                      </Badge>
                    ))}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                  {restricted ? (
                    <span className="text-xs text-muted-foreground">شماره محفوظ</span>
                  ) : telHref ? (
                    <a
                      href={telHref}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border/70 bg-muted/40 px-3 text-xs font-medium text-foreground tabular-nums transition-colors hover:bg-muted"
                    >
                      <PhoneIcon className="size-3.5 text-primary" />
                      <span dir="ltr">{rawPhone}</span>
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">بدون شماره</span>
                  )}

                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      nativeButton={false}
                      render={<Link href={`/customers/${c.id}`} />}
                    >
                      <EyeIcon />
                      مشاهده
                    </Button>
                    {canUpdate && !restricted ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="ویرایش"
                        onClick={() => openEdit(c)}
                      >
                        <PencilIcon />
                      </Button>
                    ) : null}
                    {canDelete && !restricted ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="حذف"
                        onClick={() => setDeleteTarget(c)}
                      >
                        <Trash2Icon className="text-destructive" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          }}
        />
      </motion.div>

      {/* Create / Edit dialog */}
      <ResponsiveDialog open={formOpen} onOpenChange={setFormOpen}>
        <ResponsiveDialogContent className="flex h-[90dvh] max-h-[90dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:h-[min(90vh,calc(100dvh-2.5rem))] sm:max-h-[min(90vh,calc(100dvh-2.5rem))] sm:max-w-2xl">
          <ResponsiveDialogHeader className="m-0 mb-0 shrink-0 border-b border-border/60 px-4 py-3 sm:px-6 sm:py-4">
            <ResponsiveDialogTitle>
              {editing ? "ویرایش مشتری" : "افزودن مشتری"}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {editing
                ? "جزئیات مشتری را در زیر به‌روزرسانی کنید."
                : "برای افزودن مشتری جدید، اطلاعات را تکمیل کنید."}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <CustomerForm
            isDialogLayout
            customer={editing ?? undefined}
            consultants={users}
            onCancel={() => setFormOpen(false)}
            onSuccess={() => setFormOpen(false)}
          />
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        title="حذف مشتری؟"
        description={
          deleteTarget
            ? `«${deleteTarget.name}» به سطل زباله منتقل می‌شود و تا ۳۰ روز قابل بازیابی است.`
            : ""
        }
        confirmText="حذف"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

/** Small deterministic hash to pick a stable avatar tone per customer id. */
function hashCode(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
