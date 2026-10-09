"use client";

import * as React from "react";

import type { PropertySheetBrand } from "@/modules/properties/property-sheet-data";

import type { ReportSheetBar, ReportSheetModel, ReportSheetRow } from "./report-sheet-data";

function SectionLabel({
  children,
  accent,
}: {
  children: React.ReactNode;
  accent: string;
}) {
  return (
    <h3 className="report-sheet-section-label" style={{ color: accent }}>
      {children}
    </h3>
  );
}

function Bars({ items, accent }: { items: ReportSheetBar[]; accent: string }) {
  if (items.length === 0 || items.every((item) => item.value <= 0)) {
    return <p className="report-sheet-empty">بدون داده در این بازه</p>;
  }
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <dl className="report-sheet-bars">
      {items.map((item) => (
        <div key={item.label} className="report-sheet-bar">
          <dt>{item.label}</dt>
          <div className="report-sheet-bar-track" aria-hidden>
            <span
              style={{
                width: `${Math.round((item.value / max) * 100)}%`,
                background: accent,
              }}
            />
          </div>
          <dd>{item.value.toLocaleString("fa-IR")}</dd>
        </div>
      ))}
    </dl>
  );
}

function Rows({
  items,
  split = false,
}: {
  items: ReportSheetRow[];
  split?: boolean;
}) {
  return (
    <dl className={split ? "report-sheet-rows is-split" : "report-sheet-rows"}>
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>
            {item.value}
            {item.note ? <small>{item.note}</small> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ReportSheetTemplate({
  brand,
  model,
}: {
  brand: PropertySheetBrand;
  model: ReportSheetModel;
}) {
  const accent = brand.primaryColor || "#480010";
  const [logoBroken, setLogoBroken] = React.useState(false);
  const logoUrl = !logoBroken ? brand.logoUrl : undefined;

  return (
    <article
      dir="rtl"
      className="report-sheet"
      style={{ ["--sheet-accent" as string]: accent }}
    >
      {logoUrl ? (
        <div className="report-sheet-watermark" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoUrl} alt="" />
        </div>
      ) : (
        <div className="report-sheet-watermark report-sheet-watermark-text" aria-hidden>
          {brand.name}
        </div>
      )}

      <div className="report-sheet-inner">
        <header className="report-sheet-header">
          <div className="report-sheet-brand">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={brand.name}
                className="report-sheet-logo"
                onError={() => setLogoBroken(true)}
              />
            ) : (
              <span className="report-sheet-logo-mark" style={{ color: accent }}>
                {brand.name.slice(0, 1)}
              </span>
            )}
            <div>
              <h1>{brand.name}</h1>
              {brand.tagline ? <p>{brand.tagline}</p> : null}
            </div>
          </div>
          <p className="report-sheet-kicker" style={{ color: accent }}>
            گزارش عملکرد
          </p>
        </header>

        <div className="report-sheet-intro">
          <h2>{model.rangeLabel}</h2>
          <p className="report-sheet-meta">
            {model.periodLabel}
            {"  ·  "}
            {model.scopeLabel}
          </p>
          {model.estimated ? (
            <p className="report-sheet-note">بخشی از اعداد این بازه تخمینی است.</p>
          ) : null}
        </div>

        <section className="report-sheet-summary">
          <SectionLabel accent={accent}>خلاصه</SectionLabel>
          {model.cycleEstimated ? (
            <p className="report-sheet-section-note">بخشی از نمونهٔ چرخه تخمینی است.</p>
          ) : null}
          <Rows items={model.summary} split />
        </section>

        <div className="report-sheet-main">
          <div className="report-sheet-grid">
            <section className="report-sheet-block">
              <SectionLabel accent={accent}>فعالیت‌ها</SectionLabel>
              <Bars items={model.activities} accent={accent} />
            </section>
            <section className="report-sheet-block">
              <SectionLabel accent={accent}>معاملات</SectionLabel>
              <Bars items={model.deals} accent={accent} />
            </section>
          </div>

          <div className="report-sheet-grid">
            <section className="report-sheet-block">
              <SectionLabel accent={accent}>قیف</SectionLabel>
              <p className="report-sheet-section-note">{model.funnelCohort}</p>
              <Bars items={model.funnel} accent={accent} />
            </section>
            <section className="report-sheet-block">
              <SectionLabel accent={accent}>نرخ‌ها</SectionLabel>
              <Rows items={model.rates} />
            </section>
          </div>

          {model.consultants.length > 0 ? (
            <section className="report-sheet-block">
              <SectionLabel accent={accent}>کارشناسان</SectionLabel>
              <ul className="report-sheet-people">
                {model.consultants.map((row) => (
                  <li key={row.name}>
                    <span>{row.name}</span>
                    <strong>
                      {row.deals.toLocaleString("fa-IR")}
                      <small>معامله</small>
                      {row.activities.toLocaleString("fa-IR")}
                      <small>فعالیت</small>
                    </strong>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <footer className="report-sheet-footer">
          <p>{brand.address || brand.name}</p>
          {brand.phone ? <p>{brand.phone}</p> : null}
        </footer>
      </div>
    </article>
  );
}
