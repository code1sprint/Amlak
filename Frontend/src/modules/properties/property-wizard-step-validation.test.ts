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
  formValuesToCreateInput,
  standardStep0Fields,
  standardStep1Fields,
  standardStep3Fields,
  standardStep4Fields,
  STANDARD_STEP_FIELDS,
  PARTICIPATION_STEP_FIELDS,
} = jiti("./property-schema.ts");

const { labelsFromErrors, getNestedError } = jiti("./wizard/property-wizard.tsx");
const { SELECTABLE_PROPERTY_TYPES } = jiti("../../constants/index.ts");
const { PROPERTY_TYPE_SELECT_ITEMS } = jiti("../leads/lead-schema.ts");
const { computeUsageSectionsAreaSummary } = jiti("../../lib/property-usage.ts");
const { mergeDraftValues } = jiti("./wizard/wizard-draft.ts");
const { ARCHITECTURE_STYLE_LABELS, normalizeLegacyCornerPlacement } = jiti("../../constants/index.ts");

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
  PropertyOrientation,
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
  IndustrialStructureType,
  UnitPosition,
  RentContractType,
  VacancyStatus,
  LeaseDuration,
  Furnishing,
  CommercialRentSubject,
  RentPaymentDue,
  ConstructionStage,
  PreSaleContractStatus,
  LandPosition,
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

test("Villa step 3 (Details) allows empty villaStructureType and villaPosition for pre-sale listings", async () => {
  const baseVilla = {
    ...propertyDefaultValues,
    dealType: DealType.PRE_SALE,
    projectName: "پروژه ویلایی بام لواسان",
    developerName: "سازنده برتر",
    expectedDeliveryJalali: "1405",
    constructionProgress: ConstructionStage.STRUCTURE,
    downPayment: 5000000000,
    title: "ویلای مدرن لواسان",
    code: "P-101",
    propertyType: PropertyType.VILLA,
    usageType: UsageType.RESIDENTIAL,
    area: 250,
    landArea: 500,
    rooms: 3,
    villaStructureType: "",
    villaPosition: "",
  };

  const formIncomplete = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: baseVilla,
  });

  const step3Fields = standardStep3Fields(PropertyType.VILLA);
  assert.equal(step3Fields.includes("villaStructureType"), true);
  assert.equal(step3Fields.includes("villaPosition"), true);

  const ok = await formIncomplete.trigger(step3Fields);
  assert.equal(ok, true, "Step 3 should pass when villa fields are empty for pre-sale");
  assert.deepEqual(formIncomplete.control._formState.errors, {});
});

test("Villa step 3 (Details) allows empty villaStructureType and villaPosition for rent listings", async () => {
  const formRentVilla = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.RENT,
      rentContractType: RentContractType.MORTGAGE_AND_RENT,
      mortgage: 1000000000,
      rent: 20000000,
      vacancyStatus: VacancyStatus.VACANT,
      title: "ویلای اجاره‌ای لواسان",
      code: "P-RENT-VILLA",
      propertyType: PropertyType.VILLA,
      usageType: UsageType.RESIDENTIAL,
      area: 250,
      landArea: 500,
      rooms: 3,
      masterRooms: 1,
      villaStructureType: "",
      villaPosition: "",
    },
  });

  const step3Fields = standardStep3Fields(PropertyType.VILLA);
  const ok = await formRentVilla.trigger(step3Fields);
  assert.equal(ok, true, "Rent villa should pass Step 3 with optional structure and position");
  assert.deepEqual(formRentVilla.control._formState.errors, {});
});

