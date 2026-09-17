"use client";

import * as React from "react";
import Link from "next/link";
import {
  Camera,
  Send,
  MessageCircle,
  Globe,
  MapPin,
  Headphones,
  type LucideIcon,
} from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { useAgency } from "@/components/agency-provider";
import { useLandingContent } from "@/components/landing-content-provider";

function resolveFooterHref(href: string, label: string, isHome: boolean): string {
  const raw = (href || "").trim();
  const name = (label || "").trim();

  if (raw === "#" || raw === "") {
    if (name.includes("درباره")) return "/about";
    if (name.includes("تماس")) return "/about#contact";
  }

  if (raw.startsWith("#") && !isHome) {
    return `/${raw}`;
  }

  return raw || "#";
}

export function SiteFooter() {
  const { agency } = useAgency();
  const { content } = useLandingContent();
  const footer = content.footer;
  const [email, setEmail] = React.useState("");
  const [isHome, setIsHome] = React.useState(true);

  React.useEffect(() => {
    setIsHome(window.location.pathname === "/");
  }, []);

  const contactRows: { label: string; icon: LucideIcon }[] = [
    ...(agency.address
      ? [{ label: agency.address, icon: MapPin }]
      : []),
    ...(agency.phone
      ? [{ label: agency.phone, icon: Headphones }]
      : []),
    ...(agency.supportEmail || agency.email
      ? [{ label: agency.supportEmail || agency.email, icon: Globe }]
      : []),
  ];

  const socials: { icon: LucideIcon; label: string; href: string }[] = [
    ...(agency.instagram
      ? [{ icon: Camera, label: "اینستاگرام", href: agency.instagram }]
      : []),
    ...(agency.whatsapp
      ? [
          {
            icon: MessageCircle,
            label: "واتساپ",
            href: agency.whatsapp.startsWith("http")
              ? agency.whatsapp
              : `https://wa.me/${agency.whatsapp.replace(/\D/g, "")}`,
          },
        ]
      : []),
    ...(agency.telegram
      ? [{ icon: Send, label: "تلگرام", href: agency.telegram }]
      : []),
    ...(agency.website
      ? [{ icon: Globe, label: "وب‌سایت", href: agency.website }]
      : []),
  ];

  return (
    <footer className="relative overflow-hidden border-t border-border/60 bg-muted/20">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-12">
          <div className="col-span-2 md:col-span-5">
            <Link href="/" className="flex items-center gap-2.5">
              <BrandLogo size={40} />
              <span className="font-heading text-base font-bold tracking-tight text-foreground">
                {agency.name}
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">
              {agency.tagline}
              {footer.extraBlurb ? `؛ ${footer.extraBlurb}` : ""}
            </p>

            <ul className="mt-5 space-y-2">
              {contactRows.map((c) => (
                <li
                  key={c.label}
                  className="flex items-center gap-2 text-xs text-muted-foreground"
                >
                  <c.icon className="size-3.5 shrink-0 text-muted-foreground" />
                  {c.label}
                </li>
              ))}
            </ul>

            <form
              onSubmit={(e) => e.preventDefault()}
              className="mt-6 flex max-w-sm items-center gap-2 rounded-xl border border-border/60 bg-card p-1.5"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={footer.newsletterPlaceholder}
                className="min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                {footer.newsletterButton}
                <Send className="size-3.5" />
              </button>
            </form>
          </div>

          {footer.columns.map((col) => (
            <div key={col.title} className="md:col-span-2">
              <h4 className="text-sm font-semibold text-foreground">{col.title}</h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => {
                  const href = resolveFooterHref(l.href, l.label, isHome);
                  const isInternal = href.startsWith("/");
                  return (
                    <li key={l.label}>
                      {isInternal ? (
                        <Link
                          href={href}
                          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {l.label}
                        </Link>
                      ) : (
                        <a
                          href={href}
                          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {l.label}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <div className="col-span-2 md:col-span-1">
            <h4 className="text-sm font-semibold text-foreground">ما را دنبال کنید</h4>
            <div className="mt-4 flex flex-wrap gap-2">
              {socials.length > 0 ? (
                socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={s.label}
                    className="flex size-9 items-center justify-center rounded-lg border border-border/60 bg-card text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-foreground/20 hover:text-foreground"
                  >
                    <s.icon className="size-4" />
                  </a>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">به‌زودی</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-6 sm:flex-row">
          <p className="text-center text-xs text-muted-foreground sm:text-start">
            {footer.copyright || `© ${new Date().getFullYear()} ${agency.name}. تمام حقوق محفوظ است.`}
          </p>
          <p className="text-center text-xs text-muted-foreground sm:text-end">
            طراحی و توسعه توسط{" "}
            <a
              href="https://code1sprint.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground/80 transition-colors hover:text-foreground"
            >
              Code1Sprint
            </a>
          </p>
        </div>
      </div>

      <div aria-hidden className="pointer-events-none select-none overflow-hidden">
        <p className="-mb-[0.15em] bg-gradient-to-b from-foreground/[0.06] to-transparent bg-clip-text text-center text-[clamp(3.5rem,18vw,14rem)] font-black leading-none tracking-tight text-transparent sm:-mb-[0.2em] sm:text-[clamp(5rem,20vw,14rem)]">
          {agency.englishName || agency.shortName}
        </p>
      </div>
    </footer>
  );
}
