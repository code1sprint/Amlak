"use client";

import * as React from "react";
import { Loader2Icon, SendIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import {
  DEAL_STATUS_LABELS,
  DEAL_STATUS_PIPELINE,
  DEAL_TYPE_LABELS,
  LEAD_INTENT_LABELS,
  LEAD_STAGE_LABELS,
  PROPERTY_STATUS_LABELS,
  USER_ROLE_LABELS,
  UserRole,
  formatLeadSource,
} from "@/constants";
import { getDeals } from "@/services/deal-service";
import { getLeads } from "@/services/lead-service";
import { getProperties } from "@/services/property-service";
import { cn } from "@/lib/utils";
import { toPersianDigits } from "@/lib/jalali";
import { ConfirmDialog } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/services/http-client";
import * as notify from "@/services/notification-service";
import * as userService from "@/services/user-service";
import { useUserStore } from "@/store/user-store";
import { DealStatus, FollowUpStatus, PropertyStatus, type Lead, type User } from "@/types";

type AudienceMode = "people" | "role" | "all";

const TITLE_MAX = 80;
const BODY_MAX = 280;

const ROLE_OPTIONS: { value: "CONSULTANT" | "ASSISTANT" | "MANAGER"; label: string }[] = [
  { value: "CONSULTANT", label: USER_ROLE_LABELS[UserRole.CONSULTANT] },
  { value: "ASSISTANT", label: USER_ROLE_LABELS[UserRole.ASSISTANT] },
  { value: "MANAGER", label: USER_ROLE_LABELS[UserRole.MANAGER] },
];

const ENTITY_OPTIONS: { value: "" | "lead" | "deal" | "property"; label: string }[] = [
  { value: "", label: "بدون پیوند" },
  { value: "lead", label: "سرنخ" },
  { value: "deal", label: "معامله" },
  { value: "property", label: "فایل" },
];

type LinkEntity = "lead" | "deal" | "property";
type LinkScope = "active" | "all";

type LinkPick = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  groupKey: string;
  groupLabel: string;
};

const LIST_LIMIT = 20;
const STAGE_SLICE = 6;

const OPEN_LEAD_STAGES: FollowUpStatus[] = [
  FollowUpStatus.NEW,
  FollowUpStatus.CONTACTED,
  FollowUpStatus.INTERESTED,
  FollowUpStatus.NEGOTIATION,
];

const ACTIVE_DEAL_STATUSES = DEAL_STATUS_PIPELINE.filter(
  (status) => status !== DealStatus.CLOSED,
);

const LIVE_PROPERTY_STATUSES: PropertyStatus[] = [
  PropertyStatus.AVAILABLE,
  PropertyStatus.RESERVED,
  PropertyStatus.DRAFT,
];

const ARCHIVE_GROUP_KEYS = new Set<string>([
  FollowUpStatus.CLOSED,
  FollowUpStatus.LOST,
  DealStatus.CLOSED,
  DealStatus.CANCELLED,
  PropertyStatus.SOLD,
  PropertyStatus.RENTED,
  PropertyStatus.ARCHIVED,
]);

const LEAD_GROUP_ORDER = [
  FollowUpStatus.NEW,
  FollowUpStatus.CONTACTED,
  FollowUpStatus.INTERESTED,
  FollowUpStatus.NEGOTIATION,
  FollowUpStatus.CLOSED,
  FollowUpStatus.LOST,
];

const PROPERTY_GROUP_ORDER = [
  PropertyStatus.AVAILABLE,
  PropertyStatus.RESERVED,
  PropertyStatus.DRAFT,
  PropertyStatus.SOLD,
  PropertyStatus.RENTED,
  PropertyStatus.ARCHIVED,
];

const SEARCH_PLACEHOLDER: Record<LinkEntity, string> = {
  lead: "جستجو در سرنخ‌ها — نام، محله یا منبع",
  deal: "جستجو در معاملات — کد یا عنوان",
  property: "جستجو در فایل‌ها — کد، عنوان یا محله",
};

