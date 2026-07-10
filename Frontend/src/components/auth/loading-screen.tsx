"use client";

import { Building2, Loader2 } from "lucide-react";

/**
 * Full-screen centered loader used during session hydration and login
 * redirects, preventing any flash of unauthenticated content.
 */
export function LoadingScreen({ label }: { label?: string }) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-background">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
        <Building2 className="size-7" />
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        {label ?? "در حال بارگذاری…"}
      </div>
    </div>
  );
}
