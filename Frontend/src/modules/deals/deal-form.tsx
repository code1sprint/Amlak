"use client";

/**
 * AMLAK CRM — Deal create form
 * Step 2: stable validation, filtered selects, clearer API errors.
 */

import * as React from "react";
import {
  Controller,
  type Resolver,
  useForm,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";

import {
  DEAL_STATUS_LABELS,
  DEAL_TYPE_LABELS,
  LEAD_INTENT_LABELS,
  USER_ROLE_LABELS,
} from "@/constants";
import {
  DealStatus,
  DealType,
  type Customer,
  type Deal,
  type Lead,
  type Property,
  type User,
} from "@/types";
import { useDealStore } from "@/store/deal-store";
import { ApiError } from "@/services/http-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { parseOptionalAmount } from "@/modules/leads/lead-schema";
import {
  dealDefaultValues,
  dealSchema,
  demandPartyLabel,
  filterLeadsForType,
  filterPropertiesForType,
  formValuesToCreateDealInput,
  localizeDealApiError,
  type DealFormValues,
} from "./deal-schema";

const NONE = "__none__";

export interface DealFormProps {
  customers: Customer[];
  properties: Property[];
  leads: Lead[];
  consultants: User[];
  defaultConsultantId?: string;
  defaultPropertyId?: string;
  defaultLeadId?: string;
  defaultCustomerId?: string;
  defaultType?: DealType;
  /** When false, primary consultant field is locked to default/self. */
  canReassign?: boolean;
  currentUserId?: string;
  /** Managers may pick any listing; consultants only their own files. */
  canPickAnyProperty?: boolean;
  onSuccess?: (deal: Deal) => void;
  className?: string;
}

function Field({
  label,
  htmlFor,
  error,
  required,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  required?: boolean;
  hint?: string;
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
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function safeSelectValue(
  raw: string | null | undefined,
  fallback = "",
): string {
  if (raw == null || raw === "") return fallback;
  return raw;
}

export function DealForm({
  customers,
  properties,
  leads,
  consultants,
  defaultConsultantId,
  defaultPropertyId,
  defaultLeadId,
  defaultCustomerId,
  defaultType,
  canReassign = false,
  currentUserId,
  canPickAnyProperty = false,
  onSuccess,
  className,
}: DealFormProps) {
  const createDeal = useDealStore((s) => s.createDeal);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<DealFormValues>({
    resolver: zodResolver(dealSchema) as Resolver<DealFormValues>,
    defaultValues: {
      ...dealDefaultValues,
      type: defaultType ?? dealDefaultValues.type,
      primaryConsultantId: defaultConsultantId ?? "",
      propertyId: defaultPropertyId ?? "",
      leadId: defaultLeadId ?? "",
      demandCustomerId: defaultCustomerId ?? "",
    },
  });

  const type = watch("type");
  const status = watch("status");
  const leadId = watch("leadId");
  const propertyId = watch("propertyId");
  const isDraft = status === DealStatus.DRAFT;
  const isRent = type === DealType.RENT;

  const scopedProperties = React.useMemo(() => {
    if (canPickAnyProperty) return properties;
    const me = currentUserId?.trim();
    if (!me) return [];
    return properties.filter((p) => p.consultantId === me);
  }, [canPickAnyProperty, currentUserId, properties]);

  const availableProperties = React.useMemo(
    () => filterPropertiesForType(scopedProperties, type),
    [scopedProperties, type],
  );
  const availableLeads = React.useMemo(
    () => filterLeadsForType(leads, type),
    [leads, type],
  );

  const customerNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const c of customers) map.set(c.id, c.name);
    return map;
  }, [customers]);

  const selectedProperty = React.useMemo(
    () => availableProperties.find((p) => p.id === propertyId),
    [availableProperties, propertyId],
  );

  // When deal type changes, drop incompatible property / lead selections.
  React.useEffect(() => {
    if (
      propertyId &&
      !availableProperties.some((p) => p.id === propertyId)
    ) {
      setValue("propertyId", "");
      clearErrors("propertyId");
    }
    if (leadId && !availableLeads.some((l) => l.id === leadId)) {
      setValue("leadId", "");
    }
  }, [
    availableLeads,
    availableProperties,
    clearErrors,
    leadId,
    propertyId,
    setValue,
  ]);

  // Selecting a lead fills demand customer (once per lead change).
  React.useEffect(() => {
    if (!leadId) return;
    const lead = availableLeads.find((l) => l.id === leadId);
    if (!lead) return;
    setValue("demandCustomerId", lead.customerId, { shouldValidate: true });
  }, [availableLeads, leadId, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const payload = formValuesToCreateDealInput(values);
      const deal = await createDeal(payload);
      toast.success(`معامله ${deal.code} ایجاد شد`);
      onSuccess?.(deal);
    } catch (err) {
      const raw =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "خطا در ایجاد معامله";
      toast.error(localizeDealApiError(raw));
    }
  });

  const propertyItems = [
    ...(isDraft
      ? [{ value: NONE, label: "بدون ملک (فقط پیش‌نویس)" }]
      : []),
    ...availableProperties.map((p) => ({
      value: p.id,
      label: `${p.code ? `${p.code} — ` : ""}${p.title}`,
    })),
  ];

  const leadItems = [
    { value: NONE, label: "بدون لید" },
    ...availableLeads.map((l) => ({
      value: l.id,
      label: `${customerNameById.get(l.customerId) ?? l.customerId} — ${LEAD_INTENT_LABELS[l.intent]}`,
    })),
  ];

  const customerItems = customers.map((c) => ({
    value: c.id,
    label: `${c.name} — ${c.mobile}`,
  }));

  const consultantItems = consultants.map((u) => ({
    value: u.id,
    label: `${u.name} (${USER_ROLE_LABELS[u.role]})`,
  }));

  const canSubmit =
    consultants.length > 0 &&
    (isDraft || (availableProperties.length > 0 && customers.length > 0));

  return (
    <form onSubmit={onSubmit} className={cn("space-y-4", className)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <Field label="نوع معامله" required error={errors.type?.message}>
              <Select
                value={field.value}
                onValueChange={(v) => {
                  const next = safeSelectValue(v, field.value);
                  if (next) field.onChange(next);
                }}
                items={Object.values(DealType).map((t) => ({
                  value: t,
                  label: DEAL_TYPE_LABELS[t],
                }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="نوع" />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(DealType).map((t) => (
                    <SelectItem key={t} value={t}>
                      {DEAL_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />

        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <Field
              label="وضعیت اولیه"
              error={errors.status?.message}
              hint={
                isDraft
                  ? "پیش‌نویس می‌تواند بدون ملک/طرف کامل ذخیره شود"
                  : "برای مذاکره فعال، ملک و طرف تقاضا لازم است"
              }
            >
              <Select
                value={field.value ?? DealStatus.ACTIVE_NEGOTIATION}
                onValueChange={(v) => {
                  const next = safeSelectValue(
                    v,
                    DealStatus.ACTIVE_NEGOTIATION,
                  );
                  field.onChange(next);
                }}
                items={[
                  {
                    value: DealStatus.DRAFT,
                    label: DEAL_STATUS_LABELS[DealStatus.DRAFT],
                  },
                  {
                    value: DealStatus.ACTIVE_NEGOTIATION,
                    label: DEAL_STATUS_LABELS[DealStatus.ACTIVE_NEGOTIATION],
                  },
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={DealStatus.DRAFT}>
                    {DEAL_STATUS_LABELS[DealStatus.DRAFT]}
                  </SelectItem>
                  <SelectItem value={DealStatus.ACTIVE_NEGOTIATION}>
                    {DEAL_STATUS_LABELS[DealStatus.ACTIVE_NEGOTIATION]}
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
          )}
        />
      </div>

      <Controller
        control={control}
        name="propertyId"
        render={({ field }) => (
          <Field
            label="ملک"
            required={!isDraft}
            error={errors.propertyId?.message}
            hint={
              availableProperties.length === 0
                ? canPickAnyProperty
                  ? "ملکی با این نوع معامله موجود نیست"
                  : "فقط فایل‌هایی که مشاور آن هستید قابل انتخاب است"
                : selectedProperty?.ownerId
                  ? "مالک فایل در صورت امکان به‌صورت خودکار به طرفین اضافه می‌شود"
                  : undefined
            }
          >
            <Select
              value={field.value || (isDraft ? NONE : "")}
              onValueChange={(v) => {
                const next = safeSelectValue(v, NONE);
                field.onChange(next === NONE ? "" : next);
              }}
              items={propertyItems}
              disabled={availableProperties.length === 0 && !isDraft}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="انتخاب ملک" />
              </SelectTrigger>
              <SelectContent>
                {isDraft ? (
                  <SelectItem value={NONE}>بدون ملک (فقط پیش‌نویس)</SelectItem>
                ) : null}
                {availableProperties.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.code ? `${p.code} — ` : ""}
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={control}
          name="leadId"
          render={({ field }) => (
            <Field
              label="لید مرتبط"
              error={errors.leadId?.message}
              hint={
                type === DealType.PARTICIPATION
                  ? "برای مشارکت معمولاً لید تقاضا ندارید"
                  : availableLeads.length === 0
                    ? "لید سازگار با این نوع معامله یافت نشد"
                    : "با انتخاب لید، طرف تقاضا پر می‌شود"
              }
            >
              <Select
                value={field.value || NONE}
                onValueChange={(v) => {
                  const next = safeSelectValue(v, NONE);
                  field.onChange(next === NONE ? "" : next);
                }}
                items={leadItems}
                disabled={type === DealType.PARTICIPATION}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="بدون لید" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>بدون لید</SelectItem>
                  {availableLeads.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {customerNameById.get(l.customerId) ?? l.customerId}
                      {" — "}
                      {LEAD_INTENT_LABELS[l.intent]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />

        <Controller
          control={control}
          name="demandCustomerId"
          render={({ field }) => (
            <Field
              label={demandPartyLabel(type)}
              required={!isDraft}
              error={errors.demandCustomerId?.message}
              hint={
                customers.length === 0
                  ? "ابتدا مشتری را در بخش مشتریان ثبت کنید"
                  : undefined
              }
            >
              <Select
                value={field.value || ""}
                onValueChange={(v) => {
                  const next = safeSelectValue(v);
                  if (next) field.onChange(next);
                }}
                items={customerItems}
                disabled={customers.length === 0}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={`انتخاب ${demandPartyLabel(type)}`} />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} — {c.mobile}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />
      </div>

      <Controller
        control={control}
        name="primaryConsultantId"
        render={({ field }) => (
          <Field
            label="مشاور مسئول"
            required
            error={errors.primaryConsultantId?.message}
          >
            <Select
              value={field.value}
              onValueChange={(v) => {
                const next = safeSelectValue(v, field.value);
                if (next) field.onChange(next);
              }}
              items={consultantItems}
              disabled={!canReassign}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="مشاور" />
              </SelectTrigger>
              <SelectContent>
                {consultants.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name} ({USER_ROLE_LABELS[u.role]})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {isRent ? (
          <>
            <Field label="رهن (ریال)" error={errors.mortgageAmount?.message}>
              <NumberInput
                placeholder="اختیاری"
                groupThousands
                {...register("mortgageAmount", { setValueAs: parseOptionalAmount })}
              />
            </Field>
            <Field label="اجاره ماهانه (ریال)" error={errors.rentAmount?.message}>
              <NumberInput
                placeholder="اختیاری"
                groupThousands
                {...register("rentAmount", { setValueAs: parseOptionalAmount })}
              />
            </Field>
          </>
        ) : type === DealType.PARTICIPATION ? (
          <Field
            label="مبلغ توافقی"
            hint="برای مشارکت در MVP مبلغ اجباری نیست"
            error={errors.agreedPrice?.message}
          >
            <NumberInput
              placeholder="اختیاری"
              groupThousands
              {...register("agreedPrice", { setValueAs: parseOptionalAmount })}
            />
          </Field>
        ) : (
          <Field
            label="مبلغ توافقی (ریال)"
            hint="می‌توانید بعداً در جزئیات تکمیل کنید"
            error={errors.agreedPrice?.message}
          >
            <NumberInput
              placeholder="اختیاری"
              groupThousands
              {...register("agreedPrice", { setValueAs: parseOptionalAmount })}
            />
          </Field>
        )}
        <Field label="کمیسیون کل (ریال)" error={errors.commissionTotal?.message}>
          <NumberInput
            placeholder="اختیاری"
            groupThousands
            {...register("commissionTotal", { setValueAs: parseOptionalAmount })}
          />
        </Field>
      </div>

      <Field label="شرایط پرداخت" error={errors.paymentTerms?.message}>
        <Input {...register("paymentTerms")} placeholder="مثلاً نقد / اقساط" />
      </Field>

      <Field label="یادداشت" error={errors.notes?.message}>
        <Textarea rows={3} {...register("notes")} />
      </Field>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="submit" disabled={isSubmitting || !canSubmit}>
          {isSubmitting ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              در حال ذخیره…
            </>
          ) : (
            "ایجاد معامله"
          )}
        </Button>
      </div>
    </form>
  );
}
