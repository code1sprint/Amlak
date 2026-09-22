"use client";

/**
 * AMLAK CRM — Activity Form
 * -------------------------
 * Reusable create/edit form for follow-up activities. Built on React Hook
 * Form with a Zod resolver. For CALL / MEETING / VISIT creates, optionally
 * confirms and sends appointment SMS (confirmation + 1h reminder) to
 * customer and assigned consultant.
 */

import * as React from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BookUserIcon, Loader2Icon, SearchIcon, UserPlusIcon } from "lucide-react";
import { toast } from "sonner";

import { ACTIVITY_STATUS_LABELS, ACTIVITY_TYPE_LABELS, USER_ROLE_LABELS } from "@/constants";
import {
  ActivityStatus,
  ActivityType,
  UserRole,
  type Activity,
  type CreateActivityInput,
  type Customer,
  type User,
} from "@/types";
import { canAssignStaffToOthers } from "@/lib/crm-access";
import { useActivityStore } from "@/store/activity-store";
import { useUserStore } from "@/store/user-store";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchableSelect } from "@/components/ui/searchable-select";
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
import { customerMatchesQuery } from "@/utils/customer-search";
import { PhoneInput } from "@/components/ui/phone-input";

export interface ActivityFormProps {
  activity?: Pick<Activity, "id"> & Partial<CreateActivityInput>;
  customers?: Customer[];
  consultants?: User[];
  defaultCustomerId?: string;
  defaultScheduledAt?: string;
  onSuccess?: (activity: Activity) => void;
  /** Called when a new customer is created inline so the parent can refresh. */
  onCustomersChange?: (customers: Customer[]) => void;
  /**
   * Fired when nested dialogs (SMS confirm / contact / new customer) open or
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
  defaultScheduledAt,
  onSuccess,
  onCustomersChange,
  onNestedUiChange,
  submitLabel,
  className,
}: ActivityFormProps) {
  const isEdit = Boolean(activity?.id);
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
  const [contactPickerOpen, setContactPickerOpen] = React.useState(false);
  const [contactSearch, setContactSearch] = React.useState("");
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
    contactPickerOpen || createCustomerOpen || smsDialogOpen || saConflictOpen;
  React.useEffect(() => {
    onNestedUiChange?.(nestedBusy);
  }, [nestedBusy, onNestedUiChange]);

  const resolver = zodResolver(activitySchema) as unknown as Resolver<ActivityFormValues>;

  const defaults = React.useMemo<ActivityFormValues>(() => {
    if (activity) return activityToFormValues(activity as Activity);
    return {
      ...activityDefaultValues,
      customerId: defaultCustomerId ?? activityDefaultValues.customerId,
      consultantId: currentUser?.id ?? "",
      scheduledAt: defaultScheduledAt ?? defaultLocalDateTime(),
    };
  }, [
    activity,
    defaultCustomerId,
    defaultScheduledAt,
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
  const statusValue = watch("status");
  const customerValue = watch("customerId");
  const consultantValue = watch("consultantId");
  const requireSuperAdminValue = watch("requireSuperAdmin");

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

  const filteredContacts = React.useMemo(() => {
    if (!contactSearch.trim()) return customers;
    return customers.filter((c) => customerMatchesQuery(c, contactSearch));
  }, [customers, contactSearch]);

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
    const payload = formValuesToCreateInput(values);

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
        className={cn("space-y-4", className)}
        noValidate
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            htmlFor="status"
            error={errors.status?.message}
            required
          >
            <Select
              value={statusValue}
              onValueChange={(v) =>
                setValue("status", v as ActivityStatus, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              items={Object.values(ActivityStatus).map((s) => ({
                value: s,
                label: ACTIVITY_STATUS_LABELS[s],
              }))}
            >
              <SelectTrigger id="status" className="w-full" aria-label="وضعیت">
                <SelectValue placeholder="انتخاب وضعیت" />
              </SelectTrigger>
              <SelectContent>
                {Object.values(ActivityStatus).map((s) => (
                  <SelectItem key={s} value={s}>
                    {ACTIVITY_STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <Field label="عنوان" htmlFor="title" error={errors.title?.message} required>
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
            rows={3}
            placeholder="یادداشت‌های اختیاری درباره این فعالیت"
            {...register("description")}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                onClick={() => setContactPickerOpen(true)}
              >
                <BookUserIcon className="size-3.5" />
                دفترچه مخاطب
              </Button>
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
          <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm">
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
          <div className="space-y-3 rounded-lg border p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">ارسال پیامک یادآوری</p>
                <p className="text-xs text-muted-foreground">
                  برای تماس، جلسه و بازدید: تأیید فوری + یادآوری یک ساعت قبل
                  (مشتری و مشاور؛ مدیر ارشد فقط با «حضور حتمی»)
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

        <div className="flex items-center justify-end gap-2 pt-2">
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
      <Dialog
        open={contactPickerOpen}
        onOpenChange={(open) => {
          setContactPickerOpen(open);
          if (!open) setContactSearch("");
        }}
      >
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>انتخاب از دفترچه مخاطب</DialogTitle>
            <DialogDescription>
              جستجو با نام، نام خانوادگی یا شماره تماس.
            </DialogDescription>
          </DialogHeader>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
              placeholder="جستجو با نام یا شماره…"
              className="ps-8"
              autoFocus
            />
          </div>
          <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
            {customers.length === 0 ? (
              <li className="px-1 py-2 text-sm text-muted-foreground">
                مخاطبی یافت نشد.
              </li>
            ) : filteredContacts.length === 0 ? (
              <li className="px-1 py-2 text-sm text-muted-foreground">
                نتیجه‌ای برای این جستجو نیست.
              </li>
            ) : (
              filteredContacts.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-right text-sm hover:bg-muted/50"
                    onClick={() => {
                      setValue("customerId", c.id, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                      setOverrideMobile(c.mobile || c.phone || "");
                      setContactPickerOpen(false);
                      setContactSearch("");
                    }}
                  >
                    <span>{c.name}</span>
                    <span className="text-xs text-muted-foreground" dir="ltr">
                      {c.mobile || c.phone}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </DialogContent>
      </Dialog>

      <Dialog open={createCustomerOpen} onOpenChange={setCreateCustomerOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>افزودن مشتری جدید</DialogTitle>
          </DialogHeader>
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
        </DialogContent>
      </Dialog>
    </>
  );
}
