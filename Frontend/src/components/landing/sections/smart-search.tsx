"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ChevronDown, Check, Clock, Sparkles, MapPin, SlidersHorizontal, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/motion/primitives";
import { CTAButton } from "@/components/landing/ui/blocks";
import {
  SEARCH_TABS,
  SEARCH_FIELDS,
  SEARCH_FACILITIES,
  RECENT_SEARCHES,
  POPULAR_SEARCHES,
} from "@/components/landing/data/content";

/** Lightweight animated dropdown (search field). */
function SearchDropdown({
  label,
  icon: Icon,
  placeholder,
  options,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  placeholder: string;
  options: string[];
}) {
  const [open, setOpen] = React.useState(false);
  const [value, setValue] = React.useState<string | null>(null);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div ref={ref} className="relative">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center gap-2 rounded-xl border bg-card px-3 py-2.5 text-start text-sm transition-colors",
          open ? "border-foreground/30" : "border-border/70 hover:border-foreground/20",
        )}
      >
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <span className={cn("min-w-0 flex-1 truncate", value ? "text-foreground" : "text-muted-foreground")}>
          {value ?? placeholder}
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.ul
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute z-30 mt-1.5 max-h-60 w-full overflow-auto rounded-xl border border-border/70 bg-card p-1 shadow-xl shadow-black/10"
          >
            {options.map((opt) => (
              <li key={opt}>
                <button
                  type="button"
                  onClick={() => {
                    setValue(opt);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm text-foreground transition-colors hover:bg-muted"
                >
                  {opt}
                  {value === opt ? <Check className="size-3.5 text-[var(--chart-blue)]" /> : null}
                </button>
              </li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function SmartSearchSection() {
  const [tab, setTab] = React.useState<(typeof SEARCH_TABS)[number]["id"]>("buy");
  const [facilities, setFacilities] = React.useState<string[]>([]);

  const toggleFacility = (f: string) =>
    setFacilities((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));

  return (
    <section id="search" className="relative overflow-hidden py-24 sm:py-28">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute right-1/3 top-0 h-72 w-72 rounded-full bg-[var(--chart-blue)] opacity-10 blur-[120px]" />
        <div className="absolute left-1/4 bottom-0 h-72 w-72 rounded-full bg-[var(--chart-violet)] opacity-10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow="جستجوی هوشمند"
            eyebrowAccent="var(--chart-blue)"
            title={
              <>
                ملک ایده‌آل را{" "}
                <span className="text-gradient-accent [--accent:var(--chart-blue)]">دقیق پیدا کنید</span>
              </>
            }
            description="با فیلترهای پیشرفته، پیشنهادهای هوشمند و جستجوی روی نقشه، در میان هزاران ملک تأییدشده جستجو کنید."
          />
        </Reveal>

        <Reveal delay={0.1} className="mt-12">
          <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-xl shadow-black/5">
            {/* Buy / Rent tabs */}
            <div className="flex items-center gap-1 border-b border-border/60 bg-muted/30 p-2">
              <div className="flex gap-1 rounded-xl bg-background p-1">
                {SEARCH_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className="relative rounded-lg px-5 py-1.5 text-sm font-medium transition-colors"
                    style={{ color: tab === t.id ? "var(--foreground)" : "var(--muted-foreground)" }}
                  >
                    {tab === t.id ? (
                      <motion.span
                        layoutId="search-tab-pill"
                        className="absolute inset-0 rounded-lg bg-primary"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    ) : null}
                    <span className="relative z-10" style={{ color: tab === t.id ? "var(--primary-foreground)" : undefined }}>
                      {t.label}
                    </span>
                  </button>
                ))}
              </div>
              <span className="ms-auto hidden items-center gap-1.5 rounded-lg bg-card px-3 py-1.5 text-xs text-muted-foreground sm:inline-flex">
                <SlidersHorizontal className="size-3.5" /> فیلتر پیشرفته
              </span>
            </div>

            {/* grid of fields */}
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {SEARCH_FIELDS.map((f) => (
                <SearchDropdown
                  key={f.id}
                  label={f.label}
                  icon={f.icon}
                  placeholder={f.placeholder}
                  options={f.options}
                />
              ))}
            </div>

            {/* facilities chips */}
            <div className="flex flex-wrap items-center gap-2 px-5 pb-2">
              <span className="text-xs font-medium text-muted-foreground">امکانات:</span>
              {SEARCH_FACILITIES.map((f) => {
                const active = facilities.includes(f);
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => toggleFacility(f)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-all",
                      active
                        ? "border-[var(--chart-blue)]/40 bg-[var(--chart-blue)]/10 text-[var(--chart-blue)]"
                        : "border-border/70 bg-card text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                    )}
                  >
                    {active ? <Check className="size-3" /> : null}
                    {f}
                  </button>
                );
              })}
              {facilities.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setFacilities([])}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-3" /> پاک کردن
                </button>
              ) : null}
            </div>

            {/* action bar */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-5 py-4 sm:flex-row">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5 text-[var(--chart-blue)]" /> جستجو روی نقشه
                </span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="size-3.5 text-[var(--chart-violet)]" /> پیشنهاد هوشمند
                </span>
              </div>
              <CTAButton href="#featured" icon={false}>
                <Search className="size-4" /> نمایش نتایج
              </CTAButton>
            </div>
          </div>
        </Reveal>

        {/* recent + popular */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Reveal delay={0.1}>
            <div className="rounded-2xl border border-border/60 bg-card p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Clock className="size-4 text-muted-foreground" /> جستجوهای اخیر شما
              </p>
              <div className="flex flex-wrap gap-2">
                {RECENT_SEARCHES.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="rounded-2xl border border-border/60 bg-card p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Sparkles className="size-4 text-[var(--chart-amber)]" /> جستجوهای پرطرفدار
              </p>
              <StaggerGroup className="flex flex-wrap gap-2" stagger={0.05}>
                {POPULAR_SEARCHES.map((s) => (
                  <StaggerItem key={s}>
                    <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground">
                      <Search className="size-3" /> {s}
                    </span>
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
