"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRightIcon, PrinterIcon } from "lucide-react";

import { PermissionAction, PermissionModule, type Property } from "@/types";
import * as propertyService from "@/services/property-service";
import { useAgency } from "@/components/agency-provider";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared";
import { PropertySheetTableTemplate } from "@/modules/properties/property-sheet-table";
import {
  buildPropertySheetBrand,
  buildPropertySheetTableRow,
  parseSheetIds,
} from "@/modules/properties/property-sheet-data";
import { toPersianDigits } from "@/lib/jalali";
import "@/modules/properties/property-sheet.css";

export default function PropertySheetsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="grid min-h-dvh place-items-center bg-[#eceae6] text-sm text-[#6b6560]">
          در حال آماده‌سازی فهرست…
        </div>
      }
    >
      <PropertySheetsContent />
    </React.Suspense>
  );
}

function PropertySheetsContent() {
  const searchParams = useSearchParams();
  const ids = React.useMemo(
    () => parseSheetIds(searchParams.get("ids")),
    [searchParams],
  );

  const { agency } = useAgency();
  const currentUser = useUserStore((s) => s.currentUser);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canPrint = hasPermission(PermissionModule.PROPERTIES, PermissionAction.PRINT);

  const [properties, setProperties] = React.useState<Property[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    void fetchPermissions();
  }, [fetchPermissions]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      if (ids.length === 0) {
        setProperties([]);
        setLoading(false);
        return;
      }
      const results = await Promise.all(ids.map((id) => propertyService.getPropertyById(id)));
      if (cancelled) return;
      setProperties(results.filter((item): item is Property => Boolean(item?.canFullManage)));
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [ids]);

  const brand = buildPropertySheetBrand(agency);
  const rows = properties.map((property) => buildPropertySheetTableRow(property));

  React.useEffect(() => {
    if (rows.length === 0) return;
    const previous = document.title;
    document.title = `${brand.name} — فهرست فایل‌ها`;
    return () => {
      document.title = previous;
    };
  }, [brand.name, rows.length]);

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#eceae6] text-sm text-[#6b6560]">
        در حال آماده‌سازی فهرست…
      </div>
    );
  }

  if (!canPrint || rows.length === 0) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <EmptyState
          title="فهرستی برای چاپ نیست"
          description="فقط فایل‌های خودتان را می‌توانید به‌صورت جدول PDF بگیرید."
          action={
            <Button nativeButton={false} render={<Link href="/properties" />}>
              <ArrowRightIcon className="rtl:rotate-180" />
              بازگشت به املاک
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="sheet-page light min-h-dvh bg-[#eceae6] text-[#161210]">
      <div className="sheet-toolbar mx-auto flex max-w-[297mm] flex-wrap items-center justify-between gap-2 px-4 py-3 print:hidden">
        <Button variant="outline" nativeButton={false} render={<Link href="/properties" />}>
          <ArrowRightIcon className="rtl:rotate-180" />
          بازگشت به املاک
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-[#5c514c]">
            {toPersianDigits(rows.length)} فایل · برگه افقی A4 · مقصد چاپ را PDF بگذارید.
          </p>
          <Button onClick={() => window.print()}>
            <PrinterIcon />
            ذخیره PDF / چاپ
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto px-4 pb-8 print:overflow-visible print:px-0 print:pb-0">
        <div className="sheet-paper-landscape mx-auto">
          <PropertySheetTableTemplate brand={brand} rows={rows} />
        </div>
      </div>
    </div>
  );
}
