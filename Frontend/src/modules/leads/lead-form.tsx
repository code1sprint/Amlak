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
import { Loader2Icon, XIcon } from "lucide-react";
import { toast } from "sonner";

import {
  LEAD_INTENT_LABELS,
  LEAD_SOURCE_OPTIONS,
  LEAD_STAGE_LABELS,
  PROPERTY_TYPE_LABELS,
  SELECTABLE_PROPERTY_TYPES,
  USER_ROLE_LABELS,
  formatLeadSource,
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
import * as neighborhoodService from "@/services/neighborhood-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SearchableSelect,
  type SearchableSelectOption,
} from "@/components/ui/searchable-select";
import { cn } from "@/lib/utils";
import {
  PROPERTY_TYPE_GROUPS,
  PROPERTY_TYPE_SELECT_ITEMS,
  formValuesToCreateLeadInput,
  formValuesToUpdateLeadInput,
  isPropertyTypeLand,
  isPropertyTypeOffice,
  isPropertyTypeShop,
  isPropertyTypeWithoutRooms,
  leadDefaultValues,
  leadSchema,
  parseOptionalAmount,
  type LeadFormValues,
} from "./lead-schema";

export interface LeadFormProps {
  customers: Customer[];
  consultants: User[];
  /** When provided, the form operates in edit mode for this lead. */
  lead?: Lead | null;
  /** Prefill customer when opened from a customer profile. */
  defaultCustomerId?: string;
  defaultConsultantId?: string;
  /** When false, consultant field is locked to default/self. */
  canReassign?: boolean;
  onSuccess?: (lead: Lead) => void;
  onCancel?: () => void;
  className?: string;
  bodyClassName?: string;
  footerClassName?: string;
  isDialogLayout?: boolean;
}

export { LEAD_SOURCE_OPTIONS };

/** لیست محله‌های معروف و پرتقاضای شهر اردبیل */
export const ARDEBIL_NEIGHBORHOODS: readonly string[] = [
  "کارشناسان",
  "حافظ",
  "شریعتی",
  "شهرک آزادی",
  "دانشگاه",
  "والی",
  "میدان یحیوی",
  "شورابیل",
  "کوثر",
  "نیایش",
  "شهرک سبلان",
  "شهرک رضوان",
  "شهرک مخابرات",
  "بعثت",
  "بسیج",
  "شهید رجایی",
  "معلم",
  "قدس",
  "میدان سرچشمه",
  "میدان ارتش",
  "میدان قیام",
  "پیرعبدالملک",
  "عالی‌قاپو",
  "تازه شهر",
  "طوی",
  "دانش",
  "گلستان",
  "فدک",
  "باغمیشه",
  "دروازه مشگین",
  "ایستگاه سرعین",
  "ژاندارمری",
  "پشت مصلای اردبیل",
  "سعدی",
  "ملامومن",
  "منصوریه",
  "یعقوبیه",
  "ابراهیم‌آباد",
  "سینا",
  "جامی",
] as const;

export const RESIDENTIAL_ROOMS_OPTIONS = [
  { value: "0", label: "بدون خواب (سوئیت)" },
  { value: "1", label: "حداقل ۱ خواب" },
  { value: "2", label: "حداقل ۲ خواب" },
  { value: "3", label: "حداقل ۳ خواب" },
  { value: "4", label: "حداقل ۴ خواب" },
  { value: "5", label: "حداقل ۵ خواب به بالا" },
] as const;

export const OFFICE_ROOMS_OPTIONS = [
  { value: "0", label: "بدون اتاق (فلت / یکپارچه)" },
  { value: "1", label: "حداقل ۱ اتاق" },
  { value: "2", label: "حداقل ۲ اتاق" },
  { value: "3", label: "حداقل ۳ اتاق" },
  { value: "4", label: "حداقل ۴ اتاق به بالا" },
] as const;

export const ROOMS_OPTIONS = RESIDENTIAL_ROOMS_OPTIONS;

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

