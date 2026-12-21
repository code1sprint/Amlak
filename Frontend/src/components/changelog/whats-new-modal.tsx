"use client";

import * as React from "react";
import {
  SparklesIcon,
  RocketIcon,
  ZapIcon,
  WrenchIcon,
  MegaphoneIcon,
  HistoryIcon,
  CheckIcon,
} from "lucide-react";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogDescription,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useAgency } from "@/components/agency-provider";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  ChangelogCategory,
  ChangelogRelease,
} from "@/types/changelog";

interface WhatsNewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  releases: ChangelogRelease[];
  onAcknowledge: () => void;
}

const CATEGORY_CONFIG: Record<
  ChangelogCategory,
  { label: string; icon: React.ComponentType<{ className?: string }>; badgeClass: string }
> = {
  feature: {
    label: "امکان جدید",
    icon: RocketIcon,
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  },
  improvement: {
    label: "بهبود",
    icon: ZapIcon,
    badgeClass: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
  },
  fix: {
    label: "رفع باگ",
    icon: WrenchIcon,
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  },
  announcement: {
    label: "اطلاعیه",
    icon: MegaphoneIcon,
    badgeClass: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30",
  },
};

export function WhatsNewModal({
  open,
  onOpenChange,
  releases,
  onAcknowledge,
}: WhatsNewModalProps) {
  const { agency } = useAgency();
  const [selectedVersion, setSelectedVersion] = React.useState<string | null>(null);
  const [showHistory, setShowHistory] = React.useState(false);

  const activeRelease =
    (selectedVersion && releases.find((r) => r.version === selectedVersion)) ||
    releases[0];

  const handleGotIt = () => {
    onAcknowledge();
    onOpenChange(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setShowHistory(false);
      setSelectedVersion(null);
    }
    onOpenChange(newOpen);
  };

  if (!activeRelease) return null;

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogContent
        className="w-full sm:max-w-2xl md:max-w-3xl h-[min(76vh,calc(100dvh-7.5rem))] max-h-[min(76vh,calc(100dvh-7.5rem))] flex flex-col p-0 overflow-hidden text-right gap-0"
        dir="rtl"
      >
        {/* Header with decorative banner */}
        <div className="shrink-0 relative border-b border-border/80 bg-gradient-to-br from-primary/10 via-primary/5 to-background px-6 pt-6 pb-5">
          <ResponsiveDialogHeader className="gap-2 pe-10">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/20 text-primary shadow-xs">
                <SparklesIcon className="size-5" />
              </span>
              <div>
                <ResponsiveDialogTitle className="text-lg font-bold">
                  تغییرات و امکانات جدید سامانه
                </ResponsiveDialogTitle>
                <ResponsiveDialogDescription className="text-xs text-muted-foreground mt-0.5">
                  نسخه {activeRelease.version} — {activeRelease.date}
                </ResponsiveDialogDescription>
              </div>
            </div>
          </ResponsiveDialogHeader>

          {/* Release Title & Badge */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              {activeRelease.title}
            </h3>
            {activeRelease.badge && (
              <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">
                {activeRelease.badge}
              </Badge>
            )}
          </div>

          {activeRelease.summary && (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {activeRelease.summary}
            </p>
          )}

          {/* Version Switcher if more than 1 release exists */}
          {releases.length > 1 && (
            <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3">
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline cursor-pointer"
              >
                <HistoryIcon className="size-3.5" />
                {showHistory ? "بستن تاریخچه نسخه‌ها" : "مشاهده تاریخچه نسخه‌های قبلی"}
              </button>

              <span className="text-[11px] text-muted-foreground">
                نسخه فعال: {activeRelease.version}
              </span>
            </div>
          )}

          {/* Collapsible History Selector */}
          {showHistory && releases.length > 1 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 rounded-lg bg-background/80 p-2 border border-border/60">
              {releases.map((rel) => (
                <button
                  key={rel.version}
                  type="button"
                  onClick={() => setSelectedVersion(rel.version)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    rel.version === activeRelease.version
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  نسخه {rel.version} ({rel.date})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Content list */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain show-scrollbar px-6 py-4 space-y-3">
          {activeRelease.items.map((item, idx) => {
            const config = CATEGORY_CONFIG[item.type] || CATEGORY_CONFIG.feature;
            const Icon = config.icon;

            return (
              <div
                key={idx}
                className="group flex items-start gap-3.5 rounded-xl border border-border/60 bg-card/60 p-4 transition-colors hover:border-border hover:bg-muted/40"
              >
                <div
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg border",
                    config.badgeClass
                  )}
                >
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[10px] font-medium border shrink-0 whitespace-nowrap",
                        config.badgeClass
                      )}
                    >
                      {config.label}
                    </span>
                    {item.title && (
                      <h4 className="text-xs font-semibold text-foreground">
                        {item.title}
                      </h4>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer: cleanly padded without negative margin clipping */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-t border-border bg-muted/40 px-6 py-4">
          <div className="text-xs text-muted-foreground hidden sm:block">
            {agency.name} · نسخه {activeRelease.version}
          </div>
          <Button
            type="button"
            onClick={handleGotIt}
            className="w-full sm:w-auto min-w-[140px] font-semibold gap-2 shadow-xs cursor-pointer"
          >
            <CheckIcon className="size-4" />
            متوجه شدم
          </Button>
        </div>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
