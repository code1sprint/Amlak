# Whole-Building Usage Sections with Area Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an optional `area` (m²) field to `usageSections`, tailor `WHOLE_BUILDING` ("یکجا") wizard & backend validation by removing single-unit `unitNumber`/`floor` requirements and exposing optional `landArea`, and render section areas across property detail, print sheet, Divar ad text, and AI embeddings.

**Architecture:** Extend the existing `UsageSection` struct/interface (`{ name, usage, area? }`) backwards-compatibly across Go (`Backend/internal/property`) and Next.js (`Frontend/src`), keeping `Property.Area` as the canonical total building area while offering a live section-sum helper in the wizard. Adjust `WHOLE_BUILDING` conditionals in `service.go`, `property-schema.ts`, `basic-info-step.tsx`, and `location-step.tsx` so whole-building listings behave as buildings rather than single apartments.

**Tech Stack:** Go (Echo, MongoDB driver, `go test`), Next.js App Router, React Hook Form + Zod, Node `--experimental-strip-types --test`.

**Spec:** [2026-12-15-whole-building-usage-sections-design.md](file:///home/soheil/My/NextJs/AMLAK/docs/superpowers/specs/2026-12-15-whole-building-usage-sections-design.md)

## Global Constraints
- Backwards-compatible MongoDB/JSON schema: `UsageSection.area` is optional (`omitempty` in Go, optional number in TS/Zod); existing documents without `area` must hydrate and validate cleanly.
- Negative section area (`< 0`) is rejected with a validation error; blank/`0` section area is treated as omitted (`0` in Go, `undefined` in Frontend form/display) and never rendered as "۰ متر".
- Section sum differences from `Property.Area` must never hard-block saving (`area` remains independent; wizard helper is advisory only).
- `LAND` listings continue clearing `usageSections`; `SHOP` continues hiding `usageSections` in the wizard.
- `WHOLE_BUILDING` must not fail full-wizard or Backend non-quick-entry validation for missing `unitNumber` or `floor`.

## Review Focus
1. **Negative vs. blank/zero section area:** Blank/`0` area normalizes cleanly without rendering `"۰ متر"`, while `< 0` returns a field-level validation error in both Go and Zod.
2. **Legacy documents and drafts without `area`:** Existing MongoDB records and saved `wizard-draft.ts` drafts containing `{ name, usage }` without `area` hydrate into form state and detail/sheet/Divar views without errors.
3. **Partial vs. empty section row:** A row with only `area > 0` (missing `name` or `usage`) fails validation with field errors on `name`/`usage`; a row with `!name && !usage && !area` is ignored cleanly.
4. **`WHOLE_BUILDING` in full wizard and quick-entry:** Creating and updating a `WHOLE_BUILDING` listing succeeds without `unitNumber` or `floor`, preserves `buildingFloors` and optional `landArea`, and clears stale `unitNumber`/`floor` on submit.
5. **Sum helper vs. total `area`:** Entering section areas shows the computed sum and an "اعمال به متراژ کل" button without blocking submission when `area` differs from the section sum.

---

### Task 1: Backend `UsageSection.Area`, `WHOLE_BUILDING` Validation, and `BuildEmbedText`

**Files:**
- Modify: `Backend/internal/property/usage.go:48-52,171-266`
- Modify: `Backend/internal/property/service.go:451-465`
- Modify: `Backend/internal/property/embed.go:19-48`
- Test: `Backend/internal/property/usage_test.go`
- Test: `Backend/internal/property/embed_test.go`

**Interfaces:**
- Produces: `UsageSection{Name string, Usage string, Area float64}` with JSON/BSON tag `area,omitempty`; `NormalizeUsageInput` validating `sec.Area >= 0` and ignoring rows where `Name == "" && Usage == "" && Area == 0`; `service.go` skipping `unitNumber` and `unitsPerFloor` requirement for `TypeWholeBuilding`; `BuildEmbedText` including non-empty `UsageSections` (with `Area` when `> 0`).

- [ ] **Step 1: Write failing Backend tests for `UsageSection.Area`, `WHOLE_BUILDING` validation, and `BuildEmbedText`**

Add tests to `Backend/internal/property/usage_test.go` and `Backend/internal/property/embed_test.go`:
- `TestNormalizeUsageSectionArea`: accepts `Area: 120.5` and `Area: 0` (kept as `0`), rejects `Area: -10`, rejects row with only `Area: 50` and empty `Name`/`Usage`, ignores empty row (`Name: "", Usage: "", Area: 0`).
- `TestWholeBuildingCreateWithoutUnitOrFloor` (in `usage_test.go` or `service_minimal_create_test.go` helper): verifies `WHOLE_BUILDING` in non-quick-entry (`DealParticipation` or `Create` path exercising `!isQuickEntry` checks if applicable, plus `NormalizeUsageInput` with `TypeWholeBuilding` + multi-usage sections with areas).
- `TestBuildEmbedText_IncludesUsageSections`: verifies `BuildEmbedText` includes section name, usage, and area when `Area > 0` (and omits area when `0`).

- [ ] **Step 2: Run Go tests to verify they fail**

Run: `cd Backend && go test ./internal/property -run "TestNormalizeUsageSectionArea|TestWholeBuilding|TestBuildEmbedText_IncludesUsageSections" -v`
Expected: FAIL (unknown field `Area` on `UsageSection`).

- [ ] **Step 3: Implement `UsageSection.Area`, `WHOLE_BUILDING` check, and `BuildEmbedText`**

1. In `Backend/internal/property/usage.go`:
   - Add `Area float64 \`json:"area,omitempty" bson:"area,omitempty"\`` to `UsageSection`.
   - In `NormalizeUsageInput`:
     - If `sec.Area < 0`, return `errormap.New(400, "usage section area cannot be negative", errormap.ErrValidation)`.
     - Skip row only when `name == "" && usage == "" && sec.Area == 0`.
     - Preserve `Area: sec.Area` in `cleanedSections`.
2. In `Backend/internal/property/service.go`:
   - In the `!isQuickEntry` building-detail validation block (`!IsHouseOrVilla(req.PropertyType) && req.PropertyType != TypeLand`): skip `unitNumber` and `unitsPerFloor` requirements when `req.PropertyType == TypeWholeBuilding` (still check `req.BuildingFloors >= 0`).
3. In `Backend/internal/property/embed.go`:
   - In `BuildEmbedText`, append formatted `UsageSections` (e.g., `fmt.Sprintf("%s %s %.0f متر", sec.Name, sec.Usage, sec.Area)` when `sec.Area > 0`, else `sec.Name + " " + sec.Usage`).

- [ ] **Step 4: Run all Backend property tests to verify pass**

Run: `cd Backend && go test ./internal/property/...`
Expected: PASS.

- [ ] **Step 5: Commit Backend changes**

```bash
git add Backend/internal/property/usage.go Backend/internal/property/service.go Backend/internal/property/embed.go Backend/internal/property/usage_test.go Backend/internal/property/embed_test.go
git commit -m "feat(property): support area on usageSections and whole-building validation"
```

---

### Task 2: Frontend Types, Usage Helpers, Schema Validation, and Payload Mapping

**Files:**
- Modify: `Frontend/src/types/index.ts:202-206`
- Modify: `Frontend/src/lib/property-usage.ts:76-83`
- Modify: `Frontend/src/modules/properties/property-schema.ts:278-285,569-606,762-776,1206-1220,1363-1426,1699-1701,2041-2056`
- Modify: `Frontend/src/modules/properties/wizard/wizard-draft.ts:156-159`
- Test: `Frontend/src/modules/properties/property-wizard-step-validation.test.ts`

**Interfaces:**
- Consumes: Backend `UsageSection { name, usage, area? }` JSON shape.
- Produces: `PropertyUsageSection { name: string; usage: UsageType | ""; area?: number }`, `formatUsageSectionDetail(section: PropertyUsageSection): string` in `src/lib/property-usage.ts`, updated `propertySchema`, `standardStep1Fields`, `propertyToFormValues`, `formValuesToPayload`, and `isWholeBuilding(propertyType)` helper in `@/constants` (`Frontend/src/constants/index.ts:690-697`).

- [ ] **Step 1: Write failing Frontend schema validation tests**

In `Frontend/src/modules/properties/property-wizard-step-validation.test.ts`:
- Add test `"Whole building validates with multi-usage sections with areas and without unitNumber or floor"`: verifies `WHOLE_BUILDING` with `usageSections: [{ name: "همکف", usage: UsageType.COMMERCIAL, area: 120 }, { name: "طبقات ۱ و ۲", usage: UsageType.SERVICE, area: 240 }, { name: "بهارخواب", usage: UsageType.RESIDENTIAL, area: 85 }]`, `landArea: 200`, `unitNumber: ""`, `floor: undefined` passes `propertySchema.safeParse`, and `formValuesToPayload` preserves `usageSections` with `area` while clearing `unitNumber`/`floor` (`floor: 0`, `unitNumber: ""`).
- Add test `"Usage section validation rejects negative area and partial area-only row"`: verifies `area: -5` fails on `["usageSections", 0, "area"]`, and `{ name: "", usage: "", area: 50 }` fails on `name` and `usage`, while `{ name: "همکف", usage: UsageType.COMMERCIAL, area: undefined }` passes.

- [ ] **Step 2: Run Frontend unit tests to verify they fail**

Run: `cd Frontend && npm run test:unit`
Expected: FAIL (`floor`/`unitNumber` required for `WHOLE_BUILDING`, `area` stripped/not validated on `usageSections`).

- [ ] **Step 3: Implement Frontend types, helper, constants, draft hydration, and schema**

1. In `Frontend/src/constants/index.ts`: add `export function isWholeBuilding(propertyType: PropertyType | "" | undefined): boolean`.
2. In `Frontend/src/types/index.ts`: add `area?: number;` to `PropertyUsageSection`.
3. In `Frontend/src/lib/property-usage.ts`:
   - Preserve `area: typeof section.area === "number" && section.area > 0 ? section.area : undefined` in `usageSectionsFromProperty`.
   - Export `formatUsageSectionDetail(section: PropertyUsageSection): string` returning e.g. `"تجاری — ۱۲۰ متر"` (using `USAGE_TYPE_LABELS` and `toPersianDigits` / `formatNumber` or clean numeric formatting; omit area when `!(section.area && section.area > 0)`).
4. In `Frontend/src/modules/properties/wizard/wizard-draft.ts`: normalize `usageSections` entries so legacy drafts without `area` hydrate cleanly with `area: typeof s.area === "number" ? s.area : undefined`.
5. In `Frontend/src/modules/properties/property-schema.ts`:
   - Add `area: optionalNumber((n) => n >= 0, "متراژ بخش نمی‌تواند منفی باشد")` to `usageSections` item schema.
   - Update `superRefine` on `usageSections`: compute `hasArea = section.area !== undefined && section.area > 0`; skip row only when `!name && !usage && !hasArea`.
   - In `!isSaleOrRent` location validation (`!shop && !houseOrVilla && !land`): when `isWholeBuilding(data.propertyType)`, skip `unitNumber`, `unitsPerFloor`, and `floor` requirements (keep `buildingFloors` required).
   - Add `standardStep1Fields(propertyType)` (or update location step field list) so `WHOLE_BUILDING` does not trigger validation on hidden `unitNumber`/`floor`/`unitsPerFloor` fields; update `standardStep0Fields` to include `"landArea"` optionally (no hard error if blank).
   - Update `formValuesToPayload`: serialize `area: section.area && section.area > 0 ? section.area : undefined` on `usageSections`, and clear `unitNumber: ""`, `unitsPerFloor: ""`, `floor: 0` when `isWholeBuilding(values.propertyType)`.

- [ ] **Step 4: Run Frontend unit tests to verify pass**

Run: `cd Frontend && npm run test:unit`
Expected: PASS.

- [ ] **Step 5: Commit Task 2 changes**

```bash
git add Frontend/src/constants/index.ts Frontend/src/types/index.ts Frontend/src/lib/property-usage.ts Frontend/src/modules/properties/property-schema.ts Frontend/src/modules/properties/wizard/wizard-draft.ts Frontend/src/modules/properties/property-wizard-step-validation.test.ts
git commit -m "feat(properties): add optional area to usageSections schema and tailor WHOLE_BUILDING"
```

---

### Task 3: Wizard UI (`BasicInfoStep`, `LocationStep`, `PropertyWizard`)

**Files:**
- Modify: `Frontend/src/modules/properties/wizard/steps/basic-info-step.tsx:680-753,1152-1190`
- Modify: `Frontend/src/modules/properties/wizard/steps/location-step.tsx:81,270-341`
- Modify: `Frontend/src/modules/properties/wizard/property-wizard.tsx` (if `standardStep1Fields` is wired there)

**Interfaces:**
- Consumes: `PropertyFormValues.usageSections` with `area?: number`, `isWholeBuilding` from `@/constants`.
- Produces: 3-column `usageSections` row (`نام بخش`, `کاربری`, `متراژ (متر مربع)` + delete button), live section-area sum bar with `"اعمال به متراژ کل"` button, optional `landArea` input for `WHOLE_BUILDING` in `BasicInfoStep`, and `WHOLE_BUILDING`-aware `LocationStep` hiding `unitNumber`, `unitsPerFloor`, and `floor`.

- [ ] **Step 1: Check `property-wizard.tsx` step field wiring and `basic-info-step.tsx` area block**

Inspect `Frontend/src/modules/properties/wizard/property-wizard.tsx` where `STANDARD_STEP_FIELDS[1]` is referenced and `Frontend/src/modules/properties/wizard/steps/basic-info-step.tsx` lines 1152-1220 to confirm exact lines before editing.

- [ ] **Step 2: Update `BasicInfoStep` (`basic-info-step.tsx`)**

1. Add `wholeBuilding = isWholeBuilding(propertyType)`.
2. In the `usageSections` row (`!land && !shop`):
   - Expand grid to `sm:grid-cols-[1fr_1fr_140px_auto]`.
   - Add `<Field label="متراژ (متر مربع)" htmlFor={...} error={errors.usageSections?.[index]?.area?.message}>` with `<NumberInput allowDecimal placeholder="اختیاری" {...register(\`usageSections.${index}.area\`)} />`.
   - Update `append({ name: "", usage: "", area: undefined })`.
3. Below the `usageSections` rows, compute `sectionsAreaSum` across `usageSections` items where `Number(s.area) > 0`. When `sectionsAreaSum > 0`:
   - Show a compact summary strip: `مجموع متراژ بخش‌ها: ${toPersianDigits(sectionsAreaSum)} متر مربع` + non-blocking note if `area > 0 && Math.abs(area - sectionsAreaSum) > 0.01`, plus `<Button type="button" variant="outline" size="sm" onClick={() => setValue("area", sectionsAreaSum, { shouldDirty: true, shouldValidate: true })}>اعمال به متراژ کل</Button>`.
4. In the dimensions block (`else` branch around line 1152): when `wholeBuilding` is true, render `متراژ کل بنا (متر مربع)` for `area` alongside an optional `متراژ زمین / عرصه (متر مربع)` (`landArea`) field.

- [ ] **Step 3: Update `LocationStep` (`location-step.tsx`) and `PropertyWizard` (`property-wizard.tsx`)**

1. In `LocationStep`: keep `buildingFloors` and `buildingAge` visible for `WHOLE_BUILDING`, while hiding `unitNumber`, `unitsPerFloor`, and `floor` when `isWholeBuilding(propertyType)` is true.
2. In `PropertyWizard`: pass `standardStep1Fields(propertyType)` when validating step 1 so hidden unit fields are not validated for `WHOLE_BUILDING`.

- [ ] **Step 4: Run TypeScript check and Frontend unit tests**

Run: `cd Frontend && npx tsc --noEmit && npm run test:unit`
Expected: PASS with zero TypeScript or unit test errors.

- [ ] **Step 5: Commit Task 3 changes**

```bash
git add Frontend/src/modules/properties/wizard/steps/basic-info-step.tsx Frontend/src/modules/properties/wizard/steps/location-step.tsx Frontend/src/modules/properties/wizard/property-wizard.tsx Frontend/src/modules/properties/property-schema.ts
git commit -m "feat(wizard): add section area input, sum helper, and whole-building field cleanup"
```

---

### Task 4: Property Detail, Printable A4 Sheet, and Divar Ad Text Display

**Files:**
- Modify: `Frontend/src/app/(dashboard)/properties/[id]/page.tsx:778-791`
- Modify: `Frontend/src/modules/properties/property-sheet-data.ts:293-299`
- Modify: `Frontend/src/modules/properties/divar-ad-text.ts:86-90,121-128,378-430`
- Test: `Frontend/src/modules/properties/divar-ad-text.test.ts`

**Interfaces:**
- Consumes: `Property.usageSections` (`{ name, usage, area? }`) and `formatUsageSectionDetail` from `@/lib/property-usage`.
- Produces: Section area rendering in Detail page & A4 Print Sheet, plus `WHOLE_BUILDING` type label, optional `landArea` line, and `usageSections` lines in `buildDivarAdBody`.

- [ ] **Step 1: Write failing tests in `divar-ad-text.test.ts`**

Add test `"whole building includes type label, land area, and usage sections with areas"`:
- Input: `propertyType: "WHOLE_BUILDING"`, `area: 445`, `landArea: 220`, `usageSections: [{ name: "طبقه اول", usage: "COMMERCIAL", area: 120 }, { name: "طبقات دوم و سوم", usage: "SERVICE", area: 240 }, { name: "بهارخواب", usage: "RESIDENTIAL", area: 85 }]`.
- Assertions: `ad.title` contains `"فروش یکجا ۴۴۵ متری"`; `ad.body` contains `"نوع ملک: یکجا"`, `"متراژ زمین: ۲۲۰ متر"`, `"طبقه اول: تجاری — ۱۲۰ متر"`, `"طبقات دوم و سوم: خدماتی — ۲۴۰ متر"`, `"بهارخواب: مسکونی — ۸۵ متر"`.

- [ ] **Step 2: Run Divar ad unit test to verify it fails**

Run: `cd Frontend && node --experimental-strip-types --test src/modules/properties/divar-ad-text.test.ts`
Expected: FAIL (`WHOLE_BUILDING` falls back to `"ملک"`, `usageSections` not rendered).

- [ ] **Step 3: Update Detail Page, Print Sheet, and Divar Ad Text**

1. In `Frontend/src/app/(dashboard)/properties/[id]/page.tsx`: use `formatUsageSectionDetail(section)` for `<SpecRow value={...} />` so area renders as `تجاری — ۱۲۰ متر` when present (and just `تجاری` when omitted).
2. In `Frontend/src/modules/properties/property-sheet-data.ts`: use `formatUsageSectionDetail(section)` (or format `usage` + `${toPersianDigits(section.area)} متر`) in `pushSpec(details, name, value)`.
3. In `Frontend/src/modules/properties/divar-ad-text.ts`:
   - Add `OLD_BUILDING: "کلنگی"`, `COMMERCIAL_RESIDENTIAL: "تجاری مسکونی"`, `WHOLE_BUILDING: "یکجا"` to `TYPE_LABELS`.
   - Add `usageSections?: Array<{ name?: string; usage?: string; area?: number }>` to `DivarAdProperty`.
   - Add `USAGE_LABELS` lookup inside `divar-ad-text.ts` (keeping it self-contained without `@/` imports per file header rule) and emit `section.name: usageLabel [— area متر]` lines in `buildDivarAdBody`, plus `متراژ زمین` when `propertyType === "WHOLE_BUILDING"` and `landArea > 0`.

- [ ] **Step 4: Run full Frontend & Backend test suites + build check**

Run:
- `cd Backend && go test ./internal/property/... ./internal/match/...`
- `cd Frontend && npm run test:unit && npx tsc --noEmit`
Expected: All tests and type-checks PASS.

- [ ] **Step 5: Commit Task 4 changes**

```bash
git add Frontend/src/app/\(dashboard\)/properties/\[id\]/page.tsx Frontend/src/modules/properties/property-sheet-data.ts Frontend/src/modules/properties/divar-ad-text.ts Frontend/src/modules/properties/divar-ad-text.test.ts
git commit -m "feat(properties): display usage section areas in detail, print sheet, and Divar ad"
```
