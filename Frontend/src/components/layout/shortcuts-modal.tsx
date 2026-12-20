"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  KeyboardIcon,
  SearchIcon,
  SparklesIcon,
  ArrowLeftIcon,
  PlusCircleIcon,
  CompassIcon,
  FileCheck2Icon,
  SlidersHorizontalIcon,
} from "lucide-react";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogDescription,
} from "@/components/shared";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUIStore } from "@/store/ui-store";
import {
  SHORTCUTS,
  SHORTCUT_CATEGORIES,
  type ShortcutItem,
} from "@/constants/shortcuts";
import { useIsMac } from "@/hooks/use-keyboard-shortcuts";

const CATEGORY_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  general: SlidersHorizontalIcon,
  "quick-actions": PlusCircleIcon,
  navigation: CompassIcon,
  forms: FileCheck2Icon,
};

export function ShortcutsModal() {
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme, forcedTheme } = useTheme();

  const open = useUIStore((s) => s.shortcutsModalOpen);
  const setOpen = useUIStore((s) => s.setShortcutsModalOpen);
  const toggleCollapsed = useUIStore((s) => s.toggleCollapsed);
  const toggleAssistantOpen = useUIStore((s) => s.toggleAssistantOpen);

  const [search, setSearch] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const isMac = useIsMac();

  const filteredShortcuts = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    return SHORTCUTS.filter((item) => {
      const matchCat =
        selectedCategory === "all" || item.category === selectedCategory;
      if (!matchCat) return false;

      if (!term) return true;
      return (
        item.title.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term) ||
        item.keys.some((k) => k.toLowerCase().includes(term))
      );
    });
  }, [search, selectedCategory]);

  const handleAction = (item: ShortcutItem) => {
    setOpen(false);

    switch (item.id) {
      case "new-property":
        router.push("/properties/new");
        return;
      case "new-customer":
        if (pathname === "/customers") {
          window.dispatchEvent(new CustomEvent("crm:new-customer"));
        } else {
          router.push("/customers?new=1");
        }
        return;
      case "new-lead":
        if (pathname === "/leads") {
          window.dispatchEvent(new CustomEvent("crm:new-lead"));
        } else {
          router.push("/leads?new=1");
        }
        return;
      case "new-followup":
        if (pathname === "/follow-ups") {
          window.dispatchEvent(new CustomEvent("crm:new-followup"));
        } else {
          router.push("/follow-ups?new=1");
        }
        return;
      case "new-deal":
        if (pathname === "/deals") {
          window.dispatchEvent(new CustomEvent("crm:new-deal"));
        } else {
          router.push("/deals?new=1");
        }
        return;
      default:
        break;
    }

    if (item.href) {
      router.push(item.href);
      return;
    }

    switch (item.actionId) {
      case "toggle-sidebar":
        toggleCollapsed();
        break;
      case "toggle-assistant":
        toggleAssistantOpen();
        break;
      case "toggle-theme":
        if (!forcedTheme) {
          setTheme(resolvedTheme === "dark" ? "light" : "dark");
        }
        break;
      case "save-form":
        window.dispatchEvent(new CustomEvent("crm:save-form"));
        break;
      case "search":
        // Simulated Ctrl+K keydown to trigger global search
        window.dispatchEvent(
          new KeyboardEvent("keydown", {
            code: "KeyK",
            ctrlKey: !isMac,
            metaKey: isMac,
            bubbles: true,
          }),
        );
        break;
      default:
        break;
    }
  };

  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogContent
        className="w-full sm:max-w-2xl md:max-w-3xl h-[min(82vh,calc(100dvh-5rem))] max-h-[min(82vh,calc(100dvh-5rem))] flex flex-col p-0 overflow-hidden text-right gap-0"
        dir="rtl"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-border/80 bg-gradient-to-br from-primary/10 via-primary/5 to-background p-5 sm:p-6 pb-4">
          <ResponsiveDialogHeader className="gap-2 pe-8">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/20 text-primary shadow-xs">
                <KeyboardIcon className="size-5" />
              </span>
              <div>
                <ResponsiveDialogTitle className="text-lg font-bold flex items-center gap-2">
                  کلیدهای میانبر سامانه
                  <Badge
                    variant="outline"
                    className="text-[11px] font-normal border-primary/30 text-primary bg-primary/10"
                  >
                    سریع و هوشمند
                  </Badge>
                </ResponsiveDialogTitle>
                <ResponsiveDialogDescription className="text-xs text-muted-foreground mt-0.5">
                  برای تسریع در ثبت املاک، مشتریان و پیمایش در بخش‌های مختلف پنل
                </ResponsiveDialogDescription>
              </div>
            </div>
          </ResponsiveDialogHeader>

          {/* Search & Filter Bar */}
          <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <SearchIcon className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجو در میان شورتکات‌ها..."
                className="ps-9 h-9 text-xs bg-background/80"
              />
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              <Button
                type="button"
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("all")}
                className="h-9 px-3 text-xs shrink-0"
              >
                همه ({SHORTCUTS.length})
              </Button>
              {SHORTCUT_CATEGORIES.map((cat) => {
                const count = SHORTCUTS.filter((s) => s.category === cat.id).length;
                return (
                  <Button
                    key={cat.id}
                    type="button"
                    variant={selectedCategory === cat.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(cat.id)}
                    className="h-9 px-3 text-xs shrink-0"
                  >
                    {cat.label} ({count})
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Shortcuts List */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 py-4 space-y-2">
          {filteredShortcuts.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <KeyboardIcon className="mx-auto size-10 stroke-1 opacity-40 mb-2" />
              <p className="text-sm font-medium">هیچ کلید میانبری یافت نشد</p>
              <p className="text-xs text-muted-foreground/80 mt-1">
                عبارت جستجو را تغییر دهید یا دسته‌بندی دیگری را انتخاب کنید.
              </p>
            </div>
          ) : (
            filteredShortcuts.map((item) => {
              const keys = isMac && item.macKeys ? item.macKeys : item.keys;
              const CatIcon = CATEGORY_ICONS[item.category] || SparklesIcon;

              return (
                <div
                  key={item.id}
                  onClick={() => handleAction(item)}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/60 p-3 transition-all hover:border-primary/40 hover:bg-muted/40 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <CatIcon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Keyboard badges */}
                  <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
                    {keys.map((k, idx) => (
                      <React.Fragment key={idx}>
                        <kbd className="inline-flex items-center justify-center min-w-[26px] h-6 px-1.5 text-[11px] font-mono font-semibold rounded-md border border-border/80 bg-muted/80 text-foreground shadow-xs group-hover:border-primary/40 transition-colors">
                          {k}
                        </kbd>
                        {idx < keys.length - 1 && (
                          <span className="text-[10px] text-muted-foreground font-sans">
                            +
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                    <ArrowLeftIcon className="size-3.5 text-muted-foreground/50 opacity-0 group-hover:opacity-100 group-hover:text-primary transition-opacity ms-1 hidden sm:block" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-t border-border bg-muted/30 px-6 py-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="inline-block size-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              نکته: کلیدها بر روی هر دو حالت کیبورد فارسی و انگلیسی فعال هستند.
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-[11px]">
            <span>بستن با</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border/80 bg-background shadow-2xs">
              Esc
            </kbd>
          </div>
        </div>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
