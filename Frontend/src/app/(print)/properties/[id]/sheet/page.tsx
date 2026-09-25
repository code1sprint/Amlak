"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRightIcon, PrinterIcon } from "lucide-react";

import { PermissionAction, PermissionModule } from "@/types";
import * as propertyService from "@/services/property-service";
import { useAgency } from "@/components/agency-provider";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared";
import { PropertySheetTemplate } from "@/modules/properties/property-sheet-template";
import {
  buildPropertySheetBrand,
  buildPropertySheetModel,
} from "@/modules/properties/property-sheet-data";
import type { Property } from "@/types";
import "@/modules/properties/property-sheet.css";

export default function PropertySheetPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const { agency } = useAgency();
  const currentUser = useUserStore((s) => s.currentUser);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canPrint = hasPermission(PermissionModule.PROPERTIES, PermissionAction.PRINT);

  const [property, setProperty] = React.useState<Property | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [forbidden, setForbidden] = React.useState(false);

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
      try {
        const result = await propertyService.getPropertyById(id);
        if (cancelled) return;
        if (!result || !result.canFullManage) {
          setForbidden(true);
          setProperty(null);
        } else {
          setForbidden(false);
          setProperty(result);
        }
      } catch {
        if (!cancelled) {
          setForbidden(true);
          setProperty(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const brand = property ? buildPropertySheetBrand(agency) : null;
  const model = property ? buildPropertySheetModel(property) : null;

  React.useEffect(() => {
    if (!brand || !model) return;
    const previous = document.title;
    document.title = `${brand.name} — ${model.title}`;
    return () => {
      document.title = previous;
    };
  }, [brand, model]);

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#eceae6] text-sm text-[#6b6560]">
        در حال آماده‌سازی برگه…
      </div>
    );
  }

  if (!canPrint || forbidden || !property || !brand || !model) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <EmptyState
          title="دسترسی به برگه PDF نیست"
          description="فقط مشاور مالک فایل یا مدیران می‌توانند این برگه را بگیرند."
          action={
            <Button nativeButton={false} render={<Link href={`/properties/${id}`} />}>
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
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={`/properties/${id}`} />}
        >
          <ArrowRightIcon className="rtl:rotate-180" />
          بازگشت به فایل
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
        <div className="sheet-paper mx-auto print:m-0">
          <PropertySheetTemplate brand={brand} model={model} />
        </div>
      </div>
    </div>
  );
}