test("Villa step 3 (Details) allows empty villaStructureType and villaPosition for sale listings", async () => {
  const formSaleVilla = createFormControl({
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
      villaStructureType: "",
      villaPosition: "",
    },
  });

  const step3Fields = standardStep3Fields(PropertyType.VILLA);
  const ok = await formSaleVilla.trigger(step3Fields);
  assert.equal(ok, true, "Sale villa should pass Step 3 with optional structure and position");
  assert.deepEqual(formSaleVilla.control._formState.errors, {});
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
    orientation: PropertyOrientation.NORTH_SOUTH,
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
    villaPosition: VillaPosition.CORNER,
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
    landPlacement: LandPlacement.CORNER,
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

test("Apartment Sale listing succeeds with ONLY essential mandatory fields (others optional)", async () => {
  const minimalSaleForm = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.SALE,
      title: "آپارتمان ۷۵ متری بازسازی شده",
      code: "P-SALE-MIN",
      propertyType: PropertyType.APARTMENT,
      area: 75,
      usageType: UsageType.RESIDENTIAL,
      rooms: 2,
      // Location: only city and district provided; street/plaque/floors/coordinates empty
      city: "تهران",
      district: "پونک",
      street: "",
      alley: "",
      plaque: "",
      unitNumber: "",
      buildingFloors: undefined,
      unitsPerFloor: "",
      floor: undefined,
      buildingAge: "",
      fullAddress: "",
      coordinates: undefined,
      // Pricing: price provided, priceNotes empty
      price: 6500000000,
      pricePerMeter: 86666667,
      paymentCash: true,
      priceNotes: "",
      // Details: completely empty
      architectureStyle: "",
      parkingType: "",
      facadeMaterial: "",
      flooringType: "",
      cabinetType: "",
      propertyCondition: "",
      unitPosition: "",
      // Amenities: completely empty
      deedStatuses: [],
      deliveryStatus: "",
      amenities: [],
      // Owner: name and mobile provided, notes/images empty
      ownerName: "آقای رضایی",
      ownerMobile: "09121112233",
      introductionMethod: "",
      publicNotes: "",
      images: [],
    },
  });

  // Verify step by step
  // Step 0: Basic info
  const step0Ok = await minimalSaleForm.trigger(standardStep0Fields(false, PropertyType.APARTMENT, DealType.SALE));
  assert.equal(step0Ok, true, "Step 0 should succeed with minimal basic info");

  // Step 1: Location (only city and district)
  const step1Ok = await minimalSaleForm.trigger(STANDARD_STEP_FIELDS[1]);
  assert.equal(step1Ok, true, "Step 1 should succeed without street/plaque/coordinates");

  // Step 2: Pricing
  const step2Ok = await minimalSaleForm.trigger(STANDARD_STEP_FIELDS[2]);
  assert.equal(step2Ok, true, "Step 2 should succeed without priceNotes");

  // Step 3: Details (all empty)
  const step3Ok = await minimalSaleForm.trigger(standardStep3Fields(PropertyType.APARTMENT));
  assert.equal(step3Ok, true, "Step 3 should succeed without design/material specs");

  // Step 4: Amenities (all empty)
  const step4Ok = await minimalSaleForm.trigger(standardStep4Fields(PropertyType.APARTMENT));
  assert.equal(step4Ok, true, "Step 4 should succeed without deed/delivery/amenities");

  // Step 5: Owner & Gallery (valid owner, no images)
  const step5Ok = await minimalSaleForm.trigger(STANDARD_STEP_FIELDS[5]);
  assert.equal(step5Ok, true, "Step 5 should succeed with owner info and empty gallery");

  // Full form trigger
  const fullOk = await minimalSaleForm.trigger();
  assert.equal(fullOk, true, "Full submit should succeed with only essential fields");
  assert.deepEqual(minimalSaleForm.control._formState.errors, {});
});

test("Apartment Sale fails if essential fields (e.g. district, price, ownerMobile) are missing", async () => {
  const incompleteForm = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.SALE,
      title: "",
      code: "P-SALE-ERR",
      propertyType: PropertyType.APARTMENT,
      area: undefined,
      usageType: UsageType.RESIDENTIAL,
      rooms: undefined,
      city: "تهران",
      district: "",
      price: undefined,
      pricePerMeter: undefined,
      paymentCash: true,
      ownerName: "",
      ownerMobile: "",
    },
  });

  const fullOk = await incompleteForm.trigger();
  assert.equal(fullOk, false, "Should fail when essential fields are omitted");
  const errors = Object.keys(incompleteForm.control._formState.errors);
  assert.equal(errors.includes("title"), true);
  assert.equal(errors.includes("area"), true);
  assert.equal(errors.includes("rooms"), true);
  assert.equal(errors.includes("district"), true);
  assert.equal(errors.includes("price"), true);
  assert.equal(errors.includes("ownerName"), true);
  assert.equal(errors.includes("ownerMobile"), true);
});

