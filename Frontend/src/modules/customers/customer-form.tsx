"use client";

/**
 * AMLAK CRM — Customer Form
 * -------------------------
 * Create/edit customer identity + multi-role. Optional initial Lead when
 * BUYER/TENANT is selected (create mode only).
 */

import * as React from "react";
import {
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
  LEAD_SOURCE_OPTIONS,
  LEAD_STAGE_LABELS,
  PROPERTY_TYPE_LABELS,
  SELECTABLE_PROPERTY_TYPES,
  USER_ROLE_LABELS,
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
import { canAssignStaffToOthers } from "@/lib/crm-access";
import { useCustomerStore } from "@/store/customer-store";
import { useUserStore } from "@/store/user-store";
import * as leadService from "@/services/lead-service";
import {
  ARDEBIL_NEIGHBORHOODS,
  OFFICE_ROOMS_OPTIONS,
  RESIDENTIAL_ROOMS_OPTIONS,
} from "@/modules/leads/lead-form";
import {
  PROPERTY_TYPE_GROUPS,
  PROPERTY_TYPE_SELECT_ITEMS,
  isPropertyTypeLand,
  isPropertyTypeOffice,
  isPropertyTypeShop,
  isPropertyTypeWithoutRooms,
  parseOptionalAmount,
} from "@/modules/leads/lead-schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  CUSTOMER_ROLE_VALUES,
  customerDefaultValues,
  customerSchema,
  customerToFormValues,
  formValuesToCreateInput,
  type CustomerFormValues,
} from "./customer-schema";

export interface CustomerFormProps {
  customer?: (Partial<Customer> & Partial<CreateCustomerInput>) | null;
  consultants?: User[];
  onSuccess?: (customer: Customer) => void;
  onCancel?: () => void;
  submitLabel?: string;
  loading?: boolean;
  className?: string;
  bodyClassName?: string;
  footerClassName?: string;
  isDialogLayout?: boolean;
}

