import assert from "node:assert/strict";
import { test } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jiti = createJiti(import.meta.url, {
  alias: {
    "@": path.resolve(__dirname, "../../"),
  },
});

const { calculatePropertyCompleteness } = jiti("./property-completeness.ts");
const { DealType, PropertyType, PropertyStatus, FileOwnership } = jiti("../../types/index.ts");

test("minimal sale listing achieves base 40 score", () => {
  const minimal = {
    id: "p-min",
    title: "آپارتمان ۷۵ متری بازسازی شده",
    code: "P-101",
    dealType: DealType.SALE,
    propertyType: PropertyType.APARTMENT,
    area: 75,
    rooms: 2,
    city: "تهران",
    district: "پونک",
    price: 6500000000,
    pricePerMeter: 86666667,
    ownerName: "علی رضایی",
    ownerMobile: "09121234567",
    status: PropertyStatus.AVAILABLE,
    fileOwnership: FileOwnership.CONSULTANT,
    images: [],
    amenities: [],
    deedStatuses: [],
  };

  const result = calculatePropertyCompleteness(minimal);
  assert.equal(result.score, 40);
  assert.equal(result.tier, "basic");
  assert.ok(result.missingItems.length > 0);
  assert.ok(result.missingItems.some((item: { id: string }) => item.id === "images"));
  assert.ok(result.missingItems.some((item: { id: string }) => item.id === "coordinates"));
});

test("fully completed sale property achieves 100 score", () => {
  const full = {
    id: "p-full",
    title: "آپارتمان لوکس و مدرن پونک",
    code: "P-102",
    dealType: DealType.SALE,
    propertyType: PropertyType.APARTMENT,
    area: 120,
    rooms: 3,
    city: "تهران",
    district: "پونک",
    street: "بلوار همیلا",
    alley: "خیابان استاد نظری",
    plaque: "۱۲",
    coordinates: { lat: 35.76, lng: 51.34 },
    price: 12000000000,
    pricePerMeter: 100000000,
    paymentCash: true,
    priceNotes: "تخفیف جزیی پای قرارداد",
    architectureStyle: "MODERN",
    facadeMaterial: "STONE",
    flooringType: "PARQUET",
    cabinetType: "HIGH_GLOSS",
    propertyCondition: "EXCELLENT",
    parking: true,
    elevator: true,
    buildingAge: "1401",
    deedStatuses: ["SIX_DONG"],
    deliveryStatus: "READY",
    amenities: ["BALCONY", "AIR_CONDITIONING"],
    ownerName: "محمد کمالی",
    ownerMobile: "09121112233",
    description: "فول امکانات و بسیار شیک با نورگیری عالی",
    images: ["https://example.com/1.jpg", "https://example.com/2.jpg", "https://example.com/3.jpg"],
  };

  const result = calculatePropertyCompleteness(full);
  assert.equal(result.score, 100);
  assert.equal(result.tier, "complete");
  assert.equal(result.missingItems.length, 0);
});

test("sale listing with 1 image receives partial image score (10 pts instead of 20 pts)", () => {
  const withOneImage = {
    title: "آپارتمان تک عکس",
    code: "P-103",
    dealType: DealType.SALE,
    propertyType: PropertyType.APARTMENT,
    area: 80,
    rooms: 2,
    city: "تهران",
    district: "مرزداران",
    price: 7000000000,
    ownerName: "قاسمی",
    ownerMobile: "09123334455",
    images: ["https://example.com/img1.jpg"],
  };

  const result = calculatePropertyCompleteness(withOneImage);
  assert.equal(result.score, 50); // 40 base + 10 single image
  assert.equal(result.breakdown.gallery, 10);
  assert.ok(result.missingItems.some((i: { id: string }) => i.id === "more_images"));
});

test("Industrial sale listing achieves 100 completeness without rooms, cabinetType, or elevator", () => {
  const industrial = {
    id: "p-ind",
    title: "سوله صنعتی جاده تبریز",
    code: "P-IND-100",
    dealType: DealType.SALE,
    propertyType: PropertyType.INDUSTRIAL,
    industrialStructureType: "SHED",
    area: 600,
    landArea: 1200,
    ceilingHeight: 8.5,
    hasThreePhasePower: true,
    powerAmperage: 100,
    rooms: 0,
    cabinetType: "",
    elevator: false,
    warehouse: false,
    propertyCondition: "GOOD",
    parking: true,
    buildingAge: "1401",
    city: "اردبیل",
    district: "شهرک صنعتی ۲",
    street: "بلوار صنعت",
    coordinates: { lat: 38.25, lng: 48.29 },
    price: 25000000000,
    deedStatuses: ["SINGLE_SHEET"],
    deliveryStatus: "IMMEDIATE",
    amenities: ["گاز فشار قوی"],
    ownerName: "احمد کریمی",
    ownerMobile: "09121112233",
    images: ["https://example.com/1.jpg", "https://example.com/2.jpg", "https://example.com/3.jpg"],
  };

  const result = calculatePropertyCompleteness(industrial);
  assert.equal(result.score, 100);
  assert.equal(result.tier, "complete");
  assert.equal(result.missingItems.length, 0);
});