test("Apartment Rent listing succeeds with ONLY essential mandatory fields (others optional)", async () => {
  const minimalRentForm = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.RENT,
      title: "آپارتمان ۱۰۰ متری رهن و اجاره سعادت‌آباد",
      code: "P-RENT-MIN",
      propertyType: PropertyType.APARTMENT,
      area: 100,
      usageType: UsageType.RESIDENTIAL,
      rooms: 2,
      // Location: only city and district
      city: "تهران",
      district: "سعادت‌آباد",
      street: "",
      alley: "",
      plaque: "",
      unitNumber: "",
      buildingFloors: undefined,
      unitsPerFloor: "",
      floor: undefined,
      buildingAge: "",
      fullAddress: "",
      coordinates: undefined,
      // Pricing: rentContractType + mortgage + rent
      rentContractType: RentContractType.MORTGAGE_AND_RENT,
      mortgage: 500000000,
      rent: 25000000,
      // Details: only vacancyStatus is essential
      vacancyStatus: VacancyStatus.VACANT,
      architectureStyle: "",
      parkingType: "",
      facadeMaterial: "",
      flooringType: "",
      cabinetType: "",
      propertyCondition: "",
      unitPosition: "",
      // Amenities: empty
      deedStatuses: [],
      deliveryStatus: "",
      amenities: [],
      // Owner: name and mobile
      ownerName: "خانم کاظمی",
      ownerMobile: "09123334455",
      introductionMethod: "",
      publicNotes: "",
      images: [],
    },
  });

  // Verify step by step
  const step0Ok = await minimalRentForm.trigger(standardStep0Fields(false, PropertyType.APARTMENT, DealType.RENT));
  assert.equal(step0Ok, true, "Step 0 should succeed with minimal basic info for rent");

  const step1Ok = await minimalRentForm.trigger(STANDARD_STEP_FIELDS[1]);
  assert.equal(step1Ok, true, "Step 1 should succeed without street/plaque/coordinates for rent");

  const step2Ok = await minimalRentForm.trigger(STANDARD_STEP_FIELDS[2]);
  assert.equal(step2Ok, true, "Step 2 should succeed with rent contract and amounts");

  const step3Ok = await minimalRentForm.trigger(standardStep3Fields(PropertyType.APARTMENT));
  assert.equal(step3Ok, true, "Step 3 should succeed with vacancyStatus only");

  const step4Ok = await minimalRentForm.trigger(standardStep4Fields(PropertyType.APARTMENT));
  assert.equal(step4Ok, true, "Step 4 should succeed without deed/delivery/amenities for rent");

  const step5Ok = await minimalRentForm.trigger(STANDARD_STEP_FIELDS[5]);
  assert.equal(step5Ok, true, "Step 5 should succeed with owner info and empty gallery for rent");

  const fullOk = await minimalRentForm.trigger();
  assert.equal(fullOk, true, "Full submit should succeed with only essential rent fields");
  assert.deepEqual(minimalRentForm.control._formState.errors, {});
});

test("Apartment Rent fails if essential rent fields (e.g. rentContractType, vacancyStatus) are missing", async () => {
  const incompleteRentForm = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.RENT,
      title: "آپارتمان ناقص",
      code: "P-RENT-ERR",
      propertyType: PropertyType.APARTMENT,
      area: 80,
      usageType: UsageType.RESIDENTIAL,
      rooms: 2,
      city: "تهران",
      district: "پونک",
      rentContractType: "",
      vacancyStatus: "",
      ownerName: "علی",
      ownerMobile: "09121112233",
    },
  });

  const fullOk = await incompleteRentForm.trigger();
  assert.equal(fullOk, false, "Should fail when rentContractType or vacancyStatus is missing");
  const errors = Object.keys(incompleteRentForm.control._formState.errors);
  assert.equal(errors.includes("rentContractType"), true);
  assert.equal(errors.includes("vacancyStatus"), true);
});

test("Apartment Pre-Sale listing succeeds with ONLY essential mandatory fields (others optional)", async () => {
  const minimalPreSaleForm = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.PRE_SALE,
      title: "پیش‌فروش آپارتمان ۱۱۰ متری چیتگر",
      code: "P-PRESALE-MIN",
      propertyType: PropertyType.APARTMENT,
      area: 110,
      usageType: UsageType.RESIDENTIAL,
      rooms: 2,
      // Pre-sale core: project/developer + progress + delivery
      projectName: "برج آسمان",
      developerName: "",
      constructionProgress: ConstructionStage.STRUCTURE,
      expectedDeliveryJalali: "1406",
      // Location: only city and district
      city: "تهران",
      district: "چیتگر",
      street: "",
      alley: "",
      plaque: "",
      unitNumber: "",
      buildingFloors: undefined,
      unitsPerFloor: "",
      floor: undefined,
      fullAddress: "",
      coordinates: undefined,
      // Pricing: price + down payment (installments optional)
      price: 6000000000,
      pricePerMeter: 54500000,
      downPayment: 2000000000,
      installmentCount: undefined,
      deliveryPayment: undefined,
      // Details: materials optional
      architectureStyle: "",
      parkingType: "",
      facadeMaterial: "",
      flooringType: "",
      cabinetType: "",
      propertyCondition: "",
      unitPosition: "",
      preSaleContractStatus: "",
      hasBuildingPermit: undefined,
      // Amenities: empty
      deedStatuses: [],
      deliveryStatus: "",
      amenities: [],
      // Owner: name and mobile
      ownerName: "آقای رضایی",
      ownerMobile: "09129998877",
      introductionMethod: "",
      publicNotes: "",
      images: [],
    },
  });

  // Verify step by step
  const step0Ok = await minimalPreSaleForm.trigger(standardStep0Fields(false, PropertyType.APARTMENT, DealType.PRE_SALE));
  assert.equal(step0Ok, true, "Step 0 should succeed with minimal pre-sale info");

  const step1Ok = await minimalPreSaleForm.trigger(STANDARD_STEP_FIELDS[1]);
  assert.equal(step1Ok, true, "Step 1 should succeed without street/plaque/coordinates for pre-sale");

  const step2Ok = await minimalPreSaleForm.trigger(STANDARD_STEP_FIELDS[2]);
  assert.equal(step2Ok, true, "Step 2 should succeed with price and down payment for pre-sale");

  const step3Ok = await minimalPreSaleForm.trigger(standardStep3Fields(PropertyType.APARTMENT));
  assert.equal(step3Ok, true, "Step 3 should succeed without materials or permit for pre-sale");

  const step4Ok = await minimalPreSaleForm.trigger(standardStep4Fields(PropertyType.APARTMENT));
  assert.equal(step4Ok, true, "Step 4 should succeed without deed/delivery/amenities for pre-sale");

  const step5Ok = await minimalPreSaleForm.trigger(STANDARD_STEP_FIELDS[5]);
  assert.equal(step5Ok, true, "Step 5 should succeed with owner info and empty gallery for pre-sale");

  const fullOk = await minimalPreSaleForm.trigger();
  assert.equal(fullOk, true, "Full submit should succeed with only essential pre-sale fields");
  assert.deepEqual(minimalPreSaleForm.control._formState.errors, {});
});

