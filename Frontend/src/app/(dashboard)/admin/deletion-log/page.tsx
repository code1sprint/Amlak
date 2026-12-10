"use client";

import * as React from "react";
import { RefreshCcwIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import {
  ConfirmDialog,
  EmptyState,
  ListSkeleton,
  PageHeader,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { USER_ROLE_LABELS } from "@/constants";
import {
  adminHardDeleteItem,
  adminRecoverItem,
  getDeletionLog,
  type TrashEntityType,
  type TrashItem,
} from "@/services/trash-service";
import { formatDate } from "@/utils/format";
import type { UserRole } from "@/types";

const ENTITY_LABELS: Record<TrashEntityType | "all", string> = {
  all: "همه",
  property: "املاک",
  deal: "معاملات",
  customer: "مشتریان",
};

function entityLabel(t: TrashEntityType) {
  return ENTITY_LABELS[t] ?? t;
}

function roleLabel(role: string) {
  return USER_ROLE_LABELS[role as UserRole] ?? role;
}

export default function DeletionLogPage() {
  const [items, setItems] = React.useState<TrashItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<TrashEntityType | "all">("all");
  const [recoverTarget, setRecoverTarget] = React.useState<TrashItem | null>(
    null,
  );
  const [hardDeleteTarget, setHardDeleteTarget] =
    React.useState<TrashItem | null>(null);
  const [keepOriginalOwner, setKeepOriginalOwner] = React.useState(true);
  const [visibility, setVisibility] = React.useState<"draft" | "public">(
    "draft",
  );
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDeletionLog({
        entityType: filter === "all" ? "" : filter,
        page: 1,
        limit: 100,
      });
      setItems(res.data ?? []);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "بارگذاری لاگ حذف ناموفق بود",
      );
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  React.useEffect(() => {
    void load();
  }, [load]);

  function openRecover(item: TrashItem) {
    setKeepOriginalOwner(true);
    setVisibility("draft");
    setRecoverTarget(item);
  }

  async function handleRecover() {
    if (!recoverTarget) return;
    setBusy(true);
    try {
      await adminRecoverItem(recoverTarget.entityType, recoverTarget.id, {
        keepOriginalOwner,
        visibility,
      });
      toast.success("بازیابی انجام شد");
      setRecoverTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "بازیابی ناموفق بود");
    } finally {
      setBusy(false);
    }
  }

  async function handleHardDelete() {
    if (!hardDeleteTarget) return;
    setBusy(true);
    try {
      await adminHardDeleteItem(
        hardDeleteTarget.entityType,
        hardDeleteTarget.id,
      );
      toast.success("از پایگاه داده حذف شد");
      setHardDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "حذف کامل ناموفق بود");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="لاگ حذف دیگران"
        description="فایل‌هایی که نقش‌های دیگر حذف کرده‌اند — بازیابی با انتخاب مالک و وضعیت، یا حذف کامل از دیتابیس."
      />

      <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
        {(Object.keys(ENTITY_LABELS) as Array<TrashEntityType | "all">).map(
          (key) => (
            <Button
              key={key}
              size="sm"
              variant={filter === key ? "default" : "outline"}
              onClick={() => setFilter(key)}
            >
              {ENTITY_LABELS[key]}
            </Button>
          ),
        )}
      </div>

      {loading ? (
        <ListSkeleton items={5} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Trash2Icon}
          title="موردی در لاگ حذف نیست"
          description="حذف‌های سایر کاربران اینجا نمایش داده می‌شود."
        />
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {items.map((item) => (
            <li
              key={`${item.entityType}-${item.id}`}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{entityLabel(item.entityType)}</Badge>
                  {item.userPurgedAt ? (
                    <Badge variant="outline">از سطل کاربر پاک شده</Badge>
                  ) : (
                    <Badge variant="outline">در سطل کاربر</Badge>
                  )}
                  <span className="font-medium">{item.title}</span>
                  {item.code ? (
                    <span className="text-xs text-muted-foreground">
                      {item.code}
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground">
                  {item.deletedByName || "نامشخص"} (
                  {roleLabel(item.deletedByRole)}) در{" "}
                  {formatDate(item.deletedAt)} حذف کرد
                </p>
              </div>
              <div className="flex gap-2 [&>button]:flex-1 sm:[&>button]:flex-initial">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openRecover(item)}
                >
                  <RefreshCcwIcon className="size-4" />
                  بازیابی
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setHardDeleteTarget(item)}
                >
                  <Trash2Icon className="size-4" />
                  حذف کامل
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ResponsiveDialog
        open={!!recoverTarget}
        onOpenChange={(open) => {
          if (!open) setRecoverTarget(null);
        }}
      >
        <ResponsiveDialogContent>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>بازیابی «{recoverTarget?.title}»</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          <div className="max-h-[min(54vh,calc(100dvh-13.5rem))] space-y-4 overflow-y-auto py-2 pr-1">
            <div className="space-y-2">
              <Label>ثبت‌کننده / مالک</Label>
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={keepOriginalOwner}
                    onChange={() => setKeepOriginalOwner(true)}
                  />
                  همان نام و ثبت‌کننده قبلی
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={!keepOriginalOwner}
                    onChange={() => setKeepOriginalOwner(false)}
                  />
                  انتقال به نام مدیر ارشد
                </label>
              </div>
            </div>
            <div className="space-y-2">
              <Label>وضعیت نمایش</Label>
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={visibility === "draft"}
                    onChange={() => setVisibility("draft")}
                  />
                  پیش‌نویس — فقط مدیر ارشد ببیند
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={visibility === "public"}
                    onChange={() => setVisibility("public")}
                  />
                  عمومی — قابل مشاهده برای نقش‌های مجاز
                </label>
              </div>
            </div>
          </div>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={() => setRecoverTarget(null)}>
              انصراف
            </Button>
            <Button disabled={busy} onClick={() => void handleRecover()}>
              {busy ? "..." : "تأیید بازیابی"}
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <ConfirmDialog
        open={!!hardDeleteTarget}
        onCancel={() => setHardDeleteTarget(null)}
        onConfirm={() => void handleHardDelete()}
        variant="danger"
        title="حذف کامل از دیتابیس؟"
        description={
          hardDeleteTarget
            ? `آیا مطمئن هستید می‌خواهید «${hardDeleteTarget.title}» برای همیشه از پایگاه داده حذف شود؟ این عمل برگشت‌پذیر نیست.`
            : undefined
        }
        confirmText={busy ? "..." : "حذف کامل"}
      />
    </div>
  );
}
