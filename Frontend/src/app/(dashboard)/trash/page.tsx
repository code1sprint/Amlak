"use client";

import * as React from "react";
import { RefreshCcwIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import {
  ConfirmDialog,
  EmptyState,
  ListSkeleton,
  PageHeader,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { USER_ROLE_LABELS } from "@/constants";
import {
  getTrash,
  purgeTrashItem,
  restoreTrashItem,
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

function daysLeft(expiresAt?: string | null) {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(ms)) return null;
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

export default function TrashPage() {
  const [items, setItems] = React.useState<TrashItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<TrashEntityType | "all">("all");
  const [restoreTarget, setRestoreTarget] = React.useState<TrashItem | null>(
    null,
  );
  const [purgeTarget, setPurgeTarget] = React.useState<TrashItem | null>(null);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTrash({
        entityType: filter === "all" ? "" : filter,
        page: 1,
        limit: 100,
      });
      setItems(res.data ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "بارگذاری سطل زباله ناموفق بود");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleRestore() {
    if (!restoreTarget) return;
    setBusy(true);
    try {
      await restoreTrashItem(restoreTarget.entityType, restoreTarget.id);
      toast.success("بازیابی انجام شد");
      setRestoreTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "بازیابی ناموفق بود");
    } finally {
      setBusy(false);
    }
  }

  async function handlePurge() {
    if (!purgeTarget) return;
    setBusy(true);
    try {
      await purgeTrashItem(purgeTarget.entityType, purgeTarget.id);
      toast.success("از سطل زباله حذف شد");
      setPurgeTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "حذف از سطل ناموفق بود");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="سطل زباله"
        description="موارد حذف‌شده تا ۳۰ روز قابل بازیابی هستند."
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
          title="سطل زباله خالی است"
          description="هنوز موردی به سطل زباله منتقل نشده است."
        />
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {items.map((item) => {
            const left = daysLeft(item.expiresAt);
            return (
              <li
                key={`${item.entityType}-${item.id}`}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{entityLabel(item.entityType)}</Badge>
                    <span className="font-medium">{item.title}</span>
                    {item.code ? (
                      <span className="text-xs text-muted-foreground">
                        {item.code}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    حذف در {formatDate(item.deletedAt)}
                    {item.deletedByName
                      ? ` توسط ${item.deletedByName} (${roleLabel(item.deletedByRole)})`
                      : ""}
                    {left !== null ? ` · ${left} روز تا حذف از سطل` : ""}
                  </p>
                </div>
                <div className="flex gap-2 [&>button]:flex-1 sm:[&>button]:flex-initial">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRestoreTarget(item)}
                  >
                    <RefreshCcwIcon className="size-4" />
                    بازیابی
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setPurgeTarget(item)}
                  >
                    <Trash2Icon className="size-4" />
                    حذف دائم از سطل
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={!!restoreTarget}
        onCancel={() => setRestoreTarget(null)}
        onConfirm={() => void handleRestore()}
        title="بازیابی؟"
        description={
          restoreTarget
            ? `آیا مطمئن هستید می‌خواهید «${restoreTarget.title}» را بازیابی کنید؟`
            : undefined
        }
        confirmText={busy ? "..." : "بازیابی"}
      />

      <ConfirmDialog
        open={!!purgeTarget}
        onCancel={() => setPurgeTarget(null)}
        onConfirm={() => void handlePurge()}
        variant="danger"
        title="حذف از سطل زباله؟"
        description={
          purgeTarget
            ? `آیا مطمئن هستید می‌خواهید «${purgeTarget.title}» از سطل زباله حذف شود؟ دیگر در سطل شما نمایش داده نمی‌شود.`
            : undefined
        }
        confirmText={busy ? "..." : "حذف از سطل"}
      />
    </div>
  );
}
