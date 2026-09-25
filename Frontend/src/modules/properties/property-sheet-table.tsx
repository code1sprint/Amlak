"use client";

import * as React from "react";

import { toPersianDigits } from "@/lib/jalali";
import type {
  PropertySheetBrand,
  PropertySheetTableRow,
} from "./property-sheet-data";

/**
 * Landscape A4 catalog: same brand chrome, selected listings as a table.
 */
export function PropertySheetTableTemplate({
  brand,
  rows,
  title = "فهرست فایل‌ها",
  note,
}: {
  brand: PropertySheetBrand;
  rows: PropertySheetTableRow[];
  title?: string;
  note?: string;
}) {
  const accent = brand.primaryColor || "#480010";
  const [logoBroken, setLogoBroken] = React.useState(false);
  const logoUrl = !logoBroken ? brand.logoUrl : undefined;

  return (
    <article
      dir="rtl"
      className="property-sheet property-sheet-catalog"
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
          <div className="property-sheet-catalog-heading">
            <p className="property-sheet-catalog-title">
              {title} · {toPersianDigits(rows.length)} مورد
            </p>
            {note ? <p className="property-sheet-catalog-note">{note}</p> : null}
          </div>
        </header>

        <table className="property-sheet-table">
          <thead>
            <tr>
              <th>عنوان</th>
              <th>معامله</th>
              <th>نوع</th>
              <th>کاربری</th>
              <th>موقعیت</th>
              <th>متراژ</th>
              <th>خواب</th>
              <th>طبقه</th>
              <th>قیمت</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.title}-${index}`}>
                <td className="col-title">{row.title}</td>
                <td>{row.dealLabel}</td>
                <td>{row.typeLabel}</td>
                <td>{row.usageLabel}</td>
                <td>{row.location}</td>
                <td>{row.area}</td>
                <td>{row.rooms}</td>
                <td>{row.floor}</td>
                <td>{row.price}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <footer className="property-sheet-footer">
          <p>{brand.address || brand.name}</p>
          {brand.phone ? <p>{brand.phone}</p> : null}
        </footer>
      </div>
    </article>
  );
}
