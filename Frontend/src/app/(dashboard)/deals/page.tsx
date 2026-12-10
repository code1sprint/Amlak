"use client";

/**
 * AMLAK CRM — Deals list + Kanban
 * Pattern aligned with /leads list and /properties view toggle.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Columns3Icon,
  HandshakeIcon,
  ListIcon,
  PlusIcon,
  ShieldOffIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  DEAL_STATUS_COLORS,
  DEAL_STATUS_LABELS,
  DEAL_STATUS_PIPELINE,
  DEAL_TYPE_LABELS,
  PermissionAction,
  PermissionModule,
} from "@/constants";
import {
  DealStatus,
  DealType,
  type Customer,
  type DealStatsSummary,
  type Lead,
  type Property,
} from "@/types";
import { useDealStore } from "@/store/deal-store";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import * as customerService from "@/services/customer-service";
import * as dealService from "@/services/deal-service";
import * as leadService from "@/services/lead-service";
import * as propertyService from "@/services/property-service";
import {
  EmptyState,
  ListSkeleton,
  PageHeader,
  SearchBar,
  StatusBadge,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  type Breadcrumb,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DealConsultantGuide } from "@/modules/deals/deal-consultant-guide";
import { DealForm } from "@/modules/deals/deal-form";
import { parseDealTypeParam } from "@/modules/deals/deal-entry";
import {
  DealKanbanBoard,
  DealKanbanCancelledToggle,
} from "@/modules/deals/deal-kanban-board";
import { formatCurrency } from "@/utils/format";
import { formatJalali } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import { isCrmManagerRole } from "@/lib/crm-access";

const SENTINEL = "__all__";
const STATUS_FILTERS: DealStatus[] = [
  ...DEAL_STATUS_PIPELINE,
  DealStatus.CANCELLED,
];

type DealsViewMode = "list" | "kanban";

function pickSelectValue(raw: string | null | undefined): string | undefined {
  if (raw == null || raw === "" || raw === SENTINEL) return undefined;
  return raw;
}

export default function DealsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentUser = useUserStore((s) => s.currentUser);
  const users = useUserStore((s) => s.assignees);
  const fetchUsers = useUserStore((s) => s.fetchAssignees);

  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const permissions = usePermissionStore((s) => s.permissions);
  const activeRole = usePermissionStore((s) => s.activeRole);

  const deals = useDealStore((s) => s.deals);
  const loading = useDealStore((s) => s.loading);
  const error = useDealStore((s) => s.error);
  const filters = useDealStore((s) => s.filters);
  const search = useDealStore((s) => s.search);
  const pagination = useDealStore((s) => s.pagination);
  const fetchDeals = useDealStore((s) => s.fetchDeals);
  const setFilters = useDealStore((s) => s.setFilters);
  const setSearch = useDealStore((s) => s.setSearch);
  const setPage = useDealStore((s) => s.setPage);

  const [searchBox, setSearchBox] = React.useState(search);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [formOpen, setFormOpen] = React.useState(false);
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [properties, setProperties] = React.useState<Property[]>([]);
  const [leads, setLeads] = React.useState<Lead[]>([]);
  const [stats, setStats] = React.useState<DealStatsSummary | null>(null);
  const [formLoading, setFormLoading] = React.useState(false);

  const prefill = React.useMemo(() => {
    const leadId = searchParams.get("leadId") ?? undefined;
    const propertyId = searchParams.get("propertyId") ?? undefined;
    const customerId = searchParams.get("customerId") ?? undefined;
    const type = parseDealTypeParam(searchParams.get("type"));
    const openNew = searchParams.get("new") === "1";
    return { leadId, propertyId, customerId, type, openNew };
  }, [searchParams]);

  const formKey = [
    prefill.leadId ?? "",
    prefill.propertyId ?? "",
    prefill.customerId ?? "",
    prefill.type ?? "",
  ].join("|");

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "معاملات" },
  ];

  React.useEffect(() => {
    void fetchPermissions();
    void fetchUsers();
  }, [fetchPermissions, fetchUsers]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  const canView = React.useMemo(
    () => hasPermission(PermissionModule.DEALS, PermissionAction.VIEW),
    [hasPermission, activeRole, permissions],
  );
  const canCreate = React.useMemo(
    () => hasPermission(PermissionModule.DEALS, PermissionAction.CREATE),
    [hasPermission, activeRole, permissions],
  );
  const canUpdate = React.useMemo(
    () => hasPermission(PermissionModule.DEALS, PermissionAction.UPDATE),
    [hasPermission, activeRole, permissions],
  );
  const canReassign = React.useMemo(
    () =>
      isCrmManagerRole(currentUser?.role ?? activeRole) ||
      hasPermission(PermissionModule.DEALS, PermissionAction.REASSIGN),
    [hasPermission, activeRole, permissions, currentUser?.role],
  );
  const isManager = isCrmManagerRole(currentUser?.role ?? activeRole);

  const [viewMode, setViewMode] = React.useState<DealsViewMode>("list");
  const [showCancelled, setShowCancelled] = React.useState(false);

  function refreshStats() {
    void dealService
      .getDealStats()
      .then(setStats)
      .catch(() => setStats(null));
  }

  React.useEffect(() => {
    if (!canCreate) return;
    if (
      prefill.openNew ||
      prefill.leadId ||
      prefill.propertyId ||
      prefill.customerId
    ) {
      setFormOpen(true);
    }
  }, [
    canCreate,
    prefill.openNew,
    prefill.leadId,
    prefill.propertyId,
    prefill.customerId,
  ]);

  // Listen for create deal shortcut (Alt+D) when already on deals page
  React.useEffect(() => {
    const onNewDeal = () => {
      if (canCreate) setFormOpen(true);
    };
    window.addEventListener("crm:new-deal", onNewDeal);
    return () => window.removeEventListener("crm:new-deal", onNewDeal);
  }, [canCreate]);

  function clearPrefillQuery() {
    if (
      !prefill.openNew &&
      !prefill.leadId &&
      !prefill.propertyId &&
      !prefill.customerId &&
      !prefill.type
    ) {
      return;
    }
    router.replace("/deals");
  }

  function handleFormOpenChange(open: boolean) {
    setFormOpen(open);
    if (!open) clearPrefillQuery();
  }

  React.useEffect(() => {
    if (!canView) return;
    if (viewMode === "list") {
      void fetchDeals();
    }
    refreshStats();
  }, [canView, fetchDeals, viewMode]);

  React.useEffect(() => {
    if (!formOpen) return;
    setFormLoading(true);
    void (async () => {
      try {
        const [cRes, pRes, lRes] = await Promise.all([
          customerService.getCustomers({ page: 1, limit: 100 }),
          propertyService.getProperties({ page: 1, limit: 100 }),
          leadService.getLeads({ page: 1, limit: 100 }),
        ]);
        setCustomers(cRes.data);
        setProperties(pRes.data);
        setLeads(lRes.data);
      } catch {
        toast.error("بارگذاری داده‌های فرم ناموفق بود");
      } finally {
        setFormLoading(false);
      }
    })();
  }, [formOpen]);

  React.useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const userById = React.useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => map.set(u.id, u.name));
    return map;
  }, [users]);

  const consultants = React.useMemo(
    () => users.filter((u) => u.isActive),
    [users],
  );

  if (!canView) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="معاملات"
          description="پرونده‌های رسمی فروش، اجاره و پیش‌فروش"
          breadcrumbs={breadcrumbs}
        />
        <EmptyState
          icon={ShieldOffIcon}
          title="دسترسی ندارید"
          description="نقش شما مجوز مشاهده ماژول معاملات را ندارد. اگر به‌تازگی ماژول DEALS اضافه شده، Backend را یک‌بار ری‌استارت کنید."
        />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        title="معاملات"
        description="پرونده رسمی معامله جدا از قیف لید است — قرارداد، کمیسیون و وضعیت بستن"
        breadcrumbs={breadcrumbs}
        actions={
          canCreate ? (
            <Button onClick={() => setFormOpen(true)}>
              <PlusIcon />
              معامله جدید
            </Button>
          ) : null
        }
      />

      <DealConsultantGuide />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {STATUS_FILTERS.map((status) => {
          const count = stats?.byStatus?.[status] ?? 0;
          const active = filters.status === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => {
                if (viewMode === "kanban") return;
                setFilters({
                  ...filters,
                  status: active ? undefined : status,
                });
              }}
              className={cn(
                "rounded-xl bg-card p-3 text-start ring-1 ring-foreground/10 transition-colors",
                active && viewMode === "list" && "ring-2 ring-primary",
                viewMode === "kanban" && "cursor-default opacity-90",
              )}
            >
              <p className="text-xs text-muted-foreground">
                {DEAL_STATUS_LABELS[status]}
              </p>
              <p className="mt-1 font-heading text-lg font-semibold tabular-nums">
                {count}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <SearchBar
              value={searchBox}
              onChange={setSearchBox}
              onDebouncedChange={setSearch}
              onClear={() => setSearch("")}
              placeholder="جستجو کد، عنوان، شماره قرارداد…"
            />
          </div>
          <Button
            type="button"
            variant={filtersOpen ? "default" : "outline"}
            onClick={() => setFiltersOpen((v) => !v)}
            className="shrink-0 md:hidden"
          >
            <SlidersHorizontalIcon />
            فیلترها
            {(filters.type ? 1 : 0) + (filters.primaryConsultantId ? 1 : 0) + (filters.status ? 1 : 0) > 0 ? (
              <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                {(filters.type ? 1 : 0) + (filters.primaryConsultantId ? 1 : 0) + (filters.status ? 1 : 0)}
              </Badge>
            ) : null}
          </Button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="inline-flex w-full items-center rounded-lg border border-border/60 bg-card p-0.5 sm:w-auto">
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="sm"
              className="flex-1 sm:flex-none"
              onClick={() => setViewMode("list")}
              aria-label="نمایش لیست"
              aria-pressed={viewMode === "list"}
            >
              <ListIcon />
              لیست
            </Button>
            <Button
              variant={viewMode === "kanban" ? "secondary" : "ghost"}
              size="sm"
              className="flex-1 sm:flex-none"
              onClick={() => setViewMode("kanban")}
              aria-label="نمایش کانبان"
              aria-pressed={viewMode === "kanban"}
            >
              <Columns3Icon />
              کانبان
            </Button>
          </div>

          <div
            className={cn(
              "flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center md:flex",
              filtersOpen ? "flex" : "hidden",
            )}
          >
            {viewMode === "kanban" ? (
              <DealKanbanCancelledToggle
                show={showCancelled}
                onChange={setShowCancelled}
              />
            ) : null}

            <Select
              value={filters.type ?? SENTINEL}
              onValueChange={(v) =>
                setFilters({
                  ...filters,
                  type: pickSelectValue(v) as DealType | undefined,
                })
              }
              items={[
                { value: SENTINEL, label: "همه انواع" },
                ...Object.values(DealType).map((type) => ({
                  value: type,
                  label: DEAL_TYPE_LABELS[type],
                })),
              ]}
            >
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="نوع معامله" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SENTINEL}>همه انواع</SelectItem>
                {Object.values(DealType).map((type) => (
                  <SelectItem key={type} value={type}>
                    {DEAL_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {isManager ? (
              <Select
                value={filters.primaryConsultantId ?? SENTINEL}
                onValueChange={(v) =>
                  setFilters({
                    ...filters,
                    primaryConsultantId: pickSelectValue(v),
                  })
                }
                items={[
                  { value: SENTINEL, label: "همه مشاوران" },
                  ...consultants.map((u) => ({ value: u.id, label: u.name })),
                ]}
              >
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="مشاور" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SENTINEL}>همه مشاوران</SelectItem>
                  {consultants.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
          </div>
        </div>
      </div>

      {viewMode === "kanban" ? (
        <DealKanbanBoard
          search={search}
          type={filters.type}
          primaryConsultantId={filters.primaryConsultantId}
          canUpdate={canUpdate}
          consultantNameById={userById}
          showCancelled={showCancelled}
          currentUserId={currentUser?.id}
          currentUserRole={currentUser?.role}
          onMoved={refreshStats}
        />
      ) : loading && deals.length === 0 ? (
        <ListSkeleton items={5} />
      ) : deals.length === 0 ? (
        <EmptyState
          icon={HandshakeIcon}
          title="معامله‌ای نیست"
          description="وقتی مذاکره روی یک ملک جدی شد، پرونده معامله بسازید."
          action={
            canCreate ? (
              <Button onClick={() => setFormOpen(true)}>
                <PlusIcon />
                معامله جدید
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {deals.map((deal) => (
            <div
              key={deal.id}
              className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/deals/${deal.id}`}
                    className="font-medium hover:underline"
                  >
                    <span className="text-muted-foreground">{deal.code}</span>
                    <span className="mx-1.5 text-muted-foreground/50">·</span>
                    {deal.title || "بدون عنوان"}
                  </Link>
                  <Badge variant="outline">{DEAL_TYPE_LABELS[deal.type]}</Badge>
                  <StatusBadge
                    status={deal.status}
                    label={DEAL_STATUS_LABELS[deal.status]}
                    colorClassName={DEAL_STATUS_COLORS[deal.status]}
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  {[deal.demandPartyName, deal.supplyPartyName]
                    .filter(Boolean)
                    .join(" / ") || "طرفین نامشخص"}
                  {" · "}
                  مشاور:{" "}
                  {userById.get(deal.primaryConsultantId) ?? "—"}
                  {" · "}
                  {formatJalali(deal.updatedAt)}
                </p>
                <p className="text-sm">
                  {deal.displayAmount != null
                    ? formatCurrency(deal.displayAmount)
                    : "مبلغ نامشخص"}
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href={`/deals/${deal.id}`} />}
              >
                جزئیات
              </Button>
            </div>
          ))}
        </div>
      )}

      {viewMode === "list" && pagination.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            صفحه {pagination.page} از {pagination.totalPages} ({pagination.total}{" "}
            مورد)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage(pagination.page - 1)}
            >
              قبلی
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage(pagination.page + 1)}
            >
              بعدی
            </Button>
          </div>
        </div>
      ) : null}

      <ResponsiveDialog open={formOpen} onOpenChange={handleFormOpenChange}>
        <ResponsiveDialogContent className="sm:max-w-2xl">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>معامله جدید</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              ملک، طرف تقاضا و مشاور را مشخص کنید. مالک فایل در صورت امکان
              خودکار اضافه می‌شود.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <div className="max-h-[calc(86dvh-9.5rem)] sm:max-h-[min(64vh,calc(100dvh-12rem))] overflow-y-auto pe-1">
            {formLoading ? (
              <ListSkeleton items={3} />
            ) : (
              <DealForm
                key={formKey}
                customers={customers}
                properties={properties}
                leads={leads}
                consultants={consultants}
                defaultConsultantId={currentUser?.id}
                defaultLeadId={prefill.leadId}
                defaultPropertyId={prefill.propertyId}
                defaultCustomerId={prefill.customerId}
                defaultType={prefill.type}
                canReassign={canReassign}
                currentUserId={currentUser?.id}
                canPickAnyProperty={isManager}
                onSuccess={(deal) => {
                  handleFormOpenChange(false);
                  refreshStats();
                  router.push(`/deals/${deal.id}`);
                }}
              />
            )}
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}
