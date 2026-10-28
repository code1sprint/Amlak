import assert from "node:assert/strict";
import { test } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";
import { createFormControl } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jiti = createJiti(import.meta.url, {
  jsx: true,
  alias: {
    "@": path.resolve(__dirname, "../../"),
  },
});

const {
  propertyWizardSchema,
  propertyDefaultValues,
  standardStep0Fields,
  standardStep3Fields,
  standardStep4Fields,
  STANDARD_STEP_FIELDS,
  PARTICIPATION_STEP_FIELDS,
} = jiti("./property-schema.ts");

const { labelsFromErrors, getNestedError } = jiti("./wizard/property-wizard.tsx");

const {
  PropertyType,
  DealType,
  UsageType,
  VillaStructureType,
  VillaPosition,
  ArchitectureStyle,
  ParkingType,
  FacadeMaterial,
  FlooringType,
  CabinetType,
  PropertyCondition,
  DeedStatus,
  DeliveryStatus,
  IntroductionMethod,
  LandPlacement,
  LandUseType,
  LandSuitability,
  ConstructionPermitType,
  ShopFloor,
  ShopPlacement,
  ShopTenure,
  ShopOccupancy,
  UnitPosition,
  RentContractType,
  VacancyStatus,
  LeaseDuration,
  Furnishing,
  CommercialRentSubject,
  RentPaymentDue,
  ConstructionStage,
  PreSaleContractStatus,
  PermitStatus,
  ParticipationContractType,
  GiftSuiteStatus,
  FileOwnership,
  PropertyStatus,
} = jiti("../../types/index.ts");

test("standardStep0Fields for Villa excludes villaStructureType and villaPosition", () => {
  const fieldsSale = standardStep0Fields(false, PropertyType.VILLA, DealType.SALE);
  assert.equal(fieldsSale.includes("villaStructureType"), false);
  assert.equal(fieldsSale.includes("villaPosition"), false);
  assert.equal(fieldsSale.includes("landArea"), true);
  assert.equal(fieldsSale.includes("buildingAge"), true);
  assert.equal(fieldsSale.includes("title"), true);
  assert.equal(fieldsSale.includes("code"), true);

  const fieldsRent = standardStep0Fields(false, PropertyType.VILLA, DealType.RENT);
  assert.equal(fieldsRent.includes("villaStructureType"), false);
  assert.equal(fieldsRent.includes("villaPosition"), false);
  assert.equal(fieldsRent.includes("rentContractType"), true);

  const fieldsPreSale = standardStep0Fields(false, PropertyType.VILLA, DealType.PRE_SALE);
  assert.equal(fieldsPreSale.includes("villaStructureType"), false);
  assert.equal(fieldsPreSale.includes("villaPosition"), false);
  assert.equal(fieldsPreSale.includes("buildingAge"), false);
  assert.equal(fieldsPreSale.includes("projectName"), true);
});

test("Villa step 0 validation succeeds when step 0 fields are filled", async () => {
  const form = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.SALE,
      title: "ویلای مدرن لواسان",
      code: "P-101",
      propertyType: PropertyType.VILLA,
      usageType: UsageType.RESIDENTIAL,
      area: 250,
      landArea: 500,
      rooms: 3,
      masterRooms: 1,
      buildingAge: "1400",
    },
  });

  const fields = standardStep0Fields(false, PropertyType.VILLA, DealType.SALE);
  const ok = await form.trigger(fields);
  assert.equal(ok, true, "Step 0 trigger should succeed");
  assert.deepEqual(form.control._formState.errors, {});
});

test("Villa step 0 validation only reports missing step 0 fields, never step 3 fields", async () => {
  const form = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.SALE,
      title: "",
      code: "P-101",
      propertyType: PropertyType.VILLA,
      usageType: UsageType.RESIDENTIAL,
      area: 250,
      landArea: undefined,
      rooms: 3,
      masterRooms: 1,
      buildingAge: "1400",
    },
  });

  const fields = standardStep0Fields(false, PropertyType.VILLA, DealType.SALE);
  const ok = await form.trigger(fields);
  assert.equal(ok, false, "Step 0 trigger should fail due to missing title and landArea");
  const errorKeys = Object.keys(form.control._formState.errors);
  assert.equal(errorKeys.includes("title"), true);
  assert.equal(errorKeys.includes("landArea"), true);
  assert.equal(errorKeys.includes("villaStructureType"), false);
  assert.equal(errorKeys.includes("villaPosition"), false);
});

