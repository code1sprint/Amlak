"use client";

import * as React from "react";
import Link from "next/link";
import { LockIcon, SparklesIcon } from "lucide-react";

import type { AmlakFeatureFlag } from "@/types/license";
import { useLicenseStore } from "@/store/license-store";
import { useUserStore } from "@/store/user-store";
import { UserRole } from "@/types";
import { PLAN_LABELS_FA } from "@/lib/license-helpers";

interface FeatureGateProps {
  feature: AmlakFeatureFlag;
  title?: string;
  description?: string;
  requiredPlan?: "professional" | "enterprise";
  children: React.ReactNode;
}

export function FeatureGate({
  feature,
  title = "این قابلیت در پلن فعلی شما فعال نیست",
  description = "برای دسترسی به این بخش، اشتراک خود را در پنل کاراپرداز ارتقا دهید.",
  requiredPlan,
  children,
}: FeatureGateProps) {
  const loaded = useLicenseStore((s) => s.loaded);
  const status = useLicenseStore((s) => s.status);
  const hasFeature = useLicenseStore((s) => s.hasFeature);
  const currentUser = useUserStore((s) => s.currentUser);
  const isSuperAdmin = currentUser?.role === UserRole.SUPER_ADMIN;

  if (!loaded || !status?.configured || hasFeature(feature)) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto my-10 max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-xs">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <LockIcon className="h-6 w-6" />
      </div>
      <h2 className="font-heading text-lg font-bold text-foreground">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      {requiredPlan ? (
        <p className="mt-2 text-xs font-medium text-primary">
          نیازمند پلن {PLAN_LABELS_FA[requiredPlan] ?? requiredPlan}
        </p>
      ) : null}
      {isSuperAdmin ? (
        <div className="mt-5 flex justify-center">
          <Link
            href="/settings?tab=subscription"
            className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <SparklesIcon className="me-2 h-4 w-4" />
            مشاهده اشتراک و امکانات
          </Link>
        </div>
      ) : null}
    </div>
  );
}
