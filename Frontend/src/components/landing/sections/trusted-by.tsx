"use client";

import { Building2 } from "lucide-react";

import { Marquee } from "@/components/landing/ui/blocks";
import { useLandingContent } from "@/components/landing-content-provider";

function LogoMark({ name }: { name: string }) {
  return (
    <div className="mx-3 flex items-center gap-2.5 rounded-xl border border-border/50 bg-card/40 px-5 py-3 backdrop-blur-sm">
      <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Building2 className="size-4" />
      </span>
      <span className="whitespace-nowrap text-sm font-semibold text-muted-foreground">{name}</span>
    </div>
  );
}

export function TrustedBySection() {
  const { content } = useLandingContent();
  const label = content.trustedBy?.label ?? "";
  const partners = Array.isArray(content.trustedBy?.partners)
    ? content.trustedBy.partners
    : [];

  if (partners.length === 0) return null;

  return (
    <section className="relative border-y border-border/40 bg-muted/20 py-12">
      <div className="mx-auto mb-7 max-w-6xl px-4 text-center">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
      </div>
      <Marquee duration={42}>
        {partners.map((name) => (
          <LogoMark key={name} name={name} />
        ))}
      </Marquee>
    </section>
  );
}
