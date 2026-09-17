"use client";

/**
 * Pick CRM sales experts for the landing «مشاوران» section.
 * Selection is stored as userIds on landing CMS — does not mutate user records.
 */

import * as React from "react";
import {
  CheckIcon,
  GripVerticalIcon,
  Loader2Icon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";

import { USER_ROLE_LABELS, UserRole } from "@/constants";
import type { User } from "@/types";
import * as userService from "@/services/user-service";
import { resolveMediaUrl } from "@/utils/media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function displayTitle(u: User): string {
  const title = u.jobTitle?.trim();
  if (title) return title;
  return USER_ROLE_LABELS[u.role] ?? u.role;
}

export function LandingAgentPicker({
  selectedIds,
  onChange,
  disabled,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  const [loading, setLoading] = React.useState(true);
  const [catalog, setCatalog] = React.useState<User[]>([]);
  const [selectedCache, setSelectedCache] = React.useState<
    Record<string, User>
  >({});
  const [search, setSearch] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [consultants, managers] = await Promise.all([
          userService.getUsersByRole(UserRole.CONSULTANT),
          userService.getUsersByRole(UserRole.MANAGER),
        ]);
        if (cancelled) return;
        const byId = new Map<string, User>();
        for (const u of [...consultants, ...managers]) {
          if (!u.isActive) continue;
          byId.set(u.id, u);
        }
        const list = Array.from(byId.values()).sort((a, b) =>
          a.name.localeCompare(b.name, "fa"),
        );
        setCatalog(list);
        setSelectedCache((prev) => {
          const next = { ...prev };
          for (const u of list) {
            if (selectedIds.includes(u.id)) next[u.id] = u;
          }
          return next;
        });
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof Error
              ? err.message
              : "بارگذاری کارشناسان فروش ناموفق بود",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // selectedIds intentionally omitted — merge happens when catalog loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resolvedIdsRef = React.useRef(new Set<string>());

  React.useEffect(() => {
    let cancelled = false;
    const missing = selectedIds.filter(
      (id) => !selectedCache[id] && !resolvedIdsRef.current.has(id),
    );
    if (!missing.length) return;
    missing.forEach((id) => resolvedIdsRef.current.add(id));
    (async () => {
      const found = await Promise.all(
        missing.map((id) => userService.getUserById(id)),
      );
      if (cancelled) return;
      setSelectedCache((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const u of found) {
          if (u) {
            next[u.id] = u;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds]);

  const selectedSet = React.useMemo(
    () => new Set(selectedIds),
    [selectedIds],
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((u) => {
      const hay = [
        u.name,
        u.email,
        u.phone,
        u.department,
        u.jobTitle,
        USER_ROLE_LABELS[u.role],
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [catalog, search]);

  function toggle(id: string) {
    if (disabled) return;
    if (selectedSet.has(id)) {
      onChange(selectedIds.filter((x) => x !== id));
      return;
    }
    const fromCatalog = catalog.find((u) => u.id === id);
    if (fromCatalog) {
      setSelectedCache((prev) => ({ ...prev, [id]: fromCatalog }));
    }
    onChange([...selectedIds, id]);
  }

  function move(id: string, dir: -1 | 1) {
    const idx = selectedIds.indexOf(id);
    if (idx < 0) return;
    const next = idx + dir;
    if (next < 0 || next >= selectedIds.length) return;
    const copy = [...selectedIds];
    const [item] = copy.splice(idx, 1);
    copy.splice(next, 0, item);
    onChange(copy);
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>انتخاب از کارشناسان فروش</Label>
        <p className="text-xs text-muted-foreground">
          مشاوران لندینگ از لیست کارشناسان فروش و مدیران انتخاب می‌شوند؛ دادهٔ
          کاربران تغییر نمی‌کند.
        </p>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pr-9"
            placeholder="جستجو بر اساس نام، نقش، دپارتمان…"
            value={search}
            disabled={disabled}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {selectedIds.length > 0 ? (
        <div className="space-y-2 rounded-lg border p-3">
          <p className="text-sm font-medium">
            انتخاب‌شده‌ها ({selectedIds.length})
          </p>
          <ul className="space-y-2">
            {selectedIds.map((id, idx) => {
              const u = selectedCache[id];
              return (
                <li
                  key={id}
                  className="flex items-center gap-2 rounded-md border bg-muted/30 px-2 py-1.5"
                >
                  <GripVerticalIcon className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {u ? `${u.name} · ${displayTitle(u)}` : id}
                  </span>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={disabled || idx === 0}
                      onClick={() => move(id, -1)}
                      aria-label="بالا"
                    >
                      ↑
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={disabled || idx === selectedIds.length - 1}
                      onClick={() => move(id, 1)}
                      aria-label="پایین"
                    >
                      ↓
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      className="text-destructive"
                      disabled={disabled}
                      onClick={() => toggle(id)}
                      aria-label="حذف از لندینگ"
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
          هنوز مشاوری انتخاب نشده است.
        </p>
      )}

      <div className="max-h-80 space-y-2 overflow-y-auto rounded-lg border p-2">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" />
            در حال بارگذاری کارشناسان…
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            کارشناسی یافت نشد.
          </p>
        ) : (
          filtered.map((u) => {
            const selected = selectedSet.has(u.id);
            const avatarSrc = resolveMediaUrl(u.avatar) ?? u.avatar;
            return (
              <button
                key={u.id}
                type="button"
                disabled={disabled}
                onClick={() => toggle(u.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border p-2 text-right transition-colors",
                  selected
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted/40",
                  disabled && "opacity-60",
                )}
              >
                <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">
                  {avatarSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarSrc}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-sm font-medium text-muted-foreground">
                      {u.name.slice(0, 1)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-medium">{u.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {displayTitle(u)}
                    {u.department ? ` · ${u.department}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <Badge variant="secondary" className="text-[10px]">
                      {USER_ROLE_LABELS[u.role] ?? u.role}
                    </Badge>
                    {u.phone ? (
                      <Badge variant="outline" className="text-[10px]" dir="ltr">
                        {u.phone}
                      </Badge>
                    ) : null}
                  </div>
                </div>
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/30",
                  )}
                >
                  {selected ? <CheckIcon className="size-3.5" /> : null}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