test("Villa step 3 (Details) properly validates villaStructureType and villaPosition", async () => {
  const baseVilla = {
    ...propertyDefaultValues,
    dealType: DealType.SALE,
    title: "ویلای مدرن لواسان",
    code: "P-101",
    propertyType: PropertyType.VILLA,
    usageType: UsageType.RESIDENTIAL,
    area: 250,
    landArea: 500,
    rooms: 3,
    masterRooms: 1,
    buildingAge: "1400",
    architectureStyle: ArchitectureStyle.MODERN,
    parkingType: ParkingType.ONE,
    facadeMaterial: FacadeMaterial.STONE,
    flooringType: FlooringType.CERAMIC,
    cabinetType: CabinetType.MDF,
    propertyCondition: PropertyCondition.EXCELLENT,
  };

  const formIncomplete = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...baseVilla,
      villaStructureType: "",
      villaPosition: "",
    },
  });

  const step3Fields = standardStep3Fields(PropertyType.VILLA);
  assert.equal(step3Fields.includes("villaStructureType"), true);
  assert.equal(step3Fields.includes("villaPosition"), true);

  const failOk = await formIncomplete.trigger(step3Fields);
  assert.equal(failOk, false, "Step 3 should fail when villa fields are empty");
  const failErrors = Object.keys(formIncomplete.control._formState.errors);
  assert.equal(failErrors.includes("villaStructureType"), true);
  assert.equal(failErrors.includes("villaPosition"), true);

  const formComplete = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...baseVilla,
      villaStructureType: VillaStructureType.DUPLEX,
      villaPosition: VillaPosition.TWO_FRONT,
    },
  });

  const successOk = await formComplete.trigger(step3Fields);
  assert.equal(successOk, true, "Step 3 should pass when villa fields are filled");
  assert.deepEqual(formComplete.control._formState.errors, {});
});

