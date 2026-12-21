"use client";

import * as React from "react";
import {
  Copy,
  Edit2,
  FileText,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import type { MessageTemplate } from "@/types";
import {
  createMessageTemplate,
  deleteMessageTemplate,
  getMessageTemplateById,
  getMessageTemplates,
  updateMessageTemplate,
} from "@/services/marketing-service";
import {
  calculateSMSStats,
  DYNAMIC_VARIABLES,
} from "@/modules/marketing/sms-helpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";

export function TemplateManagerTab() {
  const [templates, setTemplates] = React.useState<MessageTemplate[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [usageTypeFilter, setUsageTypeFilter] = React.useState("ALL");

  // Create / Edit modal state
  const [editingTemplate, setEditingTemplate] = React.useState<MessageTemplate | null>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [formTitle, setFormTitle] = React.useState("");
  const [formText, setFormText] = React.useState("");
  const [formDescription, setFormDescription] = React.useState("");
  const [formUsageType, setFormUsageType] = React.useState("GENERAL");
  const [saving, setSaving] = React.useState(false);

  // Fetch templates
  const fetchTemplates = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMessageTemplates(
        search || undefined,
        usageTypeFilter !== "ALL" ? usageTypeFilter : undefined,
      );
      setTemplates(data);
    } catch (err) {
      toast.error("خطا در بارگذاری قالب‌ها");
    } finally {
      setLoading(false);
    }
  }, [search, usageTypeFilter]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      void fetchTemplates();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchTemplates]);

  function handleOpenCreate() {
    setEditingTemplate(null);
    setFormTitle("");
    setFormText("");
    setFormDescription("");
    setFormUsageType("GENERAL");
    setIsModalOpen(true);
  }

  function handleOpenEdit(t: MessageTemplate) {
    setEditingTemplate(t);
    setFormTitle(t.title);
    setFormText(t.text);
    setFormDescription(t.description || "");
    setFormUsageType(t.usageType || "GENERAL");
    setIsModalOpen(true);
    void getMessageTemplateById(t.id).then((raw) => {
      setFormTitle(raw.title);
      setFormText(raw.text);
      setFormDescription(raw.description || "");
      setFormUsageType(raw.usageType || "GENERAL");
    }).catch(() => undefined);
  }

  function handleInsertVariable(placeholder: string) {
    setFormText((prev) => prev + " " + placeholder);
  }

  async function handleSaveTemplate() {
    if (!formTitle.trim()) {
      toast.error("عنوان قالب الزامی است");
      return;
    }
    if (!formText.trim()) {
      toast.error("متن قالب الزامی است");
      return;
    }

    setSaving(true);
    try {
      if (editingTemplate) {
        await updateMessageTemplate(editingTemplate.id, {
          title: formTitle.trim(),
          text: formText.trim(),
          description: formDescription.trim(),
          usageType: formUsageType,
        });
        toast.success("قالب با موفقیت ویرایش شد");
      } else {
        await createMessageTemplate({
          title: formTitle.trim(),
          text: formText.trim(),
          description: formDescription.trim(),
          usageType: formUsageType,
        });
        toast.success("قالب جدید با موفقیت ایجاد شد");
      }
      setIsModalOpen(false);
      void fetchTemplates();
    } catch (err: any) {
      toast.error(err?.message || "خطا در ذخیره قالب");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(t: MessageTemplate) {
    if (t.isDefault) {
      toast.error("قالب‌های پیش‌فرض سیستم قابل حذف نیستند");
      return;
    }
    if (!confirm(`آیا از حذف قالب «${t.title}» اطمینان دارید؟`)) return;

    try {
      await deleteMessageTemplate(t.id);
      toast.success("قالب حذف شد");
      void fetchTemplates();
    } catch (err: any) {
      toast.error(err?.message || "خطا در حذف قالب");
    }
  }

  const formStats = calculateSMSStats(formText);

  return (
    <div className="w-full space-y-4">
      {/* Search and Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute right-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              placeholder="جستجو در عنوان یا متن قالب..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pr-9 text-xs"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchTemplates()}
            className="text-xs flex items-center gap-1"
          >
            <RotateCcw className="size-3.5" />
            تازه‌سازی
          </Button>
        </div>

        <Button
          size="sm"
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 text-xs"
        >
          <Plus className="size-4" />
          قالب پیامک جدید
        </Button>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <div className="col-span-full py-12 text-center text-sm text-muted-foreground">
            در حال دریافت قالب‌ها...
          </div>
        ) : templates.length === 0 ? (
          <div className="col-span-full py-12 text-center text-sm text-muted-foreground">
            هیچ قالب پیامکی‌ای یافت نشد.
          </div>
        ) : (
          templates.map((t) => {
            const stats = calculateSMSStats(t.text);
            return (
              <Card
                key={t.id}
                className="flex flex-col justify-between p-4 transition-shadow hover:shadow-md border"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <FileText className="size-4 text-primary shrink-0" />
                        <h4 className="font-semibold text-sm line-clamp-1">{t.title}</h4>
                      </div>
                      {t.description && (
                        <p className="text-[11px] text-muted-foreground line-clamp-1">
                          {t.description}
                        </p>
                      )}
                    </div>
                    {t.isDefault && (
                      <Badge variant="secondary" className="text-[10px] shrink-0">
                        پیش‌فرض
                      </Badge>
                    )}
                  </div>

                  <div className="rounded-lg bg-muted/40 p-2.5 text-xs leading-relaxed text-foreground/90 whitespace-pre-wrap min-h-[72px]">
                    {t.text}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t pt-3 text-[11px] text-muted-foreground">
                  <span className="font-mono">
                    {stats.charsCount} کاراکتر ({stats.partsCount} بخش)
                  </span>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        navigator.clipboard.writeText(t.text);
                        toast.success("متن قالب در کلیپ‌بورد کپی شد");
                      }}
                      className="size-10 md:size-7"
                      title="کپی متن"
                    >
                      <Copy className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenEdit(t)}
                      className="size-10 md:size-7"
                      title="ویرایش"
                    >
                      <Edit2 className="size-3.5" />
                    </Button>
                    {!t.isDefault && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(t)}
                        className="size-10 md:size-7 text-destructive hover:bg-destructive/10"
                        title="حذف"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Create / Edit Dialog */}
      <ResponsiveDialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <ResponsiveDialogContent className="sm:max-w-xl">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle className="flex items-center gap-2 text-base font-semibold">
              <Sparkles className="size-5 text-primary" />
              {editingTemplate ? "ویرایش قالب پیامک" : "ساخت قالب پیامک جدید"}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className="text-xs">
              می‌توانید از متغیرهای پویا برای جایگزینی خودکار نام مشتری، اطلاعات ملک یا زمان قرار استفاده کنید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">عنوان قالب</label>
              <Input
                placeholder="مثال: یادآوری جلسه بازدید ملک"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">توضیحات اختیاری</label>
              <Input
                placeholder="توضیح مختصر درباره کاربرد این قالب..."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="text-xs"
              />
            </div>

            {/* Variable Insertion Pills */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                <Sparkles className="size-3 text-primary" />
                درج متغیرهای پویا (با کلیک درج می‌شوند):
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DYNAMIC_VARIABLES.map((v) => (
                  <button
                    key={v.placeholder}
                    type="button"
                    onClick={() => handleInsertVariable(v.placeholder)}
                    className="min-h-8 rounded bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary/20 md:min-h-0 md:px-2 md:py-0.5"
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <label className="font-medium">متن قالب</label>
                <span className="font-mono">
                  {formStats.charsCount} کاراکتر ({formStats.partsCount} پیامک)
                </span>
              </div>
              <Textarea
                placeholder="متن قالب را همراه با متغیرها بنویسید..."
                value={formText}
                onChange={(e) => setFormText(e.target.value)}
                rows={5}
                className="resize-none text-xs leading-relaxed"
              />
            </div>
          </div>

          <ResponsiveDialogFooter className="gap-2 sm:justify-start">
            <Button
              type="button"
              onClick={handleSaveTemplate}
              disabled={saving}
              className="text-xs"
            >
              {saving ? "در حال ذخیره..." : "ذخیره قالب"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={saving}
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
