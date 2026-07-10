"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, Camera, Send, MessageCircle, Globe, type LucideIcon } from "lucide-react";

import { FOOTER_COLS, CONTACT_INFO, BRAND } from "@/components/landing/data/content";

const SOCIALS: { icon: LucideIcon; label: string; href: string }[] = [
  { icon: Camera, label: "اینستاگرام", href: "#" },
  { icon: MessageCircle, label: "واتساپ", href: "#" },
  { icon: Send, label: "تلگرام", href: "#" },
  { icon: Globe, label: "وب‌سایت", href: "#" },
];

export function SiteFooter() {
  const [email, setEmail] = React.useState("");
  return (
    <footer className="relative overflow-hidden border-t border-border/60 bg-muted/20">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-12">
          {/* brand + newsletter */}
          <div className="col-span-2 md:col-span-5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Building2 className="size-5" />
              </span>
              <span className="font-heading text-base font-bold tracking-tight text-foreground">
                {BRAND.name} <span className="font-light text-muted-foreground">{BRAND.suffix}</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">
              {BRAND.tagline}؛ املاک تأییدشده، مشاوران حرفه‌ای و معامله‌ای شفاف و امن از جستجو تا تحویل کلید.
            </p>

            {/* contact info */}
            <ul className="mt-5 space-y-2">
              {CONTACT_INFO.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <c.icon className="size-3.5 shrink-0 text-muted-foreground" />
                  {c.label}
                </li>
              ))}
            </ul>

            {/* newsletter */}
            <form
              onSubmit={(e) => e.preventDefault()}
              className="mt-6 flex max-w-sm items-center gap-2 rounded-xl border border-border/60 bg-card p-1.5"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ایمیل خود را وارد کنید"
                className="min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                عضویت
                <Send className="size-3.5" />
              </button>
            </form>
          </div>

          {/* link columns */}
          {FOOTER_COLS.map((col) => (
            <div key={col.title} className="md:col-span-2">
              <h4 className="text-sm font-semibold text-foreground">{col.title}</h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* social */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="text-sm font-semibold text-foreground">ما را دنبال کنید</h4>
            <div className="mt-4 flex flex-wrap gap-2">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  className="flex size-9 items-center justify-center rounded-lg border border-border/60 bg-card text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-foreground/20 hover:text-foreground"
                >
                  <s.icon className="size-4" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border/60 pt-6 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} {BRAND.name}. تمام حقوق محفوظ است.
          </p>
          <div className="flex items-center gap-5 text-xs text-muted-foreground">
            <a href="#" className="transition-colors hover:text-foreground">حریم خصوصی</a>
            <a href="#" className="transition-colors hover:text-foreground">شرایط استفاده</a>
            <a href="#" className="transition-colors hover:text-foreground">کوکی‌ها</a>
          </div>
        </div>
      </div>

      {/* oversized brand watermark */}
      <div aria-hidden className="pointer-events-none select-none overflow-hidden">
        <p className="-mb-8 bg-gradient-to-b from-foreground/[0.06] to-transparent bg-clip-text text-center text-[18vw] font-black leading-none text-transparent">
          AMLAK
        </p>
      </div>
    </footer>
  );
}