test("Step transition validation across all property types with realistic inputs", async () => {
  const baseLocation = {
    province: "تهران",
    city: "تهران",
    district: "نیاوران",
    street: "یاس",
    alley: "کوچه ۱",
    plaque: "۱۲",
    fullAddress: "تهران، نیاوران، یاس، کوچه ۱، پلاک ۱۲",
    coordinates: { lat: 35.7, lng: 51.4 },
  };

  const buildingLocation = {
    ...baseLocation,
    buildingFloors: 5,
    unitsPerFloor: "2",
    floor: 3,
    unitNumber: "6",
    buildingAge: "1401",
  };

  const commonOwner = {
    ownerName: "احمد محمدی",
    ownerMobile: "09121234567",
    introductionMethod: IntroductionMethod.PHONE,
    publicNotes: "توضیحات تست ملک",
    images: ["https://example.com/photo.jpg"],
  };

  async function verifyListing(name: string, listingData: Record<string, unknown>) {
    const pt = listingData.propertyType as PropertyType;
    const dt = listingData.dealType as DealType;
    const form = createFormControl({
      resolver: zodResolver(propertyWizardSchema),
      defaultValues: { ...propertyDefaultValues, ...listingData },
    });

    // Step 0: Basic Info
    const s0Fields = standardStep0Fields(false, pt, dt);
    const s0Ok = await form.trigger(s0Fields);
    assert.equal(s0Ok, true, `${name} - Step 0 failed: ${JSON.stringify(form.control._formState.errors)}`);

    // Step 1: Location
    const s1Ok = await form.trigger(STANDARD_STEP_FIELDS[1]);
    assert.equal(s1Ok, true, `${name} - Step 1 failed: ${JSON.stringify(form.control._formState.errors)}`);

    // Step 2: Pricing
    const s2Ok = await form.trigger(STANDARD_STEP_FIELDS[2]);
    assert.equal(s2Ok, true, `${name} - Step 2 failed: ${JSON.stringify(form.control._formState.errors)}`);

    // Step 3: Details
    const s3Fields = standardStep3Fields(pt);
    const s3Ok = await form.trigger(s3Fields);
    assert.equal(s3Ok, true, `${name} - Step 3 failed: ${JSON.stringify(form.control._formState.errors)}`);

    // Step 4: Amenities
    const s4Fields = standardStep4Fields(pt);
    const s4Ok = await form.trigger(s4Fields);
    assert.equal(s4Ok, true, `${name} - Step 4 failed: ${JSON.stringify(form.control._formState.errors)}`);

    // Step 5 / Final submission
    const finalOk = await form.trigger();
    assert.equal(finalOk, true, `${name} - Final submit failed: ${JSON.stringify(form.control._formState.errors)}`);
  }

  // 1. APARTMENT SALE
  await verifyListing("Apartment Sale", {
    dealType: DealType.SALE,
    title: "آپارتمان نیاوران لوکس",
    code: "P-201",
    propertyType: PropertyType.APARTMENT,
    area: 110,
    usageType: UsageType.RESIDENTIAL,
    rooms: 2,
    masterRooms: 1,
    ...buildingLocation,
    price: 18000000000,
    pricePerMeter: 163000000,
    paymentCash: true,
    priceNotes: "قیمت مقطوع",
    architectureStyle: ArchitectureStyle.MODERN,
    parkingType: ParkingType.ONE,
    facadeMaterial: FacadeMaterial.STONE,
    flooringType: FlooringType.CERAMIC,
    cabinetType: CabinetType.HIGH_GLOSS,
    propertyCondition: PropertyCondition.EXCELLENT,
    unitPosition: UnitPosition.NORTH,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["آسانسور", "پارکینگ"],
    ...commonOwner,
  });

  // 2. VILLA SALE (Note: baseLocation has NO buildingFloors, unitsPerFloor, floor, unitNumber!)
  await verifyListing("Villa Sale", {
    dealType: DealType.SALE,
    title: "ویلا دوبلکس مهرشهر",
    code: "P-202",
    propertyType: PropertyType.VILLA,
    area: 320,
    landArea: 600,
    usageType: UsageType.RESIDENTIAL,
    rooms: 4,
    masterRooms: 2,
    buildingAge: "1400",
    ...baseLocation,
    price: 35000000000,
    pricePerMeter: 109000000,
    paymentCash: true,
    priceNotes: "قیمت مقطوع",
    villaStructureType: VillaStructureType.DUPLEX,
    villaPosition: VillaPosition.TWO_FRONT,
    architectureStyle: ArchitectureStyle.CLASSIC,
    parkingType: ParkingType.TWO,
    facadeMaterial: FacadeMaterial.STONE,
    flooringType: FlooringType.PARQUET,
    cabinetType: CabinetType.WOOD,
    propertyCondition: PropertyCondition.EXCELLENT,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["استخر", "پارکینگ"],
    ...commonOwner,
  });

  // 3. VILLA RENT
  await verifyListing("Villa Rent", {
    dealType: DealType.RENT,
    title: "اجاره ویلای لواسان",
    code: "P-203",
    propertyType: PropertyType.VILLA,
    area: 250,
    landArea: 500,
    usageType: UsageType.RESIDENTIAL,
    rooms: 3,
    masterRooms: 1,
    buildingAge: "1398",
    rentContractType: RentContractType.MORTGAGE_AND_RENT,
    ...baseLocation,
    mortgage: 2000000000,
    rent: 50000000,
    rentPaymentDue: RentPaymentDue.MONTH_START,
    paymentCash: true,
    priceNotes: "تخفیف جزئی پای معامله",
    vacancyStatus: VacancyStatus.VACANT,
    leaseDuration: LeaseDuration.ONE_YEAR,
    furnishing: Furnishing.FULL,
    villaStructureType: VillaStructureType.TRIPLEX,
    villaPosition: VillaPosition.TWO_CORNER,
    architectureStyle: ArchitectureStyle.CLASSIC,
    parkingType: ParkingType.TWO,
    facadeMaterial: FacadeMaterial.STONE,
    flooringType: FlooringType.PARQUET,
    cabinetType: CabinetType.WOOD,
    propertyCondition: PropertyCondition.EXCELLENT,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["استخر"],
    ...commonOwner,
  });

  // 4. VILLA PRE-SALE
  await verifyListing("Villa Pre-Sale", {
    dealType: DealType.PRE_SALE,
    title: "پیش‌فروش ویلا شهرک غرب",
    code: "P-204",
    propertyType: PropertyType.VILLA,
    area: 350,
    landArea: 700,
    usageType: UsageType.RESIDENTIAL,
    rooms: 4,
    masterRooms: 2,
    projectName: "پروژه ویلایی بهار",
    developerName: "شرکت بهارستان",
    expectedDeliveryJalali: "1405",
    constructionProgress: ConstructionStage.FOUNDATION,
    ...baseLocation,
    price: 40000000000,
    pricePerMeter: 114000000,
    paymentCash: true,
    priceNotes: "اقساطی",
    downPayment: 15000000000,
    installmentCount: 12,
    deliveryPayment: 5000000000,
    villaStructureType: VillaStructureType.DUPLEX,
    villaPosition: VillaPosition.THREE_CORNER,
    architectureStyle: ArchitectureStyle.MODERN,
    parkingType: ParkingType.TWO,
    facadeMaterial: FacadeMaterial.STONE,
    flooringType: FlooringType.CERAMIC,
    cabinetType: CabinetType.MDF,
    propertyCondition: PropertyCondition.UNDER_CONSTRUCTION,
    preSaleContractStatus: PreSaleContractStatus.NOTARIZED,
    hasBuildingPermit: true,
    deliveryStatus: "",
    amenities: ["پارکینگ"],
    ...commonOwner,
  });

  // 5. LAND SALE (Pure land inputs: NO buildingFloors, unitsPerFloor, floor, unitNumber, buildingAge)
  await verifyListing("Land Sale", {
    dealType: DealType.SALE,
    title: "زمین مسکونی شهرک غرب",
    code: "P-205",
    propertyType: PropertyType.LAND,
    area: 500,
    landWidth: 20,
    landDepth: 25,
    passageWidth: 12,
    buildingDensity: 240,
    occupancyRatio: 60,
    allowedFloors: 4,
    landPlacement: LandPlacement.ONE_SIDE,
    landUseType: LandUseType.RESIDENTIAL,
    hasMunicipalCorrection: false,
    ...baseLocation,
    price: 25000000000,
    pricePerMeter: 50000000,
    paymentCash: true,
    priceNotes: "قیمت کارشناسی",
    landSuitabilities: [LandSuitability.APARTMENT_BUILD],
    constructionPermit: ConstructionPermitType.BUILDING,
    amenities: ["آب", "برق", "گاز"],
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    ...commonOwner,
  });

  // 6. LAND SALE WITH CORRECTION & EXISTING BUILDING
  await verifyListing("Land Sale with Correction & Dilapidated", {
    dealType: DealType.SALE,
    title: "زمین کلنگی نیاوران",
    code: "P-206",
    propertyType: PropertyType.LAND,
    area: 800,
    landWidth: 20,
    landDepth: 40,
    passageWidth: 12,
    buildingDensity: 240,
    occupancyRatio: 60,
    allowedFloors: 4,
    landPlacement: LandPlacement.TWO_CORNER,
    landUseType: LandUseType.RESIDENTIAL,
    hasMunicipalCorrection: true,
    municipalCorrectionArea: 25,
    ...baseLocation,
    price: 80000000000,
    pricePerMeter: 100000000,
    paymentCash: true,
    priceNotes: "فروش فوری",
    hasDilapidatedBuilding: true,
    existingBuildingArea: 300,
    landSuitabilities: [LandSuitability.APARTMENT_BUILD],
    constructionPermit: ConstructionPermitType.DEMOLITION_REBUILD,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["آب", "برق", "گاز"],
    ...commonOwner,
  });

  // 7. SHOP SALE STREET (NO unitNumber, NO building details)
  await verifyListing("Shop Sale Street", {
    dealType: DealType.SALE,
    title: "مغازه تجاری ولیعصر",
    code: "P-207",
    propertyType: PropertyType.SHOP,
    area: 50,
    usageType: UsageType.COMMERCIAL,
    shopFrontage: 5,
    shopFloor: ShopFloor.GROUND,
    shopPlacement: ShopPlacement.MAIN_STREET,
    ...baseLocation,
    price: 30000000000,
    pricePerMeter: 600000000,
    paymentCash: true,
    priceNotes: "قیمت مقطوع",
    facadeMaterial: FacadeMaterial.GLASS,
    flooringType: FlooringType.CERAMIC,
    shopTenure: ShopTenure.OWNERSHIP,
    shopOccupancy: ShopOccupancy.VACANT,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["دید خیابان", "درب برقی"],
    ...commonOwner,
  });

  // 8. SHOP SALE MALL (WITH unitNumber)
  await verifyListing("Shop Sale Mall", {
    dealType: DealType.SALE,
    title: "مغازه مجتمع تجاری کوروش",
    code: "P-208",
    propertyType: PropertyType.SHOP,
    area: 35,
    usageType: UsageType.COMMERCIAL,
    shopFrontage: 4,
    shopFloor: ShopFloor.UPPER,
    shopPlacement: ShopPlacement.MALL,
    ...baseLocation,
    unitNumber: "102",
    price: 28000000000,
    pricePerMeter: 800000000,
    paymentCash: true,
    priceNotes: "سند سرقفلی",
    facadeMaterial: FacadeMaterial.GLASS,
    flooringType: FlooringType.CERAMIC,
    shopTenure: ShopTenure.GOODWILL,
    shopOccupancy: ShopOccupancy.VACANT,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["دید خیابان"],
    ...commonOwner,
  });

  // 9. SHOP RENT
  await verifyListing("Shop Rent", {
    dealType: DealType.RENT,
    title: "اجاره مغازه بر تجریش",
    code: "P-209",
    propertyType: PropertyType.SHOP,
    area: 40,
    usageType: UsageType.COMMERCIAL,
    shopFrontage: 4,
    shopFloor: ShopFloor.GROUND,
    shopPlacement: ShopPlacement.MAIN_STREET,
    rentContractType: RentContractType.MORTGAGE_AND_RENT,
    ...baseLocation,
    mortgage: 1000000000,
    rent: 60000000,
    rentPaymentDue: RentPaymentDue.MONTH_START,
    paymentCash: true,
    priceNotes: "اجاره قابل تبدیل",
    vacancyStatus: VacancyStatus.VACANT,
    leaseDuration: LeaseDuration.ONE_YEAR,
    commercialRentSubject: CommercialRentSubject.PROPERTY,
    facadeMaterial: FacadeMaterial.GLASS,
    flooringType: FlooringType.CERAMIC,
    shopTenure: ShopTenure.OWNERSHIP,
    shopOccupancy: ShopOccupancy.VACANT,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["دید خیابان"],
    ...commonOwner,
  });

  // 10. OFFICE RENT
  await verifyListing("Office Rent", {
    dealType: DealType.RENT,
    title: "دفتر کار اداری جردن",
    code: "P-210",
    propertyType: PropertyType.OFFICE,
    area: 90,
    usageType: UsageType.OFFICE,
    rooms: 2,
    masterRooms: 0,
    rentContractType: RentContractType.MORTGAGE_AND_RENT,
    ...buildingLocation,
    mortgage: 400000000,
    rent: 25000000,
    rentPaymentDue: RentPaymentDue.MONTH_START,
    paymentCash: true,
    priceNotes: "تخفیف دارد",
    vacancyStatus: VacancyStatus.VACANT,
    leaseDuration: LeaseDuration.ONE_YEAR,
    architectureStyle: ArchitectureStyle.MODERN,
    parkingType: ParkingType.ONE,
    facadeMaterial: FacadeMaterial.COMPOSITE,
    flooringType: FlooringType.CERAMIC,
    cabinetType: CabinetType.MDF,
    propertyCondition: PropertyCondition.EXCELLENT,
    unitPosition: UnitPosition.NORTH,
    commercialRentSubject: CommercialRentSubject.PROPERTY,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["آسانسور", "پارکینگ"],
    ...commonOwner,
  });

  // 11. APARTMENT PRE-SALE (unit unassigned)
  await verifyListing("Apartment Pre-Sale Unassigned", {
    dealType: DealType.PRE_SALE,
    title: "پیش‌فروش آپارتمان چیتگر",
    code: "P-211",
    propertyType: PropertyType.APARTMENT,
    area: 100,
    usageType: UsageType.RESIDENTIAL,
    rooms: 2,
    masterRooms: 1,
    projectName: "برج سفید",
    developerName: "سازنده برتر",
    expectedDeliveryJalali: "1406",
    constructionProgress: ConstructionStage.STRUCTURE,
    unitUnassigned: true,
    ...baseLocation,
    buildingFloors: 20,
    unitsPerFloor: "4",
    floor: 10,
    price: 8000000000,
    pricePerMeter: 80000000,
    paymentCash: true,
    priceNotes: "قیمت قطعی",
    downPayment: 3000000000,
    installmentCount: 24,
    deliveryPayment: 1000000000,
    architectureStyle: ArchitectureStyle.MODERN,
    parkingType: ParkingType.ONE,
    facadeMaterial: FacadeMaterial.COMPOSITE,
    flooringType: FlooringType.CERAMIC,
    cabinetType: CabinetType.MDF,
    propertyCondition: PropertyCondition.UNDER_CONSTRUCTION,
    unitPosition: UnitPosition.SOUTH,
    preSaleContractStatus: PreSaleContractStatus.NOTARIZED,
    hasBuildingPermit: true,
    deliveryStatus: "",
    amenities: ["آسانسور"],
    ...commonOwner,
  });

  // 12. OLD BUILDING SALE
  await verifyListing("Old Building Sale", {
    dealType: DealType.SALE,
    title: "ملک کلنگی دربند",
    code: "P-212",
    propertyType: PropertyType.OLD_BUILDING,
    area: 300,
    usageType: UsageType.RESIDENTIAL,
    rooms: 5,
    masterRooms: 1,
    ...buildingLocation,
    price: 60000000000,
    pricePerMeter: 200000000,
    paymentCash: true,
    priceNotes: "فروش نقدی",
    architectureStyle: ArchitectureStyle.CLASSIC,
    parkingType: ParkingType.TWO,
    facadeMaterial: FacadeMaterial.BRICK,
    flooringType: FlooringType.CERAMIC,
    cabinetType: CabinetType.WOOD,
    propertyCondition: PropertyCondition.NEEDS_RENOVATION,
    unitPosition: UnitPosition.SOUTH,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["پارکینگ"],
    ...commonOwner,
  });

  // 13. COMMERCIAL-RESIDENTIAL SALE
  await verifyListing("Commercial-Residential Sale", {
    dealType: DealType.SALE,
    title: "موقعیت اداری-تجاری فاطمی",
    code: "P-213",
    propertyType: PropertyType.COMMERCIAL_RESIDENTIAL,
    area: 160,
    usageType: UsageType.COMMERCIAL,
    rooms: 3,
    masterRooms: 0,
    ...buildingLocation,
    price: 24000000000,
    pricePerMeter: 150000000,
    paymentCash: true,
    priceNotes: "مقطوع",
    architectureStyle: ArchitectureStyle.MODERN,
    parkingType: ParkingType.ONE,
    facadeMaterial: FacadeMaterial.STONE,
    flooringType: FlooringType.CERAMIC,
    cabinetType: CabinetType.MDF,
    propertyCondition: PropertyCondition.EXCELLENT,
    unitPosition: UnitPosition.NORTH,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["آسانسور", "پارکینگ"],
    ...commonOwner,
  });

  // 14. WHOLE BUILDING SALE
  await verifyListing("Whole Building Sale", {
    dealType: DealType.SALE,
    title: "ساختمان یکجا پاسداران",
    code: "P-214",
    propertyType: PropertyType.WHOLE_BUILDING,
    area: 800,
    usageType: UsageType.RESIDENTIAL,
    rooms: 10,
    masterRooms: 4,
    ...buildingLocation,
    price: 120000000000,
    pricePerMeter: 150000000,
    paymentCash: true,
    priceNotes: "یکجا و نقدی",
    architectureStyle: ArchitectureStyle.MODERN,
    parkingType: ParkingType.THREE_PLUS,
    facadeMaterial: FacadeMaterial.STONE,
    flooringType: FlooringType.PARQUET,
    cabinetType: CabinetType.HIGH_GLOSS,
    propertyCondition: PropertyCondition.EXCELLENT,
    unitPosition: UnitPosition.NORTH,
    deedStatuses: [DeedStatus.SINGLE_SHEET],
    deliveryStatus: DeliveryStatus.IMMEDIATE,
    amenities: ["آسانسور", "پارکینگ"],
    ...commonOwner,
  });
});

