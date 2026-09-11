"use client";

import { Loader2 } from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";

/**
 * Full-screen centered loader used during session hydration and login
 * redirects, preventing any flash of unauthenticated content.
 */
export function LoadingScreen({ label }: { label?: string }) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-background">
      <BrandLogo size={56} priority />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        {label ?? "در حال بارگذاری…"}
      </div>
    </div>
  );
}