const EMPTY_HINT: Record<LinkEntity, string> = {
  lead: "سرنخی برای نمایش نیست. می‌توانید بدون پیوند بفرستید.",
  deal: "معامله‌ای برای نمایش نیست. می‌توانید بدون پیوند بفرستید.",
  property: "فایلی برای نمایش نیست. می‌توانید بدون پیوند بفرستید.",
};

function groupOrder(type: LinkEntity): string[] {
  if (type === "lead") return LEAD_GROUP_ORDER;
  if (type === "deal") return [...DEAL_STATUS_PIPELINE, DealStatus.CANCELLED];
  return PROPERTY_GROUP_ORDER;
}

function groupPicks(type: LinkEntity, rows: LinkPick[]): { key: string; label: string; items: LinkPick[] }[] {
  const buckets = new Map<string, LinkPick[]>();
  for (const row of rows) {
    const list = buckets.get(row.groupKey) ?? [];
    list.push(row);
    buckets.set(row.groupKey, list);
  }
  const known = groupOrder(type)
    .filter((key) => buckets.has(key))
    .map((key) => ({
      key,
      label: buckets.get(key)![0].groupLabel,
      items: buckets.get(key)!,
    }));
  const extras = [...buckets.entries()]
    .filter(([key]) => !groupOrder(type).includes(key))
    .map(([key, items]) => ({ key, label: items[0].groupLabel, items }));
  return [...known, ...extras];
}

function dedupePicks(rows: LinkPick[]): LinkPick[] {
  const seen = new Set<string>();
  const out: LinkPick[] = [];
  for (const row of rows) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    out.push(row);
  }
  return out;
}

function toLeadPick(l: Lead): LinkPick {
  const areas = (l.preferredAreas ?? []).slice(0, 2).join("، ");
  return {
    id: l.id,
    title: LEAD_INTENT_LABELS[l.intent] ?? l.intent,
    subtitle: areas || formatLeadSource(l.source) || "",
    href: `/customers/${l.customerId}`,
    groupKey: l.stage,
    groupLabel: LEAD_STAGE_LABELS[l.stage] ?? l.stage,
  };
}

async function searchLinkTargets(
  type: LinkEntity,
  term: string,
  scope: LinkScope,
): Promise<LinkPick[]> {
  const search = term.trim() || undefined;
  if (type === "lead") {
    if (scope === "active") {
      const pages = await Promise.all(
        OPEN_LEAD_STAGES.map((stage) =>
          getLeads({
            page: 1,
            limit: STAGE_SLICE,
            search,
            sortBy: "updatedAt",
            sortOrder: "desc",
            filters: { stage },
          }),
        ),
      );
      return dedupePicks(pages.flatMap((res) => (res.data ?? []).map(toLeadPick)));
    }
    const res = await getLeads({
      page: 1,
      limit: LIST_LIMIT,
      search,
      sortBy: "updatedAt",
      sortOrder: "desc",
    });
    return (res.data ?? []).map(toLeadPick);
  }
  if (type === "deal") {
    const res = await getDeals({
      page: 1,
      limit: LIST_LIMIT,
      search,
      sortBy: "updatedAt",
      sortOrder: "desc",
      filters: scope === "active" ? { statuses: ACTIVE_DEAL_STATUSES } : undefined,
    });
    return (res.data ?? []).map((d) => {
      const typeLabel = DEAL_TYPE_LABELS[d.type] ?? d.type;
      return {
        id: d.id,
        title: d.code?.trim() ? `${d.code} — ${d.title}` : d.title,
        subtitle: typeLabel,
        href: `/deals/${d.id}`,
        groupKey: d.status,
        groupLabel: DEAL_STATUS_LABELS[d.status] ?? d.status,
      };
    });
  }
  const pages =
    scope === "active"
      ? await Promise.all(
          LIVE_PROPERTY_STATUSES.map((status) =>
            getProperties({
              page: 1,
              limit: STAGE_SLICE,
              search,
              sortBy: "updatedAt",
              sortOrder: "desc",
              filters: { status },
            }),
          ),
        )
      : [
          await getProperties({
            page: 1,
            limit: LIST_LIMIT,
            search,
            sortBy: "updatedAt",
            sortOrder: "desc",
          }),
        ];
  const seen = new Set<string>();
  return pages
    .flatMap((page) => page.data ?? [])
    .filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    })
    .map((p) => {
      const place = [p.city, p.district].filter(Boolean).join("، ");
      return {
        id: p.id,
        title: p.code?.trim() ? `${p.code} — ${p.title}` : p.title,
        subtitle: place || p.address || "",
        href: `/properties/${p.id}`,
        groupKey: p.status,
        groupLabel: PROPERTY_STATUS_LABELS[p.status] ?? p.status,
      };
    });
}