function mapLeadUpdateError(err: unknown): string {
  const message = err instanceof Error ? err.message : "";
  const map: Record<string, string> = {
    "انتقال مالکیت لید فعلاً غیرفعال است":
      "شما مجوز انتقال مالکیت این لید به مشاور دیگر را ندارید",
    "lead access denied": "شما به این لید دسترسی ندارید",
    "budgetMin نمی‌تواند از budgetMax بیشتر باشد":
      "کف بودجه نمی‌تواند از سقف بودجه بیشتر باشد",
    "areaMin نمی‌تواند از areaMax بیشتر باشد":
      "حداقل متراژ نمی‌تواند از حداکثر متراژ بیشتر باشد",
    "owner contact is restricted":
      "اطلاعات تماس مشتری محفوظ است و امکان ویرایش لید وجود ندارد",
  };
  if (message && map[message]) return map[message];
  return message || "ویرایش لید ناموفق بود";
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

function splitPreferredAreas(areas: string[] | undefined | null): string[] {
  if (!areas || !areas.length) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const a of areas) {
    const parts = a
      .split(/[/\\,،;\-–—|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const p of parts) {
      const lower = p.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        out.push(p);
      }
    }
  }
  return out;
}

export function LeadForm({
  customers,
  consultants,
  lead,
  defaultCustomerId,
  defaultConsultantId,
  canReassign = false,
  onSuccess,
  onCancel,
  className,
  bodyClassName,
  footerClassName,
  isDialogLayout = false,
}: LeadFormProps) {
  const isEdit = Boolean(lead);
  const createLead = useLeadStore((s) => s.createLead);
  const updateLead = useLeadStore((s) => s.updateLead);

  const consultantPool = React.useMemo(() => {
    if (canReassign) return consultants;
    const targetId = lead?.assignedConsultantId ?? defaultConsultantId;
    const self = consultants.find((u) => u.id === targetId);
    return self ? [self] : consultants.slice(0, 1);
  }, [canReassign, consultants, defaultConsultantId, lead?.assignedConsultantId]);

  const customerSelectOptions = React.useMemo<SearchableSelectOption[]>(() => {
    return customers.map((c) => ({
      value: c.id,
      label: customerOptionLabel(c),
      keywords: `${c.name} ${c.mobile}`,
    }));
  }, [customers]);

  const [customNeighborhoods, setCustomNeighborhoods] = React.useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("amlak_custom_neighborhoods");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  React.useEffect(() => {
    void neighborhoodService.getNeighborhoods("اردبیل").then((items) => {
      if (items?.length) {
        setCustomNeighborhoods((prev) => {
          const merged = new Set([...prev, ...items]);
          return Array.from(merged);
        });
      }
    });
  }, []);

  const saveCustomNeighborhood = React.useCallback((name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setCustomNeighborhoods((prev) => {
      const exists =
        prev.some((x) => x.toLowerCase() === clean.toLowerCase()) ||
        ARDEBIL_NEIGHBORHOODS.some((x) => x.toLowerCase() === clean.toLowerCase());
      if (exists) return prev;
      const updated = [...prev, clean];
      try {
        localStorage.setItem("amlak_custom_neighborhoods", JSON.stringify(updated));
      } catch {
        // ignore storage write errors
      }
      return updated;
    });
    // Persist globally in server MongoDB for all users and devices
    void neighborhoodService.addNeighborhood(clean, "اردبیل").catch(() => {});
  }, []);

  const neighborhoodOptions = React.useMemo<SearchableSelectOption[]>(() => {
    const all = new Set<string>();
    ARDEBIL_NEIGHBORHOODS.forEach((n) => all.add(n));
    customNeighborhoods.forEach((n) => all.add(n));
    (lead?.preferredAreas ?? []).forEach((n) => {
      splitPreferredAreas([n]).forEach((clean) => all.add(clean));
    });

    return Array.from(all).map((name) => ({
      value: name,
      label: name,
      keywords: `اردبیل محله ${name}`,
    }));
  }, [customNeighborhoods, lead?.preferredAreas]);

  const buildInitialValues = React.useCallback((): LeadFormValues => {
    const rawType = lead?.propertyTypes?.[0];
    const resolvedType =
      (rawType === PropertyType.HOUSE ? PropertyType.VILLA : rawType) ??
      PropertyType.APARTMENT;

    if (lead) {
      return {
        customerId: lead.customerId,
        intent: lead.intent,
        stage: lead.stage,
        source: lead.source ? formatLeadSource(lead.source) : "",
        budgetMin: lead.budgetMin ?? undefined,
        budgetMax: lead.budgetMax ?? undefined,
        mortgageMax: lead.mortgageMax ?? undefined,
        rentMax: lead.rentMax ?? undefined,
        propertyType: resolvedType as PropertyType,
        propertyTypes: [resolvedType as PropertyType],
        preferredAreas: splitPreferredAreas(lead.preferredAreas),
        areaMin: lead.areaMin ?? undefined,
        areaMax: lead.areaMax ?? undefined,
        roomsMin: lead.roomsMin ?? undefined,
        notes: lead.notes || "",
        assignedConsultantId: lead.assignedConsultantId,
        ownerMobile: "",
        contactRestricted: false,
      };
    }
    const initialCustomer = customers.find((c) => c.id === defaultCustomerId);
    return {
      ...leadDefaultValues,
      customerId: defaultCustomerId ?? "",
      assignedConsultantId: defaultConsultantId ?? "",
      stage: FollowUpStatus.NEW,
      contactRestricted: Boolean(initialCustomer?.contactRestricted),
      ownerMobile: "",
      propertyType: PropertyType.APARTMENT,
      propertyTypes: [PropertyType.APARTMENT],
    };
  }, [lead, customers, defaultCustomerId, defaultConsultantId]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema) as Resolver<LeadFormValues>,
    defaultValues: buildInitialValues(),
  });

  React.useEffect(() => {
    reset(buildInitialValues());
  }, [lead, reset, buildInitialValues]);

  const intent = watch("intent");
  const propertyType = watch("propertyType") ?? PropertyType.APARTMENT;
  const preferredAreas = watch("preferredAreas") ?? [];
  const customerId = watch("customerId");
  const contactRestricted = watch("contactRestricted");
  const prevCustomerId = React.useRef(customerId);

  const hasNoRooms = isPropertyTypeWithoutRooms(propertyType);
  const isOffice = isPropertyTypeOffice(propertyType);
  const isLand = isPropertyTypeLand(propertyType);
  const isShop = isPropertyTypeShop(propertyType);

  const roomsOptions = isOffice ? OFFICE_ROOMS_OPTIONS : RESIDENTIAL_ROOMS_OPTIONS;
  const roomsLabel = isOffice ? "حداقل تعداد اتاق / فضا" : "حداقل تعداد خواب";

  const areaMinLabel = isLand
    ? "حداقل متراژ زمین / عرصه (مترمربع)"
    : isShop
      ? "حداقل متراژ کف مغازه (مترمربع)"
      : isOffice
        ? "حداقل متراژ اداری (مترمربع)"
        : "حداقل متراژ (مترمربع)";

  const areaMaxLabel = isLand
    ? "حداکثر متراژ زمین / عرصه (مترمربع)"
    : isShop
      ? "حداکثر متراژ کف مغازه (مترمربع)"
      : isOffice
        ? "حداکثر متراژ اداری (مترمربع)"
        : "حداکثر متراژ (مترمربع)";

  const areaMinPlaceholder = isLand
    ? "مثلاً ۲۰۰"
    : isShop
      ? "مثلاً ۲۰"
      : isOffice
        ? "مثلاً ۶۰"
        : "مثلاً ۸۰";

  const areaMaxPlaceholder = isLand
    ? "مثلاً ۵۰۰"
    : isShop
      ? "مثلاً ۶۰"
      : isOffice
        ? "مثلاً ۱۲۰"
        : "مثلاً ۱۶۰";

  React.useEffect(() => {
    if (isEdit) return;
    const selected = customers.find((c) => c.id === customerId);
    const nextRestricted = Boolean(selected?.contactRestricted);
    setValue("contactRestricted", nextRestricted);
    if (prevCustomerId.current !== customerId) {
      if (nextRestricted) setValue("ownerMobile", "");
      prevCustomerId.current = customerId;
    }
  }, [customerId, customers, isEdit, setValue]);

  const onSubmit = async (values: LeadFormValues) => {
    try {
      if (isEdit && lead) {
        const payload = formValuesToUpdateLeadInput(values, lead);
        const updated = await updateLead(lead.id, payload);
        toast.success("لید با موفقیت به‌روزرسانی شد");
        onSuccess?.(updated);
      } else {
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
      }
    } catch (err) {
      toast.error(isEdit ? mapLeadUpdateError(err) : mapLeadCreateError(err));
    }
  };

  const handleAddArea = React.useCallback(
    (rawArea: string) => {
      const parts = rawArea
        .split(/[/\\,،;\-–—|]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (!parts.length) return;

      const newAreas = [...preferredAreas];
      let changed = false;
      for (const part of parts) {
        if (!newAreas.includes(part)) {
          newAreas.push(part);
          changed = true;
        }
        saveCustomNeighborhood(part);
      }
      if (changed) {
        setValue("preferredAreas", newAreas, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    },
    [preferredAreas, saveCustomNeighborhood, setValue],
  );

  const handleRemoveArea = (area: string) => {
    setValue(
      "preferredAreas",
      preferredAreas.filter((a) => a !== area),
      { shouldValidate: true, shouldDirty: true },
    );
  };

  const formFields = (
    <>
      {/* ردیف ۱: اطلاعات پایه و انتساب */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="مشتری" required error={errors.customerId?.message}>
          {isEdit ? (
            <div className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-muted/60 px-3 py-1 text-sm text-foreground">
              <span className="font-medium">
                {customers.find((c) => c.id === (lead?.customerId ?? customerId))?.name ||
                  lead?.customerId ||
                  customerId}
              </span>
              <span className="text-xs text-muted-foreground">
                (مشتری لید قابل تغییر نیست)
              </span>
            </div>
          ) : (
            <Controller
              control={control}
              name="customerId"
              render={({ field }) => (
                <SearchableSelect
                  id="customerId"
                  aria-label="مشتری"
                  value={field.value || undefined}
                  onValueChange={(v) => field.onChange(v)}
                  options={customerSelectOptions}
                  placeholder="انتخاب یا جستجوی مشتری…"
                  searchPlaceholder="جستجوی نام یا شماره مشتری…"
                  emptyText="مشتری‌ای یافت نشد"
                />
              )}
            />
          )}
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

        {!isEdit && contactRestricted ? (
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

        <Field label="مرحله قیف تقاضا" required error={errors.stage?.message}>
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

        <Field label="منبع ورودی سرنخ" htmlFor="source" error={errors.source?.message}>
          <Controller
            control={control}
            name="source"
            render={({ field }) => {
              const formattedCurrent = field.value ? formatLeadSource(field.value) : "";
              const options = formattedCurrent && !LEAD_SOURCE_OPTIONS.includes(formattedCurrent as any)
                ? [formattedCurrent, ...LEAD_SOURCE_OPTIONS]
                : LEAD_SOURCE_OPTIONS;

              return (
                <Select
                  value={formattedCurrent || null}
                  onValueChange={(v) => field.onChange(v ?? "")}
                  items={options.map((s) => ({
                    value: s,
                    label: s,
                  }))}
                >
                  <SelectTrigger id="source" className="w-full">
                    <SelectValue placeholder="انتخاب منبع سرنخ (اختیاری)" />
                  </SelectTrigger>
                  <SelectContent>
                    {options.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              );
            }}
          />
        </Field>
      </div>

      <div className="border-t pt-4">
        {/* ردیف ۲: نوع قصد و انواع ملک */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="نوع قصد تقاضا" required error={errors.intent?.message}>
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

            <Field
              label="نوع ملک مورد تقاضا"
              required
              error={errors.propertyType?.message}
            >
              <Controller
                control={control}
                name="propertyType"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    items={PROPERTY_TYPE_SELECT_ITEMS}
                    onValueChange={(val) => {
                      if (!val) return;
                      field.onChange(val);
                      setValue("propertyTypes", [val as PropertyType]);
                      if (isPropertyTypeWithoutRooms(val as PropertyType)) {
                        setValue("roomsMin", undefined);
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="انتخاب نوع ملک">
                        {PROPERTY_TYPE_LABELS[field.value as PropertyType] ?? field.value}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {PROPERTY_TYPE_GROUPS.map((group) => (
                        <SelectGroup key={group.group}>
                          <SelectLabel>{group.group}</SelectLabel>
                          {group.options.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </div>

          {/* ردیف ۳: بودجه مالی متناسب با قصد */}
          {intent === LeadIntent.BUY ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="کف بودجه خرید (تومان)"
                htmlFor="budgetMin"
                error={errors.budgetMin?.message}
              >
                <NumberInput
                  id="budgetMin"
                  placeholder="مثلاً ۱,۵۰۰,۰۰۰,۰۰۰"
                  groupThousands
                  {...register("budgetMin", {
                    setValueAs: parseOptionalAmount,
                  })}
                />
              </Field>
              <Field
                label="سقف بودجه خرید (تومان)"
                htmlFor="budgetMax"
                error={errors.budgetMax?.message}
              >
                <NumberInput
                  id="budgetMax"
                  placeholder="مثلاً ۳,۰۰۰,۰۰۰,۰۰۰"
                  groupThousands
                  {...register("budgetMax", {
                    setValueAs: parseOptionalAmount,
                  })}
                />
              </Field>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="سقف ودیعه / رهن (تومان)"
                htmlFor="mortgageMax"
                error={errors.mortgageMax?.message}
              >
                <NumberInput
                  id="mortgageMax"
                  placeholder="مثلاً ۴۰۰,۰۰۰,۰۰۰"
                  groupThousands
                  {...register("mortgageMax", {
                    setValueAs: parseOptionalAmount,
                  })}
                />
              </Field>
              <Field
                label="سقف اجاره ماهیانه (تومان)"
                htmlFor="rentMax"
                error={errors.rentMax?.message}
              >
                <NumberInput
                  id="rentMax"
                  placeholder="مثلاً ۱۵,۰۰۰,۰۰۰"
                  groupThousands
                  {...register("rentMax", {
                    setValueAs: parseOptionalAmount,
                  })}
                />
              </Field>
            </div>
          )}

          {/* ردیف ۴: متراژ و تعداد خواب / اتاق */}
          <div
            className={cn(
              "grid grid-cols-1 gap-4",
              hasNoRooms ? "sm:grid-cols-2" : "sm:grid-cols-3",
            )}
          >
            <Field
              label={areaMinLabel}
              htmlFor="areaMin"
              error={errors.areaMin?.message}
            >
              <NumberInput
                id="areaMin"
                placeholder={areaMinPlaceholder}
                groupThousands
                {...register("areaMin", {
                  setValueAs: parseOptionalAmount,
                })}
              />
            </Field>

            <Field
              label={areaMaxLabel}
              htmlFor="areaMax"
              error={errors.areaMax?.message}
            >
              <NumberInput
                id="areaMax"
                placeholder={areaMaxPlaceholder}
                groupThousands
                {...register("areaMax", {
                  setValueAs: parseOptionalAmount,
                })}
              />
            </Field>

            {!hasNoRooms ? (
              <Field
                label={roomsLabel}
                htmlFor="roomsMin"
                error={errors.roomsMin?.message}
              >
                <Controller
                  control={control}
                  name="roomsMin"
                  render={({ field }) => (
                    <Select
                      value={
                        field.value !== undefined && field.value !== null
                          ? String(field.value)
                          : "any"
                      }
                      onValueChange={(v) => {
                        field.onChange(v === "any" ? undefined : Number(v));
                      }}
                      items={[
                        { value: "any", label: "بدون محدودیت" },
                        ...roomsOptions,
                      ]}
                    >
                      <SelectTrigger id="roomsMin" className="w-full">
                        <SelectValue placeholder="بدون محدودیت" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">بدون محدودیت</SelectItem>
                        {roomsOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
            ) : null}
          </div>

          {/* ردیف ۵: محله‌های مدنظر (سلکت‌باکس با قابلیت جستجو و افزودن محله‌های جدید) */}
          <Field label="محله‌های مدنظر (شهر اردبیل)">
            <div className="space-y-2.5">
              <SearchableSelect
                options={neighborhoodOptions}
                onValueChange={(val) => {
                  if (val) handleAddArea(val);
                }}
                onCreateOption={(newArea) => {
                  handleAddArea(newArea);
                }}
                createLabel={(val) => `افزودن «${val}» به لیست محله‌ها`}
                placeholder="جستجو و انتخاب از محله‌های معروف اردبیل (یا تایپ محله جدید)…"
                searchPlaceholder="جستجوی محله در اردبیل (حافظ، کارشناسان، …)…"
                emptyText="محله‌ای یافت نشد"
              />

              {preferredAreas.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {preferredAreas.map((area) => (
                    <span
                      key={area}
                      className="inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary"
                    >
                      <span>{area}</span>
                      <button
                        type="button"
                        className="rounded-full text-muted-foreground hover:bg-primary/20 hover:text-foreground"
                        onClick={() => handleRemoveArea(area)}
                        aria-label={`حذف محله ${area}`}
                      >
                        <XIcon className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  محله‌های پرتقاضا را از سلکت‌باکس جستجو کنید تا سیستم در ماژول تطابق هوشمند این محله‌ها را در اولویت بالاتر قرار دهد.
                </p>
              )}
            </div>
          </Field>

          {/* ردیف ۶: یادداشت و جزئیات */}
          <Field label="یادداشت و نیازمندی‌های خاص" htmlFor="notes" error={errors.notes?.message}>
            <Textarea
              id="notes"
              rows={2}
              placeholder="مثلاً: طبقه اول تا سوم آسانسوردار، حتماً پارکینگ اختصاصی داشته باشد…"
              {...register("notes")}
            />
          </Field>
        </div>
      </div>
    </>
  );

  const footerContent = (
    <>
      {onCancel ? (
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          انصراف
        </Button>
      ) : null}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? <Loader2Icon className="animate-spin" /> : null}
        {isEdit ? "ذخیره تغییرات لید" : "ثبت لید در قیف"}
      </Button>
    </>
  );

  if (isDialogLayout) {
    return (
      <form
        onSubmit={handleSubmit(onSubmit)}
        className={cn("flex min-h-0 flex-1 flex-col overflow-hidden", className)}
        noValidate
      >
        <div
          className={cn(
            "min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6",
            bodyClassName,
          )}
        >
          {formFields}
        </div>
        <div
          className={cn(
            "flex shrink-0 items-center justify-end gap-2 border-t border-border/60 bg-popover px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 [&>button]:flex-1 sm:[&>button]:flex-initial",
            footerClassName,
          )}
        >
          {footerContent}
        </div>
      </form>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn("space-y-5", className)}
      noValidate
    >
      {formFields}

      <div
        className={cn(
          "flex items-center justify-end gap-2 border-t border-border/60 pt-3 [&>button]:flex-1 sm:[&>button]:flex-initial",
          footerClassName,
        )}
      >
        {footerContent}
      </div>
    </form>
  );
}
