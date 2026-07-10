"use client";

import { Calendar, Clock } from "lucide-react";

import { cn } from "@/lib/utils";
import { SectionHeading, CTAButton } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/motion/primitives";
import { BLOG_POSTS } from "@/components/landing/data/content";

export function BlogSection() {
  return (
    <section id="blog" className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/3 bottom-10 h-72 w-72 rounded-full bg-[var(--chart-amber)] opacity-10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              align="start"
              eyebrow="وبلاگ و راهنما"
              eyebrowAccent="var(--chart-amber)"
              title={
                <>
                  با دانش،{" "}
                  <span className="text-gradient-accent [--accent:var(--chart-amber)]">هوشمندتر</span> تصمیم بگیرید
                </>
              }
              description="جدیدترین اخبار بازار مسکن، نکات سرمایه‌گذاری، راهنمای خرید و مشاورهٔ حقوقی؛ همه در یک جا."
              className="max-w-2xl"
            />
            <Reveal delay={0.1}>
              <div className="hidden lg:block">
                <CTAButton href="#" variant="outline">
                  ورود به وبلاگ
                </CTAButton>
              </div>
            </Reveal>
          </div>
        </Reveal>

        <StaggerGroup className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3" stagger={0.08}>
          {BLOG_POSTS.map((post, i) => (
            <StaggerItem key={post.id} className={cn("h-full", i === 0 && "md:col-span-1")}>
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-foreground/15 hover:shadow-xl hover:shadow-black/5">
                {/* image */}
                <a href="#" className="relative block aspect-[16/10] overflow-hidden bg-muted">
                  <img
                    src={post.img}
                    alt={post.title}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                  <span
                    className="absolute right-3 top-3 inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm"
                    style={{ background: `color-mix(in oklab, ${post.accent} 92%, black)` }}
                  >
                    {post.category}
                  </span>
                </a>

                {/* body */}
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-heading text-base font-bold leading-7 tracking-tight text-foreground transition-colors group-hover:text-[var(--chart-blue)]">
                    {post.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 flex-1 text-sm leading-7 text-muted-foreground">{post.excerpt}</p>

                  {/* meta */}
                  <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="size-3.5" /> {post.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="size-3.5" /> {post.readTime}
                    </span>
                  </div>
                </div>
              </article>
            </StaggerItem>
          ))}
        </StaggerGroup>

        <Reveal delay={0.1} className="mt-10 flex justify-center lg:hidden">
          <CTAButton href="#" variant="outline">
            ورود به وبلاگ
          </CTAButton>
        </Reveal>
      </div>
    </section>
  );
}