function Field({
  label,
  htmlFor,
  error,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5 min-w-0", className)}>
      <Label htmlFor={htmlFor} className="block text-xs sm:text-sm font-medium">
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

const DEMAND_ROLES: CustomerRole[] = [
  CustomerRole.BUYER,
  CustomerRole.TENANT,
];

export function CustomerForm({
  customer,
  consultants = [],
  onSuccess,
  onCancel,
  submitLabel,
  loading,
  className,
  bodyClassName,
  footerClassName,
  isDialogLayout = false,
}: CustomerFormProps) {
  const isEdit = Boolean(customer?.id);
  const createCustomer = useCustomerStore((s) => s.createCustomer);
  const updateCustomer = useCustomerStore((s) => s.updateCustomer);
  const currentUser = useUserStore((s) => s.currentUser);
  const canPickOtherAssignees = canAssignStaffToOthers(currentUser?.role);

  const consultantPool = React.useMemo(() => {
    if (canPickOtherAssignees) return consultants;
    if (currentUser) return [currentUser];
    return consultants;
  }, [consultants, currentUser, canPickOtherAssignees]);

  const [tagDraft, setTagDraft] = React.useState("");
  const [areaDraft, setAreaDraft] = React.useState("");
  const [createInitialLead, setCreateInitialLead] = React.useState(!isEdit);
  const [leadStage, setLeadStage] = React.useState<FollowUpStatus>(
    FollowUpStatus.NEW,
  );
  const [leadSource, setLeadSource] = React.useState<string>(
    "مراجعه حضوری به دفتر",
  );
  const initialRoles =
    customer?.roles && customer.roles.length > 0
      ? customer.roles
      : customerDefaultValues.roles;
  const initialIntent =
    initialRoles.includes(CustomerRole.TENANT) &&
    !initialRoles.includes(CustomerRole.BUYER)
      ? LeadIntent.RENT
      : LeadIntent.BUY;

  const [leadIntent, setLeadIntent] = React.useState<LeadIntent>(initialIntent);
  const [leadPropertyType, setLeadPropertyType] = React.useState<PropertyType>(
    PropertyType.APARTMENT,
  );
  const [leadBudgetMin, setLeadBudgetMin] = React.useState<string>("");
  const [leadBudgetMax, setLeadBudgetMax] = React.useState<string>("");
  const [leadMortgageMax, setLeadMortgageMax] = React.useState<string>("");
  const [leadRentMax, setLeadRentMax] = React.useState<string>("");
  const [leadAreaMin, setLeadAreaMin] = React.useState<string>("");
  const [leadAreaMax, setLeadAreaMax] = React.useState<string>("");
  const [leadRoomsMin, setLeadRoomsMin] = React.useState<number | undefined>(
    undefined,
  );
  const [leadAreas, setLeadAreas] = React.useState<string[]>([]);
  const [leadNotes, setLeadNotes] = React.useState<string>("");

  const hasNoRooms = isPropertyTypeWithoutRooms(leadPropertyType);
  const isOffice = isPropertyTypeOffice(leadPropertyType);
  const isLand = isPropertyTypeLand(leadPropertyType);
  const isShop = isPropertyTypeShop(leadPropertyType);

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

  const neighborhoodOptions = React.useMemo<SearchableSelectOption[]>(() => {
    return ARDEBIL_NEIGHBORHOODS.map((name) => ({
      value: name,
      label: name,
      keywords: `اردبیل محله ${name}`,
    }));
  }, []);

  const defaultConsultantId =
    customer?.assignedConsultantId || currentUser?.id || "";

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
      : {
          ...customerDefaultValues,
          assignedConsultantId: defaultConsultantId,
        },
  });

  React.useEffect(() => {
    if (isEdit || !currentUser?.id) return;
    if (!canPickOtherAssignees) {
      setValue("assignedConsultantId", currentUser.id, { shouldDirty: false });
    }
  }, [isEdit, canPickOtherAssignees, currentUser?.id, setValue]);

  const tags = useWatch({ control, name: "tags" }) ?? [];
  const roles = useWatch({ control, name: "roles" }) ?? [];
  const assignedConsultantId =
    useWatch({ control, name: "assignedConsultantId" }) ?? "";

  const showLeadSection =
    !isEdit &&
    createInitialLead &&
    roles.some((r) => DEMAND_ROLES.includes(r));

  const toggleRole = (role: CustomerRole) => {
    const next = roles.includes(role)
      ? roles.filter((r) => r !== role)
      : [...roles, role];
    setValue("roles", next, { shouldValidate: true });
    if (next.includes(CustomerRole.TENANT) && !next.includes(CustomerRole.BUYER)) {
      setLeadIntent(LeadIntent.RENT);
    } else if (next.includes(CustomerRole.BUYER)) {
      setLeadIntent(LeadIntent.BUY);
    }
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

  const handleAddArea = (area: string) => {
    const clean = area.trim();
    if (!clean || leadAreas.includes(clean)) return;
    setLeadAreas((prev) => [...prev, clean]);
  };

  const handleRemoveArea = (area: string) => {
    setLeadAreas((prev) => prev.filter((a) => a !== area));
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

      if (showLeadSection) {
        const budgetMin = parseOptionalAmount(leadBudgetMin);
        const budgetMax = parseOptionalAmount(leadBudgetMax);
        const areaMin = parseOptionalAmount(leadAreaMin);
        const areaMax = parseOptionalAmount(leadAreaMax);

        if (leadIntent === LeadIntent.BUY) {
          if (budgetMin !== undefined && budgetMin < 10_000_000) {
            toast.error("کف بودجه باید حداقل ۱۰,۰۰۰,۰۰۰ تومان باشد");
            return;
          }
          if (budgetMax !== undefined && budgetMax < 10_000_000) {
            toast.error("سقف بودجه باید حداقل ۱۰,۰۰۰,۰۰۰ تومان باشد");
            return;
          }
          if (
            budgetMin !== undefined &&
            budgetMax !== undefined &&
            budgetMin > budgetMax
          ) {
            toast.error("کف بودجه نمی‌تواند بیشتر از سقف بودجه باشد");
            return;
          }
        }

        if (
          areaMin !== undefined &&
          areaMax !== undefined &&
          areaMin > areaMax
        ) {
          toast.error("حداقل متراژ نمی‌تواند بیشتر از حداکثر متراژ باشد");
          return;
        }
      }

      const created = await createCustomer(payload);

      if (showLeadSection) {
        const pendingArea = areaDraft.trim();
        const areas =
          pendingArea && !leadAreas.includes(pendingArea)
            ? [...leadAreas, pendingArea]
            : leadAreas;

        const budgetMin = parseOptionalAmount(leadBudgetMin);
        const budgetMax = parseOptionalAmount(leadBudgetMax);
        const mortgageMax = parseOptionalAmount(leadMortgageMax);
        const rentMax = parseOptionalAmount(leadRentMax);
        const areaMin = parseOptionalAmount(leadAreaMin);
        const areaMax = parseOptionalAmount(leadAreaMax);

        await leadService.createLead({
          customerId: created.id,
          intent: leadIntent,
          stage: leadStage,
          source: leadSource || undefined,
          budgetMin: leadIntent === LeadIntent.BUY ? budgetMin : undefined,
          budgetMax: leadIntent === LeadIntent.BUY ? budgetMax : undefined,
          mortgageMax: leadIntent === LeadIntent.RENT ? mortgageMax : undefined,
          rentMax: leadIntent === LeadIntent.RENT ? rentMax : undefined,
          propertyTypes: [leadPropertyType],
          preferredAreas: areas,
          areaMin,
          areaMax,
          roomsMin: hasNoRooms ? undefined : leadRoomsMin,
          notes: leadNotes.trim() || values.notes,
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

  const consultantOptions = consultantPool.map((u) => ({
    value: u.id,
    label: `${u.name} (${USER_ROLE_LABELS[u.role]})`,
    keywords: `${u.phone ?? ""} ${u.email ?? ""}`,
  }));

  const formFields = (
    <>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
        <Field label="نام و نام خانوادگی" htmlFor="name" required error={errors.name?.message}>
          <Input id="name" placeholder="نام و نام خانوادگی" {...register("name")} className="w-full" />
        </Field>
        <Field label="ایمیل" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" placeholder="name@example.com" {...register("email")} className="w-full" />
        </Field>
        <Field label="تلفن ثابت" htmlFor="phone" error={errors.phone?.message}>
          <Input id="phone" inputMode="numeric" placeholder="02122001001" {...register("phone")} className="w-full" />
        </Field>
        <Field label="موبایل" htmlFor="mobile" required error={errors.mobile?.message}>
          <Input id="mobile" inputMode="numeric" placeholder="09121001001" {...register("mobile")} className="w-full" />
        </Field>
        <Field label="کد ملی" htmlFor="nationalCode" error={errors.nationalCode?.message}>
          <Input id="nationalCode" inputMode="numeric" placeholder="0012345001" {...register("nationalCode")} className="w-full" />
        </Field>
        <Field label="مشاور مسئول" required error={errors.assignedConsultantId?.message}>
          <SearchableSelect
            id="assignedConsultantId"
            aria-label="انتخاب مشاور"
            value={assignedConsultantId}
            onValueChange={(v) =>
              setValue("assignedConsultantId", v, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            options={consultantOptions}
            placeholder="انتخاب مشاور"
            searchPlaceholder="جستجوی مشاور…"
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
        <div className="space-y-4 rounded-lg border border-dashed border-primary/40 bg-muted/20 p-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={createInitialLead}
              onChange={(e) => setCreateInitialLead(e.target.checked)}
              className="size-4 rounded accent-primary"
            />
            ثبت لید اولیه در قیف (خرید / اجاره)
          </label>

          {showLeadSection ? (
            <div className="space-y-4 pt-1">
              {/* ردیف ۱: مرحله قیف و منبع ورودی سرنخ */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="مرحله قیف تقاضا" required>
                  <Select
                    value={leadStage}
                    onValueChange={(v) => {
                      if (v) setLeadStage(v as FollowUpStatus);
                    }}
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
                </Field>

                <Field label="منبع ورودی سرنخ">
                  <Select
                    value={leadSource || null}
                    onValueChange={(v) => setLeadSource(v ?? "")}
                    items={LEAD_SOURCE_OPTIONS.map((s) => ({
                      value: s,
                      label: s,
                    }))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="انتخاب منبع سرنخ (اختیاری)" />
                    </SelectTrigger>
                    <SelectContent>
                      {LEAD_SOURCE_OPTIONS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              {/* ردیف ۲: نوع قصد و انواع ملک */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="نوع قصد تقاضا" required>
                  <Select
                    value={leadIntent}
                    onValueChange={(v) => {
                      if (v) setLeadIntent(v as LeadIntent);
                    }}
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
                </Field>

                <Field label="نوع ملک مورد تقاضا" required>
                  <Select
                    value={leadPropertyType}
                    items={PROPERTY_TYPE_SELECT_ITEMS}
                    onValueChange={(v) => {
                      if (!v) return;
                      const pt = v as PropertyType;
                      setLeadPropertyType(pt);
                      if (isPropertyTypeWithoutRooms(pt)) {
                        setLeadRoomsMin(undefined);
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="انتخاب نوع ملک">
                        {PROPERTY_TYPE_LABELS[leadPropertyType] ?? leadPropertyType}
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
                </Field>
              </div>

              {/* ردیف ۳: بودجه مالی بر اساس قصد */}
              {leadIntent === LeadIntent.BUY ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="کف بودجه خرید (تومان)">
                    <NumberInput
                      value={leadBudgetMin}
                      groupThousands
                      onChange={(e) => setLeadBudgetMin(e.target.value)}
                      placeholder="مثلاً ۱,۵۰۰,۰۰۰,۰۰۰"
                    />
                  </Field>
                  <Field label="سقف بودجه خرید (تومان)">
                    <NumberInput
                      value={leadBudgetMax}
                      groupThousands
                      onChange={(e) => setLeadBudgetMax(e.target.value)}
                      placeholder="مثلاً ۳,۰۰۰,۰۰۰,۰۰۰"
                    />
                  </Field>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="سقف ودیعه / رهن (تومان)">
                    <NumberInput
                      value={leadMortgageMax}
                      groupThousands
                      onChange={(e) => setLeadMortgageMax(e.target.value)}
                      placeholder="مثلاً ۴۰۰,۰۰۰,۰۰۰"
                    />
                  </Field>
                  <Field label="سقف اجاره ماهیانه (تومان)">
                    <NumberInput
                      value={leadRentMax}
                      groupThousands
                      onChange={(e) => setLeadRentMax(e.target.value)}
                      placeholder="مثلاً ۱۵,۰۰۰,۰۰۰"
                    />
                  </Field>
                </div>
              )}

              {/* ردیف ۴: متراژ و تعداد خواب / اتاق */}
              <div
                className={cn(
                  "grid grid-cols-1 gap-3",
                  hasNoRooms ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3",
                )}
              >
                <Field label={areaMinLabel}>
                  <NumberInput
                    value={leadAreaMin}
                    groupThousands
                    onChange={(e) => setLeadAreaMin(e.target.value)}
                    placeholder={areaMinPlaceholder}
                    className="w-full"
                  />
                </Field>
                <Field label={areaMaxLabel}>
                  <NumberInput
                    value={leadAreaMax}
                    groupThousands
                    onChange={(e) => setLeadAreaMax(e.target.value)}
                    placeholder={areaMaxPlaceholder}
                    className="w-full"
                  />
                </Field>
                {!hasNoRooms ? (
                  <Field label={roomsLabel} className="sm:col-span-2 lg:col-span-1">
                    <Select
                      value={
                        leadRoomsMin !== undefined && leadRoomsMin !== null
                          ? String(leadRoomsMin)
                          : "any"
                      }
                      onValueChange={(v) => {
                        setLeadRoomsMin(v === "any" ? undefined : Number(v));
                      }}
                      items={[
                        { value: "any", label: "بدون محدودیت" },
                        ...roomsOptions,
                      ]}
                    >
                      <SelectTrigger className="w-full">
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
                  </Field>
                ) : null}
              </div>

              {/* ردیف ۵: محله‌های مدنظر (شهر اردبیل) */}
              <Field label="محله‌های مدنظر (شهر اردبیل)">
                <div className="space-y-2.5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <SearchableSelect
                        options={neighborhoodOptions}
                        onValueChange={(val) => {
                          if (val) handleAddArea(val);
                        }}
                        placeholder="جستجو و انتخاب از محله‌های معروف اردبیل…"
                        searchPlaceholder="جستجوی محله در اردبیل (حافظ، کارشناسان، …)…"
                        emptyText="محله‌ای یافت نشد"
                      />
                    </div>
                    <div className="flex shrink-0 gap-1.5 sm:w-auto">
                      <Input
                        value={areaDraft}
                        onChange={(e) => setAreaDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            if (areaDraft.trim()) {
                              handleAddArea(areaDraft.trim());
                              setAreaDraft("");
                            }
                          }
                        }}
                        placeholder="سایر محله‌ها…"
                        className="md:h-8 text-xs sm:w-36"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="md:h-8 shrink-0 text-xs"
                        onClick={() => {
                          if (areaDraft.trim()) {
                            handleAddArea(areaDraft.trim());
                            setAreaDraft("");
                          }
                        }}
                      >
                        افزودن
                      </Button>
                    </div>
                  </div>

                  {leadAreas.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {leadAreas.map((area) => (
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
                      محله‌های پرتقاضا را انتخاب کنید تا تطابق هوشمند این ملک‌ها را در اولویت قرار دهد.
                    </p>
                  )}
                </div>
              </Field>

              {/* ردیف ۶: یادداشت و نیازمندی‌های خاص لید */}
              <Field label="یادداشت و نیازمندی‌های تقاضای ملک">
                <Textarea
                  value={leadNotes}
                  onChange={(e) => setLeadNotes(e.target.value)}
                  rows={2}
                  placeholder="مثلاً: طبقه اول تا سوم آسانسوردار، حتماً پارکینگ اختصاصی داشته باشد…"
                />
              </Field>
            </div>
          ) : null}
        </div>
      ) : null}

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
              className="min-w-0 flex-1"
            />
            <Button type="button" variant="outline" size="icon" onClick={addTag} aria-label="افزودن برچسب" className="shrink-0">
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
    </>
  );

  const footerContent = (
    <>
      {onCancel ? (
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={busy}
        >
          انصراف
        </Button>
      ) : null}
      <Button type="submit" disabled={busy}>
        {busy ? <Loader2Icon className="animate-spin" /> : null}
        {submitLabel ?? (isEdit ? "ذخیره تغییرات" : "ایجاد مشتری")}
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
            "min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4",
            bodyClassName,
          )}
        >
          {formFields}
        </div>

        <div
          className={cn(
            "shrink-0 flex items-center justify-end gap-2 border-t border-border/60 bg-popover px-4 py-3 sm:px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] [&>button]:flex-1 sm:[&>button]:flex-initial",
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
      className={cn("space-y-4", className)}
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

export type { CustomerFormValues };
