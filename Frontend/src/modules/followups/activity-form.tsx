"use client";

/**
 * AMLAK CRM — Activity Form
 * -------------------------
 * Reusable create/edit form for follow-up activities. Built on React Hook
 * Form with a Zod resolver. For CALL / MEETING / VISIT creates, optionally
 * confirms and sends appointment SMS (confirmation + 1h reminder) to
 * customer and assigned consultant.
 */

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import * as React from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, UserPlusIcon } from "lucide-react";
import { toast } from "sonner";

import {
  ACTIVITY_STATUS_COLORS,
  ACTIVITY_STATUS_LABELS,
  ACTIVITY_TYPE_LABELS,
  DEAL_STATUS_LABELS,
  DEAL_TYPE_LABELS,
  LEAD_INTENT_LABELS,
  USER_ROLE_LABELS,
} from "@/constants";
import {
  ActivityStatus,
  ActivityType,
  UserRole,
  type Activity,
  type CreateActivityInput,
  type Customer,
  type DealListItem,
  type Lead,
  type User,
  normalizeDealStatus,
} from "@/types";
import { canAssignStaffToOthers } from "@/lib/crm-access";
import { useActivityStore } from "@/store/activity-store";
import { useUserStore } from "@/store/user-store";
import * as dealService from "@/services/deal-service";
import * as leadService from "@/services/lead-service";
import { formatLeadShortLabel, isActiveLead } from "./lead-link-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils";
import {
  activityDefaultValues,
  activitySchema,
  activityToFormValues,
  defaultLocalDateTime,
  formValuesToCreateInput,
  isSmsActivityType,
  type ActivityFormValues,
} from "./activity-schema";
import { DateTimePicker } from "@/components/ui/date-picker";
import { CustomerForm } from "@/modules/customers/customer-form";
import { SmsConfirmDialog } from "@/modules/followups/sms-confirm-dialog";
import { SaConflictDialog } from "@/modules/followups/sa-conflict-dialog";
import * as smsService from "@/services/sms-service";
import * as activityService from "@/services/activity-service";
import type { SmsPreviewResponse } from "@/services/sms-service";
import type { SAAvailabilityResponse } from "@/services/activity-service";
import { ApiError } from "@/services/http-client";
import { formatJalali, formatJalaliDateTime, JALALI_TIME_FORMAT } from "@/lib/jalali";
import { normalizeIranMobile, isValidIranMobile } from "@/utils/phone";
import { PhoneInput } from "@/components/ui/phone-input";

/** Statuses selectable in the edit form (completion is Phase 2 dialog only). */
const EDITABLE_STATUS_OPTIONS = [
  ActivityStatus.PENDING,
  ActivityStatus.CANCELLED,
] as const;

/** Create-mode chips that fill title + matching type. */
const TITLE_TEMPLATES: ReadonlyArray<{ title: string; type: ActivityType }> = [
  { title: "تماس اول", type: ActivityType.CALL },
  { title: "هماهنگی بازدید", type: ActivityType.VISIT },
  { title: "پیگیری بعد از بازدید", type: ActivityType.REMINDER },
  { title: "تماس پیگیری بودجه", type: ActivityType.CALL },
];

function formatDealShortLabel(deal: DealListItem): string {
  const typeLabel = DEAL_TYPE_LABELS[deal.type] ?? deal.type;
  const statusLabel = DEAL_STATUS_LABELS[normalizeDealStatus(deal.status)] ?? deal.status;
  const title = deal.title?.trim();
  const head = title && title !== deal.code ? `${deal.code} · ${title}` : deal.code;
  return `${head} — ${typeLabel} (${statusLabel})`;
}

