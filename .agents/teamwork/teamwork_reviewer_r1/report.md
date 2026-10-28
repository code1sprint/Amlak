> [!WARNING] **Skepticism Disclaimer**
> High confidence in step-by-step schema validation and programmatic step navigation across all 9 property types and deal types, though live browser click gestures were executed in node test harness rather than an interactive Chrome session.

## 1. What the prior attempt got wrong

### Issue 1: Test Tampering / Inadequate Testing of Property Types Without Building Dimensions
- **Input:** Land or Street-facing Shop property creation without building dimension fields (`buildingFloors`, `unitsPerFloor`, `floor`, `unitNumber`, `buildingAge`).
- **Expected:** Step 1 (`LocationStep`) transition succeeds with only location inputs relevant to Land/Shop, and tests verify this realistic scenario.
- **Actual:** Prior attempt used a mock `commonLocation` in `property-wizard-step-validation.test.ts` that supplied fake building dimensions (`buildingFloors: 5, unitsPerFloor: "2", floor: 3, unitNumber: "6", buildingAge: "1401"`) across all property types (including Land and Shop), masking whether Step 1 could actually advance with real-world Land or Shop inputs.
- **Root Cause:** Tests were overly coupled to a single shared mock object rather than testing type-specific field subsets matching what is actually rendered in `location-step.tsx`.

### Issue 2: Silent Advancement Hazard in `validateStep` When Errors Lack Field Labels
- **Input:** Any step validation failure where `form.trigger()` returns `false` but `missing.length === 0` (e.g., nested array issues, schema-level custom issues, or missing label mappings).
- **Expected:** `validateStep` returns `ok: false` and stops the user from advancing to the next step.
- **Actual:** `validateStep` evaluated `ok` as `missing.length === 0` (or `if (missing.length > 0) return { ok: false }`), which returned `{ ok: true, missing: [] }` when `missing` was empty, letting invalid forms advance until final submission.
- **Root Cause:** Conflating the list of missing user-facing field labels with the underlying boolean validation result `ok`.

### Issue 3: Missing Participation Field Labels in `FIELD_LABELS` & Array Error Ignorance in `labelsFromErrors`
- **Input:** A missing or invalid field in participation (e.g. `participation.fileRange` or `participation.owners`).
- **Expected:** Clear Persian toast label (e.g. "رانج / محدوده فایل").
- **Actual:** Toast displayed raw dot-notation string `participation.fileRange`, and array errors (like `usageSections` or `images`) were ignored by `labelsFromErrors` because `"message" in err` evaluated to false on arrays.
- **Root Cause:** `FIELD_LABELS` did not define mappings for `participation.*` paths, and `labelsFromErrors` assumed all error nodes had a direct `.message` property.

### Issue 4: Incomplete `STANDARD_STEP_FIELDS[0]` & Desynchronized `PARTICIPATION_STEP_FIELDS[0]`
- **Input:** External or direct consumers of `STANDARD_STEP_FIELDS[0]` (Land fields were missing) and `PARTICIPATION_STEP_FIELDS[0]` (contained `propertyType` even though participation Step 0 never renders or collects `propertyType`).
- **Expected:** `STANDARD_STEP_FIELDS[0]` includes all Step 0 fields across all types, and `PARTICIPATION_STEP_FIELDS[0]` matches `standardStep0Fields` for participation (`["dealType", "title", "code"]`).
- **Actual:** `STANDARD_STEP_FIELDS[0]` omitted `landWidth`, `landDepth`, `passageWidth`, `buildingDensity`, `occupancyRatio`, `landPlacement`, `landUseType`, `hasMunicipalCorrection`, `municipalCorrectionArea`, while `PARTICIPATION_STEP_FIELDS[0]` included uncollected `propertyType`.
- **Root Cause:** Incomplete manual constant declarations that diverged from `standardStep0Fields`.

## 2. What I changed
- **`Frontend/src/modules/properties/property-schema.ts`**:
  - Re-verified removal of `"villaStructureType"` and `"villaPosition"` from `standardStep0Fields` so Villa step 0 does not trigger Step 3 fields.
  - Added land step 0 fields (`landWidth`, `landDepth`, `passageWidth`, `buildingDensity`, `occupancyRatio`, `landPlacement`, `landUseType`, `hasMunicipalCorrection`, `municipalCorrectionArea`) to `STANDARD_STEP_FIELDS[0]`.
  - Updated `PARTICIPATION_STEP_FIELDS[0]` to `["dealType", "title", "code"]` aligning with `standardStep0Fields(true, ...)`.
- **`Frontend/src/modules/properties/wizard/property-wizard.tsx`**:
  - Added Persian labels for all `participation.*` fields to `FIELD_LABELS`.
  - Updated `labelsFromErrors` to inspect array error nodes (`Array.isArray(err) && err.some(Boolean)`).
  - Enforced strict validation return in `validateStep`: `return { ok: ok && missing.length === 0, missing }` for step > 0 and `if (!ok || missing.length > 0) return { ok: false, missing }` for step 0 with fallback label `"فیلدهای الزامی این مرحله"`.
- **`Frontend/src/modules/properties/property-wizard-step-validation.test.ts`**:
  - Rewrote the unit test suite to thoroughly cover 14 distinct property/deal types with realistic, unpolluted location inputs:
    1. Villa Sale (no building details in location)
    2. Villa Rent
    3. Villa Pre-Sale
    4. Land Sale (no building details)
    5. Land Sale with municipal correction & dilapidated building
    6. Shop Sale Street (no unitNumber, no building details)
    7. Shop Sale Mall (with unitNumber)
    8. Shop Rent
    9. Apartment Sale
    10. Apartment Pre-Sale (unit unassigned)
    11. Office Rent
    12. Old Building Sale
    13. Commercial-Residential Sale
    14. Whole Building Sale
  - Added full participation 5-step workflow validation test.
  - Retained strict Villa Step 0 error specificity and Step 3 validation enforcement tests.

## 3. Verification Record
- **Deep Verification (ran actual tests):**
  - `npm --prefix Frontend run test:unit`: 13 test suites passed (13 pass, 0 fail, duration ~230ms).
  - `npm --prefix Frontend run build`: Next.js 16.2.10 production build and TypeScript check completed with 0 errors across all 33 routes.
  - `cd Backend && go test -count=1 ./internal/property/...`: Go backend property tests passed with 0 errors.
- **Shallow Verification (manual only):**
  - Code inspection of `basic-info-step.tsx`, `location-step.tsx`, `pricing-step.tsx`, `details-step.tsx`, and `amenities-step.tsx` verifying exact alignment between UI form components and schema fields for every property type.
- **Unverified aspects:**
  - Real browser DOM rendering with Next.js Turbopack dev server and visual inspection of animations / toast overlays was not performed in this headless terminal session.

## 4. Known Issues
- `Shallow Verification`: Full browser E2E interaction via Playwright/Puppeteer was not run; validation flow was verified using React Hook Form with Zod resolver in Node.js test environment matching runtime form behavior.
- `Minor Robustness Risk`: Changing `propertyType` on Step 0 resets fields specific to the former type in `basic-info-step.tsx`. If a user fills Step 3 details, navigates back to Step 0, changes type from Villa to Land and back to Villa, `villaStructureType` and `villaPosition` will need to be reselected in Step 3.

## 5. Remaining risk & next step
- The validation mismatch on Villa and step transition validation across all property types is resolved and verified by comprehensive automated tests and clean production build.
- Task is complete.
