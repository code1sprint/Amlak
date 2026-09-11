"use client";

/**
 * AMLAK CRM — Leads / Sales Funnel (scaffold)
 * -------------------------------------------
 * Permission-gated entry for the LEADS module. Full funnel UI lands later;
 * this page wires navigation + access checks so the module is usable in the
 * permission matrix and sidebar today.
 */

import * as React from "react";
import { KanbanIcon, ShieldOffIcon } from "lucide-react";

import { PermissionAction, PermissionModule } from "@/constants";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import { EmptyState, PageHeader, type Breadcrumb } from "@/components/shared";

export default function LeadsPage() {
  const currentUser = useUserStore((s) => s.currentUser);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const permissions = usePermissionStore((s) => s.permissions);
  const activeRole = usePermissionStore((s) => s.activeRole);

  React.useEffect(() => {
    void fetchPermissions();
  }, [fetchPermissions]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  // Re-evaluate when role or matrix changes (hasPermission is a stable fn).
  const canView = React.useMemo(
    () => hasPermission(PermissionModule.LEADS, PermissionAction.VIEW),
    [hasPermission, activeRole, permissions],
  );

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "قیف و لید" },
  ];

  if (!canView) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="قیف و لید فروش"
          description="مدیریت لیدها و مراحل قیف فروش"
          breadcrumbs={breadcrumbs}
        />
        <EmptyState
          icon={ShieldOffIcon}
          title="دسترسی ندارید"
          description="نقش شما مجوز مشاهده ماژول قیف و لید را ندارد."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="قیف و لید فروش"
        description="مدیریت لیدها و مراحل قیف فروش — جدا از فعالیت‌ها و مشتریان"
        breadcrumbs={breadcrumbs}
      />
      <EmptyState
        icon={KanbanIcon}
        title="به زودی"
        description="برد قیف فروش و مدیریت لیدها در این ماژول پیاده‌سازی می‌شود."
      />
    </div>
  );
}
