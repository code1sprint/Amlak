"use client";

import * as React from "react";
import { Star, Phone, Award, MapPin, Languages, Building2 } from "lucide-react";

import { useAgency } from "@/components/agency-provider";
import { SectionHeading, CTAButton } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/motion/primitives";
import { toFa } from "@/components/landing/data/content";
import { useLandingContent } from "@/components/landing-content-provider";
import { HighlightTitle } from "@/lib/landing-icons";
import { resolveMediaUrl } from "@/utils/media";

function toTelHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : "#cta";
}

export function AgentsSection() {
  const { content } = useLandingContent();
  const { agency } = useAgency();
  const agents = content.agents;
  const team = agents.items ?? [];
  const agencyCallHref = toTelHref(agency.mobile || agency.phone || "");

  return (
    <section id="agents" className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute right-1/3 top-0 h-72 w-72 rounded-full bg-[var(--chart-violet)] opacity-10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow={agents.eyebrow}
            eyebrowAccent="var(--chart-violet)"
            title={
              <HighlightTitle
                  title={agents.title}
                  highlight={agents.titleHighlight}
                  accent="var(--chart-violet)"
                />
            }
            description={agents.description}
          />
        </Reveal>

        {team.length === 0 ? (
          <p className="mt-14 text-center text-sm text-muted-foreground">
            در حال حاضر مشاوری برای نمایش ثبت نشده است.
          </p>
        ) : (
          <StaggerGroup className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" stagger={0.08}>
            {team.map((a) => {
              const phone = a.phone ?? "";
              const callHref = toTelHref(phone) !== "#cta" ? toTelHref(phone) : agencyCallHref;
              const avatarSrc = resolveMediaUrl(a.avatar) ?? a.avatar;
              return (
                <StaggerItem key={a.id} className="h-full">
                  <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-foreground/15 hover:shadow-xl hover:shadow-black/5">
                    <div className="relative h-32 overflow-hidden">
                      <div
                        className="absolute inset-0 opacity-90 transition-transform duration-500 group-hover:scale-105"
                        style={{
                          background: `linear-gradient(135deg, ${a.accent}, color-mix(in oklab, ${a.accent} 55%, black))`,
                        }}
                      />
                      <div aria-hidden className="landing-dotgrid absolute inset-0 opacity-20" />
                      {a.rating > 0 ? (
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/85 px-2 py-1 text-xs font-semibold text-foreground backdrop-blur-md">
                          <Star className="size-3 fill-[var(--chart-amber)] text-[var(--chart-amber)]" />
                          {toFa(+a.rating.toFixed(1))}
                        </span>
                      ) : null}
                      {a.experience ? (
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/85 px-2 py-1 text-xs font-medium text-foreground backdrop-blur-md">
                          <Award className="size-3" style={{ color: a.accent }} />
                          {a.experience}
                        </span>
                      ) : null}
                    </div>

                    <div className="relative px-5">
                      <div className="-mt-10 mb-2 size-20 overflow-hidden rounded-2xl border-4 border-card bg-muted shadow-md">
                        {avatarSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={avatarSrc}
                            alt={a.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <div className="flex size-full items-center justify-center text-lg font-semibold text-muted-foreground">
                            {a.name.slice(0, 1)}
                          </div>
                        )}
                      </div>
                      <h3 className="font-heading text-base font-bold tracking-tight text-foreground">{a.name}</h3>
                      <p className="text-xs font-medium" style={{ color: a.accent }}>
                        {a.role}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-1 flex-col gap-2 px-5 text-xs text-muted-foreground">
                      {a.specialty ? (
                        <p className="flex items-center gap-2">
                          <MapPin className="size-3.5 shrink-0" /> {a.specialty}
                        </p>
                      ) : null}
                      {a.languages?.length ? (
                        <p className="flex items-center gap-2">
                          <Languages className="size-3.5 shrink-0" /> {a.languages.join(" · ")}
                        </p>
                      ) : null}
                      {a.deals > 0 ? (
                        <p className="flex items-center gap-2">
                          <Building2 className="size-3.5 shrink-0" /> {toFa(a.deals)} ملک مدیریت‌شده
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4 border-t border-border/60 p-3">
                      <a
                        href={callHref}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        <Phone className="size-3.5" /> تماس
                      </a>
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        )}

        <Reveal delay={0.1} className="mt-10 flex justify-center">
          <CTAButton href={agents.ctaHref || "#cta"} variant="outline">
            {agents.ctaLabel || "مشاهدهٔ همهٔ مشاوران"}
          </CTAButton>
        </Reveal>
      </div>
    </section>
  );
}
