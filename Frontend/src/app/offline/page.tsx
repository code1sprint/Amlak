"use client";

import * as React from "react";
import Link from "next/link";
import { RefreshCwIcon, WifiOffIcon, HomeIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAgency } from "@/components/agency-provider";

export default function OfflinePage() {
  const { agency } = useAgency();
  const [retrying, setRetrying] = React.useState(false);

  const handleRetry = () => {
    setRetrying(true);
    window.location.reload();
  };

  return (
    <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-background px-4 py-8 text-foreground selection:bg-primary/20">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-border/80 bg-card p-6 text-center shadow-xl md:p-8">
        {/* Subtle decorative glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 -z-0 h-36 w-72 -translate-x-1/2 rounded-full bg-[var(--brand-primary)] opacity-15 blur-3xl"
        />

        {/* Icon Circle */}
        <div className="relative mx-auto mb-5 flex size-20 items-center justify-center rounded-2xl border border-border/60 bg-muted/40 shadow-inner">
          <WifiOffIcon className="size-10 text-[var(--brand-primary)] dark:text-[var(--brand-secondary)]" />
          <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-destructive text-[10px] text-destructive-foreground">
            !
          </span>
        </div>

        {/* Heading & description */}
        <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
          ارتباط اینترنتی برقرار نیست
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          به نظر می‌رسد دستگاه شما به اینترنت متصل نیست یا شبکه با اختلال مواجه
          شده است. لطفاً وضعیت شبکه را بررسی کرده و مجدداً تلاش کنید.
        </p>

        {/* Action buttons */}
        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button
            variant="default"
            size="lg"
            onClick={handleRetry}
            disabled={retrying}
            className="w-full gap-2 sm:w-auto"
          >
            <RefreshCwIcon
              className={`size-4 ${retrying ? "animate-spin" : ""}`}
            />
            {retrying ? "در حال بررسی ارتباط…" : "تلاش مجدد"}
          </Button>

          <Button
            render={<Link href="/dashboard" />}
            variant="outline"
            size="lg"
            className="w-full gap-2 sm:w-auto"
          >
            <HomeIcon className="size-4" />
            داشبورد مشاوران
          </Button>
        </div>

        {/* Status pill */}
        <div className="mt-6 border-t border-border/40 pt-4 text-xs text-muted-foreground">
          سامانه هوشمند {agency.name} · حالت آفلاین
        </div>
      </div>
    </div>
  );
}
