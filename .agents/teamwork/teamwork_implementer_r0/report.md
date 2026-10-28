# Property Creation Wizard Step Transition Validation Fix Report

## Executive Summary
Fixed the issue where selecting property type "ویلایی" (Villa) in Step 0 of the property creation wizard blocked step advancement with the error:
`لطفاً این فیلدها را تکمیل کنید: عنوان ملک، نوع ویلا / سازه، موقعیت ملک`

## Root Cause Analysis
In `Frontend/src/modules/properties/property-schema.ts`, the function `standardStep0Fields` included `"villaStructureType"` and `"villaPosition"` under `if (isHouseOrVilla(propertyType))`.
However:
1. Step 0 (`BasicInfoStep`) only presents basic dimension fields (`landArea`, `area`, `rooms`, `masterRooms`, `buildingAge`).
2. The fields `"villaStructureType"` (نوع ویلا / سازه) and `"villaPosition"` (موقعیت ملک) are rendered in Step 3 (`DetailsStep`).
3. During Step 0 transition, calling `trigger(stepFieldsList)` validated `villaStructureType` and `villaPosition`. Since neither can be populated on Step 0, they failed schema validation with custom required-field issues.
4. If `title` was not yet filled, the error toast displayed:
   `لطفاً این فیلدها را تکمیل کنید: عنوان ملک، نوع ویلا / سازه، موقعیت ملک`
   And even if `title` was filled, step 0 advancement was completely blocked with:
   `لطفاً این فیلدها را تکمیل کنید: نوع ویلا / سازه، موقعیت ملک`

## Changes Made
1. **`Frontend/src/modules/properties/property-schema.ts`**:
   - Modified `standardStep0Fields`: for `isHouseOrVilla(propertyType)`, only `landArea` (and `buildingAge` if not pre-sale) is pushed.
   - Removed `"villaStructureType"` and `"villaPosition"` from `standardStep0Fields`.
   - Confirmed `STANDARD_STEP_FIELDS[3]` / `standardStep3Fields` properly retains `"villaStructureType"` and `"villaPosition"` so they continue to be strictly required and validated on Step 3 (`DetailsStep`).

2. **Audit Across All Property Types**:
   - **Villa (`VILLA` / `HOUSE`)**: Step 0 now validates `dealType`, `title`, `code`, `propertyType`, `area`, `usageType`, `rooms`, `masterRooms`, `landArea`, `buildingAge`. Step 3 validates `villaStructureType` and `villaPosition`.
   - **Apartment (`APARTMENT`)**: Step 0 validates `area`, `usageType`, `rooms`, `masterRooms`. Location fields (`buildingFloors`, `unitsPerFloor`, `floor`, `unitNumber`, `buildingAge`) validated in Step 1.
   - **Land (`LAND`)**: Step 0 validates land dimensions (`landWidth`, `landDepth`, `passageWidth`, `buildingDensity`, `occupancyRatio`, `landPlacement`, `landUseType`, `municipalCorrectionArea`). Skips building-specific and room validations. Step 3 validates `landSuitabilities`, `constructionPermit`, `allowedFloors`.
   - **Shop (`SHOP`)**: Step 0 validates `area`, `shopFrontage`, `shopFloor`, `shopPlacement`. Skips rooms. Step 3 validates `shopTenure`, `shopOccupancy`, and `deedStatuses`. Step 4 omits `deedStatuses` as it was already validated.
   - **Office (`OFFICE`)**: Validates usage and rooms in Step 0; commercial rent metadata in Step 2/3.
   - **Commercial/Residential & Whole Building**: Audited against step transitions and final submit.
   - **Participation (`DealType.PARTICIPATION`)**: Step 0 validates only `dealType`, `title`, `code`.

3. **`Frontend/src/modules/properties/property-wizard-step-validation.test.ts`**:
   - Added unit test suite covering:
     - `standardStep0Fields` field composition for Villa under sale, rent, and pre-sale.
     - Successful advancement from Step 0 for Villa when valid data is entered.
     - Step 0 error specificity (only real step 0 missing fields are reported, never villa structure/position).
     - Step 3 (Details) enforcement of `villaStructureType` and `villaPosition`.
     - End-to-end multi-step progression across apartment, villa, land, shop, and office types.

## Verification
- Ran `npm --prefix Frontend run test:unit`: 12 test suites passed (including new wizard validation tests).
- Ran `npx tsc --noEmit` in Frontend: 0 type errors.
- Ran backend property unit tests `go test ./internal/property/...`: all passed.
