"use client";

import { motion } from "framer-motion";

import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/motion/primitives";
import { useLandingContent } from "@/components/landing-content-provider";
import { HighlightTitle, resolveLandingIcon } from "@/lib/landing-icons";

export function WorkflowSection() {
  const { content } = useLandingContent();
  const flow = content.workflow;

  return (
    <section id="process" className="relative overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow={flow.eyebrow}
            eyebrowAccent="var(--chart-amber)"
            title={
              <HighlightTitle
                  title={flow.title}
                  highlight={flow.titleHighlight}
                  accent="var(--chart-amber)"
                />
            }
            description={flow.description}
          />
        </Reveal>

        <div className="relative mt-16">
          <div className="absolute inset-x-0 top-7 hidden h-px bg-border lg:block" />
          <motion.div
            aria-hidden
            className="absolute right-0 top-7 hidden h-px lg:block"
            style={{
              background:
                "linear-gradient(to left, var(--chart-blue), var(--chart-violet), var(--chart-emerald), var(--chart-amber), var(--chart-rose))",
            }}
            initial={{ width: "0%" }}
            whileInView={{ width: "100%" }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
          />

          <div className="absolute bottom-0 right-[1.15rem] top-7 w-px bg-border lg:hidden" />

          <StaggerGroup className="grid grid-cols-1 gap-10 lg:grid-cols-5 lg:gap-4" stagger={0.12}>
            {flow.steps.map(({ step, title, desc, icon, accent }) => {
              const Icon = resolveLandingIcon(icon);
              return (
                <StaggerItem
                  key={step}
                  className="relative flex items-start gap-4 pr-0 lg:flex-col lg:items-center lg:text-center"
                >
                  <div className="relative z-10 shrink-0 lg:mx-auto">
                    <span
                      className="flex size-14 items-center justify-center rounded-2xl border bg-card shadow-sm transition-transform duration-300 hover:scale-110"
                      style={{ borderColor: `color-mix(in oklab, ${accent} 40%, transparent)` }}
                    >
                      <Icon className="size-5" style={{ color: accent }} />
                    </span>
                    <span
                      className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full text-[10px] font-bold text-white shadow"
                      style={{ background: accent }}
                    >
                      {step}
                    </span>
                  </div>
                  <div className="pt-1 lg:pt-5">
                    <h3 className="font-heading text-base font-bold tracking-tight text-foreground">{title}</h3>
                    <p className="mt-1 text-sm leading-7 text-muted-foreground">{desc}</p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </div>
      </div>
    </section>
  );
}
