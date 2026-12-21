"use client";

import * as React from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  DownloadIcon,
  ShareIcon,
  PlusSquareIcon,
  XIcon,
  SparklesIcon,
  MonitorIcon,
  LaptopIcon,
} from "lucide-react";

import { useAgency } from "@/components/agency-provider";
import { useMounted } from "@/hooks/use-mounted";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import { needsMobileBottomNavPadding } from "@/lib/mobile-nav-state";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function InstallPrompt() {
  const { agency } = useAgency();
  const agencyName = agency.name || "املاک پالیز";
  const agencyShortName = agency.shortName || agencyName;
  const mounted = useMounted();
  const pathname = usePathname() ?? "";
  const hasBottomNav = needsMobileBottomNavPadding(pathname);
  const {
    canShow,
    isIOS,
    showIosGuide,
    setShowIosGuide,
    showDesktopGuide,
    setShowDesktopGuide,
    install,
    dismiss,
  } = usePwaInstall({ trackBanner: true });

  if (!mounted) {
    return null;
  }

  return (
    <>
      {/* Floating Bottom Card Banner */}
      {canShow ? (
        <aside
        aria-label="پیشنهاد نصب وب‌اپلیکیشن"
        className={cn(
          "fixed left-4 right-4 z-40 mx-auto max-w-md animate-in fade-in slide-in-from-bottom-5 duration-300 sm:left-auto sm:right-6 sm:w-96",
          hasBottomNav
            ? "bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-[calc(1rem+env(safe-area-inset-bottom))]"
            : "bottom-[calc(1rem+env(safe-area-inset-bottom))]",
        )}
      >
        <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-card/95 p-4 shadow-2xl backdrop-blur-md">
          {/* Subtle burgundy ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 h-28 w-28 rounded-full bg-[var(--brand-primary)] opacity-15 blur-2xl"
          />

          <div className="flex items-start gap-3">
            {/* App Icon */}
            <div className="relative flex size-12 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-[var(--brand-primary)]/10 p-2 text-[var(--brand-primary)] shadow-sm dark:bg-[var(--brand-secondary)]/20 dark:text-[var(--brand-secondary)]">
              <Image
                src="/icons/icon-192.png"
                alt={`لوگوی ${agencyShortName}`}
                width={40}
                height={40}
                className="size-8 rounded-lg object-contain"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h4 className="text-sm font-bold text-foreground">
                  نصب وب‌اپلیکیشن {agencyShortName}
                </h4>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--brand-primary)]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--brand-primary)] dark:bg-[var(--brand-secondary)]/20 dark:text-[var(--brand-secondary)]">
                  <SparklesIcon className="size-2.5" />
                  سریع‌تر
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                برای دسترسی سریع از دسکتاپ یا صفحه اصلی گوشی و استفاده در
                پنجره مستقل، اپلیکیشن را نصب کنید.
              </p>
            </div>

            {/* Dismiss Cross */}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={dismiss}
              aria-label="بستن پیشنهاد نصب"
              className="text-muted-foreground hover:text-foreground"
            >
              <XIcon className="size-4" />
            </Button>
          </div>

          {/* Action buttons */}
          <div className="mt-3.5 flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={dismiss}
              className="text-xs text-muted-foreground"
            >
              الان نه
            </Button>

            <Button
              variant="default"
              size="sm"
              onClick={install}
              className="gap-1.5 text-xs font-semibold shadow-sm"
            >
              {isIOS ? (
                <>
                  <ShareIcon className="size-3.5" />
                  راهنمای نصب در آیفون
                </>
              ) : (
                <>
                  <DownloadIcon className="size-3.5" />
                  نصب برنامه
                </>
              )}
            </Button>
          </div>
        </div>
      </aside>
      ) : null}

      {/* iOS Safari Instruction Modal */}
      {showIosGuide ? (
        <div
          role="dialog"
          aria-modal="true"
          data-slot="dialog-popup"
          aria-label="راهنمای افزودن به صفحه اصلی در iOS"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-xs sm:items-center"
        >
          <div className="relative w-full max-w-sm rounded-2xl border border-border/80 bg-card p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <h3 className="text-sm font-bold text-foreground">
                راهنمای نصب در iOS Safari
              </h3>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowIosGuide(false)}
                aria-label="بستن راهنما"
              >
                <XIcon className="size-4" />
              </Button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs text-foreground">
              <div className="flex items-start gap-3 rounded-lg border border-border/60 bg-muted/40 p-2.5">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-background text-primary shadow-xs">
                  <ShareIcon className="size-4" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">مرحله ۱:</p>
                  <p className="mt-0.5 text-muted-foreground">
                    در نوار ابزار پایین مرورگر سافاری روی دکمه اشتراک‌گذاری
                    (Share ⎋) بزنید.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-border/60 bg-muted/40 p-2.5">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-background text-primary shadow-xs">
                  <PlusSquareIcon className="size-4" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">مرحله ۲:</p>
                  <p className="mt-0.5 text-muted-foreground">
                    در لیست گزینه‌ها، «افزودن به صفحه اصلی» (Add to Home Screen ⊞)
                    را انتخاب کنید.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-border/60 bg-muted/40 p-2.5">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-background text-primary shadow-xs">
                  <span className="text-xs font-bold text-primary">۳</span>
                </div>
                <div>
                  <p className="font-semibold text-foreground">مرحله ۳:</p>
                  <p className="mt-0.5 text-muted-foreground">
                    در بالای صفحه سمت راست روی دکمه «افزودن» (Add) بزنید تا آیکون{" "}
                    {agencyShortName} به گوشی شما اضافه شود.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <Button
                variant="default"
                size="sm"
                onClick={() => setShowIosGuide(false)}
                className="w-full text-xs font-semibold"
              >
                متوجه شدم
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Desktop / Manual Browser Guide Modal */}
      {showDesktopGuide ? (
        <div
          role="dialog"
          aria-modal="true"
          data-slot="dialog-popup"
          aria-label="راهنمای نصب مرورگر"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-xs"
        >
          <div className="relative w-full max-w-sm rounded-2xl border border-border/80 bg-card p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <h3 className="text-sm font-bold text-foreground">
                نحوه نصب در مرورگر
              </h3>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowDesktopGuide(false)}
                aria-label="بستن راهنما"
              >
                <XIcon className="size-4" />
              </Button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-foreground">
              <div className="flex items-start gap-3 rounded-lg border border-border/60 bg-muted/40 p-2.5">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-background text-primary shadow-xs">
                  <MonitorIcon className="size-4" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">در کامپیوتر (Chrome / Edge):</p>
                  <p className="mt-0.5 text-muted-foreground">
                    در نوار آدرس مرورگر روی آیکون نصب (Install یا علامت مثبت ⊕) کلیک کنید یا از منوی سه‌نقطه گزینه «نصب {agencyName}» را انتخاب نمایید.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-border/60 bg-muted/40 p-2.5">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-background text-primary shadow-xs">
                  <LaptopIcon className="size-4" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">در گوشی اندروید:</p>
                  <p className="mt-0.5 text-muted-foreground">
                    منوی سه‌نقطه بالای مرورگر کروم را لمس کرده و گزینه «افزودن به صفحه اصلی» یا «نصب برنامه» را انتخاب کنید.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <Button
                variant="default"
                size="sm"
                onClick={() => setShowDesktopGuide(false)}
                className="w-full text-xs font-semibold"
              >
                متوجه شدم
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
