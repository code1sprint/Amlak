# Industrial Property Type (`INDUSTRIAL`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `INDUSTRIAL` («صنعتی») as a full `PropertyType` across Go Backend and Next.js Frontend with specialized fields (`industrialStructureType`, `ceilingHeight`, `hasThreePhasePower`, `powerAmperage`, optional `landArea`), tailored `INDUSTRIAL_AMENITY_GROUPS`, `SALE` + `RENT` support, residential-field cleanup, and full display/matching/completeness/export support.

**Architecture:** Mirror the established `VILLA`/`SHOP` pattern: add `industrial.go` in `Backend/internal/property` with structure enum constants, validation, and normalization; update `entity.go`, `dto.go`, `mapper.go`, `repository.go`, `service.go`, `usage.go`, `condition.go`, `rent.go`, `land.go`, `export.go`, `embed.go`, plus `match`, `assistant`, and `landing`. On Frontend, add `PropertyType.INDUSTRIAL` + `IndustrialStructureType` + `INDUSTRIAL_AMENITY_GROUPS` in `types`/`constants`, branch cleanly in `property-schema.ts`, `property-completeness.ts`, and wizard steps, and render in `divar-ad-text.ts`, `property-sheet-data.ts`, `properties/[id]/page.tsx`, `property-visuals.ts`, and `lead-schema.ts`.

**Tech Stack:** Go (Echo, MongoDB driver, `go test`), Next.js App Router, React Hook Form + Zod, Node `--experimental-strip-types --test`, `tsc --noEmit`.

