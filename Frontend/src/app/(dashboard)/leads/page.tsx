"use client";

/**
 * AMLAK CRM — Leads / Sales Funnel
 * List, filter, create, and advance demand-side leads.
 */

import * as React from "react";
import Link from "next/link";
import {
  BellRingIcon,
  CalendarIcon,
  ChevronDownIcon,
  KanbanIcon,
  HandshakeIcon,
  PencilIcon,
  PlusIcon,
  ShieldOffIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  FOLLOW_UP_STATUS_COLORS,
  FOLLOW_UP_STATUS_LABELS,
  LEAD_INTENT_LABELS,
  LEAD_STAGE_LABELS,
  PermissionAction,
  PermissionModule,
  PROPERTY_TYPE_LABELS,
} from "@/constants";
import { FollowUpStatus, LeadIntent, type Customer, type Lead } from "@/types";
import { useLeadStore } from "@/store/lead-store";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import * as customerService from "@/services/customer-service";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LeadForm } from "@/modules/leads/lead-form";
import { LeadConsultantGuide } from "@/modules/leads/lead-consultant-guide";
import { MatchSuggestionsDialog } from "@/modules/leads/match-suggestions-dialog";
import { ActivityForm } from "@/modules/followups/activity-form";
import {
  buildCreateDealHref,
  dealTypeFromLeadIntent,
  isLeadOpenForDeal,
} from "@/modules/deals/deal-entry";
import { formatCompact, formatDate, formatLeadSource } from "@/utils/format";
import { cn } from "@/lib/utils";
import { isCrmManagerRole } from "@/lib/crm-access";
import { isActiveLead } from "@/modules/followups/lead-link-utils";

const SENTINEL = "__all__";
const STAGES = Object.values(FollowUpStatus);

function formatLeadBudget(lead: Lead): string {
  if (lead.intent === LeadIntent.RENT) {
    const parts: string[] = [];
    if (lead.mortgageMax) parts.push(`سقف رهن: ${formatCompact(lead.mortgageMax)}`);
    if (lead.rentMax) parts.push(`سقف اجاره: ${formatCompact(lead.rentMax)}`);
    return parts.length > 0 ? parts.join(" · ") : "بودجه نامشخص";
  }
  if (lead.budgetMin && lead.budgetMax) {
    return `بودجه: ${formatCompact(lead.budgetMin)} تا ${formatCompact(lead.budgetMax)}`;
  }
  if (lead.budgetMax) {
    return `سقف بودجه: ${formatCompact(lead.budgetMax)}`;
  }
  if (lead.budgetMin) {
    return `کف بودجه: ${formatCompact(lead.budgetMin)}`;
  }
  return "بودجه نامشخص";
}

function formatLeadSpecs(lead: Lead): string | null {
  const parts: string[] = [];
  if (lead.areaMin && lead.areaMax) {
    parts.push(`متراژ ${lead.areaMin} تا ${lead.areaMax} متر`);
  } else if (lead.areaMax) {
    parts.push(`حداکثر ${lead.areaMax} متر`);
  } else if (lead.areaMin) {
    parts.push(`حداقل ${lead.areaMin} متر`);
  }

  if (lead.roomsMin !== undefined && lead.roomsMin !== null) {
    parts.push(lead.roomsMin === 0 ? "سوئیت" : `حداقل ${lead.roomsMin} خواب`);
  }

  return parts.length > 0 ? parts.join(" · ") : null;
}

