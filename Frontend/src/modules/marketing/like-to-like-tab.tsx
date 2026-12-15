"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Layers,
  Radio,
  Search,
  Send,
  Sparkles,
  Trash2,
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
  sendLikeToLikeCampaign,
} from "@/services/marketing-service";
import {
  calculateSMSStats,
  replaceDynamicVariables,
} from "@/modules/marketing/sms-helpers";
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

interface RecipientRow {
  customerId: string;
  customerName: string;
  mobile: string;
  role?: string;
  marketingOptOut?: boolean;
  messageText: string;
  isValid: boolean;
}

export function LikeToLikeTab({ onSuccess }: { onSuccess?: () => void }) {
  const router = useRouter();

  // Selected CRM customers
  const [recipients, setRecipients] = React.useState<RecipientRow[]>([]);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());

  // Available lines & templates
  const [templates, setTemplates] = React.useState<MessageTemplate[]>([]);
  const [lines, setLines] = React.useState<string[]>([]);
  const [selectedLine, setSelectedLine] = React.useState<string>("");
  const [selectedTemplateId, setSelectedTemplateId] = React.useState<string>("");

  // Campaign info
  const [campaignTitle, setCampaignTitle] = React.useState("کمپین پیام‌های اختصاصی");
  const [isScheduled, setIsScheduled] = React.useState(false);
  const [scheduledAt, setScheduledAt] = React.useState<Date | undefined>(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2, 0, 0, 0);
    return d;
  });

  // CRM Customer Picker Modal
  const [showPickerModal, setShowPickerModal] = React.useState(false);
  const [crmCustomers, setCrmCustomers] = React.useState<Customer[]>([]);
  const [loadingCrm, setLoadingCrm] = React.useState(false);
  const [crmSearch, setCrmSearch] = React.useState("");
  const [crmRoleFilter, setCrmRoleFilter] = React.useState("ALL");
  const [pickerSelectedIds, setPickerSelectedIds] = React.useState<Set<string>>(new Set());

  // Batch / Quick Copy Modal
  const [copySourceText, setCopySourceText] = React.useState("");
  const [showCopyModal, setShowCopyModal] = React.useState(false);

  // Confirmation & Sending
  const [showConfirmModal, setShowConfirmModal] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Search inside existing recipient rows
  const [rowSearch, setRowSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const pageSize = 20;

  const lineOptions: SelectOption[] = React.useMemo(
    () => lines.map((ln) => ({ value: ln, label: ln })),
    [lines],
  );

  const templateOptions: SelectOption[] = React.useMemo(
    () => templates.map((tpl) => ({ value: tpl.id, label: tpl.title })),
    [templates],
  );

  const crmRoleOptions: SelectOption[] = React.useMemo(
    () => [
      { value: "ALL", label: "همه نقش‌ها" },
      ...Object.values(CustomerRole).map((r) => ({
        value: r,
        label: CUSTOMER_ROLE_LABELS[r],
      })),
    ],
    [],
  );

  // Load templates & lines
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
        console.error("Error loading templates/lines:", err);
      }
    }
    void loadData();
  }, []);

  // Fetch CRM customers when picker modal is open
  React.useEffect(() => {
    if (!showPickerModal) return;
    async function fetchCRM() {
      setLoadingCrm(true);
      try {
        const res = await getCustomers({
          limit: 1000,
          search: crmSearch || undefined,
        });
        setCrmCustomers(res.data);
      } catch (err) {
        toast.error("خطا در بارگذاری مشتریان");
      } finally {
        setLoadingCrm(false);
      }
    }
    const timer = setTimeout(() => void fetchCRM(), 300);
    return () => clearTimeout(timer);
  }, [showPickerModal, crmSearch]);

  // Add selected customers from picker into recipients list
  function handleAddFromPicker() {
    const toAdd = crmCustomers.filter((c) => pickerSelectedIds.has(c.id));
    const currentMap = new Map(recipients.map((r) => [r.customerId, r]));

    for (const c of toAdd) {
      if (!currentMap.has(c.id)) {
        const raw = (c.mobile || "").trim();
        const isValid = /^(09|9)[0-9]{9}$/.test(raw.replace(/[^\d]/g, ""));
        const role = c.roles && c.roles.length > 0 ? CUSTOMER_ROLE_LABELS[c.roles[0]] : "";

        // Default template text if template selected
        let initialText = "";
        const tpl = templates.find((t) => t.id === selectedTemplateId);
        if (tpl) {
          const { text } = replaceDynamicVariables(tpl.text, {
            customerName: c.name,
            mobile: c.mobile,
          });
          initialText = text;
        }

        currentMap.set(c.id, {
          customerId: c.id,
          customerName: c.name,
          mobile: c.mobile,
          role,
          marketingOptOut: c.marketingOptOut,
          messageText: initialText,
          isValid,
        });
      }
    }

    const updated = Array.from(currentMap.values());
    setRecipients(updated);
    // select all newly added
    setSelectedIds(new Set(updated.map((r) => r.customerId)));
    setShowPickerModal(false);
    toast.success(`${toAdd.length} مشتری به لیست نظیر به نظیر اضافه شد`);
  }

  // Apply template to all or selected recipients with dynamic variables
  function handleApplyTemplateToRecipients(tplId: string) {
    setSelectedTemplateId(tplId);
    if (!tplId) return;

    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;

    let appliedCount = 0;
    const updated = recipients.map((r) => {
      // If items selected, apply only to selected; otherwise apply to all
      if (selectedIds.size > 0 && !selectedIds.has(r.customerId)) {
        return r;
      }
      const { text } = replaceDynamicVariables(tpl.text, {
        customerName: r.customerName,
        mobile: r.mobile,
      });
      appliedCount++;
      return {
        ...r,
        messageText: text,
      };
    });

    setRecipients(updated);
    toast.success(`قالب «${tpl.title}» با متغیرهای اختصاصی برای ${appliedCount} مشتری اعمال شد`);
  }

  // Update text of single recipient
  function handleTextChange(customerId: string, text: string) {
    setRecipients((prev) =>
      prev.map((r) => (r.customerId === customerId ? { ...r, messageText: text } : r)),
    );
  }

  // Remove single recipient
  function handleRemove(customerId: string) {
    setRecipients((prev) => prev.filter((r) => r.customerId !== customerId));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(customerId);
      return next;
    });
  }

  // Copy text to all selected recipients
  function handleApplyCopyText() {
    if (!copySourceText.trim()) {
      toast.error("متن نمی‌تواند خالی باشد");
      return;
    }
    setRecipients((prev) =>
      prev.map((r) => {
        if (selectedIds.has(r.customerId)) {
          return { ...r, messageText: copySourceText };
        }
        return r;
      }),
    );
    setShowCopyModal(false);
    toast.success(`متن برای ${selectedIds.size} مخاطب کپی شد`);
  }

  // Selection toggle
  function handleToggleRow(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleToggleSelectAll() {
    if (selectedIds.size === recipients.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(recipients.map((r) => r.customerId)));
    }
  }

  // Filtered rows for pagination & search
  const filteredRows = React.useMemo(() => {
    return recipients.filter((r) => {
      if (rowSearch) {
        const q = rowSearch.toLowerCase();
        return (
          r.customerName.toLowerCase().includes(q) ||
          r.mobile.includes(q) ||
          r.messageText.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [recipients, rowSearch]);

  const totalPages = Math.ceil(filteredRows.length / pageSize) || 1;
  const pageRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);

  // Selected actionable recipients
  const selectedRecipients = recipients.filter((r) => selectedIds.has(r.customerId));
  const validSelected = selectedRecipients.filter((r) => r.isValid && r.messageText.trim() !== "");
  const totalBatches = Math.ceil(validSelected.length / 100) || 1;

  // Start send validation
  function handleStartSend() {
    if (!campaignTitle.trim()) {
      toast.error("لطفاً عنوان کمپین را وارد کنید");
      return;
    }
    if (!selectedLine) {
      toast.error("لطفاً شماره خط ارسال را انتخاب کنید");
      return;
    }
    if (selectedRecipients.length === 0) {
      toast.error("حداقل یک مخاطب برای ارسال انتخاب کنید");
      return;
    }
    if (validSelected.length === 0) {
      toast.error("هیچ مخاطب معتبری با متن پیامک مشخص برای ارسال وجود ندارد");
      return;
    }

    if (isScheduled) {
      if (!scheduledAt) {
        toast.error("لطفاً تاریخ و ساعت زمان‌بندی را مشخص کنید");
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

  // Execute like-to-like sending
  async function handleConfirmSend() {
    setIsSubmitting(true);
    try {
      let sendDateTimeUnix: number | null = null;
      if (isScheduled && scheduledAt) {
        sendDateTimeUnix = Math.floor(scheduledAt.getTime() / 1000);
      }

      const payload = validSelected.map((r) => ({
        customerId: r.customerId,
        customerName: r.customerName,
        mobile: r.mobile,
        messageText: r.messageText.trim(),
      }));

      const res = await sendLikeToLikeCampaign({
        title: campaignTitle.trim(),
        lineNumber: selectedLine,
        templateId: selectedTemplateId || undefined,
        recipients: payload,
        sendDateTime: sendDateTimeUnix,
      });

      toast.success(
        isScheduled
          ? "کمپین نظیر به نظیر زمان‌بندی شد"
          : `ارسال نظیر به نظیر با موفقیت انجام شد (${res.campaign.acceptedCount} پیامک پذیرفته شد)`,
      );
      setShowConfirmModal(false);
      onSuccess?.();
      router.push(`/marketing/campaigns/${res.campaign.id}`);
    } catch (err: any) {
      toast.error(err?.message || "خطا در ارسال پیام‌های نظیر به نظیر");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Header banner */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/[0.08] via-primary/[0.03] to-background p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-inner">
              <Radio className="size-5" />
            </div>
            <div>
              <h2 className="font-heading text-sm font-semibold sm:text-base text-foreground">
                ارسال نظیر به نظیر (پیام اختصاصی)
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                ارسال پیامک اختصاصی و متناسب با نام و ویژگی‌های هر مشتری در بسته‌های حداکثر ۱۰۰ تایی.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => setShowPickerModal(true)}
              className="gap-1.5 text-xs"
            >
              <Users className="size-3.5" />
              افزودن مشتریان از CRM
            </Button>
            {recipients.length > 0 && selectedIds.size > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowCopyModal(true)}
                className="gap-1.5 text-xs"
              >
                <Copy className="size-3.5" />
                کپی متن یکسان به انتخاب‌شده‌ها
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Control bar */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">عنوان کمپین</label>
            <Input
              value={campaignTitle}
              onChange={(e) => setCampaignTitle(e.target.value)}
              className="text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">خط ارسال پیامک</label>
            <SelectField
              value={selectedLine}
              onValueChange={(val) => setSelectedLine(val || "")}
              options={lineOptions}
              placeholder="انتخاب خط"
              triggerClassName="text-xs font-mono md:h-9"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">
              جایگزینی متغیرها از قالب
            </label>
            <SelectField
              value={selectedTemplateId}
              onValueChange={(val) => handleApplyTemplateToRecipients(val || "")}
              options={templateOptions}
              placeholder="انتخاب قالب شخصی‌سازی..."
              triggerClassName="text-xs md:h-9"
            />
          </div>

          <div className="flex items-end">
            <Button
              className="w-full flex items-center justify-center gap-2"
              onClick={handleStartSend}
              disabled={validSelected.length === 0}
            >
              <Send className="size-4" />
              ارسال ({validSelected.length} مخاطب)
            </Button>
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
              <div className="max-w-xs space-y-1">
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
      </Card>

      {/* Recipients Table */}
      <Card className="p-4">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold">لیست مخاطبان کمپین</span>
            <Badge variant="secondary" className="text-xs">
              {recipients.length} مخاطب
            </Badge>
            {selectedIds.size > 0 && (
              <Badge variant="outline" className="text-xs text-primary">
                {selectedIds.size} نفر انتخاب شده
              </Badge>
            )}
          </div>

          <div className="w-full sm:w-64">
            <Input
              placeholder="جستجو در لیست..."
              value={rowSearch}
              onChange={(e) => {
                setRowSearch(e.target.value);
                setPage(1);
              }}
              className="text-xs md:h-8"
            />
          </div>
        </div>

        {recipients.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground space-y-2">
            <p>هنوز هیچ مخاطبی به این کمپین اضافه نشده است.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPickerModal(true)}
              className="text-xs"
            >
              افزودن مشتریان از CRM
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-2.5 md:hidden">
              {pageRows.map((r) => {
                const isChecked = selectedIds.has(r.customerId);
                const stats = calculateSMSStats(r.messageText);
                return (
                  <div
                    key={r.customerId}
                    className={cn(
                      "space-y-2.5 rounded-lg border p-3 text-xs",
                      isChecked ? "border-primary/40 bg-primary/5" : "bg-card",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex min-w-0 flex-1 items-start gap-2.5">
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={() => handleToggleRow(r.customerId)}
                          className="mt-0.5"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5 font-medium">
                            <span className="truncate">{r.customerName}</span>
                            {r.marketingOptOut && (
                              <Badge
                                variant="outline"
                                className="border-rose-300 text-[9px] text-rose-600"
                              >
                                انصراف
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                            <span dir="ltr">{r.mobile}</span>
                            {!r.isValid && (
                              <span className="text-[10px] text-destructive">(نامعتبر)</span>
                            )}
                            {r.role ? <span>• {r.role}</span> : null}
                          </div>
                        </div>
                      </label>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemove(r.customerId)}
                        aria-label={`حذف ${r.customerName}`}
                        className="size-10 shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    <Textarea
                      value={r.messageText}
                      onChange={(e) => handleTextChange(r.customerId, e.target.value)}
                      placeholder="متن پیامک این مشتری..."
                      rows={3}
                      className="resize-none leading-relaxed"
                    />
                    <div className="text-end font-mono text-[11px] text-muted-foreground">
                      {stats.charsCount} کاراکتر / {stats.partsCount} پیام
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden overflow-x-auto rounded-lg border md:block">
              <table className="w-full text-right text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-b">
                  <tr>
                    <th className="p-3 w-10 text-center">
                      <Checkbox
                        checked={selectedIds.size === recipients.length && recipients.length > 0}
                        onCheckedChange={handleToggleSelectAll}
                      />
                    </th>
                    <th className="p-3">نام مشتری</th>
                    <th className="p-3">شماره همراه</th>
                    <th className="p-3">نقش</th>
                    <th className="p-3 min-w-[320px]">متن اختصاصی پیامک</th>
                    <th className="p-3 w-28 text-center">کاراکتر / بخش</th>
                    <th className="p-3 w-16 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pageRows.map((r) => {
                    const isChecked = selectedIds.has(r.customerId);
                    const stats = calculateSMSStats(r.messageText);
                    return (
                      <tr
                        key={r.customerId}
                        className={cn(
                          "transition-colors",
                          isChecked ? "bg-primary/5" : "hover:bg-muted/30",
                        )}
                      >
                        <td className="p-3 text-center">
                          <Checkbox
                            checked={isChecked}
                            onCheckedChange={() => handleToggleRow(r.customerId)}
                          />
                        </td>
                        <td className="p-3 font-medium whitespace-nowrap">
                          {r.customerName}
                          {r.marketingOptOut && (
                            <Badge
                              variant="outline"
                              className="mr-1.5 border-rose-300 text-[9px] text-rose-600"
                            >
                              انصراف
                            </Badge>
                          )}
                        </td>
                        <td className="p-3 font-mono whitespace-nowrap">
                          {r.mobile}
                          {!r.isValid && (
                            <span className="mr-1 text-[10px] text-destructive">
                              (نامعتبر)
                            </span>
                          )}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="text-muted-foreground">{r.role || "—"}</span>
                        </td>
                        <td className="p-3">
                          <Textarea
                            value={r.messageText}
                            onChange={(e) => handleTextChange(r.customerId, e.target.value)}
                            placeholder="متن پیامک این مشتری..."
                            rows={2}
                            className="resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="p-3 text-center font-mono text-[11px] whitespace-nowrap text-muted-foreground">
                          {stats.charsCount} / {stats.partsCount} پیام
                        </td>
                        <td className="p-3 text-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemove(r.customerId)}
                            className="size-10 md:size-7 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  نمایش {(page - 1) * pageSize + 1} تا{" "}
                  {Math.min(page * pageSize, filteredRows.length)} از {filteredRows.length} مخاطب
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="md:h-7 text-xs"
                  >
                    قبلی
                  </Button>
                  <span className="px-2 font-mono">
                    {page} از {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="md:h-7 text-xs"
                  >
                    بعدی
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* CRM Customer Picker Modal */}
      <ResponsiveDialog open={showPickerModal} onOpenChange={setShowPickerModal}>
        <ResponsiveDialogContent className="flex max-h-[85dvh] flex-col sm:max-w-2xl">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="flex items-center gap-2 text-base font-semibold">
              <Users className="size-5 text-primary" />
              انتخاب مشتریان از CRM
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className="text-xs">
              مشتریان موردنظر خود را جهت ارسال پیام اختصاصی انتخاب کنید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <div className="my-2 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-3.5 size-4 text-muted-foreground md:top-2.5" />
              <Input
                placeholder="جستجو با نام، شماره، یا یادداشت..."
                value={crmSearch}
                onChange={(e) => setCrmSearch(e.target.value)}
                className="pr-9"
              />
            </div>
            <SelectField
              value={crmRoleFilter}
              onValueChange={(val) => setCrmRoleFilter(val || "ALL")}
              options={crmRoleOptions}
              placeholder="نقش"
              triggerClassName="w-full sm:w-40"
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto space-y-1.5 border rounded-lg p-2 max-h-[400px]">
            {loadingCrm ? (
              <div className="py-8 text-center text-xs text-muted-foreground">در حال دریافت مشتریان...</div>
            ) : crmCustomers.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">مشتری‌ای یافت نشد.</div>
            ) : (
              crmCustomers.map((c) => {
                const isSelected = pickerSelectedIds.has(c.id);
                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      setPickerSelectedIds((prev) => {
                        const next = new Set(prev);
                        if (next.has(c.id)) next.delete(c.id);
                        else next.add(c.id);
                        return next;
                      });
                    }}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center justify-between rounded p-2 text-xs transition-colors",
                      isSelected ? "bg-primary/10 border-primary" : "hover:bg-muted/40 border border-transparent",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => {
                          setPickerSelectedIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(c.id)) next.delete(c.id);
                            else next.add(c.id);
                            return next;
                          });
                        }}
                      />
                      <div>
                        <span className="font-medium text-foreground">{c.name}</span>
                        <span className="block text-[11px] text-muted-foreground font-mono">{c.mobile}</span>
                      </div>
                    </div>
                    {c.marketingOptOut && (
                      <Badge variant="outline" className="border-rose-400 text-[10px] text-rose-600">
                        انصراف پیامک
                      </Badge>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <ResponsiveDialogFooter className="gap-2 sm:justify-between pt-3">
            <span className="text-xs text-muted-foreground self-center">
              {pickerSelectedIds.size} نفر انتخاب شده
            </span>
            <div className="flex w-full gap-2 sm:w-auto [&>button]:flex-1 sm:[&>button]:flex-initial">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPickerModal(false)}
                className="text-xs"
              >
                انصراف
              </Button>
              <Button
                type="button"
                onClick={handleAddFromPicker}
                disabled={pickerSelectedIds.size === 0}
                className="text-xs"
              >
                افزودن به لیست ({pickerSelectedIds.size} نفر)
              </Button>
            </div>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      {/* Copy Text Dialog */}
      <ResponsiveDialog open={showCopyModal} onOpenChange={setShowCopyModal}>
        <ResponsiveDialogContent className="sm:max-w-md">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="flex items-center gap-2 text-base font-semibold">
              <Copy className="size-5 text-primary" />
              کپی متن یکسان برای انتخاب‌شده‌ها
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className="text-xs">
              متن زیر برای {selectedIds.size} مشتری انتخاب‌شده اعمال خواهد شد.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <Textarea
            value={copySourceText}
            onChange={(e) => setCopySourceText(e.target.value)}
            placeholder="متن پیامک موردنظر را بنویسید..."
            rows={4}
            className="text-xs leading-relaxed"
          />

          <ResponsiveDialogFooter className="gap-2 sm:justify-start">
            <Button type="button" onClick={handleApplyCopyText} className="text-xs">
              اعمال متن
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCopyModal(false)}
              className="text-xs"
            >
              انصراف
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      {/* Final Confirm Send Modal */}
      <ResponsiveDialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <ResponsiveDialogContent className="sm:max-w-md">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="flex items-center gap-2 text-base font-semibold">
              <AlertCircle className="size-5 text-primary" />
              تأیید نهایی ارسال نظیر به نظیر
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className="text-xs">
              مشخصات بسته و پیام‌های اختصاصی را بررسی فرمایید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">عنوان کمپین:</span>
              <span className="font-semibold">{campaignTitle}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">تعداد پیامک‌های اختصاصی:</span>
              <span className="font-semibold text-emerald-600">{validSelected.length} پیامک</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">تعداد بسته‌های ارسال:</span>
              <span className="font-mono">{totalBatches} بسته (حداکثر ۱۰۰ تایی)</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">خط ارسال:</span>
              <span className="font-mono">{selectedLine}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">زمان ارسال:</span>
              <span>
                {isScheduled && scheduledAt
                  ? `زمان‌بندی: ${formatJalali(scheduledAt, "yyyy/MM/dd - HH:mm")}`
                  : "ارسال فوری"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              * در این روش، هر مشتری پیام اختصاصی خود را بر اساس سطر جدول دریافت خواهد کرد.
            </p>
          </div>

          <ResponsiveDialogFooter className="gap-2 sm:justify-start">
            <Button
              type="button"
              onClick={handleConfirmSend}
              disabled={isSubmitting}
              className="w-full sm:w-auto text-xs"
            >
              {isSubmitting ? "در حال ارسال بسته‌ها..." : "تأیید و ارسال قطعی"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowConfirmModal(false)}
              disabled={isSubmitting}
              className="text-xs"
            >
              انصراف
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}
