"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Building2, MenuIcon, XIcon, GlobeIcon, ArrowLeftIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { NAV_LINKS, BRAND } from "@/components/landing/data/content";

/** Track which section id is currently centered in the viewport. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = React.useState<string>("");
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: [0, 0.25, 0.5, 1] },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <a
      href="#hero"
      onClick={(e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
        onClick?.();
      }}
      className="group flex items-center gap-2.5"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform duration-300 group-hover:scale-105">
        <Building2 className="size-5" />
      </span>
      <span className="font-heading text-base font-bold tracking-tight text-foreground">
        {BRAND.name} <span className="font-light text-muted-foreground">{BRAND.suffix}</span>
      </span>
    </a>
  );
}

export function SiteNav() {
  const [scrolled, setScrolled] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const ids = React.useMemo(() => NAV_LINKS.map((l) => l.href.replace("#", "")), []);
  const active = useActiveSection(ids);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-3 sm:pt-4"
    >
      <nav
        className={cn(
          "flex w-full max-w-6xl items-center justify-between gap-4 rounded-2xl px-3 py-2 transition-all duration-500 sm:px-4",
          scrolled
            ? "border border-border/60 bg-background/80 shadow-lg shadow-black/5 backdrop-blur-xl"
            : "border border-transparent bg-transparent",
        )}
      >
        <Brand onClick={() => setOpen(false)} />

        {/* Desktop links */}
        <div className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const isActive = active === link.href.replace("#", "");
            return (
              <a
                key={link.href}
                href={link.href}
                className={cn(
                  "relative rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 -z-10 rounded-lg bg-muted"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                ) : null}
                {link.label}
              </a>
            );
          })}
        </div>

        {/* Right cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="hidden items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium text-muted-foreground md:inline-flex">
            <GlobeIcon className="size-3.5" />
            فا
          </span>
          <ThemeSwitcher />
          <Link
            href="/login"
            className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            ورود
          </Link>
          <Link
            href="/dashboard"
            className="group relative hidden items-center gap-1.5 overflow-hidden rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:shadow-md sm:inline-flex"
          >
            <span className="relative z-10">ورود به سامانه</span>
            <ArrowLeftIcon className="relative z-10 size-3.5 transition-transform group-hover:-translate-x-0.5" />
          </Link>

          {/* Mobile toggle */}
          <button
            type="button"
            aria-label="منو"
            onClick={() => setOpen((v) => !v)}
            className="flex size-9 items-center justify-center rounded-lg border border-border/60 text-foreground lg:hidden"
          >
            {open ? <XIcon className="size-4" /> : <MenuIcon className="size-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-x-4 top-[4.5rem] z-40 rounded-2xl border border-border/60 bg-background/95 p-3 shadow-xl backdrop-blur-xl lg:hidden"
          >
            <div className="flex flex-col">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {link.label}
                </a>
              ))}
              <div className="my-2 h-px bg-border/60" />
              <Link
                href="/dashboard"
                className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"
              >
                ورود به سامانه
                <ArrowLeftIcon className="size-4" />
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  );
}