test("Apartment Pre-Sale fails if essential pre-sale fields are missing", async () => {
  const incompletePreSaleForm = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.PRE_SALE,
      title: "پیش‌فروش ناقص",
      code: "P-PRESALE-ERR",
      propertyType: PropertyType.APARTMENT,
      area: 90,
      usageType: UsageType.RESIDENTIAL,
      rooms: 2,
      city: "تهران",
      district: "پونک",
      projectName: "",
      developerName: "",
      constructionProgress: "",
      expectedDeliveryJalali: "",
      price: 5000000000,
      downPayment: undefined,
      ownerName: "علی",
      ownerMobile: "09121112233",
    },
  });

  const fullOk = await incompletePreSaleForm.trigger();
  assert.equal(fullOk, false, "Should fail when project name, progress, delivery year or down payment is missing");
  const errors = Object.keys(incompletePreSaleForm.control._formState.errors);
  assert.equal(errors.includes("projectName"), true);
  assert.equal(errors.includes("constructionProgress"), true);
  assert.equal(errors.includes("expectedDeliveryJalali"), true);
  assert.equal(errors.includes("downPayment"), true);
});

test("Participation listing succeeds with ONLY essential mandatory fields (others optional)", async () => {
  const minimalParticipationForm = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.PARTICIPATION,
      title: "مشارکت در ساخت ملک ۵۰۰ متری نیاوران",
      code: "P-PART-MIN",
      city: "تهران",
      district: "نیاوران",
      participation: {
        fileRange: "",
        neighborhood: "",
        street: "",
        alley: "",
        plaque: "",
        landArea: 500,
        landFrontage: 20,
        landPosition: LandPosition.ONE_SIDE,
        currentUsage: "",
        ownershipModel: "",
        permitStatus: PermitStatus.NO_PERMIT,
        allowedFloors: 0,
        allowedDensity: 0,
        occupancyRatio: 0,
        buildableUnits: 0,
        approxUsefulArea: 0,
        ownersSharePercent: 60,
        builderSharePercent: 40,
        totalBlaavaz: 0,
        valuationAddendum: "",
        buildProposalTime: "",
        expectedMaterialCost: 0,
        proposedContractType: "",
        consultantNotes: "",
        documents: [],
        giftSuite: "",
        owners: [
          {
            name: "حاج آقا حسینی",
            phone: "09121112233",
            shareArea: 0,
            deedStatus: "",
            qarzAmount: 0,
            paymentTime: "",
            notes: "",
          },
        ],
      },
      fileOwnership: FileOwnership.AGENCY,
      status: PropertyStatus.AVAILABLE,
      images: [],
    },
  });

  // Verify step by step
  const s0Fields = standardStep0Fields(true, "", DealType.PARTICIPATION);
  const s0Ok = await minimalParticipationForm.trigger(s0Fields);
  assert.equal(s0Ok, true, "Participation Step 0 failed");

  const s1Ok = await minimalParticipationForm.trigger(PARTICIPATION_STEP_FIELDS[1]);
  assert.equal(s1Ok, true, "Participation Step 1 should pass without street/alley/plaque/range");

  const s2Ok = await minimalParticipationForm.trigger(PARTICIPATION_STEP_FIELDS[2]);
  assert.equal(s2Ok, true, "Participation Step 2 should pass with only owner name and phone");

  const s3Ok = await minimalParticipationForm.trigger(PARTICIPATION_STEP_FIELDS[3]);
  assert.equal(s3Ok, true, "Participation Step 3 should pass without floors/density/blaavaz/addendum");

  const s4Ok = await minimalParticipationForm.trigger(PARTICIPATION_STEP_FIELDS[4]);
  assert.equal(s4Ok, true, "Participation Step 4 should pass without consultant notes, documents, or images");

  const finalOk = await minimalParticipationForm.trigger();
  assert.equal(finalOk, true, "Participation final submit should pass with minimal essential fields");
  assert.deepEqual(minimalParticipationForm.control._formState.errors, {});
});