test("Participation step transition workflow succeeds end-to-end", async () => {
  const data = {
    dealType: DealType.PARTICIPATION,
    title: "مشارکت در ساخت سعادت‌آباد",
    code: "P-PART-1",
    city: "تهران",
    district: "سعادت‌آباد",
    participation: {
      fileRange: "محدوده سرو",
      neighborhood: "سرو غربی",
      street: "بلوار سرو",
      alley: "کوچه مریم",
      plaque: "10",
      landArea: 600,
      landFrontage: 20,
      landPosition: "ONE_SIDE",
      currentUsage: "مسکونی",
      ownershipModel: "SINGLE",
      owners: [
        {
          name: "مالک نمونه",
          phone: "09121234567",
          shareArea: 600,
          deedStatus: "تک‌برگ",
          qarzAmount: 1000000000,
          paymentTime: "زمان تحویل",
          notes: "توضیحات مالک",
        },
      ],
      permitStatus: PermitStatus.NO_PERMIT,
      allowedFloors: 5,
      allowedDensity: 300,
      occupancyRatio: 60,
      buildableUnits: 10,
      approxUsefulArea: 1200,
      ownersSharePercent: 60,
      builderSharePercent: 40,
      totalBlaavaz: 5000000000,
      valuationAddendum: "طبق عرف منطقه",
      buildProposalTime: "۱۸ ماه",
      expectedMaterialCost: 20000000,
      proposedContractType: ParticipationContractType.FIXED,
      giftSuite: GiftSuiteStatus.NOT_BUILDABLE,
      consultantNotes: "فایل آماده مذاکره",
      documents: ["سند تک‌برگ"],
    },
    fileOwnership: FileOwnership.AGENCY,
    status: PropertyStatus.AVAILABLE,
    images: ["https://example.com/part.jpg"],
  };

  const form = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: { ...propertyDefaultValues, ...data },
  });

  // Step 0: Basic Info
  const s0Fields = standardStep0Fields(true, "", DealType.PARTICIPATION);
  const s0Ok = await form.trigger(s0Fields);
  assert.equal(s0Ok, true, "Participation Step 0 failed");

  // Step 1: Location
  const s1Ok = await form.trigger(PARTICIPATION_STEP_FIELDS[1]);
  assert.equal(s1Ok, true, "Participation Step 1 failed");

  // Step 2: Owners
  const s2Ok = await form.trigger(PARTICIPATION_STEP_FIELDS[2]);
  assert.equal(s2Ok, true, "Participation Step 2 failed");

  // Step 3: Terms
  const s3Ok = await form.trigger(PARTICIPATION_STEP_FIELDS[3]);
  assert.equal(s3Ok, true, "Participation Step 3 failed");

  // Step 4: Finalize
  const s4Ok = await form.trigger(PARTICIPATION_STEP_FIELDS[4]);
  assert.equal(s4Ok, true, "Participation Step 4 failed");

  // Final submit
  const finalOk = await form.trigger();
  assert.equal(finalOk, true, "Participation final trigger failed");
});

