"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  BellRingIcon,
  Building2Icon,
  KanbanIcon,
  Loader2Icon,
  UserPlusIcon,
} from "lucide-react";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { PermissionAction, PermissionModule, type Customer } from "@/types";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import * as customerService from "@/services/customer-service";
import {
  resolveQuickCreateActions,
  type QuickCreateAction,
  type QuickCreateKind,
} from "@/lib/mobile-nav-state";
import { CustomerForm } from "@/modules/customers/customer-form";
import { LeadForm } from "@/modules/leads/lead-form";
import { ActivityForm } from "@/modules/followups/activity-form";

const KIND_ICONS: Record<QuickCreateKind, React.ComponentType<{ className?: string }>> = {
  property: Building2Icon,
  customer: UserPlusIcon,
  lead: KanbanIcon,
  activity: BellRingIcon,
};

const FORM_TITLES: Record<Exclude<QuickCreateKind, "property">, string> = {
  customer: "ثبت مشتری جدید",
  lead: "ثبت لید جدید",
  activity: "ثبت پیگیری جدید",
};

const FORM_DESCRIPTIONS: Record<Exclude<QuickCreateKind, "property">, string> = {
  customer: "اطلاعات هویتی و نقش مشتری را وارد کنید.",
  lead: "تقاضا و بودجه مشتری را در قیف فروش ثبت کنید.",
  activity: "تماس، بازدید یا یادآور بعدی را زمان‌بندی کنید.",
};

export interface QuickCreateSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Bottom sheet / modal launcher for the 4 high-frequency consultant actions:
 * Property, Customer, Lead, and Follow-Up Activity.
 */
export function QuickCreateSheet({ open, onOpenChange }: QuickCreateSheetProps) {
  const router = useRouter();
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  usePermissionStore((s) => s.activeRole);
  usePermissionStore((s) => s.permissions);
  const currentUser = useUserStore((s) => s.currentUser);
  const assignees = useUserStore((s) => s.assignees);
  const fetchAssignees = useUserStore((s) => s.fetchAssignees);

  const actions = resolveQuickCreateActions((mod: PermissionModule) =>
    hasPermission(mod, PermissionAction.CREATE),
  );

  const [activeKind, setActiveKind] = React.useState<
    Exclude<QuickCreateKind, "property"> | null
  >(null);
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [depsLoading, setDepsLoading] = React.useState(false);
  const [nestedBusy, setNestedBusy] = React.useState(false);

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (!next && nestedBusy) return;
      if (!next) {
        setActiveKind(null);
        setDepsLoading(false);
      }
      onOpenChange(next);
    },
    [nestedBusy, onOpenChange],
  );

  const loadFormDependencies = React.useCallback(async () => {
    setDepsLoading(true);
    try {
      const [custRes] = await Promise.all([
        customerService.getCustomers({ limit: 100 }).catch(() => null),
        fetchAssignees().catch(() => undefined),
      ]);
      if (custRes?.data) {
        setCustomers(custRes.data);
      }
    } finally {
      setDepsLoading(false);
    }
  }, [fetchAssignees]);

  const handlePickAction = React.useCallback(
    (action: QuickCreateAction) => {
      if (action.kind === "property") {
        handleOpenChange(false);
        router.push(action.href ?? "/properties/new");
        return;
      }

      setActiveKind(action.kind);
      if (action.kind === "customer") {
        void fetchAssignees();
      } else {
        void loadFormDependencies();
      }
    },
    [fetchAssignees, handleOpenChange, loadFormDependencies, router],
  );

  const handleSuccess = React.useCallback(() => {
    setActiveKind(null);
    onOpenChange(false);
  }, [onOpenChange]);

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogContent
        className={
          activeKind
            ? "flex h-[92dvh] max-h-[92dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:h-[min(90vh,calc(100dvh-2.5rem))] sm:max-h-[min(90vh,calc(100dvh-2.5rem))] sm:max-w-2xl"
            : "p-0 sm:max-w-md"
        }
      >
        {activeKind ? (
          <>
            <ResponsiveDialogHeader className="m-0 mb-0 shrink-0 border-b border-border/60 px-4 py-3 sm:px-6 sm:py-4">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setActiveKind(null)}
                  aria-label="بازگشت به فهرست ثبت سریع"
                >
                  <ArrowRightIcon className="size-4" />
                </Button>
                <div className="min-w-0 flex-1">
                  <ResponsiveDialogTitle className="text-base sm:text-lg">
                    {FORM_TITLES[activeKind]}
                  </ResponsiveDialogTitle>
                  <ResponsiveDialogDescription className="text-xs text-muted-foreground sm:text-sm">
                    {FORM_DESCRIPTIONS[activeKind]}
                  </ResponsiveDialogDescription>
                </div>
              </div>
            </ResponsiveDialogHeader>

            {activeKind === "customer" ? (
              <CustomerForm
                isDialogLayout
                consultants={assignees}
                onCancel={() => handleOpenChange(false)}
                onSuccess={handleSuccess}
              />
            ) : depsLoading ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-sm text-muted-foreground">
                <Loader2Icon className="size-6 animate-spin text-primary" />
                <span>در حال آماده‌سازی فرم…</span>
              </div>
            ) : activeKind === "lead" ? (
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                <LeadForm
                  customers={customers}
                  consultants={assignees}
                  defaultConsultantId={currentUser?.id}
                  onCancel={() => handleOpenChange(false)}
                  onSuccess={handleSuccess}
                />
              </div>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                <ActivityForm
                  customers={customers}
                  consultants={assignees}
                  onCustomersChange={setCustomers}
                  onNestedUiChange={setNestedBusy}
                  onSuccess={handleSuccess}
                />
              </div>
            )}
          </>
        ) : (
          <>
            <ResponsiveDialogHeader className="m-0 mb-0 border-b border-border/60 px-4 py-3 sm:px-6 sm:py-4">
              <ResponsiveDialogTitle className="text-base sm:text-lg">
                ثبت سریع
              </ResponsiveDialogTitle>
              <ResponsiveDialogDescription className="text-xs text-muted-foreground sm:text-sm">
                موردی را که می‌خواهید سریع ثبت کنید انتخاب نمایید.
              </ResponsiveDialogDescription>
            </ResponsiveDialogHeader>

            <div className="grid grid-cols-1 gap-2.5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
              {actions.map((action) => {
                const Icon = KIND_ICONS[action.kind];
                return (
                  <button
                    key={action.kind}
                    type="button"
                    onClick={() => handlePickAction(action)}
                    className="flex min-h-14 w-full items-center gap-3.5 rounded-xl border border-border/70 bg-card px-4 py-3 text-start transition-colors hover:border-primary/40 hover:bg-accent/50 active:scale-[0.99]"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-foreground">
                        {action.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {action.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