**Spec:** [2026-12-15-industrial-property-type-design.md](file:///home/soheil/My/NextJs/AMLAK/docs/superpowers/specs/2026-12-15-industrial-property-type-design.md)

## Global Constraints
- `UsageType.INDUSTRIAL` and `ArchitectureStyle.INDUSTRIAL` remain separate enums and must not collide with `PropertyType.INDUSTRIAL`.
- `INDUSTRIAL` supports `SALE` and `RENT` only (reject `PRE_SALE`; `PARTICIPATION` uses `LAND`); `RENT` does not require/show `furnishing`, `petsAllowed`, or `commercialRentSubject`.
- `PropertySupportsRooms(TypeIndustrial)` is `false`; `rooms`, `masterRooms`, `floor`, `unitNumber`, `unitsPerFloor`, `buildingFloors`, `cabinetType`, `architectureStyle`, `elevator`, `elevatorType`, `warehouse`, `unitPosition`, `facadeMaterial`, and `flooringType` are hidden in the wizard and cleared on submit/normalization.
- `Property.HasThreePhasePower` is preserved for both `LAND` and `INDUSTRIAL` (not wiped by `normalizeLandFields` when `INDUSTRIAL`), and `"برق سه‌فاز"` is omitted from `INDUSTRIAL_AMENITY_GROUPS` so `hasThreePhasePower` is the single source of truth.
- `industrialStructureType` is required only in `!isQuickEntry` (full wizard), optional in `SALE`/`RENT`; `landArea`, `ceilingHeight`, and `powerAmperage` are optional (`>= 0`); `powerAmperage` is cleared when `!hasThreePhasePower` or `propertyType != INDUSTRIAL`.
- Backwards-compatible MongoDB schema: new fields use `omitempty`.

## Review Focus
1. **`INDUSTRIAL` with `RENT` vs `SALE` and `PRE_SALE` rejection:** `SALE` and `RENT` succeed without `furnishing`/`petsAllowed`/`commercialRentSubject`; `PRE_SALE` is rejected in both Go (`service.go`) and Zod (`property-schema.ts`).
2. **Residential field cleanup & `hasThreePhasePower` preservation:** Creating or updating `INDUSTRIAL` clears stale `rooms`/`cabinetType`/`elevator`/`warehouse`/`unitNumber`/`floor` while keeping `hasThreePhasePower` and `landArea`; switching away from `INDUSTRIAL` clears `industrialStructureType`, `ceilingHeight`, and `powerAmperage`.
3. **Optional vs invalid numeric industrial fields:** Blank/`0` `landArea`, `ceilingHeight`, and `powerAmperage` succeed; `< 0` or non-integer `powerAmperage` fail validation; `powerAmperage` clears when `hasThreePhasePower` is false.
4. **Wizard switching & completeness scoring:** Switching to/from `INDUSTRIAL` drops disallowed `amenities` and `propertyCondition` cleanly, and `calculatePropertyCompleteness` does not penalize missing `rooms`/`cabinetType`/`elevator`/`warehouse`.
5. **Matching, assistant, and Divar/landing labels:** `match/scorer.go`, `match/embed.go`, `assistant/catalog.go`, `landing/resolve_featured.go`, `lead-schema.ts`, and `divar-ad-text.ts` handle `PropertyType.INDUSTRIAL` without colliding with `UsageType.INDUSTRIAL`.

---

### Task 1: Backend Core (`TypeIndustrial`, `industrial.go`, Validation & Persistence)

**Files:**
- Create: `Backend/internal/property/industrial.go`
- Create: `Backend/internal/property/industrial_test.go`
- Modify: `Backend/internal/property/entity.go:32-65,120-147`
- Modify: `Backend/internal/property/dto.go:32-55,160-190,355-385`
- Modify: `Backend/internal/property/mapper.go:40-90`
- Modify: `Backend/internal/property/repository.go:70-100,1165-1200,1310-1345`
- Modify: `Backend/internal/property/usage.go:60-95`
- Modify: `Backend/internal/property/condition.go:43-56`
- Modify: `Backend/internal/property/rent.go:117-130`
- Modify: `Backend/internal/property/land.go:220-241`
- Modify: `Backend/internal/property/service.go:369-477,578-634,780-905,1210-1240,1410-1565`
- Test: `Backend/internal/property/usage_test.go`, `Backend/internal/property/rent_test.go`, `Backend/internal/property/condition_test.go`, `Backend/internal/property/service_minimal_create_test.go`

**Interfaces:**
- Produces: `TypeIndustrial = "INDUSTRIAL"`, `IndustrialStructureShed`/`Workshop`/`Factory`/`Warehouse`/`ColdStorage`, `IsIndustrial(string) bool`, `IsValidIndustrialStructureType(string) bool`, `validateIndustrialFields`, `normalizeIndustrialFields`; `Property.{IndustrialStructureType, CeilingHeight, PowerAmperage}` mirrored in `CreatePropertyRequest`, `UpdatePropertyRequest`, `PropertyResponse`, and `propertyDoc`.

- [ ] **Step 1: Write failing Backend tests for `TypeIndustrial` and industrial fields**

Create `Backend/internal/property/industrial_test.go` and add cases to `rent_test.go`, `condition_test.go`, and `service_minimal_create_test.go`:
- `TestIsValidIndustrialStructureType` and `TestNormalizeIndustrialFields`: verifies valid tokens (`SHED`, `WORKSHOP`, `FACTORY`, `WAREHOUSE`, `COLD_STORAGE`), rejects `< 0` `CeilingHeight` or `PowerAmperage`, clears `PowerAmperage` when `!HasThreePhasePower`, clears residential fields (`Rooms`, `CabinetType`, `Elevator`, `Warehouse`, `Floor`, `UnitNumber`) on `TypeIndustrial`, and clears `IndustrialStructureType`/`CeilingHeight`/`PowerAmperage` on `TypeApartment` while keeping `HasThreePhasePower` only for `LAND`/`INDUSTRIAL`.
- `TestSupportsRent`: asserts `SupportsRent(TypeIndustrial) == true`, `RequiresRentFurnishing(TypeIndustrial) == false`, `RequiresCommercialRentSubject(TypeIndustrial) == false`.
- `TestIndustrialConditionsAndUsages`: asserts `TypeIndustrial` allows `ConditionGood` and rejects `ConditionRaw`/`ConditionNewlyBuilt`, and allows `UsageIndustrial`/`UsageWarehouse` while rejecting `UsageAgricultural`.
- `TestCreateProperty_IndustrialSaleAndRentSucceeds` & `TestCreateProperty_IndustrialRejectsPreSale` in `service_minimal_create_test.go`: tests `SALE` and `RENT` with `HasThreePhasePower: true`, `PowerAmperage: 100`, `CeilingHeight: 8.5`, `IndustrialStructureType: IndustrialStructureShed`, `LandArea: 1200`, `Area: 600`, plus `PRE_SALE` returning 400 error.

- [ ] **Step 2: Run Go tests to verify they fail**

Run: `cd Backend && go test ./internal/property/...`
Expected: FAIL (`TypeIndustrial`, `IndustrialStructureType`, `CeilingHeight`, `PowerAmperage` undefined).

- [ ] **Step 3: Implement `industrial.go` and wire `TypeIndustrial` across `internal/property`**

1. Create `Backend/internal/property/industrial.go` with structure constants, `IsIndustrial`, `IsValidIndustrialStructureType`, `validateIndustrialFields`, and `normalizeIndustrialFields`.
2. Update `entity.go`: add `TypeIndustrial = "INDUSTRIAL"` to constants & `ValidPropertyTypes`; add `TypeIndustrial` to `PropertySupportsRooms` switch (`return false`); add `IndustrialStructureType string`, `CeilingHeight float64`, `PowerAmperage int` to `Property`.
3. Update `dto.go` (`oneof` tags include `INDUSTRIAL`; add `industrialStructureType`, `ceilingHeight`, `powerAmperage` to Create/Update/Response DTOs), `mapper.go`, and `repository.go` (`propertyDoc` + read/write mappers).
4. Update `usage.go` (`usagesAllowedByType[TypeIndustrial] = {UsageIndustrial, UsageWarehouse, UsageService, UsageCommercial, UsageOffice}`), `condition.go` (`case TypeOffice, TypeShop, TypeLand, TypeIndustrial: return basePropertyConditions`), `rent.go` (`SupportsRent` includes `TypeIndustrial`), and `land.go` (`normalizeLandFields` preserves `HasThreePhasePower` when `IsIndustrial(p.PropertyType)`).
5. Update `service.go`:
   - In `Create` validation: call `validateIndustrialFields(...)`; skip `buildingFloors`/`unitNumber`/`unitsPerFloor`/`floor` for `TypeIndustrial`; in `!isQuickEntry` detail block skip `architectureStyle`, `parkingType`? (keep `parkingType` optional/required? Spec says `parkingType`/`parking` shown & optional in quick-entry, required in `!isQuickEntry` or keep `propertyCondition` + `parkingType` required in `!isQuickEntry`, skipping `architectureStyle`, `elevatorType`, `facadeMaterial`, `flooringType`, `cabinetType`, `unitPosition` — mirror `SHOP`/`LAND` cleanly).
   - Wire `IndustrialStructureType`, `CeilingHeight`, `PowerAmperage` in `Create` and `Update`, and call `normalizeIndustrialFields(p)` right after `normalizeLandFields(p)` in both `Create` and `Update`.

- [ ] **Step 4: Run Backend property tests to verify pass**

Run: `cd Backend && go test -count=1 ./internal/property/...`
Expected: PASS.

- [ ] **Step 5: Commit Task 1**

```bash
git add Backend/internal/property/
git commit -m "feat(property): add INDUSTRIAL property type and specialized industrial fields"
```

---

### Task 2: Backend Secondary Modules (`export`, `embed`, `match`, `assistant`, `landing`)

**Files:**
- Modify: `Backend/internal/property/export.go:25-36`
- Modify: `Backend/internal/property/embed.go:23-47`
- Modify: `Backend/internal/match/embed.go:17-38`
- Modify: `Backend/internal/match/scorer.go:390-410`
- Modify: `Backend/internal/assistant/catalog.go:687-710`
- Modify: `Backend/internal/landing/resolve_featured.go:155-180,346-360`
- Test: `Backend/internal/property/embed_test.go`, `Backend/internal/match/embed_test.go`, `Backend/internal/match/scorer_test.go`

**Interfaces:**
- Consumes: `property.TypeIndustrial` and `IndustrialStructureType`, `CeilingHeight`, `HasThreePhasePower`, `PowerAmperage` from Task 1.
- Produces: Persian labels & embeddings for `TypeIndustrial`, assistant query normalization (`"صنعتی"`, `"سوله"`, `"کارگاه"`, `"کارخانه"`, `"انبار"` -> `property.TypeIndustrial`), and landing featured card `Type: "صنعتی"` + `IndustrialStructureType` label.

- [ ] **Step 1: Write failing tests in `embed_test.go` and `match/scorer_test.go`**

- In `Backend/internal/property/embed_test.go`: add `TestBuildEmbedText_IndustrialFields` asserting `BuildEmbedText` includes `INDUSTRIAL`, `SHED`, ceiling height (`8.5`), and `برق سه‌فاز`.
- In `Backend/internal/match/scorer_test.go`: add `TestPassesHardFilter_IndustrialMatching` asserting `Lead.PropertyTypes = [TypeIndustrial]` matches `Property{PropertyType: TypeIndustrial}` and rejects `TypeApartment`, and `TestScoreProperty_IndustrialMatchReason` checks reason label `"نوع صنعتی"`.

- [ ] **Step 2: Run Go tests to verify they fail**

Run: `cd Backend && go test ./internal/property ./internal/match -run "TestBuildEmbedText_IndustrialFields|TestPassesHardFilter_IndustrialMatching|TestScoreProperty_IndustrialMatchReason"`
Expected: FAIL.

- [ ] **Step 3: Update `export.go`, `embed.go`, `match/embed.go`, `match/scorer.go`, `assistant/catalog.go`, `landing/resolve_featured.go`**

Add `TypeIndustrial: "صنعتی"` / `"نوع صنعتی"` mappings, include `IndustrialStructureType` / `CeilingHeight` / `HasThreePhasePower` in `BuildEmbedText`, add `INDUSTRIAL`/`صنعتی`/`سوله`/`کارگاه`/`کارخانه`/`انبار` cases to `normalizePropertyType` in `assistant/catalog.go`, and add `TypeIndustrial` + `industrialStructureLabels` to `landing/resolve_featured.go` (and `FeaturedPropertyItem` in `landing/entity.go` if appropriate, or `Type` label).

- [ ] **Step 4: Run full Backend test suite to verify pass**

Run: `cd Backend && go test -count=1 ./...`
Expected: PASS across all Go packages.

- [ ] **Step 5: Commit Task 2**

```bash
git add Backend/internal/property/export.go Backend/internal/property/embed.go Backend/internal/property/embed_test.go Backend/internal/match/ Backend/internal/assistant/catalog.go Backend/internal/landing/
git commit -m "feat(backend): wire INDUSTRIAL across export, embeddings, matching, assistant, and landing"
```

---

### Task 3: Frontend Types, Constants, Schema Validation, Payload Mapping, and Completeness

**Files:**
- Modify: `Frontend/src/types/index.ts:37-50,1115-1155`
- Modify: `Frontend/src/constants/index.ts:397-415,585-770,1290-1350`
- Modify: `Frontend/src/modules/properties/property-schema.ts`
- Modify: `Frontend/src/modules/properties/property-completeness.ts`
- Test: `Frontend/src/modules/properties/property-wizard-step-validation.test.ts`, `Frontend/src/modules/properties/property-completeness.test.ts`

**Interfaces:**
- Consumes: Backend `INDUSTRIAL` contract (`industrialStructureType`, `ceilingHeight`, `hasThreePhasePower`, `powerAmperage`, `landArea`, `SALE`/`RENT`).
- Produces: `PropertyType.INDUSTRIAL`, `IndustrialStructureType` enum & `INDUSTRIAL_STRUCTURE_TYPE_LABELS`, `isIndustrial(propertyType)`, `INDUSTRIAL_AMENITY_GROUPS` (omitting `"برق سه‌فاز"`), updated `propertyWizardSchema`, `standardStep0Fields`, `standardStep1Fields`, `standardStep3Fields`, `propertyToFormValues`, `formValuesToCreateInput`, and `calculatePropertyCompleteness` for `INDUSTRIAL`.

- [ ] **Step 1: Write failing Frontend schema and completeness tests**

- In `Frontend/src/modules/properties/property-wizard-step-validation.test.ts`:
  - Add `"Industrial Sale and Rent listings succeed without rooms, floor, cabinetType, or furnishing"` verifying `PropertyType.INDUSTRIAL` passes `propertyWizardSchema.safeParse` for `SALE` and `RENT`, `PRE_SALE` fails, negative `ceilingHeight`/`powerAmperage` fail, and `formValuesToCreateInput` preserves `industrialStructureType`, `ceilingHeight`, `hasThreePhasePower`, `powerAmperage` (clearing `powerAmperage` to `0` when `!hasThreePhasePower`) while clearing `rooms: 0`, `floor: 0`, `unitNumber: ""`, `cabinetType: ""`, `architectureStyle: ""`, `elevator: false`, `warehouse: false`, `unitPosition: ""`.
  - Add `"standardStep0Fields and standardStep1Fields exclude rooms/floor/unitNumber for INDUSTRIAL"`.
- In `Frontend/src/modules/properties/property-completeness.test.ts`:
  - Add `"Industrial sale listing achieves high completeness without rooms, cabinetType, or elevator"` verifying `calculatePropertyCompleteness` reaches `>= 90` when industrial fields (`industrialStructureType`, `ceilingHeight`, `hasThreePhasePower`, `propertyCondition`, `parking`, `deedStatuses`, `amenities`, `images`) are filled and `rooms: 0`, `cabinetType: ""`.

- [ ] **Step 2: Run Frontend unit tests to verify they fail**

Run: `cd Frontend && npm run test:unit`
Expected: FAIL.

- [ ] **Step 3: Implement Frontend types, constants, schema, and completeness**

1. `types/index.ts`: add `INDUSTRIAL = "INDUSTRIAL"` to `PropertyType`, add `IndustrialStructureType` (`SHED`, `WORKSHOP`, `FACTORY`, `WAREHOUSE`, `COLD_STORAGE`), and add `industrialStructureType?: IndustrialStructureType | ""`, `ceilingHeight?: number`, `powerAmperage?: number` to `Property` and `CreatePropertyInput`.
2. `constants/index.ts`:
   - Add `[PropertyType.INDUSTRIAL]: "صنعتی"` to `PROPERTY_TYPE_LABELS`, `INDUSTRIAL_STRUCTURE_TYPE_LABELS`, `USAGE_TYPES_BY_PROPERTY_TYPE[PropertyType.INDUSTRIAL]`, `CONDITIONS_BY_PROPERTY_TYPE[PropertyType.INDUSTRIAL]` (base conditions), `isIndustrial(...)`, `supportsRentPropertyType` (`|| isIndustrial(propertyType)`), `INDUSTRIAL_AMENITY_GROUPS` (omitting `"برق سه‌فاز"`), and `amenityGroupsForPropertyType`.
3. `property-schema.ts`:
   - Add `industrialStructureType`, `ceilingHeight`, `powerAmperage` fields + default values + `propertyToFormValues` + `formValuesToCreateInput` (preserving `landArea` & `hasThreePhasePower` for `INDUSTRIAL`, clearing residential fields + `powerAmperage` when `!hasThreePhasePower` or `!industrial`).
   - Exempt `INDUSTRIAL` from `rooms`/`masterRooms`, `unitNumber`/`unitsPerFloor`/`floor`/`buildingFloors`, `architectureStyle`/`cabinetType`/`elevator`/`warehouse`/`unitPosition`/`facadeMaterial`/`flooringType`, and update `standardStep0Fields`/`standardStep1Fields`/`standardStep3Fields`.
4. `property-completeness.ts`: add `isIndustrialType` branch in `specs` scoring (`industrialStructureType`, `ceilingHeight`/`hasThreePhasePower`, `propertyCondition`/`parking`) without `rooms`/`cabinetType`/`elevator`/`warehouse` checks.

- [ ] **Step 4: Run Frontend unit tests and typecheck to verify pass**

Run: `cd Frontend && npm run test:unit && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit Task 3**

```bash
git add Frontend/src/types/index.ts Frontend/src/constants/index.ts Frontend/src/modules/properties/property-schema.ts Frontend/src/modules/properties/property-completeness.ts Frontend/src/modules/properties/property-wizard-step-validation.test.ts Frontend/src/modules/properties/property-completeness.test.ts
git commit -m "feat(properties): add INDUSTRIAL type, schema, amenities, and completeness rules"
```

---

### Task 4: Frontend Wizard UI (`BasicInfoStep`, `LocationStep`, `DetailsStep`)

**Files:**
- Modify: `Frontend/src/modules/properties/wizard/steps/basic-info-step.tsx`
- Modify: `Frontend/src/modules/properties/wizard/steps/location-step.tsx`
- Modify: `Frontend/src/modules/properties/wizard/steps/details-step.tsx`

**Interfaces:**
- Consumes: `isIndustrial`, `INDUSTRIAL_STRUCTURE_TYPE_LABELS`, `IndustrialStructureType`, `propertySchema` fields from Task 3.
- Produces: Industrial-tailored `BasicInfoStep` (hall area `area`, optional `landArea`, `buildingAge`, no `rooms`/`masterRooms`), `LocationStep` (`hideBuildingDetails` includes `industrial`), and `DetailsStep` (dedicated industrial section with `industrialStructureType`, `ceilingHeight`, `hasThreePhasePower`, `powerAmperage`, `propertyCondition`, `parkingType`, and `guardName`/`guardPhone`, hiding residential `cabinetType`/`architectureStyle`/`elevator`/`warehouse`/`unitPosition`/`facadeMaterial`/`flooringType`).

- [ ] **Step 1: Update `BasicInfoStep`, `LocationStep`, and `DetailsStep`**

1. In `basic-info-step.tsx`:
   - Add `industrial = isIndustrial(propertyType)`.
   - Preserve `landArea` and `hasThreePhasePower` when `industrial`; clear `industrialStructureType`, `ceilingHeight`, `powerAmperage` when switching away from `INDUSTRIAL`; clear `rooms: 0`, `masterRooms: 0` when switching to `INDUSTRIAL`.
   - Render dedicated industrial dimensions block (`متراژ سالن / زیربنا`, optional `متراژ زمین / محوطه`, optional `سال ساخت`, hiding `rooms` / `masterRooms`).
2. In `location-step.tsx`:
   - Include `isIndustrial(propertyType)` in `hideBuildingDetails` (so `unitNumber`, `buildingFloors`, `unitsPerFloor`, `floor`, and duplicate `buildingAge` are hidden, just like `HOUSE`/`VILLA`).
3. In `details-step.tsx`:
   - Add `industrial = isIndustrial(propertyType)` and render a clean industrial specs section (`نوع سازه صنعتی`, `ارتفاع سقف (متر)`, `برق سه‌فاز`, conditional `آمپر برق` when `hasThreePhasePower`, `وضعیت ملک`, `پارکینگ`, and `نگهبان`), bypassing the residential `دیزاین داخلی / انباری / آسانسور / کابینت / موقعیت واحد` block.

- [ ] **Step 2: Run TypeScript check and Frontend unit tests**

Run: `cd Frontend && npx tsc --noEmit && npm run test:unit`
Expected: PASS.

- [ ] **Step 3: Commit Task 4**

```bash
git add Frontend/src/modules/properties/wizard/steps/basic-info-step.tsx Frontend/src/modules/properties/wizard/steps/location-step.tsx Frontend/src/modules/properties/wizard/steps/details-step.tsx
git commit -m "feat(wizard): add tailored INDUSTRIAL fields across BasicInfo, Location, and Details steps"
```

---

### Task 5: Frontend Visuals, Leads, Detail Page, Print Sheet, and Divar Ad Text

**Files:**
- Modify: `Frontend/src/modules/properties/property-visuals.ts`
- Modify: `Frontend/src/modules/leads/lead-schema.ts:41-88`
- Modify: `Frontend/src/app/(dashboard)/properties/[id]/page.tsx`
- Modify: `Frontend/src/modules/properties/property-sheet-data.ts`
- Modify: `Frontend/src/modules/properties/divar-ad-text.ts`
- Test: `Frontend/src/modules/properties/divar-ad-text.test.ts`

**Interfaces:**
- Consumes: `Property.industrialStructureType`, `ceilingHeight`, `hasThreePhasePower`, `powerAmperage`, `landArea`, `PropertyType.INDUSTRIAL`.
- Produces: Card icon/gradient (`FactoryIcon`), Lead `PROPERTY_TYPE_GROUPS` option & `isPropertyTypeWithoutRooms`, Detail page StatTiles & SpecRows (no `"اتاق"` or `"طبقه: ۰"` for `INDUSTRIAL`), Print A4 Sheet specs, and Divar Ad Text industrial output.

- [ ] **Step 1: Write failing Divar ad test in `divar-ad-text.test.ts`**

Add test `"industrial listing includes structure type, land area, ceiling height, and three-phase power"`:
- Input: `propertyType: "INDUSTRIAL"`, `industrialStructureType: "SHED"`, `area: 600`, `landArea: 1200`, `ceilingHeight: 8.5`, `hasThreePhasePower: true`, `powerAmperage: 100`, `rooms: 0`, `floor: 0`.
- Assertions: `ad.title` starts with `"فروش صنعتی ۶۰۰ متری"`, `ad.body` contains `"نوع ملک: صنعتی"`, `"نوع سازه: سوله"`, `"متراژ زمین: ۱٬۲۰۰ متر"` (or `"۱۲۰۰ متر"`), `"ارتفاع سقف: ۸.۵ متر"`, `"برق سه‌فاز (۱۰۰ آمپر)"`, and does NOT contain `"خواب"` or `"طبقه:"`.

- [ ] **Step 2: Run Divar ad unit test to verify it fails**

Run: `cd Frontend && node --experimental-strip-types --test src/modules/properties/divar-ad-text.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement Visuals, Lead Schema, Detail Page, Print Sheet, and Divar Ad Text**

1. `property-visuals.ts`: add `PropertyType.INDUSTRIAL` gradient and `FactoryIcon` (from `lucide-react`).
2. `lead-schema.ts`: add `{ value: PropertyType.INDUSTRIAL, label: "صنعتی / سوله و انبار" }` in `PROPERTY_TYPE_GROUPS`, and add `PropertyType.INDUSTRIAL` to `isPropertyTypeWithoutRooms`.
3. `properties/[id]/page.tsx`: for `isIndustrial(property.propertyType)`, show `متراژ زمین` (or `نوع سازه صنعتی` when `landArea == 0`), `ارتفاع سقف` / `برق سه‌فاز` instead of `اتاق`/`طبقه`, and render industrial `SpecRow` entries in the specs card (suppressing residential `کابینت`/`دیزاین داخلی`/`آسانسور`/`انباری`/`موقعیت واحد`).
4. `property-sheet-data.ts`: add `industrialStructureType`, `landArea`, `ceilingHeight`, `hasThreePhasePower`/`powerAmperage` for `INDUSTRIAL`, suppress `طبقه`/`خواب` and residential-only detail rows.
5. `divar-ad-text.ts`: add `INDUSTRIAL: "صنعتی"`, `INDUSTRIAL_STRUCTURE_LABELS`, and render `industrialStructureType`, `landArea`, `ceilingHeight`, and `hasThreePhasePower` (+ `powerAmperage`) in `buildDivarAdBody` while excluding `INDUSTRIAL` from `floor` output.

- [ ] **Step 4: Run full Backend and Frontend verification**

Run:
- `cd Backend && go test -count=1 ./...`
- `cd Frontend && npm run test:unit && npx tsc --noEmit`
Expected: All Go packages, all unit tests, and TypeScript check PASS.

- [ ] **Step 5: Commit Task 5**

```bash
git add Frontend/src/modules/properties/property-visuals.ts Frontend/src/modules/leads/lead-schema.ts Frontend/src/app/\(dashboard\)/properties/\[id\]/page.tsx Frontend/src/modules/properties/property-sheet-data.ts Frontend/src/modules/properties/divar-ad-text.ts Frontend/src/modules/properties/divar-ad-text.test.ts
git commit -m "feat(properties): display INDUSTRIAL specs in visuals, leads, detail, print sheet, and Divar ad"
```
