"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { HomeIcon, RefreshCwIcon, ArrowRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { useAgency } from "@/components/agency-provider";
import { CTAButton } from "@/components/landing/ui/blocks";
import {
  AuroraBackground,
  GridBackdrop,
  NoiseOverlay,
} from "@/components/landing/effects/ambient";
import { ErrorIllustration, type ErrorKind } from "./error-illustration";

export type ErrorPageKind = ErrorKind;

export type AppErrorPageProps = {
  kind: ErrorPageKind;
  /** `full` = public / root crash. `inset` = inside CRM or print chrome. */
  layout?: "full" | "inset";
  onRetry?: () => void;
  digest?: string;
};

const COPY: Record<
  ErrorPageKind,
  { code: string; eyebrow: string; title: string; body: string }
> = {
  "not-found": {
    code: "۴۰۴",
    eyebrow: "پلاک روی نقشه نیست",
    title: "این آدرس در محلهٔ پالیز پیدا نشد",
    body: "صفحه‌ای که دنبالش می‌گردید ساخته نشده، جابه‌جا شده یا از نقشه حذف شده است. از صفحهٔ اصلی مسیر تازه‌ای انتخاب کنید یا آگهی‌های فعال را ببینید.",
  },
  error: {
    code: "۵۰۰",
    eyebrow: "توقف موقت ساخت",
    title: "این سازه فعلاً قابل بازدید نیست",
    body: "یک اتفاق پیش‌بینی‌نشده کار را متوقف کرد. چند لحظه دیگر دوباره تلاش کنید؛ اگر ادامه داشت با پشتیبانی تماس بگیرید.",
  },
};

const EASE = [0.16, 1, 0.3, 1] as const;

function isPublicPath(pathname: string) {
  return (
    pathname === "/" ||
    pathname === "/login" ||
    pathname.startsWith("/listings") ||
    pathname.startsWith("/about")
  );
}

/**
 * Dedicated error canvas used by not-found, error, and global-error.
 * Real-estate survey metaphor, burgundy brand, RTL, light + dark.
 */
export function AppErrorPage({
  kind,
  layout = "full",
  onRetry,
  digest,
}: AppErrorPageProps) {
  const { agency } = useAgency();
  const pathname = usePathname();
  const router = useRouter();
  const reduce = useReducedMotion();
  const copy = COPY[kind];
  const name = agency.name || DEFAULT_AGENCY.name;
  const inCrm = layout === "inset" || (!isPublicPath(pathname) && kind === "error");
  const homeHref = inCrm ? "/dashboard" : "/";
  const secondaryHref = inCrm ? "/search" : "/listings";
  const secondaryLabel = inCrm ? "جستجوی سامانه" : "مشاهدهٔ آگهی‌ها";
  const support = agency.supportEmail || agency.email || DEFAULT_AGENCY.supportEmail;
  const phone = agency.phone || DEFAULT_AGENCY.phone;

  return (
    <div
      className={cn(
        "relative isolate flex flex-col overflow-hidden bg-background text-foreground",
        layout === "full"
          ? "min-h-dvh"
          : "-m-4 min-h-[calc(100dvh-4rem)] w-[calc(100%+2rem)] md:-m-6 md:w-[calc(100%+3rem)] lg:-m-8 lg:w-[calc(100%+4rem)]",
      )}
    >
      <AuroraBackground variant="hero" />
      <GridBackdrop />
      <NoiseOverlay />

      {layout === "full" ? (
        <header className="relative z-10 flex items-center justify-between px-5 py-4 md:px-10">
          <Link href={homeHref} className="inline-flex items-center gap-2.5">
            <BrandLogo size={40} priority />
            <span className="font-heading text-sm font-bold tracking-tight md:text-base">
              {name}
            </span>
          </Link>
          <ThemeSwitcher />
        </header>
      ) : null}

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-10 px-5 py-8 md:px-10 lg:flex-row lg:gap-16 lg:py-12">
        <div className="w-full max-w-md shrink-0 lg:max-w-none lg:flex-1">
          <ErrorIllustration kind={kind} />
        </div>

        <div className="flex w-full max-w-xl flex-col items-start text-start lg:flex-1">
          <motion.span
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm"
          >
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--brand-secondary)] opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-[var(--brand-secondary)]" />
            </span>
            {copy.eyebrow}
          </motion.span>

          <motion.p
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
            className="mt-5 font-heading text-7xl font-black leading-none tracking-tight text-gradient-accent sm:text-8xl"
          >
            {copy.code}
          </motion.p>

          <motion.h1
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.14, ease: EASE }}
            className="mt-5 text-balance text-2xl font-bold leading-snug tracking-tight sm:text-3xl md:text-4xl"
          >
            {copy.title}
          </motion.h1>

          <motion.p
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
            className="mt-4 max-w-md text-pretty text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8"
          >
            {copy.body}
          </motion.p>

          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.28, ease: EASE }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            {onRetry ? (
              <CTAButton onClick={onRetry} icon={false}>
                <RefreshCwIcon className="size-4" />
                تلاش دوباره
              </CTAButton>
            ) : (
              <CTAButton href={homeHref} icon={false}>
                <HomeIcon className="size-4" />
                صفحهٔ اصلی
              </CTAButton>
            )}
            <CTAButton
              href={onRetry ? homeHref : secondaryHref}
              variant="outline"
              icon={false}
            >
              {onRetry ? (
                <>
                  <HomeIcon className="size-4" />
                  صفحهٔ اصلی
                </>
              ) : (
                secondaryLabel
              )}
            </CTAButton>
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex h-11 items-center gap-1.5 px-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowRightIcon className="size-4" />
              بازگشت
            </button>
          </motion.div>

          {digest ? (
            <p className="mt-6 font-mono text-[11px] tracking-wide text-muted-foreground/70" dir="ltr">
              کد پیگیری: {digest}
            </p>
          ) : null}
        </div>
      </main>

      <footer className="relative z-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-5 py-5 text-xs text-muted-foreground md:px-10">
        <span>{name}</span>
        <span className="hidden size-1 rounded-full bg-border sm:inline-block" />
        {phone ? (
          <a href={`tel:${phone.replace(/\s/g, "")}`} className="hover:text-foreground" dir="ltr">
            {phone}
          </a>
        ) : null}
        {support ? (
          <a href={`mailto:${support}`} className="hover:text-foreground" dir="ltr">
            {support}
          </a>
        ) : null}
      </footer>
    </div>
  );
}
