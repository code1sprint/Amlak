"use client";

/**
 * AMLAK CRM — Customer Form
 * -------------------------
 * Create/edit customer identity + multi-role. Optional initial Lead when
 * BUYER/TENANT is selected (create mode only).
 */

import * as React from "react";
import {
  Controller,
  type Control,
  type Resolver,
  useForm,
  useWatch,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, PlusIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import {
  CUSTOMER_ROLE_LABELS,
  LEAD_INTENT_LABELS,
  PROPERTY_TYPE_LABELS,
  SELECTABLE_PROPERTY_TYPES,
  USER_ROLE_LABELS,
  selectablePropertyTypeValue,
} from "@/constants";
import {
  CustomerRole,
  FollowUpStatus,
  LeadIntent,
  PropertyType,
  type CreateCustomerInput,
  type Customer,
  type User,
} from "@/types";
import { useCustomerStore } from "@/store/customer-store";
import * as leadService from "@/services/lead-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  CUSTOMER_ROLE_VALUES,
  customerDefaultValues,
  customerSchema,
  customerToFormValues,
  formValuesToCreateInput,
  type CustomerFormValues,
} from "./customer-schema";

export interface CustomerFormProps {
  customer?: Pick<Customer, "id"> & Partial<CreateCustomerInput>;
  consultants?: User[];
  onSuccess?: (customer: Customer) => void;
  submitLabel?: string;
  loading?: boolean;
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

function RHFSelect<T extends string>({
  value,
  onChange,
  placeholder,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  options: { value: T; label: string }[];
}) {
  return (
    <Select
      value={value}
      onValueChange={(v) => {
        if (v != null) onChange(v as T);
      }}
      items={options}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const DEMAND_ROLES: CustomerRole[] = [
  CustomerRole.BUYER,
  CustomerRole.TENANT,
];

export function CustomerForm({
  customer,
  consultants = [],
  onSuccess,
  submitLabel,
  loading,
  className,
}: CustomerFormProps) {
  const isEdit = Boolean(customer?.id);
  const createCustomer = useCustomerStore((s) => s.createCustomer);
  const updateCustomer = useCustomerStore((s) => s.updateCustomer);

  const [tagDraft, setTagDraft] = React.useState("");
  const [areaDraft, setAreaDraft] = React.useState("");
  const [createInitialLead, setCreateInitialLead] = React.useState(!isEdit);
  const [leadIntent, setLeadIntent] = React.useState<LeadIntent>(LeadIntent.BUY);
  const [leadBudgetMax, setLeadBudgetMax] = React.useState<string>("");
  const [leadAreas, setLeadAreas] = React.useState<string[]>([]);
  const [leadPropertyType, setLeadPropertyType] = React.useState<PropertyType>(
    PropertyType.APARTMENT,
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema) as Resolver<CustomerFormValues>,
    defaultValues: customer
      ? customerToFormValues(customer)
      : customerDefaultValues,
  });

  const tags = useWatch({ control, name: "tags" }) ?? [];
  const roles = useWatch({ control, name: "roles" }) ?? [];

  const showLeadSection =
    !isEdit &&
    createInitialLead &&
    roles.some((r) => DEMAND_ROLES.includes(r));

  React.useEffect(() => {
    if (roles.includes(CustomerRole.TENANT) && !roles.includes(CustomerRole.BUYER)) {
      setLeadIntent(LeadIntent.RENT);
    } else if (roles.includes(CustomerRole.BUYER)) {
      setLeadIntent(LeadIntent.BUY);
    }
  }, [roles]);

  const toggleRole = (role: CustomerRole) => {
    const next = roles.includes(role)
      ? roles.filter((r) => r !== role)
      : [...roles, role];
    setValue("roles", next, { shouldValidate: true });
  };

  const addTag = () => {
    const value = tagDraft.trim();
    if (!value || tags.includes(value)) return;
    setValue("tags", [...tags, value], { shouldValidate: true });
    setTagDraft("");
  };

  const removeTag = (tag: string) => {
    setValue(
      "tags",
      tags.filter((t) => t !== tag),
      { shouldValidate: true },
    );
  };

  const addArea = () => {
    const value = areaDraft.trim();
    if (!value || leadAreas.includes(value)) return;
    setLeadAreas([...leadAreas, value]);
    setAreaDraft("");
  };

  const removeArea = (area: string) => {
    setLeadAreas(leadAreas.filter((a) => a !== area));
  };

  const onSubmit = async (values: CustomerFormValues) => {
    try {
      const payload = formValuesToCreateInput(values);
      if (isEdit && customer?.id) {
        const updated = await updateCustomer(customer.id, payload);
        toast.success("مشتری با موفقیت به‌روز شد");
        onSuccess?.(updated);
        return;
      }

      const created = await createCustomer(payload);

      if (showLeadSection) {
        const pendingArea = areaDraft.trim();
        const areas = pendingArea && !leadAreas.includes(pendingArea)
          ? [...leadAreas, pendingArea]
          : leadAreas;
        const budget = Number(leadBudgetMax) || undefined;
        await leadService.createLead({
          customerId: created.id,
          intent: leadIntent,
          stage: FollowUpStatus.NEW,
          source: "WALK_IN",
          budgetMax: leadIntent === LeadIntent.BUY ? budget : undefined,
          rentMax: leadIntent === LeadIntent.RENT ? budget : undefined,
          propertyTypes: [leadPropertyType],
          preferredAreas: areas,
          notes: values.notes,
          assignedConsultantId: values.assignedConsultantId,
          matchedPropertyIds: [],
          closedAt: null,
        });
      }

      toast.success(
        showLeadSection
          ? "مشتری و لید اولیه ثبت شد"
          : "مشتری با موفقیت ایجاد شد",
      );
      onSuccess?.(created);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "ذخیره مشتری ناموفق بود",
      );
    }
  };

