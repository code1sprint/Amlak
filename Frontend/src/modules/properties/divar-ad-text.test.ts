import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildDivarAdText,
  divarAdLeaksPrivateFields,
  type DivarAdProperty,
} from "./divar-ad-text.ts";

function sample(overrides: Partial<DivarAdProperty> = {}): DivarAdProperty {
  return {
    code: "P-0099",
    city: "تهران",
    district: "سعادت‌آباد",
    area: 120,
    price: 15_000_000_000,
    mortgage: 0,
    rent: 0,
    propertyType: "APARTMENT",
    rooms: 3,
    masterRooms: 1,
    floor: 5,
    parking: true,
    elevator: true,
    warehouse: false,
    dealType: "SALE",
    street: "سرو",
    buildingAge: "1402",
    amenities: ["لابی"],
    ownerName: "مالک مخفی",
    ownerMobile: "09121112233",
    privateNotes: "یادداشت محرمانه مشاور",
    guardName: "آقای نگهبان",
    guardPhone: "02122001122",
    publicNotes: "",
    description: "نورگیر و نوساز",
    ...overrides,
  };
}

test("builds a sale title and body with Persian specs", () => {
  const ad = buildDivarAdText(sample());
  assert.equal(ad.title, "فروش آپارتمان ۱۲۰ متری سعادت‌آباد، تهران");
  assert.match(ad.body, /نوع معامله: فروش/);
  assert.match(ad.body, /متراژ: ۱۲۰ متر/);
  assert.match(ad.body, /طبقه: ۵/);
  assert.match(ad.body, /سال ساخت: ۱۴۰۲/);
  assert.match(ad.body, /پارکینگ/);
  assert.match(ad.body, /نورگیر و نوساز/);
  assert.match(ad.body, /۱۵٬۰۰۰٬۰۰۰٬۰۰۰ تومان/);
});

test("rent listings use deposit and rent instead of sale price", () => {
  const ad = buildDivarAdText(
    sample({
      dealType: "RENT",
      price: 0,
      mortgage: 500_000_000,
      rent: 20_000_000,
      description: "",
      publicNotes: "مناسب خانواده",
    }),
  );
  assert.match(ad.title, /^رهن و اجاره/);
  assert.match(ad.body, /رهن:/);
  assert.match(ad.body, /اجاره:/);
  assert.match(ad.body, /مناسب خانواده/);
  assert.doesNotMatch(ad.body, /قیمت:/);
});

test("never copies owner, guard, private notes, or file code", () => {
  const property = sample();
  const ad = buildDivarAdText(property);
  assert.equal(divarAdLeaksPrivateFields(ad.full, property), false);
  assert.doesNotMatch(ad.full, /09121112233/);
  assert.doesNotMatch(ad.full, /یادداشت محرمانه/);
  assert.doesNotMatch(ad.full, /P-0099/);
  assert.doesNotMatch(ad.full, /مالک مخفی/);
  assert.doesNotMatch(ad.full, /نگهبان/);
});

test("participation uses land area and neighborhood", () => {
  const ad = buildDivarAdText(
    sample({
      dealType: "PARTICIPATION",
      area: 0,
      participation: {
        neighborhood: "ولنجک",
        landArea: 400,
      },
      description: "",
      publicNotes: "",
    }),
  );
  assert.match(ad.title, /مشارکت/);
  assert.match(ad.title, /۴۰۰ متری/);
  assert.match(ad.title, /ولنجک/);
  assert.doesNotMatch(ad.full, /09120000000/);
  assert.doesNotMatch(ad.full, /یادداشت داخلی مشارکت/);
});

test("whole building includes type label, land area, and usage sections with areas", () => {
  const ad = buildDivarAdText(
    sample({
      propertyType: "WHOLE_BUILDING",
      area: 445,
      landArea: 220,
      floor: 0,
      usageSections: [
        { name: "طبقه اول", usage: "COMMERCIAL", area: 120 },
        { name: "طبقات دوم و سوم", usage: "SERVICE", area: 240 },
        { name: "بهارخواب", usage: "RESIDENTIAL", area: 85 },
      ],
    }),
  );
  assert.match(ad.title, /^فروش یکجا ۴۴۵ متری/);
  assert.match(ad.body, /نوع ملک: یکجا/);
  assert.match(ad.body, /متراژ زمین: ۲۲۰ متر/);
  assert.match(ad.body, /طبقه اول: تجاری — ۱۲۰ متر/);
  assert.match(ad.body, /طبقات دوم و سوم: خدماتی — ۲۴۰ متر/);
  assert.match(ad.body, /بهارخواب: مسکونی — ۸۵ متر/);
});

test("industrial listing includes structure type, land area, ceiling height, and three-phase power", () => {
  const ad = buildDivarAdText(
    sample({
      propertyType: "INDUSTRIAL",
      industrialStructureType: "SHED",
      area: 600,
      landArea: 1200,
      ceilingHeight: 8.5,
      hasThreePhasePower: true,
      powerAmperage: 100,
      rooms: 0,
      floor: 0,
    }),
  );
  assert.match(ad.title, /^فروش صنعتی ۶۰۰ متری/);
  assert.match(ad.body, /نوع ملک: صنعتی/);
  assert.match(ad.body, /نوع سازه: سوله/);
  assert.match(ad.body, /متراژ زمین: ۱٬۲۰۰ متر|متراژ زمین: ۱۲۰۰ متر/);
  assert.match(ad.body, /ارتفاع سقف: 8\.5 متر|ارتفاع سقف: ۸\.۵ متر/);
  assert.match(ad.body, /برق سه‌فاز \(۱۰۰ آمپر\)/);
  assert.doesNotMatch(ad.body, /خواب:/);
  assert.doesNotMatch(ad.body, /طبقه:/);
});
