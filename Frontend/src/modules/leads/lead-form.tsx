"use client";

/**
 * AMLAK CRM — Lead Form
 * Create a demand-side lead linked to an existing customer.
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
  LEAD_INTENT_LABELS,
  LEAD_STAGE_LABELS,
  PROPERTY_TYPE_LABELS,
  SELECTABLE_PROPERTY_TYPES,
  USER_ROLE_LABELS,
  selectablePropertyTypeValue,
} from "@/constants";
import {
  FollowUpStatus,
  LeadIntent,
  PropertyType,
  type Customer,
  type Lead,
  type User,
} from "@/types";
import { useLeadStore } from "@/store/lead-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { PhoneInput } from "@/components/ui/phone-input";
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
import {
  formValuesToCreateLeadInput,
  leadDefaultValues,
  leadSchema,
  parseOptionalAmount,
  type LeadFormValues,
} from "./lead-schema";

export interface LeadFormProps {
  customers: Customer[];
  consultants: User[];
  /** Prefill customer when opened from a customer profile. */
  defaultCustomerId?: string;
  defaultConsultantId?: string;
  /** When false, consultant field is locked to default/self. */
  canReassign?: boolean;
  onSuccess?: (lead: Lead) => void;
  className?: string;
}

function customerOptionLabel(customer: Customer): string {
  if (customer.contactRestricted) return `${customer.name} — شماره محفوظ`;
  return `${customer.name} — ${customer.mobile}`;
}

