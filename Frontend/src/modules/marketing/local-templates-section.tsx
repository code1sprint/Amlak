"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Plus,
  Power,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { UserRole } from "@/types";
import { useUserStore } from "@/store/user-store";
import {
  createLocalSMSTemplate,
  deleteLocalSMSTemplate,
  getLocalSMSTemplates,
  type LocalSMSTemplate,
  toggleLocalSMSTemplate,
  updateLocalSMSTemplate,
} from "@/services/marketing-service";
import { calculateSMSStats } from "@/modules/marketing/sms-helpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const MAX_LOCAL_TITLE_LEN = 60;
const MAX_LOCAL_BODY_LEN = 280;

interface LocalTemplatesSectionProps {
  selectedTemplateId: string;
  onSelectTemplate: (tpl: LocalSMSTemplate | null) => void;
}

export function LocalTemplatesSection({
  selectedTemplateId,
  onSelectTemplate,
}: LocalTemplatesSectionProps) {
  const currentUser = useUserStore((s) => s.currentUser);
  const isSuperAdmin = currentUser?.role === UserRole.SUPER_ADMIN;

  const [templates, setTemplates] = React.useState<LocalSMSTemplate[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("ALL");

  // Super-admin CRUD modal
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<LocalSMSTemplate | null>(null);
  const [formTitle, setFormTitle] = React.useState("");
  const [formBody, setFormBody] = React.useState("");
  const [formCategory, setFormCategory] = React.useState<"promo" | "seasonal">("promo");
  const [formActive, setFormActive] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const loadTemplates = React.useCallback(async () => {
    setLoading(true);
    try {
      const list = await getLocalSMSTemplates(
        search.trim() || undefined,
        categoryFilter !== "ALL" ? categoryFilter : undefined,
      );
      setTemplates(list ?? []);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "خطا در بارگذاری قالب‌های محلی",
      );
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      void loadTemplates();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadTemplates]);

  function openCreate() {
    setEditing(null);
    setFormTitle("");
    setFormBody("");
    setFormCategory("promo");
    setFormActive(true);
    setModalOpen(true);
  }

  function openEdit(t: LocalSMSTemplate) {
    setEditing(t);
    setFormTitle(t.title);
    setFormBody(t.body);
    setFormCategory(t.category);
    setFormActive(t.isActive);
    setModalOpen(true);
  }

  async function handleSave() {
    const title = formTitle.trim();
    const body = formBody.trim();
    if (title.length < 2 || title.length > MAX_LOCAL_TITLE_LEN) {
      toast.error(`عنوان قالب باید بین ۲ تا ${MAX_LOCAL_TITLE_LEN} کاراکتر باشد`);
      return;
    }
    if (body.length < 5 || body.length > MAX_LOCAL_BODY_LEN) {
      toast.error(`متن قالب باید بین ۵ تا ${MAX_LOCAL_BODY_LEN} کاراکتر باشد`);
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const updated = await updateLocalSMSTemplate(editing.id, {
          title,
          body,
          category: formCategory,
          isActive: formActive,
        });
        toast.success("قالب محلی با موفقیت ویرایش شد");
        if (selectedTemplateId === updated.id) {
          onSelectTemplate(updated.isActive ? updated : null);
        }
      } else {
        await createLocalSMSTemplate({
          title,
          body,
          category: formCategory,
          isActive: formActive,
        });
        toast.success("قالب محلی جدید ایجاد شد");
      }
      setModalOpen(false);
      void loadTemplates();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "خطا در ذخیره قالب");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(t: LocalSMSTemplate) {
    try {
      const updated = await toggleLocalSMSTemplate(t.id, !t.isActive);
      toast.success(updated.isActive ? "قالب فعال شد" : "قالب غیرفعال شد");
      if (selectedTemplateId === updated.id && !updated.isActive) {
        onSelectTemplate(null);
      }
      void loadTemplates();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "خطا در تغییر وضعیت قالب");
    }
  }

  async function handleDelete(t: LocalSMSTemplate) {
    if (!confirm(`آیا از حذف قالب «${t.title}» اطمینان دارید؟`)) return;
    try {
      await deleteLocalSMSTemplate(t.id);
      toast.success("قالب محلی حذف شد");
      if (selectedTemplateId === t.id) {
        onSelectTemplate(null);
      }
      void loadTemplates();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "خطا در حذف قالب");
    }
  }

  const smsStats = calculateSMSStats(formBody);

  return (
    <div className="space-y-3">
      {/* Note */}
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
        این قالب‌ها متن‌های تبلیغاتی عمومی بدون نام مشتری هستند و از طریق وب‌سرویس نظیربه‌نظیر ارسال می‌شوند. ارسال در بازه ساعت ۸ الی ۲۲ انجام می‌شود.
      </div>

      {/* Search, category filter, and Super Admin Add button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-1 items-center gap-2 min-w-[200px]">
          <div className="relative flex-1">
            <Search className="absolute right-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <Input
              placeholder="جستجو در قالب‌های محلی..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pr-8 h-8 text-xs"
            />
          </div>
          <div className="flex items-center gap-1 rounded-lg border bg-muted/30 p-0.5 text-[11px]">
            {[
              { id: "ALL", label: "همه" },
              { id: "promo", label: "تبلیغاتی" },
              { id: "seasonal", label: "مناسبتی" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={cn(
                  "rounded-md px-2 py-1 transition-colors",
                  categoryFilter === cat.id
                    ? "bg-background font-medium shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {isSuperAdmin && (
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="h-8 text-xs gap-1"
          >
            <Plus className="size-3.5" />
            قالب محلی جدید
          </Button>
        )}
      </div>

      {/* Templates list */}
      <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
        {loading ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
            در حال بارگذاری قالب‌های محلی...
          </div>
        ) : templates.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
            قالبی یافت نشد.
          </div>
        ) : (
          templates.map((tpl) => {
            const isSelected = selectedTemplateId === tpl.id;
            const stats = calculateSMSStats(tpl.body);
            return (
              <div
                key={tpl.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (!tpl.isActive) {
                    toast.error("این قالب غیرفعال است");
                    return;
                  }
                  onSelectTemplate(isSelected ? null : tpl);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (tpl.isActive) {
                      onSelectTemplate(isSelected ? null : tpl);
                    }
                  }
                }}
                className={cn(
                  "rounded-xl border p-3 transition-all cursor-pointer space-y-1.5",
                  isSelected
                    ? "border-primary bg-primary/[0.06] ring-1 ring-primary/30"
                    : "hover:bg-muted/40",
                  !tpl.isActive && "opacity-60",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {isSelected && (
                      <CheckCircle2 className="size-4 text-primary shrink-0" />
                    )}
                    <span className="text-xs font-semibold">{tpl.title}</span>
                    <Badge
                      variant={tpl.category === "seasonal" ? "default" : "secondary"}
                      className="text-[10px]"
                    >
                      {tpl.category === "seasonal" ? "مناسبتی" : "تبلیغاتی"}
                    </Badge>
                    {!tpl.isActive && (
                      <Badge variant="destructive" className="text-[10px]">
                        غیرفعال
                      </Badge>
                    )}
                  </div>

                  {isSuperAdmin && (
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        title={tpl.isActive ? "غیرفعال کردن" : "فعال کردن"}
                        onClick={() => void handleToggle(tpl)}
                      >
                        <Power
                          className={cn(
                            "size-3.5",
                            tpl.isActive ? "text-emerald-600" : "text-muted-foreground",
                          )}
                        />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        title="ویرایش"
                        onClick={() => openEdit(tpl)}
                      >
                        <Edit2 className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6 text-destructive hover:text-destructive"
                        title="حذف"
                        onClick={() => void handleDelete(tpl)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-foreground/90 whitespace-pre-wrap">
                  {tpl.body}
                </p>

                <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-0.5">
                  <span>
                    {stats.charsCount} کاراکتر ({stats.partsCount} پیامک)
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Super Admin Create/Edit Modal */}
      {isSuperAdmin && (
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base">
                <Sparkles className="size-4 text-primary" />
                {editing ? "ویرایش قالب محلی" : "ایجاد قالب محلی جدید"}
              </DialogTitle>
              <DialogDescription className="text-xs">
                قالب‌های محلی برای ارسال تبلیغاتی عمومی استفاده می‌شوند و نباید شامل کد HTML یا متغیر نام مشتری باشند.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <label className="font-medium">عنوان قالب *</label>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {formTitle.length}/{MAX_LOCAL_TITLE_LEN}
                  </span>
                </div>
                <Input
                  value={formTitle}
                  maxLength={MAX_LOCAL_TITLE_LEN}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="مثال: معرفی فایل‌های جدید"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-medium">دسته‌بندی</label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={formCategory === "promo" ? "default" : "outline"}
                    onClick={() => setFormCategory("promo")}
                    className="text-xs h-8"
                  >
                    تبلیغاتی (promo)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={formCategory === "seasonal" ? "default" : "outline"}
                    onClick={() => setFormCategory("seasonal")}
                    className="text-xs h-8"
                  >
                    مناسبتی (seasonal)
                  </Button>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <label className="font-medium">متن پیامک *</label>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {smsStats.charsCount}/{MAX_LOCAL_BODY_LEN} کاراکتر • {smsStats.partsCount} بخش پیامک
                  </span>
                </div>
                <Textarea
                  value={formBody}
                  maxLength={MAX_LOCAL_BODY_LEN}
                  onChange={(e) => setFormBody(e.target.value)}
                  rows={4}
                  placeholder="متن پیامک تبلیغاتی..."
                  className="text-xs leading-relaxed"
                />
                {smsStats.charsCount > 70 && (
                  <p className="flex items-center gap-1 text-[11px] text-amber-600">
                    <AlertTriangle className="size-3.5 shrink-0" />
                    متن بیش از ۷۰ کاراکتر است و به صورت {smsStats.partsCount} پیامک محاسبه می‌شود.
                  </p>
                )}
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <Checkbox
                  checked={formActive}
                  onCheckedChange={(c) => setFormActive(Boolean(c))}
                />
                <span>قالب فعال باشد</span>
              </label>
            </div>

            <DialogFooter className="gap-2 sm:justify-start">
              <Button type="button" onClick={() => void handleSave()} disabled={saving}>
                {saving ? "در حال ذخیره..." : "ذخیره قالب"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                انصراف
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