export default function LeadsPage() {
  const currentUser = useUserStore((s) => s.currentUser);
  const users = useUserStore((s) => s.assignees);
  const fetchUsers = useUserStore((s) => s.fetchAssignees);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const permissions = usePermissionStore((s) => s.permissions);
  const activeRole = usePermissionStore((s) => s.activeRole);

  const leads = useLeadStore((s) => s.leads);
  const loading = useLeadStore((s) => s.loading);
  const filters = useLeadStore((s) => s.filters);
  const search = useLeadStore((s) => s.search);
  const fetchLeads = useLeadStore((s) => s.fetchLeads);
  const setFilters = useLeadStore((s) => s.setFilters);
  const setSearch = useLeadStore((s) => s.setSearch);
  const updateLead = useLeadStore((s) => s.updateLead);

  const [searchBox, setSearchBox] = React.useState(search);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingLead, setEditingLead] = React.useState<Lead | null>(null);
  const [activityTarget, setActivityTarget] = React.useState<Lead | null>(null);
  const [activityNestedBusy, setActivityNestedBusy] = React.useState(false);
  const [matchTarget, setMatchTarget] = React.useState<Lead | null>(null);
  const [matchedCodes, setMatchedCodes] = React.useState<Record<string, string>>(
    {},
  );

  React.useEffect(() => {
    void fetchPermissions();
    void fetchUsers();
  }, [fetchPermissions, fetchUsers]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  const canView = React.useMemo(
    () => hasPermission(PermissionModule.LEADS, PermissionAction.VIEW),
    [hasPermission, activeRole, permissions],
  );
  const canCreate = React.useMemo(
    () => hasPermission(PermissionModule.LEADS, PermissionAction.CREATE),
    [hasPermission, activeRole, permissions],
  );
  const canUpdate = React.useMemo(
    () => hasPermission(PermissionModule.LEADS, PermissionAction.UPDATE),
    [hasPermission, activeRole, permissions],
  );
  const canCreateDeal = React.useMemo(
    () => hasPermission(PermissionModule.DEALS, PermissionAction.CREATE),
    [hasPermission, activeRole, permissions],
  );
  const canCreateActivity = React.useMemo(
    () => hasPermission(PermissionModule.ACTIVITIES, PermissionAction.CREATE),
    [hasPermission, activeRole, permissions],
  );
  const canViewProperties = React.useMemo(
    () => hasPermission(PermissionModule.PROPERTIES, PermissionAction.VIEW),
    [hasPermission, activeRole, permissions],
  );
  const canSuggestMatch = canView && canViewProperties;
  const canReassign = React.useMemo(
    () =>
      isCrmManagerRole(currentUser?.role ?? activeRole) ||
      hasPermission(PermissionModule.LEADS, PermissionAction.REASSIGN),
    [hasPermission, activeRole, permissions, currentUser?.role],
  );

  React.useEffect(() => {
    if (canView) void fetchLeads();
  }, [canView, fetchLeads]);

  React.useEffect(() => {
    void customerService.getAllCustomers().then(setCustomers);
  }, []);

  // Listen for create lead shortcut (Alt+L) or ?new=1 deep-link
  React.useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("new=1")) {
      queueMicrotask(() => {
        setFormOpen(true);
        window.history.replaceState({}, "", window.location.pathname);
      });
    }
    const onOpenNew = () => setFormOpen(true);
    window.addEventListener("crm:new-lead", onOpenNew);
    return () => window.removeEventListener("crm:new-lead", onOpenNew);
  }, []);

  React.useEffect(() => {
    const ids = Array.from(
      new Set(
        leads.flatMap((l) => l.matchedPropertyIds ?? []).filter(Boolean),
      ),
    );
    if (ids.length === 0) {
      setMatchedCodes({});
      return;
    }
    let cancelled = false;
    void propertyService.getPropertiesByIds(ids).then((props) => {
      if (cancelled) return;
      const map: Record<string, string> = {};
      for (const p of props) map[p.id] = p.code || p.id;
      setMatchedCodes(map);
    });
    return () => {
      cancelled = true;
    };
  }, [leads]);

  const customerNames = React.useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of customers) map[c.id] = c.name;
    return map;
  }, [customers]);

  const userById = React.useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => map.set(u.id, u.name));
    return map;
  }, [users]);

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "قیف و لید" },
  ];

  const stageCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of STAGES) counts[s] = 0;
    for (const lead of leads) counts[lead.stage] = (counts[lead.stage] ?? 0) + 1;
    return counts;
  }, [leads]);

  const activeFilterCount =
    (filters.stage ? 1 : 0) + (filters.intent ? 1 : 0);

  if (!canView) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="قیف و لید فروش"
          description="مدیریت لیدها و مراحل قیف فروش"
          breadcrumbs={breadcrumbs}
        />
        <EmptyState
          icon={ShieldOffIcon}
          title="دسترسی ندارید"
          description="نقش شما مجوز مشاهده ماژول قیف و لید را ندارد."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="قیف و لید فروش"
        description="هر قصد خرید/اجاره یک لید در قیف است — جدا از کارت هویت مشتری"
        breadcrumbs={breadcrumbs}
        actions={
          canCreate ? (
            <Button onClick={() => setFormOpen(true)}>
              <PlusIcon />
              لید جدید
            </Button>
          ) : null
        }
      />

      <LeadConsultantGuide />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 sm:flex-1">
          <div className="min-w-0 flex-1">
            <SearchBar
              value={searchBox}
              onChange={setSearchBox}
              onDebouncedChange={setSearch}
              onClear={() => setSearch("")}
              placeholder="جستجو در یادداشت، محله…"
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
            {activeFilterCount > 0 ? (
              <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                {activeFilterCount}
              </Badge>
            ) : null}
          </Button>
        </div>

        <div className={cn("md:block", !filtersOpen && "hidden")}>
          <Select
            value={filters.intent ?? SENTINEL}
            onValueChange={(v) =>
              setFilters({
                ...filters,
                intent: v === SENTINEL ? undefined : (v as LeadIntent),
              })
            }
            items={[
              { value: SENTINEL, label: "همه قصدها" },
              ...Object.values(LeadIntent).map((intent) => ({
                value: intent,
                label: LEAD_INTENT_LABELS[intent],
              })),
            ]}
          >
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="نوع قصد" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SENTINEL}>همه قصدها</SelectItem>
              {Object.values(LeadIntent).map((intent) => (
                <SelectItem key={intent} value={intent}>
                  {LEAD_INTENT_LABELS[intent]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div
        className={cn(
          "grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 md:grid",
          filtersOpen ? "grid" : "hidden",
        )}
      >
        {STAGES.map((stage) => (
          <button
            key={stage}
            type="button"
            onClick={() =>
              setFilters({
                ...filters,
                stage: filters.stage === stage ? undefined : stage,
              })
            }
            className={cn(
              "rounded-xl bg-card p-3 text-start ring-1 ring-foreground/10 transition-colors",
              filters.stage === stage && "ring-2 ring-primary",
            )}
          >
            <p className="text-xs text-muted-foreground">{LEAD_STAGE_LABELS[stage]}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {stageCounts[stage] ?? 0}
            </p>
          </button>
        ))}
      </div>

      {loading && leads.length === 0 ? (
        <ListSkeleton items={5} />
      ) : leads.length === 0 ? (
        <EmptyState
          icon={KanbanIcon}
          title="لیدی نیست"
          description="برای قصد خرید یا اجاره، لید جدید بسازید و به مشتری وصل کنید."
          action={
            canCreate ? (
              <Button onClick={() => setFormOpen(true)}>
                <PlusIcon />
                لید جدید
              </Button>
            ) : (
              <Button nativeButton={false} render={<Link href="/customers" />}>
                رفتن به مشتریان
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {leads.map((lead) => (
            <div
              key={lead.id}
              className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/customers/${lead.customerId}`}
                    className="font-medium hover:underline"
                  >
                    {customerNames[lead.customerId] ?? lead.customerId}
                  </Link>
                  <Badge variant="outline">{LEAD_INTENT_LABELS[lead.intent]}</Badge>
                  <StatusBadge
                    status={lead.stage}
                    label={FOLLOW_UP_STATUS_LABELS[lead.stage]}
                    colorClassName={FOLLOW_UP_STATUS_COLORS[lead.stage]}
                  />
                  {lead.source ? (
                    <Badge variant="secondary" className="font-normal text-xs">
                      منبع: {formatLeadSource(lead.source)}
                    </Badge>
                  ) : null}
                  {lead.nextContactAt ? (
                    <Badge
                      variant="outline"
                      className="font-normal text-xs text-amber-700 dark:text-amber-400 border-amber-500/30 bg-amber-500/10"
                    >
                      <CalendarIcon className="size-3 me-1" />
                      تماس بعدی: {formatDate(lead.nextContactAt)}
                    </Badge>
                  ) : null}
                </div>
                <p className="text-sm text-muted-foreground">
                  {lead.preferredAreas.join("، ") || "محله نامشخص"}
                  {lead.propertyTypes.length > 0
                    ? ` · ${lead.propertyTypes.map((t) => PROPERTY_TYPE_LABELS[t]).join("، ")}`
                    : ""}
                  {" · "}
                  مشاور: {userById.get(lead.assignedConsultantId) ?? "—"}
                </p>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                  <span className="font-medium text-foreground">
                    {formatLeadBudget(lead)}
                  </span>
                  {formatLeadSpecs(lead) ? (
                    <span className="text-muted-foreground">
                      · {formatLeadSpecs(lead)}
                    </span>
                  ) : null}
                </div>
                {lead.notes ? (
                  <p className="text-xs text-muted-foreground/90 line-clamp-2 pt-0.5">
                    <span className="font-medium text-foreground/80">یادداشت: </span>
                    {lead.notes}
                  </p>
                ) : null}
                {(lead.matchedPropertyIds?.length ?? 0) > 0 ? (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {lead.matchedPropertyIds!.map((pid) => (
                      <Badge
                        key={pid}
                        variant="secondary"
                        className="font-normal"
                        render={<Link href={`/properties/${pid}`} />}
                      >
                        {matchedCodes[pid] ?? pid.slice(0, 8)}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>

              {canUpdate ||
              canSuggestMatch ||
              (canCreateDeal && isLeadOpenForDeal(lead.stage)) ||
              (canCreateActivity && isActiveLead(lead)) ? (
                <div className="flex w-full flex-col gap-2 lg:w-auto lg:flex-row lg:items-center">
                  {canUpdate ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingLead(lead)}
                      className="w-full justify-center lg:w-auto"
                      title="ویرایش لید"
                    >
                      <PencilIcon className="size-3.5" />
                      ویرایش
                    </Button>
                  ) : null}

                  {(canCreateActivity && isActiveLead(lead)) ||
                  (canSuggestMatch && isActiveLead(lead)) ||
                  (canCreateDeal && isLeadOpenForDeal(lead.stage)) ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full justify-between lg:w-44"
                          >
                            عملیات
                            <ChevronDownIcon className="size-4 opacity-50" />
                          </Button>
                        }
                      />
                      <DropdownMenuContent
                        align="end"
                        className="w-[min(14rem,calc(100vw-2rem))]"
                      >
                        {canCreateActivity && isActiveLead(lead) ? (
                          <DropdownMenuItem
                            onClick={() => setActivityTarget(lead)}
                          >
                            <BellRingIcon />
                            زمان‌بندی پیگیری
                          </DropdownMenuItem>
                        ) : null}
                        {canSuggestMatch && isActiveLead(lead) ? (
                          <DropdownMenuItem
                            onClick={() => setMatchTarget(lead)}
                          >
                            <SparklesIcon className="size-4 text-primary" />
                            تطابق هوشمند
                          </DropdownMenuItem>
                        ) : null}
                        {canCreateDeal && isLeadOpenForDeal(lead.stage) ? (
                          <DropdownMenuItem
                            render={
                              <Link
                                href={buildCreateDealHref({
                                  leadId: lead.id,
                                  customerId: lead.customerId,
                                  type: dealTypeFromLeadIntent(lead.intent),
                                })}
                              />
                            }
                          >
                            <HandshakeIcon />
                            ایجاد معامله
                          </DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                  {canUpdate ? (
                    <Select
                      value={lead.stage}
                      onValueChange={(v) => {
                        void updateLead(lead.id, {
                          stage: v as FollowUpStatus,
                          closedAt:
                            v === FollowUpStatus.CLOSED ||
                            v === FollowUpStatus.LOST
                              ? new Date().toISOString()
                              : null,
                        });
                      }}
                      items={STAGES.map((stage) => ({
                        value: stage,
                        label: LEAD_STAGE_LABELS[stage],
                      }))}
                    >
                      <SelectTrigger className="w-full lg:w-44">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STAGES.map((stage) => (
                          <SelectItem key={stage} value={stage}>
                            {LEAD_STAGE_LABELS[stage]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : null}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <ResponsiveDialog open={formOpen} onOpenChange={setFormOpen}>
        <ResponsiveDialogContent className="flex h-[90dvh] max-h-[90dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:h-[min(90vh,calc(100dvh-2.5rem))] sm:max-h-[min(90vh,calc(100dvh-2.5rem))] sm:max-w-2xl">
          <ResponsiveDialogHeader className="m-0 mb-0 shrink-0 border-b border-border/60 px-4 py-3 sm:px-6 sm:py-4">
            <ResponsiveDialogTitle>لید جدید</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              قصد خرید یا اجاره را به یک مشتری موجود وصل کنید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <LeadForm
            isDialogLayout
            customers={customers}
            consultants={users}
            defaultConsultantId={currentUser?.id}
            canReassign={canReassign}
            onSuccess={() => {
              setFormOpen(false);
              void customerService.getAllCustomers().then(setCustomers);
            }}
            onCancel={() => setFormOpen(false)}
          />
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(editingLead)}
        onOpenChange={(open) => {
          if (!open) setEditingLead(null);
        }}
      >
        <ResponsiveDialogContent className="flex h-[90dvh] max-h-[90dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:h-[min(90vh,calc(100dvh-2.5rem))] sm:max-h-[min(90vh,calc(100dvh-2.5rem))] sm:max-w-2xl">
          <ResponsiveDialogHeader className="m-0 mb-0 shrink-0 border-b border-border/60 px-4 py-3 sm:px-6 sm:py-4">
            <ResponsiveDialogTitle>ویرایش لید</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              ویرایش جزئیات تقاضا، بودجه، متراژ، محله‌ها و مرحله قیف فروش.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          {editingLead ? (
            <LeadForm
              key={editingLead.id}
              isDialogLayout
              lead={editingLead}
              customers={customers}
              consultants={users}
              defaultConsultantId={currentUser?.id}
              canReassign={canReassign}
              onSuccess={() => {
                setEditingLead(null);
                void fetchLeads();
              }}
              onCancel={() => setEditingLead(null)}
            />
          ) : null}
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(activityTarget)}
        onOpenChange={(open) => {
          if (!open && activityNestedBusy) return;
          if (!open) {
            setActivityTarget(null);
            setActivityNestedBusy(false);
          }
        }}
      >
        <ResponsiveDialogContent className="flex max-h-[min(76vh,calc(100dvh-7.5rem))] flex-col gap-3 overflow-hidden p-4 sm:max-w-lg">
          <ResponsiveDialogHeader className="shrink-0">
            <ResponsiveDialogTitle>ثبت پیگیری برای لید</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              مشتری و لید از قبل انتخاب شده‌اند؛ زمان و نوع پیگیری را مشخص کنید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto pe-1">
            {activityTarget ? (
              <ActivityForm
                key={activityTarget.id}
                customers={customers}
                consultants={users}
                defaultCustomerId={activityTarget.customerId}
                defaultLeadId={activityTarget.id}
                onCustomersChange={setCustomers}
                onNestedUiChange={setActivityNestedBusy}
                onSuccess={() => {
                  setActivityNestedBusy(false);
                  setActivityTarget(null);
                  toast.success("پیگیری برای لید ثبت شد");
                }}
                submitLabel="ثبت پیگیری"
              />
            ) : null}
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <MatchSuggestionsDialog
        lead={matchTarget}
        open={Boolean(matchTarget)}
        onOpenChange={(open) => {
          if (!open) setMatchTarget(null);
        }}
        onSaved={() => {
          void fetchLeads();
        }}
      />
    </div>
  );
}