test("STANDARD_STEP_FIELDS[0] includes buildingAge and land fields, excludes step 3 fields", () => {
  const s0 = STANDARD_STEP_FIELDS[0];
  assert.equal(s0.includes("buildingAge"), true, "STANDARD_STEP_FIELDS[0] should include buildingAge");
  assert.equal(s0.includes("landArea"), true, "STANDARD_STEP_FIELDS[0] should include landArea");
  assert.equal(s0.includes("landWidth"), true, "STANDARD_STEP_FIELDS[0] should include landWidth");
  assert.equal(s0.includes("landDepth"), true, "STANDARD_STEP_FIELDS[0] should include landDepth");
  assert.equal(s0.includes("villaStructureType"), false, "STANDARD_STEP_FIELDS[0] must not include villaStructureType");
  assert.equal(s0.includes("villaPosition"), false, "STANDARD_STEP_FIELDS[0] must not include villaPosition");
});

test("getNestedError and labelsFromErrors correctly resolve dot paths and nested array errors", () => {
  const dummyErrors = {
    title: { message: "عنوان ملک الزامی است" },
    participation: {
      fileRange: { message: "رانج فایل الزامی است" },
      neighborhood: { message: "محله الزامی است" },
      owners: [{ name: { message: "نام مالک الزامی است" } }],
    },
  };

  assert.equal(getNestedError(dummyErrors, "title")?.message, "عنوان ملک الزامی است");
  assert.equal(getNestedError(dummyErrors, "participation.fileRange")?.message, "رانج فایل الزامی است");
  assert.equal(getNestedError(dummyErrors, "participation.neighborhood")?.message, "محله الزامی است");
  assert.ok(Array.isArray(getNestedError(dummyErrors, "participation.owners")));

  const labels = labelsFromErrors(dummyErrors as never);
  assert.equal(labels.includes("عنوان ملک"), true);
  assert.equal(labels.includes("رانج / محدوده فایل"), true);
  assert.equal(labels.includes("محله"), true);
  assert.equal(labels.includes("اطلاعات مالکین"), true);
});

