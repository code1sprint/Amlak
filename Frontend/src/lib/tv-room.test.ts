import test from "node:test";
import assert from "node:assert/strict";

import {
  dedupeTvAmenities,
  formatTvClock,
  resolveTvCity,
  resolveTvListingUrl,
  resolveTvPriceDisplay,
  selectTvBottomFacts,
} from "./tv-room.ts";

test("resolveTvCity prefers property.city and falls back cleanly", () => {
  assert.equal(resolveTvCity({ city: "اردبیل", place: "اردبیل، خیابان عطایی" }), "اردبیل");
  assert.equal(resolveTvCity({ city: "  تهران  ", place: "تهران، سعادت‌آباد" }), "تهران");
  assert.equal(resolveTvCity({ city: "", place: "تهران، سعادت‌آباد" }), "");
});

test("resolveTvPriceDisplay uses subPrice or derived formatToman when distinct", () => {
  assert.deepEqual(
    resolveTvPriceDisplay({
      price: "۳۸,۰۰۰,۰۰۰,۰۰۰ تومان",
      subPrice: "قیمت: ۳۸ میلیارد تومان",
      priceValue: 38_000_000_000,
    }),
    {
      primary: "۳۸,۰۰۰,۰۰۰,۰۰۰ تومان",
      secondary: "قیمت: ۳۸ میلیارد تومان",
    },
  );
  assert.deepEqual(
    resolveTvPriceDisplay({
      price: "۳۸,۰۰۰,۰۰۰,۰۰۰ تومان",
      priceValue: 38_000_000_000,
    }),
    {
      primary: "۳۸,۰۰۰,۰۰۰,۰۰۰ تومان",
      secondary: "۳۸ میلیارد تومان",
    },
  );
  assert.deepEqual(
    resolveTvPriceDisplay({
      price: "۳۸ میلیارد تومان",
      priceValue: 38_000_000_000,
    }),
    {
      primary: "۳۸ میلیارد تومان",
      secondary: undefined,
    },
  );
  assert.deepEqual(
    resolveTvPriceDisplay({
      price: "قیمت توافقی",
      priceValue: 0,
    }),
    {
      primary: "قیمت توافقی",
      secondary: undefined,
    },
  );
});

test("resolveTvListingUrl builds listing QR target and clean host", () => {
  assert.deepEqual(
    resolveTvListingUrl({
      origin: "https://palizrealestate.ir",
      website: "https://palizrealestate.ir/",
      propertyId: "pub-12",
    }),
    {
      href: "/listings/pub-12",
      qrValue: "https://palizrealestate.ir/listings/pub-12",
      displayHost: "palizrealestate.ir",
    },
  );
  assert.deepEqual(
    resolveTvListingUrl({
      origin: "http://localhost:3000",
      website: "https://palizrealestate.ir/",
      propertyId: "pub-12",
    }),
    {
      href: "/listings/pub-12",
      qrValue: "https://palizrealestate.ir/listings/pub-12",
      displayHost: "palizrealestate.ir",
    },
  );
  assert.deepEqual(
    resolveTvListingUrl({
      origin: "",
      website: "",
      propertyId: "pub-12",
    }),
    {
      href: "/listings/pub-12",
      qrValue: "",
      displayHost: "",
    },
  );
  assert.deepEqual(
    resolveTvListingUrl({
      origin: "",
      website: "https://",
      propertyId: "",
    }),
    {
      href: "",
      qrValue: "",
      displayHost: "",
    },
  );
  assert.deepEqual(
    resolveTvListingUrl({
      origin: "",
      website: "palizrealestate.ir",
      propertyId: "",
    }),
    {
      href: "",
      qrValue: "https://palizrealestate.ir",
      displayHost: "palizrealestate.ir",
    },
  );
  assert.deepEqual(
    resolveTvListingUrl({
      origin: "",
      website: "",
      propertyId: "",
    }),
    {
      href: "",
      qrValue: "",
      displayHost: "",
    },
  );
});

test("selectTvBottomFacts prioritizes key technical labels up to maxCount", () => {
  const input = [
    { label: "کابینت", value: "هایگلاس" },
    { label: "سال ساخت", value: "۱۴۰۰" },
    { label: "نمای ساختمان", value: "رومی" },
    { label: "جهت واحد", value: "جنوبی" },
    { label: "سبک معماری", value: "مدرن" },
    { label: "تعداد طبقات", value: "۶" },
    { label: "وضعیت ملک", value: "فول امکانات" },
  ];
  const selected = selectTvBottomFacts(input, 6);
  assert.equal(selected.length, 6);
  assert.deepEqual(
    selected.map((f) => f.label),
    ["سال ساخت", "جهت واحد", "تعداد طبقات", "نمای ساختمان", "سبک معماری", "وضعیت ملک"],
  );
  assert.deepEqual(selectTvBottomFacts([], 6), []);
});

test("selectTvBottomFacts prioritizes real listingFacts labels including نما and موقعیت ملک", () => {
  const input = [
    { label: "کاربری", value: "مسکونی" },
    { label: "کابینت", value: "هایگلاس" },
    { label: "کف‌پوش", value: "سرامیک" },
    { label: "سال ساخت", value: "۱۴۰۲" },
    { label: "موقعیت ملک", value: "شمالی" },
    { label: "نما", value: "سنگ رومی" },
    { label: "تعداد طبقات", value: "۲" },
    { label: "سبک معماری", value: "مدرن" },
    { label: "وضعیت ملک", value: "فول امکانات" },
  ];
  const selected = selectTvBottomFacts(input, 6);
  assert.deepEqual(
    selected.map((f) => f.label),
    ["سال ساخت", "موقعیت ملک", "تعداد طبقات", "نما", "سبک معماری", "وضعیت ملک"],
  );
});

test("dedupeTvAmenities trims, removes duplicates, and caps count", () => {
  assert.deepEqual(
    dedupeTvAmenities(["  جکوزی ", "پکیج", "جکوزی", "", "   ", "هود", "سرویس فرنگی", "داکت اسپلیت", "گاز رومیزی", "آلاچیق"], 6),
    ["جکوزی", "پکیج", "هود", "سرویس فرنگی", "داکت اسپلیت", "گاز رومیزی"],
  );
});

test("formatTvClock formats HH:mm in Persian digits", () => {
  const sample = new Date(2026, 11, 14, 10, 30, 0);
  const formatted = formatTvClock(sample);
  assert.match(formatted, /^[۰-۹]{2}:[۰-۹]{2}$/);
  assert.equal(formatted, "۱۰:۳۰");
});
