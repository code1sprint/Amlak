"use client";

import * as React from "react";
import type { UseFormReturn } from "react-hook-form";

import { USER_ROLE_LABELS } from "@/constants";
import { FileOwnership, type User } from "@/types";
import { Checkbox } from "@/components/ui/checkbox";
import type { PropertyFormValues } from "@/modules/properties/property-schema";
import { TagToggle } from "./wizard-fields";

export function TeamCollaboratorsField({
  form,
  consultants,
  currentUserId,
  canFullManage = true,
}: {
  form: UseFormReturn<PropertyFormValues>;
  consultants: User[];
  currentUserId?: string;
  canFullManage?: boolean;
}) {
  const { watch, setValue } = form;
  const fileOwnership = watch("fileOwnership");
  const followerIds = watch("followerIds") ?? [];
  const consultantId = watch("consultantId");
  const isAgency = fileOwnership === FileOwnership.AGENCY;
  const lockedTeamId = consultantId || currentUserId;

  React.useEffect(() => {
    if (!isAgency || !lockedTeamId) return;
    if (followerIds.includes(lockedTeamId)) return;
    setValue("followerIds", [...followerIds, lockedTeamId], { shouldDirty: false });
  }, [isAgency, lockedTeamId, followerIds, setValue]);

  const setHasTeam = (checked: boolean) => {
    if (!canFullManage) return;
    if (checked) {
      setValue("fileOwnership", FileOwnership.AGENCY, { shouldDirty: true });
      if (lockedTeamId) {
        const next = followerIds.includes(lockedTeamId)
          ? followerIds
          : [...followerIds, lockedTeamId];
        setValue("followerIds", next, { shouldDirty: true });
      }
      return;
    }
    setValue("fileOwnership", FileOwnership.CONSULTANT, { shouldDirty: true });
    setValue("followerIds", [], { shouldDirty: true });
  };

  const toggleFollower = (id: string) => {
    if (!canFullManage) return;
    if (lockedTeamId && id === lockedTeamId && followerIds.includes(id)) {
      return;
    }
    const next = followerIds.includes(id)
      ? followerIds.filter((x) => x !== id)
      : [...followerIds, id];
    setValue("followerIds", next, { shouldDirty: true });
  };

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-sm">
        <Checkbox
          checked={isAgency}
          disabled={!canFullManage}
          onCheckedChange={(v) => setHasTeam(Boolean(v))}
        />
        <span>افزودن همکار به این فایل</span>
      </label>
      <p className="text-xs text-muted-foreground">
        همکاران می‌توانند عکس، قیمت، وضعیت و توضیحات عمومی را ویرایش کنند؛
        شماره مالک و یادداشت خصوصی فقط برای مشاور مسئول و مدیران است.
      </p>
      {isAgency ? (
        <div className="flex flex-wrap gap-2">
          {consultants.map((u) => (
            <TagToggle
              key={u.id}
              label={`${u.name} (${USER_ROLE_LABELS[u.role]})`}
              selected={followerIds.includes(u.id)}
              onToggle={() => toggleFollower(u.id)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
