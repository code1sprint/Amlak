"use client";

/**
 * AMLAK CRM — Create Property (multi-step wizard)
 */

import * as React from "react";
import { PermissionAction, PermissionModule } from "@/types";
import { useUserStore } from "@/store/user-store";
import { useCustomerStore } from "@/store/customer-store";
import { usePermissionStore } from "@/store/permission-store";
import { PageHeader } from "@/components/shared";
import { PropertyWizard } from "@/modules/properties/wizard/property-wizard";

export default function NewPropertyPage() {
  const users = useUserStore((s) => s.assignees);
  const fetchUsers = useUserStore((s) => s.fetchAssignees);
  const currentUser = useUserStore((s) => s.currentUser);
  const customers = useCustomerStore((s) => s.customers);
  const fetchCustomers = useCustomerStore((s) => s.fetchCustomers);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  const canCreate = hasPermission(
    PermissionModule.PROPERTIES,
    PermissionAction.CREATE,
  );

  React.useEffect(() => {
    void fetchUsers();
    void fetchPermissions();
    void fetchCustomers();
  }, [fetchUsers, fetchPermissions, fetchCustomers]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  if (!canCreate) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="افزودن ملک"
          description="دسترسی ایجاد ملک برای نقش شما فعال نیست."
          breadcrumbs={[
            { label: "خانه", href: "/dashboard" },
            { label: "املاک", href: "/properties" },
            { label: "افزودن" },
          ]}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="افزودن ملک جدید"
        description="اطلاعات ملک را مرحله‌ به‌ مرحله تکمیل کنید."
        breadcrumbs={[
          { label: "خانه", href: "/dashboard" },
          { label: "املاک", href: "/properties" },
          { label: "افزودن" },
        ]}
      />
      <PropertyWizard owners={customers} consultants={users} />
    </div>
  );
}
