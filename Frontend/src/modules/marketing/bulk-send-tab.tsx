"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CalendarIcon,
  CheckCircle2,
  Clock,
  Filter,
  Layers,
  Megaphone,
  Radio,
  Search,
  Send,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import type { Customer, MessageTemplate } from "@/types";
import { CustomerRole } from "@/types";
import { CUSTOMER_ROLE_LABELS } from "@/constants";
import { getCustomers } from "@/services/customer-service";
import {
  getMessageTemplates,
  getSMSLines,
  sendBulkCampaign,
} from "@/services/marketing-service";
import { calculateSMSStats } from "@/modules/marketing/sms-helpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { SelectField, type SelectOption } from "@/components/ui/select-field";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { cn } from "@/lib/utils";
import { DateTimePicker } from "@/components/ui/date-picker";
import { formatJalali } from "@/lib/jalali";

interface BulkSendTabProps {
  onSuccess?: () => void;
  onSwitchToLikeToLike?: () => void;
}

export function BulkSendTab({ onSuccess, onSwitchToLikeToLike }: BulkSendTabProps) {
  const router = useRouter();

  // State: Customers selection
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [loadingCustomers, setLoadingCustomers] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<string>("ALL");
  const [selectedCustomerIds, setSelectedCustomerIds] = React.useState<Set<string>>(new Set());

  // State: Templates & Lines
  const [templates, setTemplates] = React.useState<MessageTemplate[]>([]);
  const [lines, setLines] = React.useState<string[]>([]);
  const [selectedLine, setSelectedLine] = React.useState<string>("");
  const [selectedTemplateId, setSelectedTemplateId] = React.useState<string>("");

  // State: Message content
  const [campaignTitle, setCampaignTitle] = React.useState("");
  const [messageText, setMessageText] = React.useState("");

  // State: Scheduling
  const [isScheduled, setIsScheduled] = React.useState(false);
  const [scheduledAt, setScheduledAt] = React.useState<Date | undefined>(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2, 0, 0, 0);
    return d;
  });

  // State: Confirmation Modal & Progress
  const [showConfirmModal, setShowConfirmModal] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Fetch templates and active lines
  React.useEffect(() => {
    async function loadData() {
      try {
        const [tplList, linesRes] = await Promise.all([
          getMessageTemplates(),
          getSMSLines().catch(() => ({ lines: ["30004505000017"] })),
        ]);
        setTemplates(tplList);
        if (linesRes.lines && linesRes.lines.length > 0) {
          setLines(linesRes.lines);
          setSelectedLine(linesRes.lines[0]);
        }
      } catch (err) {
        console.error("Error loading marketing data:", err);
      }
    }
    void loadData();
  }, []);

  // Fetch customers
  React.useEffect(() => {
    async function loadCustomers() {
      setLoadingCustomers(true);
      try {
        const res = await getCustomers({
          limit: 1000,
          search: searchTerm || undefined,
        });
        setCustomers(res.data);
      } catch (err) {
        console.error("Error loading customers:", err);
        toast.error("خطا در بارگذاری لیست مشتریان");
      } finally {
        setLoadingCustomers(false);
      }
    }
    const timer = setTimeout(() => {
      void loadCustomers();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Filtered customers
  const roleOptions: SelectOption[] = React.useMemo(
    () => [
      { value: "ALL", label: "همه نقش‌ها" },
      ...Object.values(CustomerRole).map((r) => ({
        value: r,
        label: CUSTOMER_ROLE_LABELS[r],
      })),
    ],
    [],
  );

  const lineOptions: SelectOption[] = React.useMemo(
    () => lines.map((ln) => ({ value: ln, label: ln })),
    [lines],
  );

  const templateOptions: SelectOption[] = React.useMemo(
    () => [
      { value: "", label: "متن دلخواه (بدون قالب)" },
      ...templates.map((tpl) => ({ value: tpl.id, label: tpl.title })),
    ],
    [templates],
  );

  const filteredCustomers = React.useMemo(() => {
    return customers.filter((c) => {
      if (roleFilter !== "ALL") {
        if (!c.roles || !c.roles.includes(roleFilter as CustomerRole)) {
          return false;
        }
      }
      return true;
    });
  }, [customers, roleFilter]);

  // Selection metrics
  const selectedCustomers = React.useMemo(() => {
    return customers.filter((c) => selectedCustomerIds.has(c.id));
  }, [customers, selectedCustomerIds]);

  const { validCount, invalidCount, duplicateCount, optOutCount } = React.useMemo(() => {
    let valid = 0;
    let invalid = 0;
    let optOut = 0;
    const seen = new Set<string>();
    let duplicate = 0;

    for (const c of selectedCustomers) {
      if (c.marketingOptOut) {
        optOut++;
      }
      const raw = (c.mobile || "").trim();
      // Simple validity check (10-11 digits starting with 09 or 9)
      const isFormatValid = /^(09|9)[0-9]{9}$/.test(raw.replace(/[^\d]/g, ""));
      if (!isFormatValid) {
        invalid++;
      } else {
        const norm = raw.startsWith("0") ? raw : "0" + raw;
        if (seen.has(norm)) {
          duplicate++;
        } else {
          seen.add(norm);
          valid++;
        }
      }
    }

    return {
      validCount: valid,
      invalidCount: invalid,
      duplicateCount: duplicate,
      optOutCount: optOut,
    };
  }, [selectedCustomers]);

  // Handle template selection
  function handleSelectTemplate(tplId: string) {
    setSelectedTemplateId(tplId);
    if (!tplId) return;
    const found = templates.find((t) => t.id === tplId);
    if (found) {
      setMessageText(found.text);
      if (!campaignTitle) {
        setCampaignTitle(`کمپین ${found.title}`);
      }
      // Check for personalized variables
      if (found.text.includes("{{customerName}}") || found.text.includes("{{property")) {
        toast.info(
          "این قالب دارای متغیرهای اختصاصی برای هر مشتری است. در ارسال گروهی یک متن ثابت ارسال می‌شود. در صورت تمایل می‌توانید از تب «ارسال نظیر به نظیر» استفاده نمایید.",
          { duration: 6000 },
        );
      }
    }
  }

  // Toggle select all filtered
  function handleToggleSelectAllFiltered() {
    const next = new Set(selectedCustomerIds);
    const allSelected = filteredCustomers.length > 0 && filteredCustomers.every((c) => next.has(c.id));

    if (allSelected) {
      filteredCustomers.forEach((c) => next.delete(c.id));
    } else {
      filteredCustomers.forEach((c) => next.add(c.id));
    }
    setSelectedCustomerIds(next);
  }

  function handleToggleSingle(id: string) {
    const next = new Set(selectedCustomerIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedCustomerIds(next);
  }

  // Calculate SMS parts
  const smsStats = calculateSMSStats(messageText);

  // Batches calculation
  const totalBatches = Math.ceil(validCount / 100) || 1;
  const estimatedCost = validCount * smsStats.partsCount * 600; // estimated ~600 rial per SMS part

  // Validate before showing summary modal
  function handleStartSend() {
    if (!campaignTitle.trim()) {
      toast.error("لطفاً عنوان کمپین را وارد کنید");
      return;
    }
    if (!selectedLine) {
      toast.error("لطفاً شماره خط ارسال را انتخاب کنید");
      return;
    }
    if (!messageText.trim()) {
      toast.error("متن پیامک نمی‌تواند خالی باشد");
      return;
    }
    if (selectedCustomerIds.size === 0) {
      toast.error("حداقل یک مشتری برای ارسال انتخاب کنید");
      return;
    }
    if (validCount === 0) {
      toast.error("هیچ شماره موبایل معتبری در میان موارد انتخاب‌شده وجود ندارد");
      return;
    }

    if (isScheduled) {
      if (!scheduledAt) {
        toast.error("لطفاً تاریخ و زمان زمان‌بندی را مشخص کنید");
        return;
      }
      const diffHours = (scheduledAt.getTime() - Date.now()) / (1000 * 60 * 60);
      if (diffHours < 1) {
        toast.error("زمان ارسال زمان‌بندی‌شده باید حداقل ۱ ساعت در آینده باشد");
        return;
      }
    }

    setShowConfirmModal(true);
  }

  // Execute sending
  async function handleConfirmSend() {
    setIsSubmitting(true);
    try {
      let sendDateTimeUnix: number | null = null;
      if (isScheduled && scheduledAt) {
        sendDateTimeUnix = Math.floor(scheduledAt.getTime() / 1000);
      }

      const recipientsPayload = selectedCustomers.map((c) => ({
        customerId: c.id,
        customerName: c.name,
        mobile: c.mobile,
      }));

      const res = await sendBulkCampaign({
        title: campaignTitle.trim(),
        lineNumber: selectedLine,
        messageText: messageText.trim(),
        templateId: selectedTemplateId || undefined,
        recipients: recipientsPayload,
        sendDateTime: sendDateTimeUnix,
      });

      toast.success(
        isScheduled
          ? "کمپین با موفقیت زمان‌بندی شد"
          : `ارسال پیامک با موفقیت انجام شد (${res.campaign.acceptedCount} از ${res.campaign.totalRecipients} پذیرفته شد)`,
      );
      setShowConfirmModal(false);
      onSuccess?.();
      router.push(`/marketing/campaigns/${res.campaign.id}`);
    } catch (err: any) {
      toast.error(err?.message || "خطا در ارسال پیامک گروهی");
    } finally {
      setIsSubmitting(false);
    }
  }

  const allFilteredSelected =
    filteredCustomers.length > 0 &&
    filteredCustomers.every((c) => selectedCustomerIds.has(c.id));

  return (
    <div className="w-full space-y-6">
      {/* Top Banner & Info */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/[0.08] via-primary/[0.03] to-background p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-inner">
              <Megaphone className="size-5" />
            </div>
            <div>
              <h2 className="font-heading text-sm font-semibold sm:text-base text-foreground">
                ارسال پیامک گروهی
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                ارسال یک متن یکسان به گروهی از مشتریان CRM در بسته‌های حداکثر ۱۰۰ تایی.
              </p>
            </div>
          </div>
          {onSwitchToLikeToLike && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={onSwitchToLikeToLike}
                className="gap-1.5 text-xs"
              >
                <Radio className="size-3.5" />
                ارسال پیام‌های اختصاصی (نظیر به نظیر)
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Customers Picker (7 cols) */}
        <div className="space-y-4 lg:col-span-7">
          <Card className="p-4">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-primary" />
                <h3 className="font-semibold">انتخاب مشتریان</h3>
                <Badge variant="secondary" className="text-xs">
                  {selectedCustomerIds.size} نفر انتخاب شده
                </Badge>
              </div>

              {/* Status summary pills */}
              <div className="flex flex-wrap gap-1.5 text-xs">
                {validCount > 0 && (
                  <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium badge-success">
                    {validCount} معتبر
                  </span>
                )}
                {invalidCount > 0 && (
                  <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium badge-destructive">
                    {invalidCount} نامعتبر
                  </span>
                )}
                {duplicateCount > 0 && (
                  <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium badge-warning">
                    {duplicateCount} تکراری
                  </span>
                )}
                {optOutCount > 0 && (
                  <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium badge-violet">
                    {optOutCount} انصراف پیامک
                  </span>
                )}
              </div>
            </div>

            {/* Search & Role Filters */}
            <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="relative">
                <Search className="absolute right-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  placeholder="جستجو بر اساس نام یا شماره..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-9 text-xs"
                />
              </div>
              <SelectField
                value={roleFilter}
                onValueChange={(val) => setRoleFilter(val || "ALL")}
                options={roleOptions}
                placeholder="فیلتر بر اساس نقش"
                triggerClassName="text-xs md:h-9"
              />
            </div>

            {/* Select All Checkbox */}
            <div className="mb-2 flex items-center justify-between border-b pb-2 text-xs">
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={allFilteredSelected}
                  onCheckedChange={handleToggleSelectAllFiltered}
                />
                <span className="font-medium">
                  انتخاب همه موارد این لیست ({filteredCustomers.length} مشتری)
                </span>
              </label>
              {selectedCustomerIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCustomerIds(new Set())}
                  className="text-muted-foreground hover:text-foreground"
                >
                  پاک کردن انتخاب‌ها
                </button>
              )}
            </div>

            {/* Customers list with scroll */}
            <div className="max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
              {loadingCustomers ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  در حال بارگذاری مشتریان...
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  مشتری‌ای مطابق با جستجو یافت نشد.
                </div>
              ) : (
                filteredCustomers.map((c) => {
                  const isChecked = selectedCustomerIds.has(c.id);
                  const isOptOut = c.marketingOptOut;
                  return (
                    <div
                      key={c.id}
                      onClick={() => handleToggleSingle(c.id)}
                      className={cn(
                        "flex cursor-pointer items-center justify-between rounded-lg border p-2.5 text-xs transition-colors",
                        isChecked
                          ? "border-primary/50 bg-primary/5"
                          : "hover:bg-muted/50",
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={() => handleToggleSingle(c.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-foreground">
                              {c.name}
                            </span>
                            {isOptOut && (
                              <Badge
                                variant="outline"
                                className="border-rose-400 bg-rose-50 text-[10px] text-rose-600"
                              >
                                عدم تمایل پیامک
                              </Badge>
                            )}
                          </div>
                          <span className="text-muted-foreground font-mono">
                            {c.mobile || "بدون شماره"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {c.roles?.slice(0, 1).map((r) => (
                          <Badge key={r} variant="secondary" className="text-[10px]">
                            {CUSTOMER_ROLE_LABELS[r]}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>

        {/* Right column: Message Form & Preview (5 cols) */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="space-y-4 p-4">
            <h3 className="font-semibold">تنظیمات پیامک و ارسال</h3>

            {/* Campaign Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                عنوان کمپین (جهت رهگیری در گزارش‌ها)
              </label>
              <Input
                placeholder="مثال: اطلاع‌رسانی فایل‌های بهاره"
                value={campaignTitle}
                onChange={(e) => setCampaignTitle(e.target.value)}
                className="text-xs"
              />
            </div>

            {/* Line Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                خط ارسال پیامک
              </label>
              <SelectField
                value={selectedLine}
                onValueChange={(val) => setSelectedLine(val || "")}
                options={lineOptions}
                placeholder="انتخاب خط ارسال"
                triggerClassName="text-xs font-mono md:h-9"
              />
            </div>

            {/* Template Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                استفاده از قالب‌های پیامک
              </label>
              <SelectField
                value={selectedTemplateId}
                onValueChange={(val) => handleSelectTemplate(val || "")}
                options={templateOptions}
                placeholder="انتخاب قالب آماده یا متن دلخواه..."
                triggerClassName="text-xs md:h-9"
              />
            </div>

            {/* Message Textarea */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>متن پیامک</span>
                <span className="font-mono">
                  {smsStats.charsCount} کاراکتر (
                  {smsStats.partsCount} پیامک)
                </span>
              </div>
              <Textarea
                placeholder="متن پیامک ارسالی خود را اینجا بنویسید..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                rows={5}
                className="resize-none text-xs leading-relaxed"
              />
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>
                  باقیمانده در پیام جاری: {smsStats.charsRemainingInPart} کاراکتر
                </span>
                <span className="text-primary/80">
                  {smsStats.partsCount > 1 ? "پیامک چند بخشی" : "پیامک ۱ بخشی"}
                </span>
              </div>
            </div>

            {/* Scheduling Toggle */}
            <div className="rounded-lg border p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium">
                  <Checkbox
                    checked={isScheduled}
                    onCheckedChange={(checked) => setIsScheduled(Boolean(checked))}
                  />
                  <span>ارسال زمان‌بندی‌شده در آینده</span>
                </label>
                <Clock className="size-4 text-muted-foreground" />
              </div>

              {isScheduled && (
                <div className="space-y-2 pt-2 border-t">
                  <div className="space-y-1">
                    <label className="text-[11px] text-muted-foreground">تاریخ و ساعت ارسال</label>
                    <DateTimePicker
                      value={scheduledAt}
                      onChange={setScheduledAt}
                      placeholder="انتخاب تاریخ و ساعت ارسال..."
                      className="md:h-9 text-xs"
                    />
                  </div>
                  <p className="text-[10px] text-amber-600">
                    * حداقل زمان مجاز ۱ ساعت بعد و حداکثر ۳۶۵ روز در آینده می‌باشد.
                  </p>
                </div>
              )}
            </div>

            {/* Summary Box */}
            <div className="rounded-lg bg-muted/40 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">تعداد مخاطبان معتبر:</span>
                <span className="font-semibold">{validCount} نفر</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">تعداد بسته‌های ارسال:</span>
                <span className="font-semibold font-mono">{totalBatches} بسته (حداکثر ۱۰۰ تایی)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">هزینه تقریبی:</span>
                <span className="font-semibold">{estimatedCost.toLocaleString("fa-IR")} ریال</span>
              </div>
            </div>

            {/* Start Send Button */}
            <Button
              className="w-full flex items-center gap-2"
              onClick={handleStartSend}
              disabled={validCount === 0 || !messageText.trim()}
            >
              <Send className="size-4" />
              تأیید و شروع ارسال
            </Button>
          </Card>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ResponsiveDialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <ResponsiveDialogContent className="sm:max-w-md">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="flex items-center gap-2 text-base font-semibold">
              <AlertCircle className="size-5 text-primary" />
              تأیید نهایی و ارسال پیامک گروهی
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className="text-xs">
              لطفاً مشخصات کمپین را قبل از ارسال نهایی با دقت بررسی فرمایید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">عنوان کمپین:</span>
              <span className="font-semibold">{campaignTitle}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">تعداد مخاطبان معتبر:</span>
              <span className="font-semibold text-emerald-600">{validCount} شماره</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">بسته‌بندی ارسال:</span>
              <span className="font-mono">{totalBatches} بسته ({validCount} مخاطب)</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">خط ارسال:</span>
              <span className="font-mono font-medium">{selectedLine}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">زمان ارسال:</span>
              <span>
                {isScheduled && scheduledAt
                  ? `زمان‌بندی: ${formatJalali(scheduledAt, "yyyy/MM/dd - HH:mm")}`
                  : "ارسال فوری"}
              </span>
            </div>
            <div className="space-y-1 pt-1">
              <span className="text-muted-foreground">پیش‌نمایش متن:</span>
              <div className="rounded border bg-muted/20 p-2.5 text-xs leading-relaxed max-h-24 overflow-y-auto whitespace-pre-wrap">
                {messageText}
              </div>
            </div>
          </div>

          <ResponsiveDialogFooter className="gap-2 sm:justify-start">
            <Button
              type="button"
              onClick={handleConfirmSend}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              {isSubmitting ? "در حال ارسال بسته‌ها..." : "تأیید و ارسال قطعی"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowConfirmModal(false)}
              disabled={isSubmitting}
            >
              انصراف
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}
