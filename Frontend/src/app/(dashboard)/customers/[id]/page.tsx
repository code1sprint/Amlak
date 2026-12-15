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
  CalendarIcon,
  CalendarDaysIcon,
  FolderSearchIcon,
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
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
  formatDate,
  formatLeadSource,
  formatRelativeTime,
  getInitials,
} from "@/utils/format";
import { CustomerForm } from "@/modules/customers/customer-form";
import { CustomerNotes } from "@/modules/customers/customer-notes";
import { CustomerTimeline } from "@/modules/customers/customer-timeline";
import { LeadForm } from "@/modules/leads/lead-form";
import { MatchSuggestionsDialog } from "@/modules/leads/match-suggestions-dialog";
import { ActivityForm } from "@/modules/followups/activity-form";
import { isActiveLead } from "@/modules/followups/lead-link-utils";
import {
  buildCreateDealHref,
  dealTypeFromLeadIntent,
  isLeadOpenForDeal,
} from "@/modules/deals/deal-entry";

function formatLeadBudget(lead: Lead): string {
  if (lead.intent === "RENT") {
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
  const canUpdateLead = hasPermission(PermissionModule.LEADS, PermissionAction.UPDATE);
  const canReassignLead =
    isCrmManagerRole(currentUser?.role) ||
    hasPermission(PermissionModule.LEADS, PermissionAction.REASSIGN);
  const canCreateDeal = hasPermission(PermissionModule.DEALS, PermissionAction.CREATE);
  const canCreateActivity = hasPermission(
    PermissionModule.ACTIVITIES,
    PermissionAction.CREATE,
  );
  const canViewLeads = hasPermission(PermissionModule.LEADS, PermissionAction.VIEW);
  const canViewProperties = hasPermission(
    PermissionModule.PROPERTIES,
    PermissionAction.VIEW,
  );
  const canSuggestMatch = canViewLeads && canViewProperties;

  const [customer, setCustomer] = React.useState<Customer | null>(null);
  const [leads, setLeads] = React.useState<Lead[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [leadOpen, setLeadOpen] = React.useState(false);
  const [editingLead, setEditingLead] = React.useState<Lead | null>(null);
  const [activityTarget, setActivityTarget] = React.useState<Lead | null>(null);
  const [activityNestedBusy, setActivityNestedBusy] = React.useState(false);
  const [matchTarget, setMatchTarget] = React.useState<Lead | null>(null);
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
  const consultantLabel = consultant?.name ?? "مشاور مسئول";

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
        <TabsList className="w-full max-w-full flex-nowrap justify-start overflow-x-auto sm:w-fit">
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
                      برای هماهنگی با این مشتری با{" "}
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
                  جزئیات پیگیری و قیف فقط برای مشاور مسئول، مشاور فایل و مدیران قابل مشاهده است.
                </p>
              )}
            </SectionCard>

            <SectionCard title={restricted ? "مشاور مسئول" : "مسئول پیگیری"}>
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
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {canUpdateLead ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingLead(lead)}
                      >
                        <PencilIcon className="size-4" />
                        ویرایش
                      </Button>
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
                    {canSuggestMatch && isActiveLead(lead) ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setMatchTarget(lead)}
                      >
                        <FolderSearchIcon className="size-4" />
                        پیشنهاد فایل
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
      <ResponsiveDialog open={editOpen} onOpenChange={setEditOpen}>
        <ResponsiveDialogContent className="flex h-[90dvh] max-h-[90dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:h-[min(90vh,calc(100dvh-2.5rem))] sm:max-h-[min(90vh,calc(100dvh-2.5rem))] sm:max-w-2xl">
          <ResponsiveDialogHeader className="m-0 mb-0 shrink-0 border-b border-border/60 px-4 py-3 sm:px-6 sm:py-4">
            <ResponsiveDialogTitle>ویرایش مشتری</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              جزئیات مشتری را در زیر به‌روزرسانی کنید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <CustomerForm
            isDialogLayout
            customer={customer}
            consultants={users}
            onCancel={() => setEditOpen(false)}
            onSuccess={async (updated) => {
              setEditOpen(false);
              setCustomer(updated);
              await loadCustomer();
            }}
          />
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <ResponsiveDialog open={leadOpen} onOpenChange={setLeadOpen}>
        <ResponsiveDialogContent className="flex h-[90dvh] max-h-[90dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:h-[min(90vh,calc(100dvh-2.5rem))] sm:max-h-[min(90vh,calc(100dvh-2.5rem))] sm:max-w-2xl">
          <ResponsiveDialogHeader className="m-0 mb-0 shrink-0 border-b border-border/60 px-4 py-3 sm:px-6 sm:py-4">
            <ResponsiveDialogTitle>لید جدید برای {customer.name}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              قصد خرید یا اجاره را به همین مشتری وصل کنید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <LeadForm
            isDialogLayout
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
            onCancel={() => setLeadOpen(false)}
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
            <ResponsiveDialogTitle>ویرایش لید برای {customer.name}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              ویرایش جزئیات تقاضای خرید یا اجاره مشتری.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          {editingLead ? (
            <LeadForm
              key={editingLead.id}
              isDialogLayout
              lead={editingLead}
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
                setEditingLead(null);
                await loadCustomer();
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
              پیگیری روی قصد فعال این مشتری زمان‌بندی می‌شود.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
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
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <MatchSuggestionsDialog
        lead={matchTarget}
        open={Boolean(matchTarget)}
        onOpenChange={(open) => {
          if (!open) setMatchTarget(null);
        }}
        onSaved={async () => {
          const customerLeads = await leadService.getLeadsByCustomerId(customer.id);
          setLeads(customerLeads);
        }}
      />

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
