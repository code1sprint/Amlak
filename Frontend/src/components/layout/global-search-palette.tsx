"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Building2Icon,
  HandshakeIcon,
  KanbanIcon,
  SearchIcon,
  UsersIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { usePermissionStore } from "@/store/permission-store";
import {
  hasAnyResults,
  modulesFromPermissions,
  searchGlobal,
  type GlobalSearchGroups,
  type GlobalSearchResult,
} from "@/services/global-search-service";
import { cn } from "@/lib/utils";

const EMPTY_GROUPS: GlobalSearchGroups = {
  properties: [],
  customers: [],
  leads: [],
  deals: [],
};

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;

function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
}

/** Global command-palette search across properties, customers, leads, and deals. */
export function GlobalSearchPalette() {
  const router = useRouter();
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [groups, setGroups] = React.useState<GlobalSearchGroups>(EMPTY_GROUPS);
  const [modKey, setModKey] = React.useState("Ctrl");

  const requestIdRef = React.useRef(0);

  React.useEffect(() => {
    setModKey(isMacPlatform() ? "⌘" : "Ctrl");
  }, []);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // Use e.code (physical KeyK) so Ctrl/Cmd+K works on Persian layouts too.
      if ((e.metaKey || e.ctrlKey) && e.code === "KeyK") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      setGroups(EMPTY_GROUPS);
      setLoading(false);
      requestIdRef.current += 1;
    }
  }, [open]);

  React.useEffect(() => {
    const term = query.trim();
    if (!open) return;

    if (term.length < MIN_QUERY_LENGTH) {
      requestIdRef.current += 1;
      setGroups(EMPTY_GROUPS);
      setLoading(false);
      return;
    }

    const enabled = modulesFromPermissions(hasPermission);
    if (
      !enabled.properties &&
      !enabled.customers &&
      !enabled.leads &&
      !enabled.deals
    ) {
      requestIdRef.current += 1;
      setGroups(EMPTY_GROUPS);
      setLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setLoading(true);

    const timer = window.setTimeout(() => {
      void searchGlobal(term, enabled).then((result) => {
        if (requestId !== requestIdRef.current) return;
        setGroups(result);
        setLoading(false);
      });
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query, open, hasPermission]);

  function handleSelect(item: GlobalSearchResult) {
    setOpen(false);
    router.push(item.href);
  }

  const trimmed = query.trim();
  const tooShort = trimmed.length > 0 && trimmed.length < MIN_QUERY_LENGTH;
  const showEmpty =
    !loading &&
    trimmed.length >= MIN_QUERY_LENGTH &&
    !hasAnyResults(groups);

  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setOpen(true)}
        aria-label="جستجوی سراسری"
        className="relative"
      >
        <SearchIcon className="size-4" />
        <span className="sr-only">جستجوی سراسری</span>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="جستجوی سراسری"
        description="جستجوی املاک، مشتریان، لیدها و معاملات"
        className="sm:max-w-lg"
      >
        <Command shouldFilter={false} className="rounded-xl">
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="کد ملک، نام مشتری، معامله…"
            dir="rtl"
          />
          <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-1.5 text-[11px] text-muted-foreground">
            <span>
              {loading
                ? "در حال جستجو…"
                : tooShort
                  ? "حداقل ۲ کاراکتر وارد کنید"
                  : "املاک · مشتریان · لیدها · معاملات"}
            </span>
            <kbd className="pointer-events-none hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] sm:inline-block">
              {modKey}+K
            </kbd>
          </div>
          <CommandList className="max-h-80">
            {trimmed.length === 0 ? (
              <div className="px-3 py-8 text-center text-sm text-muted-foreground">
                کد ملک، نام مشتری، موبایل یا عنوان معامله را بنویسید.
              </div>
            ) : null}

            {showEmpty ? (
              <CommandEmpty>نتیجه‌ای یافت نشد.</CommandEmpty>
            ) : null}

            {groups.properties.length > 0 ? (
              <ResultGroup
                heading="املاک"
                icon={<Building2Icon className="size-3.5" />}
                items={groups.properties}
                onSelect={handleSelect}
              />
            ) : null}

            {groups.customers.length > 0 ? (
              <ResultGroup
                heading="مشتریان"
                icon={<UsersIcon className="size-3.5" />}
                items={groups.customers}
                onSelect={handleSelect}
              />
            ) : null}

            {groups.leads.length > 0 ? (
              <ResultGroup
                heading="لیدها"
                icon={<KanbanIcon className="size-3.5" />}
                items={groups.leads}
                onSelect={handleSelect}
              />
            ) : null}

            {groups.deals.length > 0 ? (
              <ResultGroup
                heading="معاملات"
                icon={<HandshakeIcon className="size-3.5" />}
                items={groups.deals}
                onSelect={handleSelect}
              />
            ) : null}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

function ResultGroup({
  heading,
  icon,
  items,
  onSelect,
}: {
  heading: string;
  icon: React.ReactNode;
  items: GlobalSearchResult[];
  onSelect: (item: GlobalSearchResult) => void;
}) {
  return (
    <CommandGroup
      heading={
        <span className="inline-flex items-center gap-1.5">
          {icon}
          {heading}
        </span>
      }
    >
      {items.map((item) => (
        <CommandItem
          key={`${item.type}-${item.id}`}
          value={`${item.type}-${item.id}-${item.title}`}
          onSelect={() => onSelect(item)}
          className={cn("items-start gap-2 py-2")}
        >
          <div className="min-w-0 flex-1 text-right">
            <p className="truncate text-sm font-medium text-foreground">
              {item.title}
            </p>
            {item.subtitle ? (
              <p className="truncate text-xs text-muted-foreground" dir="auto">
                {item.subtitle}
              </p>
            ) : null}
          </div>
        </CommandItem>
      ))}
    </CommandGroup>
  );
}
