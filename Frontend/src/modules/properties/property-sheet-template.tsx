"use client";

import * as React from "react";

import type {
  PropertySheetBrand,
  PropertySheetModel,
  PropertySheetSpec,
} from "./property-sheet-data";

function SectionLabel({
  children,
  accent,
}: {
  children: React.ReactNode;
  accent: string;
}) {
  return (
    <h3 className="property-sheet-section-label" style={{ color: accent }}>
      {children}
    </h3>
  );
}

function DetailList({ items }: { items: PropertySheetSpec[] }) {
  if (items.length === 0) return null;
  return (
    <dl className="property-sheet-details">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * A4 listing sheet — photo on the right, key facts on the left, rest below.
 */
export function PropertySheetTemplate({
  brand,
  model,
}: {
  brand: PropertySheetBrand;
  model: PropertySheetModel;
}) {
  const accent = brand.primaryColor || "#480010";
  const [logoBroken, setLogoBroken] = React.useState(false);
  const logoUrl = !logoBroken ? brand.logoUrl : undefined;
  const meta = [model.typeLabel, model.location].filter(Boolean).join("  ·  ");

  return (
    <article
      dir="rtl"
      className="property-sheet"
      style={{ ["--sheet-accent" as string]: accent }}
    >
      {logoUrl ? (
        <div className="property-sheet-watermark" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoUrl} alt="" />
        </div>
      ) : (
        <div className="property-sheet-watermark property-sheet-watermark-text" aria-hidden>
          {brand.name}
        </div>
      )}

      <div className="property-sheet-inner">
        <header className="property-sheet-header">
          <div className="property-sheet-brand">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={brand.name}
                className="property-sheet-logo"
                onError={() => setLogoBroken(true)}
              />
            ) : (
              <span className="property-sheet-logo-mark" style={{ color: accent }}>
                {brand.name.slice(0, 1)}
              </span>
            )}
            <div>
              <h1>{brand.name}</h1>
              {brand.tagline ? <p>{brand.tagline}</p> : null}
            </div>
          </div>
          <p className="property-sheet-deal" style={{ color: accent }}>
            {model.dealLabel}
          </p>
        </header>

        <div className="property-sheet-hero">
          <div className="property-sheet-media">
            <div className="property-sheet-cover">
              {model.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={model.coverUrl} alt={model.title} />
              ) : (
                <div className="property-sheet-cover-empty" style={{ background: accent }}>
                  بدون تصویر
                </div>
              )}
            </div>

            {model.specs.length > 0 ? (
              <dl className="property-sheet-specs">
                {model.specs.map((spec) => (
                  <div key={spec.label}>
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>

          <section className="property-sheet-intro">
            {meta ? <p className="property-sheet-meta">{meta}</p> : null}
            <h2>{model.title}</h2>
            {model.street ? <p className="property-sheet-street">خیابان {model.street}</p> : null}

            {model.prices.length > 0 || model.priceNotes ? (
              <div className="property-sheet-price">
                {model.prices.map((row) => (
                  <div key={row.label} className="property-sheet-price-row">
                    <span>{row.label}</span>
                    <strong style={{ color: accent }}>{row.value}</strong>
                  </div>
                ))}
                {model.priceNotes ? (
                  <p className="property-sheet-price-notes">{model.priceNotes}</p>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>

        {model.details.length > 0 ? (
          <section className="property-sheet-block">
            <SectionLabel accent={accent}>جزئیات</SectionLabel>
            <DetailList items={model.details} />
          </section>
        ) : null}

        {model.amenities.length > 0 ? (
          <section className="property-sheet-block">
            <SectionLabel accent={accent}>امکانات</SectionLabel>
            <p className="property-sheet-amenities">{model.amenities.join("   ·   ")}</p>
          </section>
        ) : null}

        {model.notes ? (
          <section className="property-sheet-block">
            <SectionLabel accent={accent}>توضیحات</SectionLabel>
            <p className="property-sheet-notes">{model.notes}</p>
          </section>
        ) : null}

        <footer className="property-sheet-footer">
          <p>{brand.address || brand.name}</p>
          {brand.phone ? <p>{brand.phone}</p> : null}
        </footer>
      </div>
    </article>
  );
}