test("Shop Step 1 unitNumber validation is only required when placement is MALL", async () => {
  // Street shop without unitNumber passes Step 1
  const formStreet = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      propertyType: PropertyType.SHOP,
      shopPlacement: ShopPlacement.MAIN_STREET,
      province: "تهران",
      city: "تهران",
      district: "تجریش",
      street: "ولیعصر",
      alley: "کوچه ۱",
      plaque: "۱۰",
      fullAddress: "تهران، تجریش، ولیعصر، پلاک ۱۰",
      coordinates: { lat: 35.8, lng: 51.4 },
      unitNumber: "",
    },
  });

  const okStreet = await formStreet.trigger(STANDARD_STEP_FIELDS[1]);
  assert.equal(okStreet, true, "Street shop should pass Step 1 without unitNumber");

  // Mall shop without unitNumber fails Step 1
  const formMallIncomplete = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      propertyType: PropertyType.SHOP,
      shopPlacement: ShopPlacement.MALL,
      province: "تهران",
      city: "تهران",
      district: "تجریش",
      street: "ولیعصر",
      alley: "کوچه ۱",
      plaque: "۱۰",
      fullAddress: "تهران، تجریش، پاساژ کوروش، پلاک ۱۰",
      coordinates: { lat: 35.8, lng: 51.4 },
      unitNumber: "",
    },
  });

  const okMallFail = await formMallIncomplete.trigger(STANDARD_STEP_FIELDS[1]);
  assert.equal(okMallFail, false, "Mall shop should fail Step 1 without unitNumber");
  assert.equal(Boolean(formMallIncomplete.control._formState.errors.unitNumber), true);

  // Mall shop with unitNumber passes Step 1
  const formMallComplete = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      propertyType: PropertyType.SHOP,
      shopPlacement: ShopPlacement.MALL,
      province: "تهران",
      city: "تهران",
      district: "تجریش",
      street: "ولیعصر",
      alley: "کوچه ۱",
      plaque: "۱۰",
      fullAddress: "تهران، تجریش، پاساژ کوروش، پلاک ۱۰",
      coordinates: { lat: 35.8, lng: 51.4 },
      unitNumber: "105",
    },
  });

  const okMallPass = await formMallComplete.trigger(STANDARD_STEP_FIELDS[1]);
  assert.equal(okMallPass, true, "Mall shop should pass Step 1 with unitNumber");
});

