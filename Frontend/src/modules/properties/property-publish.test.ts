import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jiti = createJiti(import.meta.url, {
  jsx: true,
  alias: {
    "@": path.resolve(__dirname, "../../"),
  },
});

const { propertyDefaultValues, propertyWizardSchema } = jiti("./property-schema.ts");
const { listingEditorial } = jiti("../../lib/landing-listing.ts");

test("listingEditorial includes consultant name when present", () => {
  const editorialWithConsultant = listingEditorial(
    {
      id: "lst_123",
      title: "آپارتمان ساحلی",
      type: "آپارتمان",
      price: "۱۰ میلیارد",
      place: "شمال",
      status: "فروش",
      area: 120,
      rooms: 2,
      baths: 1,
      accent: "#333",
      consultantName: "مهندس علوی",
    },
    "املاک مهر",
  );

  assert.ok(
    editorialWithConsultant.includes("مهندس علوی"),
    "editorial should mention consultant name",
  );
});

test("propertyDefaultValues has publishToSite defaulting to true", () => {
  assert.equal(
    propertyDefaultValues.publishToSite,
    true,
    "publishToSite should default to true on property form values",
  );
});

test("propertyWizardSchema defaults publishToSite to true", () => {
  const parsed = propertyWizardSchema.safeParse({
    ...propertyDefaultValues,
    propertyType: "APARTMENT",
    area: 100,
    rooms: 2,
    masterRooms: 0,
    floor: 1,
    title: "آپارتمان نوساز",
    city: "اردبیل",
    district: "حافظ",
    fullAddress: "اردبیل حافظ",
    street: "خیابان حافظ",
    alley: "کوچه یک",
    plaque: "1",
    unitNumber: "1",
    buildingAge: "1400",
    buildingFloors: 4,
    unitsPerFloor: "2",
    coordinates: { lat: 38.2, lng: 48.3 },
    deedStatuses: ["SINGLE_SHEET"],
    deliveryStatus: "IMMEDIATE",
    propertyCondition: "EXCELLENT",
    unitPosition: "NORTH",
    architectureStyle: "MODERN",
    parkingType: "ONE",
    facadeMaterial: "STONE",
    flooringType: "CERAMIC",
    cabinetType: "MDF",
    amenities: ["آسانسور"],
    ownerName: "علی رضایی",
    ownerMobile: "09123456789",
    introductionMethod: "PHONE",
    publicNotes: "توضیحات",
    price: 1000000000,
    pricePerMeter: 10000000,
    priceNotes: "نقد",
    paymentCash: true,
    images: ["img1.jpg"],
  });

  if (!parsed.success) {
    assert.fail(`validation failed: ${JSON.stringify(parsed.error.issues)}`);
  }
  assert.equal(parsed.data.publishToSite, true);
});
