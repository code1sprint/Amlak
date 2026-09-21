"use client";

/**
 * AMLAK CRM — Edit Property (multi-step wizard)
 */

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { PermissionAction, PermissionModule, type Property } from "@/types";
import * as propertyService from "@/services/property-service";
import { useUserStore } from "@/store/user-store";
import { useCustomerStore } from "@/store/customer-store";
import { usePermissionStore } from "@/store/permission-store";
import { EmptyState, ListSkeleton, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { PropertyWizard } from "@/modules/properties/wizard/property-wizard";
import { Building2Icon } from "lucide-react";

export default function EditPropertyPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const users = useUserStore((s) => s.assignees);
  const fetchUsers = useUserStore((s) => s.fetchAssignees);
  const currentUser = useUserStore((s) => s.currentUser);
  const customers = useCustomerStore((s) => s.customers);
  const fetchCustomers = useCustomerStore((s) => s.fetchCustomers);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  const canUpdate = hasPermission(
    PermissionModule.PROPERTIES,
    PermissionAction.UPDATE,
  );

  const [property, setProperty] = React.useState<Property | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);

  React.useEffect(() => {
    void fetchUsers();
    void fetchPermissions();
    void fetchCustomers();
  }, [fetchUsers, fetchPermissions, fetchCustomers]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const result = await propertyService.getPropertyById(id);
        if (cancelled) return;
        if (!result) setNotFound(true);
        else setProperty(result);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="ویرایش ملک"
          breadcrumbs={[
            { label: "خانه", href: "/dashboard" },
            { label: "املاک", href: "/properties" },
            { label: "ویرایش" },
          ]}
        />
        <ListSkeleton items={6} />
      </div>
    );
  }

  if (notFound || !property) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="ویرایش ملک"
          breadcrumbs={[
            { label: "خانه", href: "/dashboard" },
            { label: "املاک", href: "/properties" },
            { label: "ویرایش" },
          ]}
        />
        <EmptyState
          icon={Building2Icon}
          title="ملک یافت نشد"
          description="این ملک وجود ندارد یا حذف شده است."
          action={
            <Button nativeButton={false} render={<Link href="/properties" />}>
              بازگشت به لیست
            </Button>
          }
        />
      </div>
    );
  }

  if (!canUpdate || !property.canManage) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="ویرایش ملک"
          description={
            !canUpdate
              ? "دسترسی ویرایش برای نقش شما فعال نیست."
              : "فقط مشاور فایل، مدیران، یا اعضای تیم فایل آژانس می‌توانند آن را ویرایش کنند."
          }
          breadcrumbs={[
            { label: "خانه", href: "/dashboard" },
            { label: "املاک", href: "/properties" },
            { label: property.code, href: `/properties/${property.id}` },
          ]}
        />
        <EmptyState
          icon={Building2Icon}
          title="ویرایش مجاز نیست"
          description="شما دسترسی ویرایش این فایل را ندارید. برای تغییر با مدیر یا مشاور فایل هماهنگ کنید."
          action={
            <Button
              nativeButton={false}
              render={<Link href={`/properties/${property.id}`} />}
            >
              بازگشت به جزئیات ملک
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`ویرایش ${property.title}`}
        description={`کد ملک: ${property.code}`}
        breadcrumbs={[
          { label: "خانه", href: "/dashboard" },
          { label: "املاک", href: "/properties" },
          { label: property.code, href: `/properties/${property.id}` },
          { label: "ویرایش" },
        ]}
      />
      <PropertyWizard
        property={property}
        owners={customers}
        consultants={users}
      />
    </div>
  );
}