test("Participation fails if essential fields are missing", async () => {
  const incompleteParticipationForm = createFormControl({
    resolver: zodResolver(propertyWizardSchema),
    defaultValues: {
      ...propertyDefaultValues,
      dealType: DealType.PARTICIPATION,
      title: "مشارکت ناقص",
      code: "P-PART-ERR",
      city: "",
      district: "",
      participation: {
        fileRange: "",
        neighborhood: "",
        street: "",
        alley: "",
        plaque: "",
        landArea: 0,
        landFrontage: 0,
        landPosition: "",
        currentUsage: "",
        ownershipModel: "",
        permitStatus: "",
        allowedFloors: 0,
        allowedDensity: 0,
        occupancyRatio: 0,
        buildableUnits: 0,
        approxUsefulArea: 0,
        ownersSharePercent: 0,
        builderSharePercent: 0,
        totalBlaavaz: 0,
        valuationAddendum: "",
        buildProposalTime: "",
        expectedMaterialCost: 0,
        proposedContractType: "",
        consultantNotes: "",
        documents: [],
        giftSuite: "",
        owners: [],
      },
    },
  });

  const fullOk = await incompleteParticipationForm.trigger();
  assert.equal(fullOk, false, "Should fail when city, landArea, landFrontage, shares or owners are missing");
  const errors = minimalErrorPaths(incompleteParticipationForm.control._formState.errors);
  assert.equal(errors.includes("city"), true);
  assert.equal(errors.includes("district"), true);
  assert.equal(errors.includes("participation.landArea"), true);
  assert.equal(errors.includes("participation.landFrontage"), true);
  assert.equal(errors.includes("participation.landPosition"), true);
  assert.equal(errors.includes("participation.permitStatus"), true);
  assert.equal(errors.includes("participation.ownersSharePercent"), true);
  assert.equal(errors.includes("participation.builderSharePercent"), true);
  assert.equal(errors.includes("participation.owners"), true);
});

function minimalErrorPaths(errors: Record<string, unknown>, prefix = ""): string[] {
  let paths: string[] = [];
  for (const [key, value] of Object.entries(errors)) {
    const fullPath = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && "message" in value && typeof value.message === "string") {
      paths.push(fullPath);
    } else if (value && typeof value === "object") {
      paths = paths.concat(minimalErrorPaths(value as Record<string, unknown>, fullPath));
    }
  }
  return paths;
}

test("Whole building validates with multi-usage sections with areas and clears unitNumber and floor in payload", () => {
  const input = {
    ...propertyDefaultValues,
    dealType: DealType.SALE,
    title: "ساختمان یکجا ولیعصر",
    code: "P-WB-AREA-1",
    propertyType: PropertyType.WHOLE_BUILDING,
    area: 445,
    landArea: 220,
    usageType: UsageType.COMMERCIAL,
    usageSections: [
      { name: "طبقه اول", usage: UsageType.COMMERCIAL, area: 120 },
      { name: "طبقات ۲ و ۳", usage: UsageType.SERVICE, area: 240 },
      { name: "بهارخواب", usage: UsageType.RESIDENTIAL, area: 85 },
    ],
    rooms: 6,
    buildingFloors: 4,
    unitNumber: "9",
    floor: 2,
    unitsPerFloor: "۲",
    city: "تهران",
    district: "ولیعصر",
    price: 50_000_000_000,
    paymentCash: true,
    ownerName: "رضا محمدی",
    ownerMobile: "09121112233",
  };

  const parsed = propertyWizardSchema.safeParse(input);
  assert.equal(parsed.success, true, parsed.success ? "" : JSON.stringify(parsed.error.issues));
  if (parsed.success) {
    const payload = formValuesToCreateInput(parsed.data);
    assert.deepEqual(payload.usageSections, [
      { name: "طبقه اول", usage: UsageType.COMMERCIAL, area: 120 },
      { name: "طبقات ۲ و ۳", usage: UsageType.SERVICE, area: 240 },
      { name: "بهارخواب", usage: UsageType.RESIDENTIAL, area: 85 },
    ]);
    assert.equal(payload.landArea, 220);
    assert.equal(payload.unitNumber, "");
    assert.equal(payload.unitsPerFloor, "");
    assert.equal(payload.floor, 0);
  }
});