test("Land Step 0 only validates Step 0 fields, never Step 3 fields like allowedFloors or landSuitabilities", async () => {
  const formLandIncomplete = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.SALE,
      title: "",
      code: "P-LAND-01",
      propertyType: PropertyType.LAND,
      area: 600,
      landWidth: 20,
      landDepth: 30,
      passageWidth: 10,
      buildingDensity: 200,
      occupancyRatio: 60,
      landPlacement: LandPlacement.ONE_SIDE,
      landUseType: LandUseType.RESIDENTIAL,
      hasMunicipalCorrection: false,
      // Step 3 fields omitted on purpose:
      allowedFloors: undefined,
      landSuitabilities: [],
      constructionPermit: "",
    },
  });

  const step0Fields = standardStep0Fields(false, PropertyType.LAND, DealType.SALE);
  assert.equal(step0Fields.includes("allowedFloors"), false, "Step 0 must not validate allowedFloors");
  assert.equal(step0Fields.includes("landSuitabilities"), false, "Step 0 must not validate landSuitabilities");
  assert.equal(step0Fields.includes("constructionPermit"), false, "Step 0 must not validate constructionPermit");

  const ok = await formLandIncomplete.trigger(step0Fields);
  assert.equal(ok, false, "Step 0 trigger should fail due to missing title");
  const errorKeys = Object.keys(formLandIncomplete.control._formState.errors);
  assert.deepEqual(errorKeys, ["title"]);
});