  const busy = loading || isSubmitting;

  const consultantOptions = consultants.map((u) => ({
    value: u.id,
    label: `${u.name} (${USER_ROLE_LABELS[u.role]})`,
  }));

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn("space-y-4", className)}
      noValidate
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="نام و نام خانوادگی" htmlFor="name" required error={errors.name?.message}>
          <Input id="name" placeholder="نام و نام خانوادگی" {...register("name")} />
        </Field>
        <Field label="ایمیل" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" placeholder="name@example.com" {...register("email")} />
        </Field>
        <Field label="تلفن ثابت" htmlFor="phone" error={errors.phone?.message}>
          <Input id="phone" inputMode="numeric" placeholder="02122001001" {...register("phone")} />
        </Field>
        <Field label="موبایل" htmlFor="mobile" required error={errors.mobile?.message}>
          <Input id="mobile" inputMode="numeric" placeholder="09121001001" {...register("mobile")} />
        </Field>
        <Field label="کد ملی" htmlFor="nationalCode" error={errors.nationalCode?.message}>
          <Input id="nationalCode" inputMode="numeric" placeholder="0012345001" {...register("nationalCode")} />
        </Field>
        <Field label="مشاور مسئول" required error={errors.assignedConsultantId?.message}>
          <Controller
            control={control}
            name="assignedConsultantId"
            render={({ field }) => (
              <RHFSelect
                value={field.value}
                onChange={field.onChange}
                placeholder="انتخاب مشاور"
                options={consultantOptions}
              />
            )}
          />
        </Field>
      </div>

      <Field label="نقش‌های مشتری" required error={errors.roles?.message}>
        <div className="flex flex-wrap gap-2">
          {CUSTOMER_ROLE_VALUES.map((role) => {
            const active = roles.includes(role);
            return (
              <button
                key={role}
                type="button"
                onClick={() => toggleRole(role)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background hover:bg-muted",
                )}
              >
                {CUSTOMER_ROLE_LABELS[role]}
              </button>
            );
          })}
        </div>
      </Field>

      {!isEdit && roles.some((r) => DEMAND_ROLES.includes(r)) ? (
        <div className="space-y-3 rounded-lg border border-dashed p-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={createInitialLead}
              onChange={(e) => setCreateInitialLead(e.target.checked)}
              className="size-4"
            />
            ثبت لید اولیه در قیف (خرید / اجاره)
          </label>

          {showLeadSection ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="نوع قصد">
                  <RHFSelect
                    value={leadIntent}
                    onChange={setLeadIntent}
                    options={Object.values(LeadIntent).map((v) => ({
                      value: v,
                      label: LEAD_INTENT_LABELS[v],
                    }))}
                  />
                </Field>
                <Field label="نوع ملک">
                  <RHFSelect
                    value={
                      selectablePropertyTypeValue(leadPropertyType) ||
                      PropertyType.APARTMENT
                    }
                    onChange={(v) => {
                      if (v) setLeadPropertyType(v);
                    }}
                    options={SELECTABLE_PROPERTY_TYPES.map((v) => ({
                      value: v,
                      label: PROPERTY_TYPE_LABELS[v],
                    }))}
                  />
                </Field>
              </div>
              <Field label={leadIntent === LeadIntent.RENT ? "سقف اجاره / رهن" : "سقف بودجه"}>
                <NumberInput
                  value={leadBudgetMax}
                  groupThousands
                  onChange={(e) => setLeadBudgetMax(e.target.value)}
                  placeholder="0"
                />
              </Field>
              <Field label="محله موردنظر">
                <div className="space-y-2">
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
                      placeholder="محله + Enter"
                    />
                    <Button type="button" variant="outline" size="icon" onClick={addArea} aria-label="افزودن محله">
                      <PlusIcon />
                    </Button>
                  </div>
                  {leadAreas.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {leadAreas.map((area) => (
                        <Badge key={area} variant="secondary" className="gap-1">
                          {area}
                          <button
                            type="button"
                            onClick={() => removeArea(area)}
                            className="inline-flex size-3.5 items-center justify-center rounded-full hover:bg-muted"
                            aria-label={`Remove ${area}`}
                          >
                            <XIcon className="size-2.5" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              </Field>
            </div>
          ) : null}
        </div>
      ) : null}

      {!showLeadSection ? (
        <Field label="برچسب‌ها" error={errors.tags?.message}>
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="برچسب + Enter"
              />
              <Button type="button" variant="outline" size="icon" onClick={addTag} aria-label="افزودن برچسب">
                <PlusIcon />
              </Button>
            </div>
            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1">
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="inline-flex size-3.5 items-center justify-center rounded-full hover:bg-muted"
                      aria-label={`Remove ${tag}`}
                    >
                      <XIcon className="size-2.5" />
                    </button>
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>
        </Field>
      ) : null}

      <Field label="یادداشت‌ها" htmlFor="notes" error={errors.notes?.message}>
        <Textarea id="notes" rows={3} placeholder="توضیحات تکمیلی…" {...register("notes")} />
      </Field>

      <div className="rounded-lg border p-3">
        <label className="flex items-center gap-2 cursor-pointer text-sm">
          <input
            type="checkbox"
            {...register("marketingOptOut")}
            className="size-4 rounded border-border"
          />
          <span>عدم تمایل به دریافت پیامک‌های تبلیغاتی و مارکتینگ</span>
        </label>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="submit" disabled={busy}>
          {busy ? <Loader2Icon className="animate-spin" /> : null}
          {submitLabel ?? (isEdit ? "ذخیره تغییرات" : "ایجاد مشتری")}
        </Button>
      </div>
    </form>
  );
}

export type { Control, CustomerFormValues };