export function ManualNotifyForm() {
  const currentUser = useUserStore((s) => s.currentUser);
  const [users, setUsers] = React.useState<User[]>([]);
  const [usersLoading, setUsersLoading] = React.useState(true);
  const [quota, setQuota] = React.useState<{ remaining: number; limit: number } | null>(null);
  const [mode, setMode] = React.useState<AudienceMode>("people");
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [role, setRole] = React.useState<(typeof ROLE_OPTIONS)[number]["value"]>("CONSULTANT");
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [entityType, setEntityType] = React.useState<"" | LinkEntity>("");
  const [linkScope, setLinkScope] = React.useState<LinkScope>("active");
  const [linkQuery, setLinkQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [linkResults, setLinkResults] = React.useState<LinkPick[]>([]);
  const [linkSearching, setLinkSearching] = React.useState(false);
  const [picked, setPicked] = React.useState<LinkPick | null>(null);
  const [sending, setSending] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const refreshQuota = React.useCallback(async () => {
    try {
      const q = await notify.getManualQuota();
      setQuota({ remaining: q.remaining, limit: q.limit });
    } catch {
      setQuota(null);
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await userService.getActiveUsers();
        if (cancelled) return;
        setUsers(
          list.filter((u) => u.isActive && u.id !== currentUser?.id),
        );
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "بارگذاری همکاران ناموفق بود",
          );
        }
      } finally {
        if (!cancelled) setUsersLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  React.useEffect(() => {
    void refreshQuota();
  }, [refreshQuota]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(linkQuery.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [linkQuery]);

  React.useEffect(() => {
    if (!entityType) {
      setLinkQuery("");
      setDebouncedQuery("");
      setLinkResults([]);
      setLinkScope("active");
      setPicked(null);
      return;
    }
    if (picked) return;
    let cancelled = false;
    setLinkSearching(true);
    (async () => {
      try {
        const rows = await searchLinkTargets(entityType, debouncedQuery, linkScope);
        if (!cancelled) setLinkResults(rows);
      } catch {
        if (!cancelled) setLinkResults([]);
      } finally {
        if (!cancelled) setLinkSearching(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [entityType, debouncedQuery, linkScope, picked]);

  function toggleUser(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function validateCompose(): boolean {
    if (!title.trim() || !body.trim()) {
      toast.error("عنوان و متن اعلان الزامی است");
      return false;
    }
    if (mode === "people" && selectedIds.length === 0) {
      toast.error("حداقل یک همکار را انتخاب کنید");
      return false;
    }
    if (mode === "all" && !usersLoading && users.length === 0) {
      toast.error("همکار فعالی برای ارسال نیست");
      return false;
    }
    return true;
  }

  async function sendCompose() {
    const t = title.trim();
    const b = body.trim();
    setSending(true);
    try {
      const res = await notify.sendManualNotification({
        title: t,
        body: b,
        recipientUserIds: mode === "people" ? selectedIds : undefined,
        role: mode === "role" ? role : undefined,
        allActive: mode === "all" ? true : undefined,
        href: picked?.href,
        entityType: picked && entityType ? entityType : undefined,
        entityId: picked?.id,
      });
      toast.success(
        `اعلان برای ${toPersianDigits(res.sent)} همکار ارسال شد`,
      );
      setTitle("");
      setBody("");
      setSelectedIds([]);
      setPicked(null);
      setLinkQuery("");
      setDebouncedQuery("");
      setLinkResults([]);
      setQuota({
        remaining: res.remainingToday,
        limit: quota?.limit ?? 3,
      });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "ارسال اعلان ناموفق بود");
      void refreshQuota();
    } finally {
      setSending(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateCompose()) return;
    if (mode === "all") {
      setConfirmOpen(true);
      return;
    }
    void sendCompose();
  }

  const remaining = quota?.remaining;
  const disabled = sending || remaining === 0;

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      className="rounded-xl border bg-card p-4 sm:p-6"
    >
      <div className="mb-1 flex items-center gap-2">
        <SendIcon className="size-5 text-primary" />
        <h3 className="text-base font-semibold sm:text-lg">ارسال اعلان به همکاران</h3>
      </div>
      <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
        فقط مدیر می‌تواند اعلان دستی بفرستد. مخاطب را صریح انتخاب کنید؛ ارسال به همه فقط با گزینهٔ «همه» و تأیید است.
        سقف روزانه سه ارسال است (نه سه گیرنده).
      </p>
      {remaining != null ? (
        <p className="mb-4 text-xs text-muted-foreground">
          امروز {toPersianDigits(remaining)} ارسال از {toPersianDigits(quota?.limit ?? 3)} باقی مانده است.
        </p>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant={mode === "people" ? "default" : "outline"}
          disabled={disabled}
          onClick={() => setMode("people")}
        >
          انتخاب افراد
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === "role" ? "default" : "outline"}
          disabled={disabled}
          onClick={() => setMode("role")}
        >
          نقش
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === "all" ? "default" : "outline"}
          disabled={disabled}
          onClick={() => setMode("all")}
        >
          همه
        </Button>
      </div>

      {mode === "people" ? (
        <div className="mb-4 space-y-2">
          <Label>گیرندگان</Label>
          {usersLoading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" />
              در حال بارگذاری همکاران…
            </div>
          ) : users.length === 0 ? (
            <p className="text-sm text-muted-foreground">همکار فعالی برای انتخاب نیست.</p>
          ) : (
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border p-2">
              {users.map((u) => {
                const checked = selectedIds.includes(u.id);
                return (
                  <label
                    key={u.id}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/50"
                  >
                    <Checkbox
                      checked={checked}
                      disabled={disabled}
                      onCheckedChange={() => toggleUser(u.id)}
                    />
                    <span className="min-w-0 flex-1 truncate">{u.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {USER_ROLE_LABELS[u.role] ?? u.role}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      ) : mode === "role" ? (
        <div className="mb-4 space-y-1.5">
          <Label htmlFor="manual-role">نقش گیرنده</Label>
          <select
            id="manual-role"
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            value={role}
            disabled={disabled}
            onChange={(e) =>
              setRole(e.target.value as (typeof ROLE_OPTIONS)[number]["value"])
            }
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
          همهٔ کارکنان فعال به‌جز شما.
        </p>
      )}

      <div className="mb-4 space-y-1.5">
        <Label htmlFor="manual-title">عنوان</Label>
        <Input
          id="manual-title"
          value={title}
          maxLength={TITLE_MAX}
          disabled={disabled}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثلاً جلسه هماهنگی فایل"
        />
        <p className="text-xs text-muted-foreground">
          {toPersianDigits(title.trim().length)} از {toPersianDigits(TITLE_MAX)}
        </p>
      </div>

      <div className="mb-4 space-y-1.5">
        <Label htmlFor="manual-body">متن</Label>
        <Textarea
          id="manual-body"
          value={body}
          maxLength={BODY_MAX}
          disabled={disabled}
          onChange={(e) => setBody(e.target.value)}
          placeholder="پیام کوتاه برای همکاران"
        />
        <p className="text-xs text-muted-foreground">
          {toPersianDigits(body.trim().length)} از {toPersianDigits(BODY_MAX)}
        </p>
      </div>

      <div className="mb-4 space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="manual-entity-type">پیوند اختیاری</Label>
          <select
            id="manual-entity-type"
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            value={entityType}
            disabled={disabled}
            onChange={(e) => {
              setEntityType(e.target.value as "" | LinkEntity);
              setPicked(null);
              setLinkQuery("");
              setDebouncedQuery("");
              setLinkResults([]);
              setLinkScope("active");
            }}
          >
            {ENTITY_OPTIONS.map((o) => (
              <option key={o.value || "none"} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {entityType ? (
          picked ? (
            <div className="flex items-start justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{picked.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[picked.groupLabel, picked.subtitle].filter(Boolean).join(" · ")}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="حذف پیوند"
                disabled={disabled}
                onClick={() => setPicked(null)}
              >
                <XIcon className="size-4" />
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={linkScope === "active" ? "default" : "outline"}
                  disabled={disabled}
                  aria-pressed={linkScope === "active"}
                  onClick={() => setLinkScope("active")}
                >
                  فعال
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={linkScope === "all" ? "default" : "outline"}
                  disabled={disabled}
                  aria-pressed={linkScope === "all"}
                  onClick={() => setLinkScope("all")}
                >
                  همه
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                پیش‌فرض پرونده‌های فعال است تا فایل فروخته‌شده یا سرنخ بسته‌شده اشتباهاً انتخاب نشود.
              </p>
              <Input
                id="manual-link-search"
                value={linkQuery}
                disabled={disabled}
                onChange={(e) => setLinkQuery(e.target.value)}
                placeholder={SEARCH_PLACEHOLDER[entityType]}
              />
              {linkSearching ? (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2Icon className="size-3 animate-spin" />
                  در حال بارگذاری…
                </p>
              ) : null}
              {!linkSearching && linkResults.length === 0 ? (
                <p className="text-xs text-muted-foreground">{EMPTY_HINT[entityType]}</p>
              ) : null}
              {linkResults.length > 0 ? (
                <div className="max-h-64 overflow-y-auto rounded-lg border">
                  {groupPicks(entityType, linkResults).map((group) => (
                    <div key={group.key}>
                      <p
                        className={cn(
                          "sticky top-0 bg-muted/90 px-3 py-1.5 text-xs font-medium text-muted-foreground",
                          ARCHIVE_GROUP_KEYS.has(group.key) && "opacity-70",
                        )}
                      >
                        {group.label}
                        <span className="ms-1">({toPersianDigits(group.items.length)})</span>
                      </p>
                      <ul>
                        {group.items.map((row) => (
                          <li key={row.id}>
                            <button
                              type="button"
                              className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-start text-sm hover:bg-muted/60"
                              onClick={() => setPicked(row)}
                            >
                              <span className="font-medium">{row.title}</span>
                              {row.subtitle ? (
                                <span className="text-xs text-muted-foreground">{row.subtitle}</span>
                              ) : null}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          )
        ) : null}
      </div>

      <div className="flex justify-stretch sm:justify-end">
        <Button type="submit" disabled={disabled} className="w-full sm:w-auto">
          {sending ? <Loader2Icon className="size-4 animate-spin" /> : <SendIcon className="size-4" />}
          ارسال اعلان
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onConfirm={() => {
          setConfirmOpen(false);
          void sendCompose();
        }}
        onCancel={() => setConfirmOpen(false)}
        title="ارسال به همهٔ کارکنان فعال؟"
        description={
          usersLoading
            ? "این اعلان برای همهٔ کارکنان فعال به‌جز شما ارسال می‌شود."
            : `این اعلان برای ${toPersianDigits(users.length)} همکار فعال (به‌جز شما) ارسال می‌شود.`
        }
        confirmText="ارسال"
        cancelText="انصراف"
      />
    </form>
  );
}