test("Usage section validation rejects negative area and partial area-only row", () => {
  const base = {
    ...propertyDefaultValues,
    dealType: DealType.SALE,
    title: "ساختمان تست",
    code: "P-WB-ERR",
    propertyType: PropertyType.WHOLE_BUILDING,
    area: 300,
    usageType: UsageType.COMMERCIAL,
    rooms: 2,
    city: "تهران",
    district: "ولیعصر",
    price: 10_000_000_000,
    paymentCash: true,
    ownerName: "تست",
    ownerMobile: "09121112233",
  };

  const negResult = propertyWizardSchema.safeParse({
    ...base,
    usageSections: [{ name: "همکف", usage: UsageType.COMMERCIAL, area: -5 }],
  });
  assert.equal(negResult.success, false);
  if (!negResult.success) {
    assert.equal(
      negResult.error.issues.some((i: { path: unknown[] }) => i.path.join(".") === "usageSections.0.area"),
      true,
    );
  }

  const areaOnlyResult = propertyWizardSchema.safeParse({
    ...base,
    usageSections: [{ name: "", usage: "", area: 50 }],
  });
  assert.equal(areaOnlyResult.success, false);
  if (!areaOnlyResult.success) {
    const paths = areaOnlyResult.error.issues.map((i: { path: unknown[] }) => i.path.join("."));
    assert.equal(paths.includes("usageSections.0.name"), true);
    assert.equal(paths.includes("usageSections.0.usage"), true);
  }

  const noAreaResult = propertyWizardSchema.safeParse({
    ...base,
    usageSections: [{ name: "همکف", usage: UsageType.COMMERCIAL, area: undefined }],
  });
  assert.equal(noAreaResult.success, true);
});

test("computeUsageSectionsAreaSummary detects mismatch when total area or section area is a typed string", () => {
  const mismatch = computeUsageSectionsAreaSummary(
    [
      { name: "همکف", usage: UsageType.COMMERCIAL, area: "120" },
      { name: "طبقه ۱", usage: UsageType.SERVICE, area: 240 },
    ],
    "400",
  );
  assert.equal(mismatch.sectionsSum, 360);
  assert.equal(mismatch.totalArea, 400);
  assert.equal(mismatch.hasMismatch, true);

  const matched = computeUsageSectionsAreaSummary(
    [{ name: "همکف", usage: UsageType.COMMERCIAL, area: "360" }],
    "360",
  );
  assert.equal(matched.hasMismatch, false);

  const blankTotal = computeUsageSectionsAreaSummary(
    [{ name: "همکف", usage: UsageType.COMMERCIAL, area: "120" }],
    "",
  );
  assert.equal(blankTotal.sectionsSum, 120);
  assert.equal(blankTotal.totalArea, undefined);
  assert.equal(blankTotal.hasMismatch, false);
});

test("mergeDraftValues preserves string and numeric usageSections area values", () => {
  const restored = mergeDraftValues({
    usageSections: [
      { name: "همکف", usage: UsageType.COMMERCIAL, area: "120.5" },
      { name: "بهارخواب", usage: UsageType.RESIDENTIAL, area: 85 },
      { name: "تراس", usage: UsageType.GARDEN },
      { name: "منفی", usage: UsageType.PARKING, area: "-10" },
    ],
  });
  assert.ok(restored);
  assert.deepEqual(restored.usageSections, [
    { name: "همکف", usage: UsageType.COMMERCIAL, area: 120.5 },
    { name: "بهارخواب", usage: UsageType.RESIDENTIAL, area: 85 },
    { name: "تراس", usage: UsageType.GARDEN, area: undefined },
    { name: "منفی", usage: UsageType.PARKING, area: undefined },
  ]);
});

