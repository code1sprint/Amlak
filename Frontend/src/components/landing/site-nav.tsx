"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { MenuIcon, XIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { resolvePublicMarketingHref } from "@/lib/public-href";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { BrandLogo } from "@/components/brand/brand-logo";
import { useAgency } from "@/components/agency-provider";
import { useLandingContent } from "@/components/landing-content-provider";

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
  const { agency } = useAgency();
  return (
    <Link
      href="/"
      onClick={(e) => {
        if (typeof window !== "undefined" && window.location.pathname === "/") {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        onClick?.();
      }}
      className="group flex items-center gap-2.5"
    >
      <BrandLogo size={40} className="transition-transform duration-300 group-hover:scale-105" />
      <span className="font-heading text-base font-bold tracking-tight text-foreground">
        {agency.name}
      </span>
    </Link>
  );
}

function isPathLink(href: string) {
  return href.startsWith("/") && !href.startsWith("/#");
}

export function SiteNav({ solid = false }: { solid?: boolean }) {
  const [scrolled, setScrolled] = React.useState(solid);
  const [open, setOpen] = React.useState(false);
  const { content } = useLandingContent();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isAbout = pathname === "/about";
  const isListings = pathname.startsWith("/listings");

  const navLinks = React.useMemo(() => {
    const vis = content.visibility;
    return (content.navLinks ?? []).filter((link) => {
      const href = (link.href || "").trim();
      const key = (link.section || "").trim();
      // Map & blog sections removed from landing.
      if (key === "map" || href === "#map") return false;
      if (key === "blog" || href === "#blog") return false;
      if (!key) return true;
      const visibilityBySection: Record<string, boolean | undefined> = {
        featured: vis.featured,
        categories: vis.categories,
        agents: vis.agents,
        faq: vis.faq,
        why: vis.why,
        workflow: vis.workflow,
        analytics: vis.analytics,
        testimonials: vis.testimonials,
        mobile: vis.mobile,
        cta: vis.cta,
        smartSearch: vis.smartSearch,
        trustedBy: vis.trustedBy,
        hero: vis.hero,
      };
      return visibilityBySection[key] !== false;
    });
  }, [content.navLinks, content.visibility]);

  const resolvedLinks = React.useMemo(
    () =>
      navLinks.map((link) => ({
        ...link,
        href: resolvePublicMarketingHref(link.href || "", {
          onHome: isHome,
          keepFeaturedHash: true,
        }),
      })),
    [navLinks, isHome],
  );

  const ids = React.useMemo(
    () =>
      isHome
        ? navLinks
            .map((l) => l.href.replace("#", ""))
            .filter((id) => id && !id.startsWith("/"))
        : [],
    [navLinks, isHome],
  );
  const active = useActiveSection(ids);

  React.useEffect(() => {
    if (solid) {
      setScrolled(true);
      return;
    }
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [solid]);

  function linkActive(href: string) {
    if (href === "/about" || href.startsWith("/about#")) return isAbout;
    if (
      isListings &&
      (href === "/listings" || href.includes("featured") || href.includes("#featured"))
    ) {
      return true;
    }
    if (!isHome) return false;
    const sectionId = href.replace(/^\/?#/, "");
    return active === sectionId;
  }

  function NavItem({
    href,
    label,
    onNavigate,
  }: {
    href: string;
    label: string;
    onNavigate?: () => void;
  }) {
    const activeLink = linkActive(href);
    const className = cn(
      "relative rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
      activeLink ? "text-foreground" : "text-muted-foreground hover:text-foreground",
      onNavigate && "block w-full px-3 py-2.5 hover:bg-muted",
    );
    const contentNode = (
      <>
        {activeLink && !onNavigate ? (
          <motion.span
            layoutId="nav-active"
            className="absolute inset-0 -z-10 rounded-lg bg-muted"
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          />
        ) : null}
        {label}
      </>
    );

    if (isPathLink(href)) {
      return (
        <Link href={href} onClick={onNavigate} className={className}>
          {contentNode}
        </Link>
      );
    }

    return (
      <a href={href} onClick={onNavigate} className={className}>
        {contentNode}
      </a>
    );
  }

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
          {resolvedLinks.map((link) => (
            <NavItem key={`${link.label}-${link.href}`} href={link.href} label={link.label} />
          ))}
        </div>

        {/* Right cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeSwitcher />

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
              {resolvedLinks.map((link) => (
                <NavItem
                  key={`${link.label}-${link.href}`}
                  href={link.href}
                  label={link.label}
                  onNavigate={() => setOpen(false)}
                />
              ))}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  );
}
