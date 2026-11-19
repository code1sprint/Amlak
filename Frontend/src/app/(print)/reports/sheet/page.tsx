"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRightIcon, PrinterIcon } from "lucide-react";

import { PermissionAction, PermissionModule, type KpiResponse } from "@/types";
import { getKpi } from "@/services/kpi-service";
import { useAgency } from "@/components/agency-provider";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import { canViewOrgReports } from "@/lib/crm-access";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared";
import { buildPropertySheetBrand } from "@/modules/properties/property-sheet-data";
import { buildReportSheetModel } from "@/modules/reports/report-sheet-data";
import {
  isReportDateRange,
  reportRangeBounds,
  reportRangeLabel,
} from "@/modules/reports/report-range";
import { ReportSheetTemplate } from "@/modules/reports/report-sheet-template";
import "@/modules/reports/report-sheet.css";

export default function ReportSheetPage() {
  return (
    <React.Suspense
      fallback={
        <div className="grid min-h-dvh place-items-center bg-[#eceae6] text-sm text-[#6b6560]">
          در حال آماده‌سازی گزارش…
        </div>
      }
    >
      <ReportSheetContent />
    </React.Suspense>
  );
}

function ReportSheetContent() {
  const searchParams = useSearchParams();
  const range = isReportDateRange(searchParams.get("range"))
    ? searchParams.get("range")!
    : "month";
  const consultantParam = searchParams.get("consultant")?.trim() || "";

  const { agency } = useAgency();
  const currentUser = useUserStore((s) => s.currentUser);
  const users = useUserStore((s) => s.assignees);
  const fetchUsers = useUserStore((s) => s.fetchAssignees);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const permissionsReady = usePermissionStore((s) => s.ready);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canView = hasPermission(PermissionModule.REPORTS, PermissionAction.VIEW);
  const canViewOrg = canViewOrgReports(
    currentUser?.role,
    hasPermission(PermissionModule.REPORTS, PermissionAction.VIEW_ORG),
  );

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [kpi, setKpi] = React.useState<KpiResponse | null>(null);

  React.useEffect(() => {
    void fetchPermissions();
  }, [fetchPermissions]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  React.useEffect(() => {
    if (canViewOrg) void fetchUsers();
  }, [canViewOrg, fetchUsers]);

  React.useEffect(() => {
    let active = true;
    const { from, to } = reportRangeBounds(range);
    const consultantId = canViewOrg && consultantParam ? consultantParam : undefined;
    setLoading(true);
    setError(null);
    getKpi({ from, to, consultantId })
      .then((result) => {
        if (!active) return;
        setKpi(result);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setKpi(null);
        setError(err instanceof Error ? err.message : "بارگذاری گزارش ناموفق بود");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range, consultantParam, canViewOrg]);

  const brand = buildPropertySheetBrand(agency);
  const consultantName = consultantParam
    ? users.find((user) => user.id === consultantParam)?.name
    : undefined;
  const model = kpi
    ? buildReportSheetModel(kpi, {
        rangeLabel: reportRangeLabel(range),
        scopeLabel:
          consultantName || (kpi.scope === "org" ? "همه کارشناسان" : "عملکرد شخصی"),
        users,
      })
    : null;

  React.useEffect(() => {
    if (!model) return;
    const previous = document.title;
    document.title = `${brand.name} — گزارش عملکرد`;
    return () => {
      document.title = previous;
    };
  }, [brand.name, model]);

  if (loading || !permissionsReady || !currentUser) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#eceae6] text-sm text-[#6b6560]">
        در حال آماده‌سازی گزارش…
      </div>
    );
  }

  if (!canView || error || !model) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <EmptyState
          title="برگه گزارش آماده نیست"
          description={error || "دسترسی مشاهدهٔ گزارش‌ها لازم است."}
          action={
            <Button nativeButton={false} render={<Link href="/reports" />}>
              <ArrowRightIcon className="rtl:rotate-180" />
              بازگشت
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="sheet-page light min-h-dvh bg-[#eceae6] text-[#161210]">
      <div className="sheet-toolbar mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-2 px-4 py-3 print:hidden">
        <Button variant="outline" nativeButton={false} render={<Link href="/reports" />}>
          <ArrowRightIcon className="rtl:rotate-180" />
          بازگشت به گزارش‌ها
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-[#5c514c]">
            در پنجره چاپ، مقصد را «ذخیره به‌صورت PDF» بگذارید.
          </p>
          <Button onClick={() => window.print()}>
            <PrinterIcon />
            ذخیره PDF / چاپ
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto px-4 pb-8 print:m-0 print:overflow-visible print:p-0">
        <div className="report-paper">
          <ReportSheetTemplate brand={brand} model={model} />
        </div>
      </div>
    </div>
  );
}