test("Industrial Sale and Rent listings succeed without rooms, floor, cabinetType, or furnishing", () => {
  const saleInput = {
    ...propertyDefaultValues,
    dealType: DealType.SALE,
    title: "سوله صنعتی جاده تبریز",
    code: "P-IND-1",
    propertyType: PropertyType.INDUSTRIAL,
    industrialStructureType: IndustrialStructureType.SHED,
    area: 600,
    landArea: 1200,
    ceilingHeight: 8.5,
    hasThreePhasePower: true,
    powerAmperage: 100,
    usageType: UsageType.INDUSTRIAL,
    rooms: 3,
    floor: 2,
    unitNumber: "4",
    cabinetType: "MDF",
    architectureStyle: "MODERN",
    elevator: true,
    warehouse: true,
    unitPosition: "NORTH",
    city: "اردبیل",
    district: "شهرک صنعتی ۲",
    price: 25_000_000_000,
    paymentCash: true,
    ownerName: "احمد کریمی",
    ownerMobile: "09121112233",
  };
  const parsedSale = propertyWizardSchema.safeParse(saleInput);
  assert.equal(parsedSale.success, true, parsedSale.success ? "" : JSON.stringify(parsedSale.error.issues));
  if (parsedSale.success) {
    const payload = formValuesToCreateInput(parsedSale.data);
    assert.equal(payload.industrialStructureType, IndustrialStructureType.SHED);
    assert.equal(payload.landArea, 1200);
    assert.equal(payload.ceilingHeight, 8.5);
    assert.equal(payload.hasThreePhasePower, true);
    assert.equal(payload.powerAmperage, 100);
    assert.equal(payload.rooms, 0);
    assert.equal(payload.floor, 0);
    assert.equal(payload.unitNumber, "");
    assert.equal(payload.cabinetType, "");
    assert.equal(payload.architectureStyle, "");
    assert.equal(payload.elevator, false);
    assert.equal(payload.warehouse, false);
    assert.equal(payload.unitPosition, "");
  }

  const parsedNoPower = propertyWizardSchema.safeParse({
    ...saleInput,
    hasThreePhasePower: false,
    powerAmperage: 100,
  });
  assert.equal(parsedNoPower.success, true);
  if (parsedNoPower.success) {
    assert.equal(formValuesToCreateInput(parsedNoPower.data).powerAmperage, 0);
  }

  const parsedRent = propertyWizardSchema.safeParse({
    ...propertyDefaultValues,
    dealType: DealType.RENT,
    title: "اجاره انبار صنعتی",
    code: "P-IND-2",
    propertyType: PropertyType.INDUSTRIAL,
    area: 400,
    usageType: UsageType.WAREHOUSE,
    city: "اردبیل",
    district: "شهرک صنعتی ۱",
    rentContractType: RentContractType.MORTGAGE_AND_RENT,
    mortgage: 200_000_000,
    rent: 30_000_000,
    vacancyStatus: "VACANT",
    ownerName: "سعید نوری",
    ownerMobile: "09129998877",
  });
  assert.equal(parsedRent.success, true, parsedRent.success ? "" : JSON.stringify(parsedRent.error.issues));

  const parsedPreSale = propertyWizardSchema.safeParse({
    ...saleInput,
    dealType: DealType.PRE_SALE,
  });
  assert.equal(parsedPreSale.success, false);

  const parsedNegHeight = propertyWizardSchema.safeParse({
    ...saleInput,
    ceilingHeight: -2,
  });
  assert.equal(parsedNegHeight.success, false);
});

test("standardStep0Fields and standardStep1Fields exclude rooms, floor, and unitNumber for INDUSTRIAL", () => {
  const s0 = standardStep0Fields(false, PropertyType.INDUSTRIAL, DealType.SALE);
  assert.equal(s0.includes("rooms"), false);
  assert.equal(s0.includes("masterRooms"), false);
  assert.equal(s0.includes("landArea"), true);

  const s1 = standardStep1Fields(PropertyType.INDUSTRIAL);
  assert.equal(s1.includes("unitNumber"), false);
  assert.equal(s1.includes("unitsPerFloor"), false);
  assert.equal(s1.includes("floor"), false);
  assert.equal(s1.includes("buildingFloors"), false);
});

test("formValuesToCreateInput filters stale amenities across property types including INDUSTRIAL", () => {
  const indPayload = formValuesToCreateInput({
    ...propertyDefaultValues,
    dealType: DealType.SALE,
    title: "سوله صنعتی",
    code: "P-IND-AMEN",
    propertyType: PropertyType.INDUSTRIAL,
    area: 500,
    usageType: UsageType.INDUSTRIAL,
    amenities: ["کولر گازی", "برق سه‌فاز", "جرثقیل سقفی", "استخر", "گاز فشار قوی"],
    city: "اردبیل",
    district: "شهرک صنعتی",
    price: 10_000_000_000,
    ownerName: "تست",
    ownerMobile: "09121112233",
  });
  assert.deepEqual(indPayload.amenities, ["جرثقیل سقفی", "گاز فشار قوی"]);

  const aptPayload = formValuesToCreateInput({
    ...propertyDefaultValues,
    dealType: DealType.SALE,
    title: "آپارتمان",
    code: "P-APT-AMEN",
    propertyType: PropertyType.APARTMENT,
    area: 100,
    rooms: 2,
    usageType: UsageType.RESIDENTIAL,
    amenities: ["جرثقیل سقفی", "برق سه‌فاز", "لابی", "کولر گازی"],
    city: "اردبیل",
    district: "حافظ",
    price: 5_000_000_000,
    ownerName: "تست",
    ownerMobile: "09121112233",
  });
  assert.deepEqual(aptPayload.amenities, ["لابی", "کولر گازی"]);
});