test("labelsFromErrors filters by allowedFields preventing cross-step label leakage", () => {
  const mixedErrors = {
    title: { message: "عنوان ملک الزامی است" },
    landArea: { message: "متراژ زمین الزامی است" },
    villaStructureType: { message: "نوع ویلا الزامی است" },
    villaPosition: { message: "موقعیت ملک الزامی است" },
  };

  const step0Fields = ["title", "landArea", "dealType", "code"];
  const step0Labels = labelsFromErrors(
    mixedErrors as never,
    PropertyType.VILLA,
    step0Fields,
  );

  assert.equal(step0Labels.includes("عنوان ملک"), true);
  assert.equal(step0Labels.includes("متراژ زمین"), true);
  assert.equal(step0Labels.includes("نوع ویلا / سازه"), false);
  assert.equal(step0Labels.includes("موقعیت ملک"), false);

  const allLabels = labelsFromErrors(mixedErrors as never, PropertyType.VILLA);
  assert.equal(allLabels.includes("نوع ویلا / سازه"), true);
  assert.equal(allLabels.includes("موقعیت ملک"), true);
});

test("Villa creation wizard flow allows step transitions without villaStructureType error on Step 0", async () => {
  const form = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.SALE,
      title: "ویلای لاکچری کردان",
      code: "P-VILLA-01",
      propertyType: PropertyType.VILLA,
      area: 300,
      landArea: 600,
      usageType: UsageType.RESIDENTIAL,
      rooms: 3,
      masterRooms: 1,
      buildingAge: "1401",
      // Notice: villaStructureType and villaPosition are explicitly empty
      villaStructureType: "",
      villaPosition: "",
    },
  });

  const step0Fields = standardStep0Fields(false, PropertyType.VILLA, DealType.SALE);
  const ok = await form.trigger(step0Fields);
  assert.equal(ok, true, "Villa Step 0 transition must succeed with valid Step 0 fields");
  assert.deepEqual(form.control._formState.errors, {}, "No errors should be recorded");
});

