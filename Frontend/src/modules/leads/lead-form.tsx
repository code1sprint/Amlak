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
  USER_ROLE_LABELS,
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
    },
  });

  const intent = watch("intent");
  const preferredAreas = watch("preferredAreas") ?? [];
  const propertyTypes = watch("propertyTypes") ?? [];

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
      toast.error(err instanceof Error ? err.message : "ثبت لید ناموفق بود");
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
                  label: `${c.name} — ${c.mobile}`,
                }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="انتخاب مشتری" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} — {c.mobile}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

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
            value={propertyTypes[0] ?? PropertyType.APARTMENT}
            onValueChange={(v) =>
              setValue("propertyTypes", [v as PropertyType], { shouldValidate: true })
            }
            items={Object.values(PropertyType).map((v) => ({
              value: v,
              label: PROPERTY_TYPE_LABELS[v],
            }))}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(PropertyType).map((v) => (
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
        >
          <NumberInput
            id="budget"
            placeholder="0"
            {...register(
              intent === LeadIntent.RENT ? "rentMax" : "budgetMax",
              { setValueAs: (v) => (v === "" || v == null ? undefined : Number(v)) },
            )}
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
