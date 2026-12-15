import test from "node:test";
import assert from "node:assert/strict";

import {
  buildLandingSearchQuery,
  filterLandingProperties,
  parseLandingSearchParams,
  parseSearchChipQuery,
  summarizeLandingFilters,
} from "./landing-property-filter.ts";
import type { LandingFeaturedProperty } from "../types/index.ts";

const SAMPLE_PROPERTIES: LandingFeaturedProperty[] = [
  {
    id: "lst_1",
    title: "آپارتمان مدرن نیاوران",
    place: "نیاوران، تهران",
    province: "تهران",
    city: "تهران",
    district: "نیاوران",
    type: "آپارتمان",
    status: "فروش",
    dealType: "SALE",
    price: "۱۸ میلیارد",
    priceValue: 18_000_000_000,
    area: 180,
    rooms: 3,
    baths: 2,
    img: "/p1.jpg",
    gallery: 3,
    accent: "var(--chart-blue)",
    parking: true,
  },
  {
    id: "lst_2",
    title: "ویلا باغ لوکس",
    place: "شاندیز، مشهد",
    province: "خراسان رضوی",
    city: "مشهد",
    district: "شاندیز",
    type: "ویلا",
    status: "فروش",
    dealType: "SALE",
    price: "۲۵ میلیارد",
    priceValue: 25_000_000_000,
    area: 420,
    rooms: 4,
    baths: 3,
    img: "/p2.jpg",
    gallery: 5,
    accent: "var(--chart-emerald)",
  },
  {
    id: "lst_3",
    title: "دفتر کار میرداماد",
    place: "میرداماد، تهران",
    province: "تهران",
    city: "تهران",
    district: "میرداماد",
    type: "اداری",
    status: "اجاره",
    dealType: "RENT",
    price: "۵۰۰ میلیون",
    priceValue: 500_000_000,
    area: 95,
    rooms: 2,
    baths: 1,
    img: "/p3.jpg",
    gallery: 2,
    accent: "var(--chart-violet)",
  },
];

test("filters by province and city", () => {
  const byProvince = filterLandingProperties(SAMPLE_PROPERTIES, {
    province: "خراسان رضوی",
  });
  assert.deepEqual(
    byProvince.map((p) => p.id),
    ["lst_2"],
  );

  const byProvinceAndCity = filterLandingProperties(SAMPLE_PROPERTIES, {
    province: "تهران",
    city: "تهران",
  });
  assert.deepEqual(
    byProvinceAndCity.map((p) => p.id),
    ["lst_1", "lst_3"],
  );
});

test("filters by free-text query q across province, city, district, and title", () => {
  const res = filterLandingProperties(SAMPLE_PROPERTIES, { q: "شاندیز مشهد" });
  assert.deepEqual(
    res.map((p) => p.id),
    ["lst_2"],
  );

  const zwnjRes = filterLandingProperties(SAMPLE_PROPERTIES, { q: "پنت هاوس" });
  assert.equal(zwnjRes.length, 0);
});

test("round-trips province and q through URL query helpers", () => {
  const query = buildLandingSearchQuery({
    tab: "buy",
    province: "تهران",
    city: "تهران",
    q: "نیاوران",
  });
  const parsed = parseLandingSearchParams(new URLSearchParams(query.slice(1)));
  assert.equal(parsed.tab, "buy");
  assert.equal(parsed.province, "تهران");
  assert.equal(parsed.city, "تهران");
  assert.equal(parsed.q, "نیاوران");
  assert.deepEqual(summarizeLandingFilters(parsed), [
    "خرید",
    "استان تهران",
    "تهران",
    "نیاوران",
  ]);
});

test("parses popular and recent search chips into structured params", () => {
  assert.deepEqual(parseSearchChipQuery("ویلا نیاوران — خرید", "rent"), {
    tab: "buy",
    type: "ویلا",
    q: "نیاوران",
  });
  assert.deepEqual(parseSearchChipQuery("آپارتمان الهیه — اجاره", "buy"), {
    tab: "rent",
    type: "آپارتمان",
    q: "الهیه",
  });
  assert.deepEqual(parseSearchChipQuery("دفتر میرداماد", "buy"), {
    tab: "buy",
    type: "دفتر کار",
    q: "میرداماد",
  });
});
