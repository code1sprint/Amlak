"use client";

/**
 * AMLAK CRM — Leads / Sales Funnel
 * List, filter, create, and advance demand-side leads.
 */

import * as React from "react";
import Link from "next/link";
import { BellRingIcon, KanbanIcon, HandshakeIcon, PlusIcon, ShieldOffIcon } from "lucide-react";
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
import { ApiError } from "@/services/http-client";
import {
  EmptyState,
  ListSkeleton,
  PageHeader,
  SearchBar,
  StatusBadge,
  type Breadcrumb,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LeadForm } from "@/modules/leads/lead-form";
import { LeadConsultantGuide } from "@/modules/leads/lead-consultant-guide";
import { ActivityForm } from "@/modules/followups/activity-form";
import {
  buildCreateDealHref,
  dealTypeFromLeadIntent,
  isLeadOpenForDeal,
} from "@/modules/deals/deal-entry";
import { formatCompact } from "@/utils/format";
import { cn } from "@/lib/utils";
import { isCrmManagerRole } from "@/lib/crm-access";
import { isActiveLead } from "@/modules/followups/lead-link-utils";

const SENTINEL = "__all__";
const STAGES = Object.values(FollowUpStatus);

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
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [formOpen, setFormOpen] = React.useState(false);
  const [activityTarget, setActivityTarget] = React.useState<Lead | null>(null);
  const [activityNestedBusy, setActivityNestedBusy] = React.useState(false);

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

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <SearchBar
            value={searchBox}
            onChange={setSearchBox}
            onDebouncedChange={setSearch}
            onClear={() => setSearch("")}
            placeholder="جستجو در یادداشت، محله…"
          />
        </div>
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
                </div>
                <p className="text-sm text-muted-foreground">
                  {lead.preferredAreas.join("، ") || "محله نامشخص"}
                  {lead.propertyTypes[0]
                    ? ` · ${PROPERTY_TYPE_LABELS[lead.propertyTypes[0]]}`
                    : ""}
                  {" · "}
                  مشاور: {userById.get(lead.assignedConsultantId) ?? "—"}
                </p>
                <p className="text-sm">
                  {lead.intent === LeadIntent.RENT
                    ? lead.rentMax
                      ? `سقف اجاره ${formatCompact(lead.rentMax)}`
                      : lead.mortgageMax
                        ? `سقف رهن ${formatCompact(lead.mortgageMax)}`
                        : "بودجه نامشخص"
                    : lead.budgetMax
                      ? `سقف بودجه ${formatCompact(lead.budgetMax)}`
                      : "بودجه نامشخص"}
                </p>
              </div>

              {canUpdate ||
              canReassign ||
              (canCreateDeal && isLeadOpenForDeal(lead.stage)) ? (
                <div className="flex w-full flex-col gap-2 lg:w-auto lg:flex-row lg:items-center">
                  {canReassign ? (
                    <Select
                      value={lead.assignedConsultantId}
                      onValueChange={(v) => {
                        if (!v || v === lead.assignedConsultantId) return;
                        void updateLead(lead.id, {
                          assignedConsultantId: v,
                        })
                          .then(() => toast.success("مشاور مسئول لید به‌روز شد"))
                          .catch((err) => {
                            const msg =
                              err instanceof ApiError
                                ? err.message
                                : "انتقال مالکیت ناموفق بود";
                            toast.error(msg);
                          });
                      }}
                      items={users.map((u) => ({
                        value: u.id,
                        label: u.name,
                      }))}
                    >
                      <SelectTrigger className="w-full lg:w-44">
                        <SelectValue placeholder="انتقال مالکیت" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : null}
                  {canCreateActivity && isActiveLead(lead) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActivityTarget(lead)}
                    >
                      <BellRingIcon className="size-4" />
                      زمان‌بندی پیگیری
                    </Button>
                  ) : null}
                  {canCreateDeal && isLeadOpenForDeal(lead.stage) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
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
                      <HandshakeIcon className="size-4" />
                      ایجاد معامله
                    </Button>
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

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>لید جدید</DialogTitle>
            <DialogDescription>
              قصد خرید یا اجاره را به یک مشتری موجود وصل کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto pr-1">
            <LeadForm
              customers={customers}
              consultants={users}
              defaultConsultantId={currentUser?.id}
              canReassign={canReassign}
              onSuccess={() => setFormOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(activityTarget)}
        onOpenChange={(open) => {
          if (!open && activityNestedBusy) return;
          if (!open) {
            setActivityTarget(null);
            setActivityNestedBusy(false);
          }
        }}
      >
        <DialogContent className="flex max-h-[min(90vh,calc(100dvh-2rem))] flex-col gap-3 overflow-hidden p-4 sm:max-w-lg">
          <DialogHeader className="shrink-0">
            <DialogTitle>ثبت پیگیری برای لید</DialogTitle>
            <DialogDescription>
              مشتری و لید از قبل انتخاب شده‌اند؛ زمان و نوع پیگیری را مشخص کنید.
            </DialogDescription>
          </DialogHeader>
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
        </DialogContent>
      </Dialog>
    </div>
  );
}