test("SELECTABLE_PROPERTY_TYPES and PROPERTY_TYPE_SELECT_ITEMS exclude HOUSE and COMMERCIAL_RESIDENTIAL", () => {
  assert.equal(SELECTABLE_PROPERTY_TYPES.includes(PropertyType.HOUSE), false);
  assert.equal(
    SELECTABLE_PROPERTY_TYPES.includes(PropertyType.COMMERCIAL_RESIDENTIAL),
    false,
  );
  assert.equal(
    PROPERTY_TYPE_SELECT_ITEMS.some(
      (item: { value: string }) => item.value === PropertyType.COMMERCIAL_RESIDENTIAL,
    ),
    false,
  );
});

test("ArchitectureStyle.RAW (خام) is supported by schema, labels, and create input", () => {
  assert.equal(ArchitectureStyle.RAW, "RAW");
  assert.equal(ARCHITECTURE_STYLE_LABELS[ArchitectureStyle.RAW], "خام");

  const parsed = propertyWizardSchema.safeParse({
    ...propertyDefaultValues,
    dealType: DealType.SALE,
    title: "آپارتمان نوساز خام",
    code: "P-RAW-1",
    propertyType: PropertyType.APARTMENT,
    area: 120,
    usageType: UsageType.RESIDENTIAL,
    rooms: 2,
    city: "اردبیل",
    district: "شریعتی",
    price: 8_000_000_000,
    architectureStyle: ArchitectureStyle.RAW,
    ownerName: "علی رضایی",
    ownerMobile: "09121112233",
  });
  assert.equal(parsed.success, true, parsed.success ? "" : JSON.stringify(parsed.error.issues));
  if (parsed.success) {
    assert.equal(formValuesToCreateInput(parsed.data).architectureStyle, ArchitectureStyle.RAW);
  }
});

test("TWO_FRONT requires orientation, supports NORTH/SOUTH/NORTH_SOUTH, and normalizes legacy TWO_CORNER", () => {
  assert.equal(normalizeLegacyCornerPlacement("TWO_CORNER"), "CORNER");
  assert.equal(normalizeLegacyCornerPlacement("THREE_CORNER"), "THREE_CORNER");

  const missingOrientation = propertyWizardSchema.safeParse({
    ...propertyDefaultValues,
    dealType: DealType.SALE,
    title: "زمین دوکله",
    code: "P-2F-1",
    propertyType: PropertyType.LAND,
    area: 300,
    landWidth: 12,
    landDepth: 25,
    passageWidth: 12,
    buildingDensity: 60,
    occupancyRatio: 60,
    landPlacement: LandPlacement.TWO_FRONT,
    landUseType: LandUseType.RESIDENTIAL,
    city: "اردبیل",
    district: "شریعتی",
    price: 9_000_000_000,
    ownerName: "علی رضایی",
    ownerMobile: "09121112233",
  });
  assert.equal(missingOrientation.success, false);
  if (!missingOrientation.success) {
    assert.ok(
      missingOrientation.error.issues.some((issue: { path: PropertyKey[] }) =>
        issue.path.includes("orientation"),
      ),
    );
  }

  const withOrientation = propertyWizardSchema.safeParse({
    ...propertyDefaultValues,
    dealType: DealType.SALE,
    title: "زمین دوکله",
    code: "P-2F-2",
    propertyType: PropertyType.LAND,
    area: 300,
    landWidth: 12,
    landDepth: 25,
    passageWidth: 12,
    buildingDensity: 60,
    occupancyRatio: 60,
    landPlacement: LandPlacement.TWO_FRONT,
    orientation: PropertyOrientation.NORTH_SOUTH,
    landUseType: LandUseType.RESIDENTIAL,
    city: "اردبیل",
    district: "شریعتی",
    price: 9_000_000_000,
    ownerName: "علی رضایی",
    ownerMobile: "09121112233",
  });
  assert.equal(
    withOrientation.success,
    true,
    withOrientation.success ? "" : JSON.stringify(withOrientation.error.issues),
  );
  if (withOrientation.success) {
    assert.equal(
      formValuesToCreateInput(withOrientation.data).orientation,
      PropertyOrientation.NORTH_SOUTH,
    );
  }
});

