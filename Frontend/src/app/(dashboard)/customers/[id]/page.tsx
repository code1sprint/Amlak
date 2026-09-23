"use client";

/**
 * AMLAK CRM — Customer Detail Page
 * --------------------------------
 * Full customer profile with info cards and tabbed sections: Overview,
 * Timeline, Notes, Activities, and Properties.
 */

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRightIcon,
  Building2Icon,
  CalendarDaysIcon,
  HandshakeIcon,
  BellRingIcon,
  KanbanIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  SmartphoneIcon,
  Trash2Icon,
  UserIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  CUSTOMER_ROLE_LABELS,
  FOLLOW_UP_STATUS_COLORS,
  FOLLOW_UP_STATUS_LABELS,
  LEAD_INTENT_LABELS,
  PROPERTY_STATUS_COLORS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  USER_ROLE_LABELS,
  ActivityStatus,
  ActivityType,
  ACTIVITY_STATUS_COLORS as ACTIVITY_STATUS_COLOR_MAP,
  ACTIVITY_STATUS_LABELS as ACTIVITY_STATUS_LABEL_MAP,
  ACTIVITY_TYPE_COLORS as ACTIVITY_TYPE_COLOR_MAP,
  ACTIVITY_TYPE_LABELS as ACTIVITY_TYPE_LABEL_MAP,
  PermissionAction,
  PermissionModule,
} from "@/constants";
import type { Activity, Customer, Lead, Property, User } from "@/types";
import { isCrmManagerRole } from "@/lib/crm-access";
import * as customerService from "@/services/customer-service";
import * as leadService from "@/services/lead-service";
import * as propertyService from "@/services/property-service";
import { ApiError } from "@/services/http-client";
import { useCustomerStore } from "@/store/customer-store";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import { useActivityStore } from "@/store/activity-store";
import {
  EmptyState,
  ListSkeleton,
  PageHeader,
  SectionCard,
  StatusBadge,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  formatCompact,
  formatCurrency,
  formatRelativeTime,
  getInitials,
} from "@/utils/format";
import { CustomerForm } from "@/modules/customers/customer-form";
import { CustomerNotes } from "@/modules/customers/customer-notes";
import { CustomerTimeline } from "@/modules/customers/customer-timeline";
import { LeadForm } from "@/modules/leads/lead-form";
import { ActivityForm } from "@/modules/followups/activity-form";
import { isActiveLead } from "@/modules/followups/lead-link-utils";
import {
  buildCreateDealHref,
  dealTypeFromLeadIntent,
  isLeadOpenForDeal,
} from "@/modules/deals/deal-entry";

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const deleteCustomer = useCustomerStore((s) => s.deleteCustomer);

  const users = useUserStore((s) => s.assignees);
  const fetchUsers = useUserStore((s) => s.fetchAssignees);
  const currentUser = useUserStore((s) => s.currentUser);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  const canUpdate = hasPermission(PermissionModule.CUSTOMERS, PermissionAction.UPDATE);
  const canDelete = hasPermission(PermissionModule.CUSTOMERS, PermissionAction.DELETE);
  const canCreateLead = hasPermission(PermissionModule.LEADS, PermissionAction.CREATE);
  const canReassignLead =
    isCrmManagerRole(currentUser?.role) ||
    hasPermission(PermissionModule.LEADS, PermissionAction.REASSIGN);
  const canCreateDeal = hasPermission(PermissionModule.DEALS, PermissionAction.CREATE);
  const canCreateActivity = hasPermission(
    PermissionModule.ACTIVITIES,
    PermissionAction.CREATE,
  );

  const [customer, setCustomer] = React.useState<Customer | null>(null);
  const [leads, setLeads] = React.useState<Lead[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [leadOpen, setLeadOpen] = React.useState(false);
  const [activityTarget, setActivityTarget] = React.useState<Lead | null>(null);
  const [activityNestedBusy, setActivityNestedBusy] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const loadCustomer = React.useCallback(async () => {
    setLoading(true);
    try {
      const result = await customerService.getCustomerById(id);
      if (!result) {
        setNotFound(true);
      } else {
        setCustomer(result);
        setNotFound(false);
        if (!result.contactRestricted) {
          const customerLeads = await leadService.getLeadsByCustomerId(id);
          setLeads(customerLeads);
        } else {
          setLeads([]);
        }
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    void fetchUsers();
    void fetchPermissions();
    void loadCustomer();
  }, [fetchUsers, fetchPermissions, loadCustomer]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  const consultant = React.useMemo<User | undefined>(
    () => users.find((u) => u.id === customer?.assignedConsultantId),
    [users, customer],
  );

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteCustomer(id);
      toast.success("به سطل زباله منتقل شد");
      router.push("/customers");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "حذف مشتری ناموفق بود",
      );
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="مشتری" description="در حال بارگذاری…" />
        <ListSkeleton items={4} />
      </div>
    );
  }

  if (notFound || !customer) {
    return (
      <div className="space-y-6">
        <PageHeader title="مشتری یافت نشد" />
        <EmptyState
          icon={UserIcon}
          title="مشتری یافت نشد"
          description="ممکن است این مشتری حذف شده باشد."
          action={
            <Button nativeButton={false} render={<Link href="/customers" />}>
              <ArrowRightIcon className="rtl:rotate-180" />
              بازگشت به مشتریان
            </Button>
          }
        />
      </div>
    );
  }

  const restricted = Boolean(customer.contactRestricted);
  const consultantLabel = consultant?.name ?? "مشاور فایل";

  return (
    <div className="space-y-6">
      <PageHeader
        title={customer.name}
        description={customer.roles.map((r) => CUSTOMER_ROLE_LABELS[r]).join(" · ")}
        breadcrumbs={[
          { label: "خانه", href: "/dashboard" },
          { label: "مشتریان", href: "/customers" },
          { label: customer.name },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href="/customers" />}>
              <ArrowRightIcon className="rtl:rotate-180" />
              بازگشت
            </Button>
            {canCreateDeal && !restricted ? (
              <Button
                variant="outline"
                nativeButton={false}
                render={
                  <Link
                    href={buildCreateDealHref({
                      customerId: customer.id,
                    })}
                  />
                }
              >
                <HandshakeIcon />
                ایجاد معامله
              </Button>
            ) : null}
            {canUpdate && !restricted ? (
              <Button onClick={() => setEditOpen(true)}>
                <PencilIcon />
                ویرایش
              </Button>
            ) : null}
            {canDelete && !restricted ? (
              <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2Icon />
                حذف
              </Button>
            ) : null}
          </div>
        }
      />

      {/* Identity banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:flex-row sm:items-center"
      >
        <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary">
          {getInitials(customer.name) || "?"}
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl font-semibold">{customer.name}</h2>
            {restricted ? (
              <Badge variant="secondary">مخاطب محفوظ</Badge>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {restricted
              ? `تماس از طریق ${consultantLabel}`
              : customer.email || "بدون ایمیل"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {customer.roles.map((role) => (
            <Badge key={role} variant="outline">
              {CUSTOMER_ROLE_LABELS[role]}
            </Badge>
          ))}
        </div>
      </motion.div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">اطلاعات کلی</TabsTrigger>
          {!restricted ? (
            <TabsTrigger value="leads">لیدها / قیف</TabsTrigger>
          ) : null}
          {!restricted ? (
            <TabsTrigger value="timeline">خط زمانی</TabsTrigger>
          ) : null}
          {!restricted ? (
            <TabsTrigger value="notes">یادداشت‌ها</TabsTrigger>
          ) : null}
          {!restricted ? (
            <TabsTrigger value="activities">فعالیت‌ها</TabsTrigger>
          ) : null}
          <TabsTrigger value="properties">املاک</TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <SectionCard title="اطلاعات تماس">
              <dl className="space-y-3 text-sm">
                {restricted ? (
                  <div className="space-y-2 rounded-lg border border-dashed bg-muted/40 px-3 py-3 text-sm text-muted-foreground">
                    <p>شماره و راه‌های تماس محفوظ است.</p>
                    <p>
                      برای هماهنگی با مالک با{" "}
                      <span className="font-medium text-foreground">
                        {consultantLabel}
                      </span>{" "}
                      صحبت کنید.
                    </p>
                  </div>
                ) : (
                  <>
                    <InfoRow icon={PhoneIcon} label="تلفن" value={customer.phone || "—"} />
                    <InfoRow
                      icon={SmartphoneIcon}
                      label="موبایل"
                      value={customer.mobile || "—"}
                    />
                    <InfoRow
                      icon={MailIcon}
                      label="ایمیل"
                      value={customer.email || "—"}
                    />
                    <InfoRow
                      icon={UserIcon}
                      label="کد ملی"
                      value={customer.nationalCode || "—"}
                    />
                  </>
                )}
              </dl>
            </SectionCard>

            <SectionCard title="نقش‌ها">
              <div className="flex flex-wrap gap-2">
                {customer.roles.map((role) => (
                  <Badge key={role} variant="secondary">
                    {CUSTOMER_ROLE_LABELS[role]}
                  </Badge>
                ))}
              </div>
              {!restricted ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  بودجه و محله در تب «لیدها / قیف» برای هر قصد جداگانه ثبت می‌شود.
                </p>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">
                  جزئیات پیگیری و قیف فقط برای مشاور فایل و مدیران قابل مشاهده است.
                </p>
              )}
            </SectionCard>

            <SectionCard title={restricted ? "مشاور فایل" : "مسئول پیگیری"}>
              {consultant ? (
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>
                      {getInitials(consultant.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{consultant.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {USER_ROLE_LABELS[consultant.role]}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">بدون مسئول</p>
              )}
              <div className="mt-4 space-y-2 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <CalendarDaysIcon className="size-3.5" />
                  ثبت‌شده {formatRelativeTime(customer.createdAt)}
                </p>
                <p className="flex items-center gap-1.5">
                  <CalendarDaysIcon className="size-3.5" />
                  به‌روزرسانی‌شده {formatRelativeTime(customer.updatedAt)}
                </p>
              </div>
            </SectionCard>

            {!restricted && customer.tags.length > 0 ? (
              <SectionCard title="برچسب‌ها" className="lg:col-span-3">
                <div className="flex flex-wrap gap-1.5">
                  {customer.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </SectionCard>
            ) : null}

            {!restricted && customer.notes ? (
              <SectionCard title="یادداشت‌ها" className="lg:col-span-3">
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {customer.notes}
                </p>
              </SectionCard>
            ) : null}
          </div>
        </TabsContent>

        {!restricted ? (
          <>
        <TabsContent value="leads">
          <div className="mb-3 flex justify-end">
            {canCreateLead ? (
              <Button size="sm" onClick={() => setLeadOpen(true)}>
                <PlusIcon />
                لید جدید برای این مشتری
              </Button>
            ) : null}
          </div>
          {leads.length === 0 ? (
            <EmptyState
              icon={KanbanIcon}
              title="لیدی ثبت نشده"
              description="برای قصد خرید یا اجاره، یک لید جدید ثبت کنید."
              action={
                canCreateLead ? (
                  <Button onClick={() => setLeadOpen(true)}>
                    <PlusIcon />
                    لید جدید
                  </Button>
                ) : (
                  <Button nativeButton={false} render={<Link href="/leads" />}>
                    رفتن به قیف و لید
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid gap-3">
              {leads.map((lead) => (
                <div
                  key={lead.id}
                  className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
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
                    </p>
                    <p className="text-sm font-medium">
                      {lead.intent === "RENT"
                        ? lead.rentMax
                          ? `سقف اجاره: ${formatCompact(lead.rentMax)}`
                          : lead.mortgageMax
                            ? `سقف رهن: ${formatCompact(lead.mortgageMax)}`
                            : "بودجه نامشخص"
                        : lead.budgetMax
                          ? `سقف بودجه: ${formatCompact(lead.budgetMax)}`
                          : "بودجه نامشخص"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {canReassignLead ? (
                      <Select
                        value={lead.assignedConsultantId}
                        onValueChange={(v) => {
                          if (!v || v === lead.assignedConsultantId) return;
                          void leadService
                            .updateLead(lead.id, { assignedConsultantId: v })
                            .then((updated) => {
                              setLeads((prev) =>
                                prev.map((l) =>
                                  l.id === updated.id ? updated : l,
                                ),
                              );
                              toast.success("مشاور مسئول لید به‌روز شد");
                            })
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
                        <SelectTrigger className="h-8 w-44">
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
                        variant="outline"
                        size="sm"
                        onClick={() => setActivityTarget(lead)}
                      >
                        <BellRingIcon className="size-4" />
                        ثبت پیگیری
                      </Button>
                    ) : null}
                    {canCreateDeal && isLeadOpenForDeal(lead.stage) ? (
                      <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={
                          <Link
                            href={buildCreateDealHref({
                              leadId: lead.id,
                              customerId: customer.id,
                              type: dealTypeFromLeadIntent(lead.intent),
                            })}
                          />
                        }
                      >
                        <HandshakeIcon className="size-4" />
                        ایجاد معامله
                      </Button>
                    ) : null}
                    <Button
                      variant="outline"
                      size="sm"
                      nativeButton={false}
                      render={<Link href="/leads" />}
                    >
                      مشاهده در قیف
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="timeline">
          <SectionCard title="خط زمانی فعالیت‌ها">
            <CustomerTimeline
              customerId={customer.id}
              customer={customer}
              consultants={users}
            />
          </SectionCard>
        </TabsContent>

        <TabsContent value="notes">
          <CustomerNotes customerId={customer.id} />
        </TabsContent>

        <TabsContent value="activities">
          <ActivitiesTab customerId={customer.id} />
        </TabsContent>
          </>
        ) : null}

        <TabsContent value="properties">
          <PropertiesTab customerId={customer.id} />
        </TabsContent>
      </Tabs>

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>ویرایش مشتری</DialogTitle>
            <DialogDescription>
              جزئیات مشتری را در زیر به‌روزرسانی کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto pr-1">
            <CustomerForm
              customer={customer}
              consultants={users}
              onSuccess={async (updated) => {
                setEditOpen(false);
                setCustomer(updated);
                await loadCustomer();
              }}
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={leadOpen} onOpenChange={setLeadOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>لید جدید برای {customer.name}</DialogTitle>
            <DialogDescription>
              قصد خرید یا اجاره را به همین مشتری وصل کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto pr-1">
            <LeadForm
              customers={[customer]}
              consultants={users}
              defaultCustomerId={customer.id}
              defaultConsultantId={
                canReassignLead
                  ? customer.assignedConsultantId || currentUser?.id
                  : currentUser?.id
              }
              canReassign={canReassignLead}
              onSuccess={async () => {
                setLeadOpen(false);
                await loadCustomer();
              }}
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
              پیگیری روی قصد فعال این مشتری زمان‌بندی می‌شود.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto pe-1">
            {activityTarget ? (
              <ActivityForm
                key={activityTarget.id}
                customers={[customer]}
                consultants={users}
                defaultCustomerId={customer.id}
                defaultLeadId={activityTarget.id}
                onNestedUiChange={setActivityNestedBusy}
                onSuccess={() => {
                  setActivityNestedBusy(false);
                  setActivityTarget(null);
                  toast.success("پیگیری ثبت شد");
                }}
                submitLabel="ثبت پیگیری"
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        variant="danger"
        title="حذف مشتری؟"
        description={`«${customer.name}» به سطل زباله منتقل می‌شود و تا ۳۰ روز قابل بازیابی است.`}
        confirmText="حذف"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Info row helper                                                             */
/* -------------------------------------------------------------------------- */

function InfoRow({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </dt>
      <dd className="text-right font-medium text-foreground">
        {value}
        {hint ? (
          <span className="ml-1 text-xs text-muted-foreground">({hint})</span>
        ) : null}
      </dd>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Activities tab — full list with type/status filters                         */
/* -------------------------------------------------------------------------- */

const ALL = "__all__";

function ActivitiesTab({ customerId }: { customerId: string }) {
  const activities = useActivityStore((s) => s.activities);
  const loading = useActivityStore((s) => s.loading);
  const fetchActivities = useActivityStore((s) => s.fetchActivities);
  const setFilterCustomer = useActivityStore((s) => s.setFilterCustomer);
  const filterType = useActivityStore((s) => s.filterType);
  const filterStatus = useActivityStore((s) => s.filterStatus);
  const setFilterType = useActivityStore((s) => s.setFilterType);
  const setFilterStatus = useActivityStore((s) => s.setFilterStatus);

  React.useEffect(() => {
    setFilterCustomer(customerId);
    void fetchActivities();
  }, [customerId, setFilterCustomer, fetchActivities]);

  return (
    <SectionCard
      title="فعالیت‌ها"
      actions={
        <div className="flex items-center gap-2">
          <Select
            value={filterType ?? ALL}
            onValueChange={(v) =>
              setFilterType(v === ALL ? null : (v as ActivityType))
            }
            items={[
              { value: ALL, label: "همه انواع" },
              ...Object.values(ActivityType).map((t) => ({
                value: t,
                label: ACTIVITY_TYPE_LABEL_MAP[t],
              })),
            ]}
          >
            <SelectTrigger size="sm" className="w-[130px]">
              <SelectValue placeholder="نوع" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>همه انواع</SelectItem>
              {Object.values(ActivityType).map((t) => (
                <SelectItem key={t} value={t}>
                  {ACTIVITY_TYPE_LABEL_MAP[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={filterStatus ?? ALL}
            onValueChange={(v) =>
              setFilterStatus(v === ALL ? null : (v as ActivityStatus))
            }
            items={[
              { value: ALL, label: "همه وضعیت‌ها" },
              ...Object.values(ActivityStatus).map((s) => ({
                value: s,
                label: ACTIVITY_STATUS_LABEL_MAP[s],
              })),
            ]}
          >
            <SelectTrigger size="sm" className="w-[130px]">
              <SelectValue placeholder="وضعیت" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>همه وضعیت‌ها</SelectItem>
              {Object.values(ActivityStatus).map((s) => (
                <SelectItem key={s} value={s}>
                  {ACTIVITY_STATUS_LABEL_MAP[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      }
    >
      {loading ? (
        <ListSkeleton items={3} />
      ) : activities.length === 0 ? (
        <EmptyState
          title="فعالیتی وجود ندارد"
          description="هیچ فعالیتی با فیلترهای انتخاب‌شده مطابقت ندارد."
        />
      ) : (
        <ul className="divide-y divide-border/60">
          {activities.map((activity) => (
            <ActivityRow key={activity.id} activity={activity} />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function ActivityRow({ activity }: { activity: Activity }) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{activity.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {ACTIVITY_TYPE_LABEL_MAP[activity.type]} ·{" "}
          {formatRelativeTime(activity.scheduledAt)}
        </p>
      </div>
      <StatusBadge
        status={activity.status}
        label={activity.status}
        colorClassName={ACTIVITY_STATUS_COLOR_MAP[activity.status]}
      />
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/* Properties tab — properties owned by / linked to the customer               */
/* -------------------------------------------------------------------------- */

function PropertiesTab({ customerId }: { customerId: string }) {
  const [properties, setProperties] = React.useState<Property[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const { data } = await propertyService.getProperties({
          page: 1,
          limit: 100,
        });
        if (active) {
          setProperties(data.filter((p) => p.ownerId === customerId));
        }
      } catch {
        if (active) setProperties([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [customerId]);

  if (loading) return <ListSkeleton items={3} />;

  return (
    <SectionCard title="املاک مرتبط">
      {properties.length === 0 ? (
        <EmptyState
          icon={Building2Icon}
          title="ملک مرتبطی وجود ندارد"
          description="املاک متعلق به این مشتری اینجا نمایش داده می‌شوند."
        />
      ) : (
        <ul className="divide-y divide-border/60">
          {properties.map((property) => (
            <li
              key={property.id}
              className="flex items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{property.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {PROPERTY_TYPE_LABELS[property.propertyType]} ·{" "}
                  {property.city}
                  {property.district ? ` · ${property.district}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium">
                  {formatCompact(property.price)}
                </span>
                <StatusBadge
                  status={property.status}
                  label={PROPERTY_STATUS_LABELS[property.status]}
                  colorClassName={PROPERTY_STATUS_COLORS[property.status]}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