function mapLeadCreateError(err: unknown): string {
  const message = err instanceof Error ? err.message : "";
  const map: Record<string, string> = {
    "owner mobile does not match":
      "شماره واردشده با شماره ثبت‌شده مشتری هم‌خوان نیست",
    "ownerMobile is required": "شماره موبایل مشتری الزامی است",
    "invalid mobile number": "شماره موبایل معتبر نیست",
  };
  if (message && map[message]) return map[message];
  return message || "ثبت لید ناموفق بود";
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

export function LeadForm({
  customers,
  consultants,
  defaultCustomerId,
  defaultConsultantId,
  canReassign = false,
  onSuccess,
  className,
}: LeadFormProps) {
  const createLead = useLeadStore((s) => s.createLead);
  const [areaDraft, setAreaDraft] = React.useState("");
  const initialCustomer = customers.find((c) => c.id === defaultCustomerId);

  const consultantPool = React.useMemo(() => {
    if (canReassign) return consultants;
    const self = consultants.find((u) => u.id === defaultConsultantId);
    return self ? [self] : consultants.slice(0, 1);
  }, [canReassign, consultants, defaultConsultantId]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema) as Resolver<LeadFormValues>,
    defaultValues: {
      ...leadDefaultValues,
      customerId: defaultCustomerId ?? "",
      assignedConsultantId: defaultConsultantId ?? "",
      stage: FollowUpStatus.NEW,
      contactRestricted: Boolean(initialCustomer?.contactRestricted),
      ownerMobile: "",
    },
  });

  const intent = watch("intent");
  const preferredAreas = watch("preferredAreas") ?? [];
  const propertyTypes = watch("propertyTypes") ?? [];
  const customerId = watch("customerId");
  const contactRestricted = watch("contactRestricted");
  const prevCustomerId = React.useRef(customerId);

  React.useEffect(() => {
    const selected = customers.find((c) => c.id === customerId);
    const nextRestricted = Boolean(selected?.contactRestricted);
    setValue("contactRestricted", nextRestricted);
    if (prevCustomerId.current !== customerId) {
      if (nextRestricted) setValue("ownerMobile", "");
      prevCustomerId.current = customerId;
    }
  }, [customerId, customers, setValue]);

  const onSubmit = async (values: LeadFormValues) => {
    try {
      const payload = formValuesToCreateLeadInput(values);
      if (values.intent === LeadIntent.RENT) {
        payload.budgetMax = undefined;
        payload.budgetMin = undefined;
      } else {
        payload.rentMax = undefined;
        payload.mortgageMax = undefined;
      }
      const created = await createLead(payload);
      toast.success("لید با موفقیت ثبت شد");
      onSuccess?.(created);
    } catch (err) {
      toast.error(mapLeadCreateError(err));
    }
  };

  const addArea = () => {
    const value = areaDraft.trim();
    if (!value || preferredAreas.includes(value)) return;
    setValue("preferredAreas", [...preferredAreas, value], { shouldValidate: true });
    setAreaDraft("");
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn("space-y-4", className)}
      noValidate
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="مشتری" required error={errors.customerId?.message}>
          <Controller
            control={control}
            name="customerId"
            render={({ field }) => (
              <Select
                value={field.value || null}
                onValueChange={(v) => field.onChange(v ?? "")}
                items={customers.map((c) => ({
                  value: c.id,
                  label: customerOptionLabel(c),
                }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="انتخاب مشتری" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {customerOptionLabel(c)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        {contactRestricted ? (
          <div className="space-y-2 sm:col-span-2">
            <Field
              label="شماره موبایل مشتری"
              htmlFor="ownerMobile"
              required
              error={errors.ownerMobile?.message}
            >
              <Controller
                control={control}
                name="ownerMobile"
                render={({ field }) => (
                  <PhoneInput
                    id="ownerMobile"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                )}
              />
            </Field>
            <p className="rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-xs text-amber-950 dark:text-amber-100">
              شماره این مشتری محفوظ است؛ برای ثبت لید باید همان شماره را خودتان وارد کنید. در صورت تطابق، این مشتری به شما منتقل می‌شود.
            </p>
          </div>
        ) : null}

        <Field label="مشاور مسئول" required error={errors.assignedConsultantId?.message}>
          <Controller
            control={control}
            name="assignedConsultantId"
            render={({ field }) => (
              <Select
                value={field.value || null}
                onValueChange={(v) => field.onChange(v ?? "")}
                disabled={!canReassign}
                items={consultantPool.map((u) => ({
                  value: u.id,
                  label: `${u.name} (${USER_ROLE_LABELS[u.role]})`,
                }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="انتخاب مشاور" />
                </SelectTrigger>
                <SelectContent>
                  {consultantPool.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name} ({USER_ROLE_LABELS[u.role]})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field label="نوع قصد" required error={errors.intent?.message}>
          <Controller
            control={control}
            name="intent"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                items={Object.values(LeadIntent).map((v) => ({
                  value: v,
                  label: LEAD_INTENT_LABELS[v],
                }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(LeadIntent).map((v) => (
                    <SelectItem key={v} value={v}>
                      {LEAD_INTENT_LABELS[v]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field label="مرحله قیف" required error={errors.stage?.message}>
          <Controller
            control={control}
            name="stage"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                items={Object.values(FollowUpStatus).map((v) => ({
                  value: v,
                  label: LEAD_STAGE_LABELS[v],
                }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(FollowUpStatus).map((v) => (
                    <SelectItem key={v} value={v}>
                      {LEAD_STAGE_LABELS[v]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field label="نوع ملک">
          <Select
            value={
              selectablePropertyTypeValue(propertyTypes[0]) ||
              PropertyType.APARTMENT
            }
            onValueChange={(v) =>
              setValue("propertyTypes", [v as PropertyType], { shouldValidate: true })
            }
            items={SELECTABLE_PROPERTY_TYPES.map((v) => ({
              value: v,
              label: PROPERTY_TYPE_LABELS[v],
            }))}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SELECTABLE_PROPERTY_TYPES.map((v) => (
                <SelectItem key={v} value={v}>
                  {PROPERTY_TYPE_LABELS[v]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label={intent === LeadIntent.RENT ? "سقف اجاره / رهن" : "سقف بودجه"}
          htmlFor="budget"
          error={
            intent === LeadIntent.RENT
              ? errors.rentMax?.message
              : errors.budgetMax?.message
          }
        >
          <NumberInput
            id="budget"
            placeholder="0"
            groupThousands
            {...register(intent === LeadIntent.RENT ? "rentMax" : "budgetMax", {
              setValueAs: parseOptionalAmount,
            })}
          />
        </Field>
      </div>

      <Field label="محله‌های موردنظر">
        <div className="flex gap-2">
          <Input
            value={areaDraft}
            onChange={(e) => setAreaDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addArea();
              }
            }}
            placeholder="مثلاً سعادت‌آباد + Enter"
          />
          <Button type="button" variant="outline" onClick={addArea}>
            افزودن
          </Button>
        </div>
        {preferredAreas.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {preferredAreas.map((area) => (
              <button
                key={area}
                type="button"
                className="rounded-md border px-2 py-0.5 text-xs hover:bg-muted"
                onClick={() =>
                  setValue(
                    "preferredAreas",
                    preferredAreas.filter((a) => a !== area),
                    { shouldValidate: true },
                  )
                }
              >
                {area} ×
              </button>
            ))}
          </div>
        ) : null}
      </Field>

      <Field label="یادداشت" htmlFor="notes" error={errors.notes?.message}>
        <Textarea id="notes" rows={3} placeholder="جزئیات نیاز مشتری…" {...register("notes")} />
      </Field>

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
          ثبت لید
        </Button>
      </div>
    </form>
  );
}