export interface ActivityFormProps {
  activity?: Pick<Activity, "id"> & Partial<CreateActivityInput>;
  customers?: Customer[];
  consultants?: User[];
  defaultCustomerId?: string;
  /** Prefill linked lead (e.g. from leads page «ثبت پیگیری»). */
  defaultLeadId?: string;
  defaultPropertyId?: string;
  defaultDealId?: string;
  defaultScheduledAt?: string;
  /** Pre-select activity type when creating (e.g. from customer timeline). */
  defaultType?: ActivityType;
  onSuccess?: (activity: Activity) => void;
  /** Called when a new customer is created inline so the parent can refresh. */
  onCustomersChange?: (customers: Customer[]) => void;
  /**
   * Fired when nested dialogs (SMS confirm / new customer) open or
   * close so the parent can avoid dismissing this form.
   */
  onNestedUiChange?: (busy: boolean) => void;
  submitLabel?: string;
  className?: string;
}

function Field({
  label,
  htmlFor,
  error,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-destructive">{error}</p>
      ) : null}
    </div>
  );
}

export function ActivityForm({
  activity,
  customers: customersProp = [],
  consultants = [],
  defaultCustomerId,
  defaultLeadId,
  defaultPropertyId,
  defaultDealId,
  defaultScheduledAt,
  defaultType,
  onSuccess,
  onCustomersChange,
  onNestedUiChange,
  submitLabel,
  className,
}: ActivityFormProps) {
  const isEdit = Boolean(activity?.id);
  /** Pending activities may cancel via edit; completion stays on Complete dialog. */
  const canEditStatus =
    isEdit && activity?.status === ActivityStatus.PENDING;
  const createActivity = useActivityStore((s) => s.createActivity);
  const updateActivity = useActivityStore((s) => s.updateActivity);
  const currentUser = useUserStore((s) => s.currentUser);
  const canPickOtherAssignees = canAssignStaffToOthers(currentUser?.role);

  const superAdminUser = React.useMemo(
    () => consultants.find((u) => u.role === UserRole.SUPER_ADMIN),
    [consultants],
  );
  const superAdminLabel = superAdminUser?.name?.trim() || "مدیر ارشد";

  const [customers, setCustomers] = React.useState(customersProp);
  React.useEffect(() => {
    setCustomers(customersProp);
  }, [customersProp]);

  const consultantOptions = React.useMemo(() => {
    if (canPickOtherAssignees) return consultants;
    if (currentUser) return [currentUser];
    return consultants;
  }, [consultants, currentUser, canPickOtherAssignees]);

  const [sendSms, setSendSms] = React.useState(true);
  const [overrideMobile, setOverrideMobile] = React.useState("");
  const [createCustomerOpen, setCreateCustomerOpen] = React.useState(false);
  const [smsPreview, setSmsPreview] = React.useState<SmsPreviewResponse | null>(
    null,
  );
  const [smsDialogOpen, setSmsDialogOpen] = React.useState(false);
  const [smsPreviewLoading, setSmsPreviewLoading] = React.useState(false);
  const [smsSending, setSmsSending] = React.useState(false);
  const [saAvailability, setSaAvailability] =
    React.useState<SAAvailabilityResponse | null>(null);
  const [saConflictOpen, setSaConflictOpen] = React.useState(false);
  const [saConflictLoading, setSaConflictLoading] = React.useState(false);
  const pendingPayloadRef = React.useRef<CreateActivityInput | null>(null);

  const nestedBusy =
    createCustomerOpen || smsDialogOpen || saConflictOpen;
  React.useEffect(() => {
    onNestedUiChange?.(nestedBusy);
  }, [nestedBusy, onNestedUiChange]);

  const resolver = zodResolver(activitySchema) as unknown as Resolver<ActivityFormValues>;

  const defaults = React.useMemo<ActivityFormValues>(() => {
    if (activity) return activityToFormValues(activity as Activity);
    return {
      ...activityDefaultValues,
      type: defaultType ?? activityDefaultValues.type,
      customerId: defaultCustomerId ?? activityDefaultValues.customerId,
      leadId: defaultLeadId ?? activityDefaultValues.leadId,
      propertyId: defaultPropertyId ?? activityDefaultValues.propertyId,
      dealId: defaultDealId ?? activityDefaultValues.dealId,
      consultantId: currentUser?.id ?? "",
      scheduledAt: defaultScheduledAt ?? defaultLocalDateTime(),
    };
  }, [
    activity,
    defaultCustomerId,
    defaultLeadId,
    defaultPropertyId,
    defaultDealId,
    defaultScheduledAt,
    defaultType,
    currentUser?.id,
  ]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ActivityFormValues>({
    resolver,
    defaultValues: defaults,
    mode: "onTouched",
  });

  const scheduledAtValue = watch("scheduledAt");
  const typeValue = watch("type");
  const titleValue = watch("title");
  const statusValue = watch("status");
  const customerValue = watch("customerId");
  const leadValue = watch("leadId");
  const dealValue = watch("dealId");
  const consultantValue = watch("consultantId");
  const requireSuperAdminValue = watch("requireSuperAdmin");

  const [customerLeads, setCustomerLeads] = React.useState<Lead[]>([]);
  const [leadsLoading, setLeadsLoading] = React.useState(false);
  const [customerDeals, setCustomerDeals] = React.useState<DealListItem[]>([]);
  const [dealsLoading, setDealsLoading] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    if (!customerValue) {
      setCustomerLeads([]);
      return;
    }
    setLeadsLoading(true);
    void leadService
      .getLeadsByCustomerId(customerValue)
      .then((list) => {
        if (cancelled) return;
        setCustomerLeads(list);
      })
      .catch(() => {
        if (!cancelled) setCustomerLeads([]);
      })
      .finally(() => {
        if (!cancelled) setLeadsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [customerValue]);

  const activeLeads = React.useMemo(
    () => customerLeads.filter(isActiveLead),
    [customerLeads],
  );

  // Drop lead if it no longer belongs to the selected customer.
  React.useEffect(() => {
    if (!leadValue) return;
    if (!customerValue) {
      setValue("leadId", "", { shouldDirty: true });
      return;
    }
    if (leadsLoading) return;
    const stillValid = customerLeads.some((l) => l.id === leadValue);
    if (!stillValid && leadValue !== defaultLeadId) {
      setValue("leadId", "", { shouldDirty: true });
    }
  }, [
    customerValue,
    customerLeads,
    leadValue,
    leadsLoading,
    defaultLeadId,
    setValue,
  ]);

  const leadSelectOptions = React.useMemo(() => {
    const opts = activeLeads.map((l) => ({
      value: l.id,
      label: formatLeadShortLabel(l),
      keywords: `${LEAD_INTENT_LABELS[l.intent] ?? ""} ${l.preferredAreas?.join(" ") ?? ""} ${l.source ?? ""}`,
    }));
    // Keep current lead visible even if CLOSED/LOST (edit mode).
    if (leadValue && !opts.some((o) => o.value === leadValue)) {
      const orphan = customerLeads.find((l) => l.id === leadValue);
      if (orphan) {
        opts.unshift({
          value: orphan.id,
          label: formatLeadShortLabel(orphan),
          keywords: "",
        });
      }
    }
    return [{ value: "", label: "بدون لید (فقط مشتری)" }, ...opts];
  }, [activeLeads, customerLeads, leadValue]);

  React.useEffect(() => {
    let cancelled = false;
    if (!customerValue) {
      setCustomerDeals([]);
      return;
    }
    setDealsLoading(true);
    void dealService
      .getDeals({
        page: 1,
        limit: 100,
        sortBy: "updatedAt",
        sortOrder: "desc",
        filters: { customerId: customerValue },
      })
      .then((res) => {
        if (cancelled) return;
        setCustomerDeals(res.data);
      })
      .catch(() => {
        if (!cancelled) setCustomerDeals([]);
      })
      .finally(() => {
        if (!cancelled) setDealsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [customerValue]);

  React.useEffect(() => {
    if (!dealValue) return;
    if (!customerValue) {
      setValue("dealId", "", { shouldDirty: true });
      return;
    }
    if (dealsLoading) return;
    const stillValid = customerDeals.some((d) => d.id === dealValue);
    if (!stillValid && dealValue !== defaultDealId) {
      setValue("dealId", "", { shouldDirty: true });
    }
  }, [
    customerValue,
    customerDeals,
    dealValue,
    dealsLoading,
    defaultDealId,
    setValue,
  ]);

  const dealSelectOptions = React.useMemo(() => {
    const opts = customerDeals.map((d) => ({
      value: d.id,
      label: formatDealShortLabel(d),
      keywords: `${d.code} ${d.title} ${DEAL_TYPE_LABELS[d.type] ?? ""} ${DEAL_STATUS_LABELS[normalizeDealStatus(d.status)] ?? ""}`,
    }));
    return [{ value: "", label: "بدون معامله" }, ...opts];
  }, [customerDeals]);

  // Lock non–manager roles to themselves; managers/SA still default to self.
  React.useEffect(() => {
    if (isEdit || !currentUser?.id) return;
    if (!canPickOtherAssignees) {
      setValue("consultantId", currentUser.id, { shouldDirty: false });
      return;
    }
    if (!consultantValue) {
      setValue("consultantId", currentUser.id, { shouldDirty: false });
    }
  }, [
    isEdit,
    canPickOtherAssignees,
    currentUser?.id,
    setValue,
    consultantValue,
  ]);

  const selectedCustomer = customers.find((c) => c.id === customerValue);
  const selectedConsultant = consultantOptions.find(
    (u) => u.id === consultantValue,
  );
  const resolvedMobile = normalizeIranMobile(
    overrideMobile || selectedCustomer?.mobile || selectedCustomer?.phone || "",
  );

  React.useEffect(() => {
    if (selectedCustomer) {
      setOverrideMobile(
        selectedCustomer.mobile || selectedCustomer.phone || "",
      );
    }
  }, [selectedCustomer?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const customerSelectOptions = React.useMemo(
    () =>
      customers.map((c) => ({
        value: c.id,
        label: c.name,
        keywords: `${c.mobile ?? ""} ${c.phone ?? ""}`,
      })),
    [customers],
  );

  const consultantSelectOptions = React.useMemo(
    () =>
      consultantOptions.map((u) => ({
        value: u.id,
        label: `${u.name} (${USER_ROLE_LABELS[u.role] ?? u.role})`,
        keywords: `${u.phone ?? ""} ${u.email ?? ""}`,
      })),
    [consultantOptions],
  );

  const buildSmsPayload = (payload: CreateActivityInput) => {
    const customer =
      customers.find((c) => c.id === payload.customerId) ?? selectedCustomer;
    const consultant =
      consultantOptions.find((u) => u.id === payload.consultantId) ??
      selectedConsultant;
    const name = customer?.name ?? "مشتری";
    const mobile = normalizeIranMobile(
      overrideMobile || customer?.mobile || customer?.phone || "",
    );
    const when = new Date(payload.scheduledAt);
    return {
      customerId: payload.customerId,
      customerName: name,
      mobile,
      consultantId: consultant?.id ?? payload.consultantId ?? "",
      consultantName: consultant?.name ?? "",
      consultantMobile: normalizeIranMobile(consultant?.phone ?? ""),
      appointmentAt: when.toISOString(),
      dateJalali: formatJalali(when, "yyyy/MM/dd", false),
      timeJalali: formatJalali(when, JALALI_TIME_FORMAT, false),
      sendReminder: true as boolean,
      notifySuperAdmin: Boolean(payload.requireSuperAdmin),
    };
  };

  /**
   * Persist without calling onSuccess. Callers that open nested SMS UI must
   * finish SMS (or give up) before notifying the parent — otherwise the parent
   * dialog closes and unmounts this form mid-flight.
   */
  const persistActivity = async (payload: CreateActivityInput) => {
    if (isEdit && activity?.id) {
      const updated = await updateActivity(activity.id, payload);
      toast.success("فعالیت با موفقیت به‌روزرسانی شد");
      return updated;
    }
    const created = await createActivity(payload);
    toast.success("فعالیت با موفقیت ایجاد شد");
    return created;
  };

  const assertSaAvailability = async (
    payload: CreateActivityInput,
    opts?: { openModal?: boolean; onlyOnConflict?: boolean },
  ): Promise<boolean> => {
    if (!payload.requireSuperAdmin) return true;
    const openModal = opts?.openModal ?? true;
    const onlyOnConflict = opts?.onlyOnConflict ?? true;
    setSaConflictLoading(true);
    try {
      const result = await activityService.checkSAAvailability({
        scheduledAt: payload.scheduledAt,
        durationMin:
          payload.durationMin ?? activityService.SA_MANDATORY_DURATION_MIN,
        excludeActivityId: activity?.id,
      });
      setSaAvailability(result);
      if (result.conflict) {
        if (openModal) setSaConflictOpen(true);
        return false;
      }
      if (openModal && !onlyOnConflict) {
        setSaConflictOpen(true);
      }
      return true;
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "بررسی تقویم مدیر ارشد ناموفق بود",
      );
      return false;
    } finally {
      setSaConflictLoading(false);
    }
  };

  const openSaScheduleModal = async () => {
    const values = {
      ...watch(),
      requireSuperAdmin: true,
    } as ActivityFormValues;
    const payload = formValuesToCreateInput(values);
    await assertSaAvailability(payload, {
      openModal: true,
      onlyOnConflict: false,
    });
  };

  const onSubmit = async (values: ActivityFormValues) => {
    // New activities are always PENDING; COMPLETED is only via CompleteActivityDialog.
    const payload = formValuesToCreateInput(
      isEdit ? values : { ...values, status: ActivityStatus.PENDING },
    );

    const saOk = await assertSaAvailability(payload);
    if (!saOk) return;

    const wantsSms =
      !isEdit && sendSms && isSmsActivityType(values.type);

    if (!wantsSms) {
      try {
        const saved = await persistActivity(payload);
        onSuccess?.(saved);
      } catch (err) {
        if (
          err instanceof ApiError &&
          err.status === 409 &&
          payload.requireSuperAdmin
        ) {
          await assertSaAvailability(payload);
          return;
        }
        toast.error(
          err instanceof Error ? err.message : "ذخیره فعالیت ناموفق بود",
        );
      }
      return;
    }

    const smsPayload = buildSmsPayload(payload);
    if (!isValidIranMobile(smsPayload.mobile)) {
      toast.error("برای ارسال پیامک، شماره موبایل معتبر ایرانی لازم است");
      return;
    }

    pendingPayloadRef.current = payload;
    setSmsDialogOpen(true);
    setSmsPreviewLoading(true);
    setSmsPreview(null);
    try {
      const preview = await smsService.previewAppointmentSms(smsPayload);
      setSmsPreview(preview);
    } catch (err) {
      setSmsDialogOpen(false);
      pendingPayloadRef.current = null;
      toast.error(
        err instanceof ApiError
          ? err.message
          : "آماده‌سازی پیش‌نمایش پیامک ناموفق بود",
      );
    } finally {
      setSmsPreviewLoading(false);
    }
  };

  const onConfirmSms = async () => {
    const payload = pendingPayloadRef.current;
    if (!payload) return;
    setSmsSending(true);
    let created: Activity | null = null;
    try {
      created = await persistActivity(payload);
      const smsPayload = buildSmsPayload(payload);
      const result = await smsService.scheduleAppointmentSms({
        ...smsPayload,
        activityId: created.id,
        confirmed: true,
      });
      if (result.staffSkippedReasons?.length) {
        toast.success(
          `پیامک مشتری ارسال شد. ${result.staffSkippedReasons.join(" — ")}`,
        );
      } else if (result.consultantSkippedReason) {
        toast.success(
          `پیامک مشتری ارسال شد. ${result.consultantSkippedReason}`,
        );
      } else if (
        result.consultantConfirmation?.status === "FAILED" ||
        result.superAdminConfirmations?.some((l) => l.status === "FAILED")
      ) {
        toast.warning(
          "پیامک مشتری ارسال شد؛ برخی پیامک‌های کارکنان ناموفق بود — از گزارش پیامک تلاش مجدد کنید",
        );
      } else if (result.reminder) {
        toast.success("پیامک تأیید ارسال و یادآوری زمان‌بندی شد");
      } else {
        toast.success("پیامک تأیید ارسال شد");
      }
      setSmsDialogOpen(false);
      pendingPayloadRef.current = null;
      onSuccess?.(created);
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 409 &&
        payload.requireSuperAdmin
      ) {
        setSmsDialogOpen(false);
        await assertSaAvailability(payload);
        return;
      }
      toast.error(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "ارسال پیامک ناموفق بود",
      );
      if (created) {
        setSmsDialogOpen(false);
        pendingPayloadRef.current = null;
        onSuccess?.(created);
      }
    } finally {
      setSmsSending(false);
    }
  };

  const showSmsPanel = !isEdit && isSmsActivityType(typeValue);

  return (
    <>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className={cn("space-y-3", className)}
        noValidate
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="نوع" htmlFor="type" error={errors.type?.message} required>
            <Select
              value={typeValue}
              onValueChange={(v) =>
                setValue("type", v as ActivityType, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              items={Object.values(ActivityType).map((t) => ({
                value: t,
                label: ACTIVITY_TYPE_LABELS[t],
              }))}
            >
              <SelectTrigger id="type" className="w-full" aria-label="نوع فعالیت">
                <SelectValue placeholder="انتخاب نوع" />
              </SelectTrigger>
              <SelectContent>
                {Object.values(ActivityType).map((t) => (
                  <SelectItem key={t} value={t}>
                    {ACTIVITY_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field
            label="وضعیت"
            htmlFor={canEditStatus ? "status" : undefined}
            error={errors.status?.message}
            required={canEditStatus}
          >
            {canEditStatus ? (
              <Select
                value={statusValue}
                onValueChange={(v) =>
                  setValue("status", v as ActivityStatus, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                items={EDITABLE_STATUS_OPTIONS.map((s) => ({
                  value: s,
                  label: ACTIVITY_STATUS_LABELS[s],
                }))}
              >
                <SelectTrigger id="status" className="w-full" aria-label="وضعیت">
                  <SelectValue placeholder="انتخاب وضعیت" />
                </SelectTrigger>
                <SelectContent>
                  {EDITABLE_STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {ACTIVITY_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="flex h-9 items-center">
                <StatusBadge
                  status={statusValue}
                  label={ACTIVITY_STATUS_LABELS[statusValue]}
                  colorClassName={ACTIVITY_STATUS_COLORS[statusValue]}
                />
              </div>
            )}
          </Field>
        </div>

        <Field label="عنوان" htmlFor="title" error={errors.title?.message} required>
          {!isEdit ? (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {TITLE_TEMPLATES.map((tpl) => {
                const selected = titleValue === tpl.title;
                return (
                  <button
                    key={tpl.title}
                    type="button"
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs transition-colors",
                      selected
                        ? "border-primary/40 bg-primary/10 text-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                    onClick={() => {
                      setValue("title", tpl.title, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                      setValue("type", tpl.type, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }}
                  >
                    {tpl.title}
                  </button>
                );
              })}
            </div>
          ) : null}
          <Input
            id="title"
            placeholder="مثال: تماس برای بررسی آپارتمان سعادت‌آباد"
            {...register("title")}
          />
        </Field>

        <Field
          label="توضیحات"
          htmlFor="description"
          error={errors.description?.message}
        >
          <Textarea
            id="description"
            rows={2}
            placeholder="یادداشت‌های اختیاری درباره این فعالیت"
            {...register("description")}
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            label="مشتری"
            htmlFor="customerId"
            error={errors.customerId?.message}
            required
          >
            <SearchableSelect
              id="customerId"
              aria-label="مشتری"
              value={customerValue}
              onValueChange={(v) =>
                setValue("customerId", v, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              options={customerSelectOptions}
              placeholder="انتخاب مشتری"
              searchPlaceholder="جستجوی مشتری…"
              emptyText="مشتری‌ای یافت نشد"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setCreateCustomerOpen(true)}
              >
                <UserPlusIcon className="size-3.5" />
                مشتری جدید
              </Button>
            </div>
          </Field>

          <Field
            label="مشاور"
            htmlFor="consultantId"
            error={errors.consultantId?.message}
          >
            <SearchableSelect
              id="consultantId"
              aria-label="مشاور"
              value={consultantValue || undefined}
              onValueChange={(v) =>
                setValue("consultantId", v, { shouldDirty: true })
              }
              options={consultantSelectOptions}
              placeholder="انتخاب مشاور"
              searchPlaceholder="جستجوی مشاور…"
              emptyText="مشاوری یافت نشد"
              disabled={!canPickOtherAssignees && Boolean(currentUser)}
            />
            {!canPickOtherAssignees ? (
              <p className="text-xs text-muted-foreground">
                مشاور به‌طور خودکار روی شما تنظیم شده است.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                به‌صورت پیش‌فرض روی شماست؛ می‌توانید به دیگران واگذار کنید.
              </p>
            )}
          </Field>
        </div>

        {customerValue ? (
          <Field
            label="لید مرتبط (اختیاری)"
            htmlFor="leadId"
            error={errors.leadId?.message}
          >
            <SearchableSelect
              id="leadId"
              aria-label="لید مرتبط"
              value={leadValue || ""}
              onValueChange={(v) =>
                setValue("leadId", v, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              options={leadSelectOptions}
              placeholder={
                leadsLoading ? "در حال بارگذاری لیدها…" : "انتخاب لید قصد خرید/اجاره"
              }
              searchPlaceholder="جستجوی لید…"
              emptyText="لید فعالی برای این مشتری نیست"
              disabled={leadsLoading}
            />
            <p className="text-xs text-muted-foreground">
              پیگیری را به قصد فعال در قیف وصل کنید تا روی هویت مشتری نماند.
            </p>
          </Field>
        ) : null}

        {customerValue &&
        (dealsLoading || customerDeals.length > 0 || dealValue) ? (
          <Field
            label="معامله مرتبط (اختیاری)"
            htmlFor="dealId"
            error={errors.dealId?.message}
          >
            <SearchableSelect
              id="dealId"
              aria-label="معامله مرتبط"
              value={dealValue || ""}
              onValueChange={(v) =>
                setValue("dealId", v, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              options={dealSelectOptions}
              placeholder={
                dealsLoading ? "در حال بارگذاری معاملات…" : "انتخاب پرونده معامله"
              }
              searchPlaceholder="جستجوی معامله…"
              emptyText="معامله‌ای برای این مشتری نیست"
              disabled={dealsLoading}
            />
            <p className="text-xs text-muted-foreground">
              اگر این پیگیری به پروندهٔ معامله وصل است، اینجا انتخاب کنید.
            </p>
          </Field>
        ) : null}

        <Field
          label="تاریخ و زمان زمان‌بندی"
          htmlFor="scheduledAt"
          error={errors.scheduledAt?.message}
          required
        >
          <DateTimePicker
            value={scheduledAtValue ? new Date(scheduledAtValue) : undefined}
            onChange={(date) =>
              setValue("scheduledAt", date.toISOString(), {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          />
          <label className="mt-2 flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-sm">
            <Checkbox
              checked={Boolean(requireSuperAdminValue)}
              onCheckedChange={(v) => {
                const enabled = Boolean(v);
                setValue("requireSuperAdmin", enabled, {
                  shouldDirty: true,
                });
                if (enabled) {
                  void openSaScheduleModal();
                }
              }}
              className="mt-0.5"
            />
            <span>
              <span className="font-medium">
                حضور حتمی {superAdminLabel}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                تقویم مدیر ارشد حدود ۱ ساعت مسدود می‌شود و در صورت ارسال پیامک،
                به ایشان هم اطلاع داده می‌شود.
              </span>
            </span>
          </label>
        </Field>

        {showSmsPanel ? (
          <div className="space-y-2.5 rounded-lg border p-2.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">ارسال پیامک یادآوری</p>
                <p className="text-xs text-muted-foreground">
                  تأیید فوری + یادآوری یک ساعت قبل (مشتری و مشاور؛ مدیر ارشد با
                  «حضور حتمی»)
                </p>
              </div>
              <Switch
                checked={sendSms}
                onCheckedChange={(v) => setSendSms(Boolean(v))}
              />
            </div>
            {sendSms ? (
              <Field label="موبایل گیرنده پیامک (مشتری)" htmlFor="smsMobile">
                <PhoneInput
                  id="smsMobile"
                  value={overrideMobile}
                  onChange={setOverrideMobile}
                />
                {resolvedMobile ? (
                  <p className="text-xs text-muted-foreground" dir="ltr">
                    نرمال‌شده: {resolvedMobile}
                  </p>
                ) : null}
                {selectedConsultant?.phone ? (
                  <p className="text-xs text-muted-foreground">
                    موبایل مشاور:{" "}
                    <span dir="ltr">
                      {normalizeIranMobile(selectedConsultant.phone) ||
                        selectedConsultant.phone}
                    </span>
                  </p>
                ) : selectedConsultant ? (
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    مشاور موبایل ندارد — فقط به مشتری ارسال می‌شود.
                  </p>
                ) : null}
              </Field>
            ) : null}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button
            type="submit"
            disabled={isSubmitting || smsSending || saConflictLoading}
          >
            {isSubmitting || saConflictLoading ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                در حال ذخیره…
              </>
            ) : (
              submitLabel ?? (isEdit ? "به‌روزرسانی فعالیت" : "ایجاد فعالیت")
            )}
          </Button>
        </div>
      </form>

      <SmsConfirmDialog
        open={smsDialogOpen}
        onOpenChange={(open) => {
          if (smsSending) return;
          setSmsDialogOpen(open);
          if (!open) {
            pendingPayloadRef.current = null;
            setSmsPreview(null);
          }
        }}
        preview={smsPreview}
        loading={smsPreviewLoading}
        confirming={smsSending}
        onConfirm={() => void onConfirmSms()}
        customerLabel={selectedCustomer?.name}
        appointmentLabel={
          scheduledAtValue
            ? formatJalaliDateTime(new Date(scheduledAtValue).toISOString())
            : undefined
        }
      />

      <SaConflictDialog
        open={saConflictOpen}
        onOpenChange={setSaConflictOpen}
        availability={saAvailability}
        loading={saConflictLoading}
        resolveCustomerName={(id) =>
          customers.find((c) => c.id === id)?.name
        }
        resolveConsultantName={(id) =>
          consultants.find((u) => u.id === id)?.name ??
          (currentUser?.id === id ? currentUser.name : undefined)
        }
        onPickSlot={(slot) => {
          setValue("scheduledAt", slot.start, {
            shouldDirty: true,
            shouldValidate: true,
          });
          setSaConflictOpen(false);
          toast.success("زمان جلسه به بازهٔ آزاد تنظیم شد");
        }}
      />
      <ResponsiveDialog open={createCustomerOpen} onOpenChange={setCreateCustomerOpen}>
        <ResponsiveDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>افزودن مشتری جدید</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          <CustomerForm
            consultants={consultants}
            onSuccess={(created) => {
              const next = [
                created,
                ...customers.filter((c) => c.id !== created.id),
              ];
              setCustomers(next);
              onCustomersChange?.(next);
              setValue("customerId", created.id, {
                shouldDirty: true,
                shouldValidate: true,
              });
              setOverrideMobile(created.mobile || created.phone || "");
              setCreateCustomerOpen(false);
              toast.success("مشتری افزوده شد");
            }}
          />
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </>
  );
}
