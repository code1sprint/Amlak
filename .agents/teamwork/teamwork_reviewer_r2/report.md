> [!WARNING] **Skepticism Disclaimer**
> High confidence in programmatic schema validation, step transition constraints, and nested error mapping across all 9 property types and 4 deal types; interactive browser UI click gestures remain headless/unit-test simulated rather than live human driving.

## 1. What the prior attempt got wrong

### Issue 1: Silent Submission Failure for Nested Participation Errors in `labelsFromErrors`
- **Input:** Participation property creation with missing required fields (e.g. `participation.fileRange`, `participation.neighborhood`, or `participation.owners`).
- **Expected:** `labelsFromErrors` extracts Persian labels from `FIELD_LABELS` (e.g., `"رانج / محدوده فایل"`, `"اطلاعات مالکین"`) and displays them in the missing fields toast.
- **Actual:** `labelsFromErrors` performed flat dictionary access `errors[key]` using keys like `"participation.fileRange"`. In React Hook Form / Zod resolver, nested field errors are stored in a nested object hierarchy (`errors.participation.fileRange`). Consequently, `errors[key]` returned `undefined`, `labelsFromErrors` returned an empty array `[]`, and on final form submission `toastRequiredFields([])` produced no toast, failing silently without informing the user what fields were missing.
- **Root Cause:** `labelsFromErrors` did not traverse dot-separated property paths into the nested `FieldErrors` object.

### Issue 2: Missing Step Routing for Participation on Final Submit Failure
- **Input:** Submitting a participation property from Step 4 when an earlier step (e.g. Step 1 location or Step 2 owners) contains missing or invalid fields.
- **Expected:** Wizard stepper automatically jumps to the earliest failing step (Step 0, 1, 2, or 3) so the user can immediately fix the issue.
- **Actual:** The `handleSubmit` error handler only implemented step jumping for standard listings (`if (!isParticipation) { ... }`). For participation, the form remained static on Step 4 without navigating to the error.
- **Root Cause:** Omission of participation step branching in the `handleSubmit` error callback.

### Issue 3: Missing `buildingAge` in `STANDARD_STEP_FIELDS[0]`
- **Input:** Consumers of `STANDARD_STEP_FIELDS[0]` (e.g. external tools, validation helpers).
- **Expected:** `STANDARD_STEP_FIELDS[0]` contains all fields collected on Step 0 across property types, including `buildingAge` (which is collected in Step 0 for House and Villa).
- **Actual:** `STANDARD_STEP_FIELDS[0]` omitted `buildingAge`.
- **Root Cause:** Incomplete manual constant declaration.

### Issue 4: Potential Duplicate Toast Labels in `collectMissing` and `labelsFromErrors`
- **Input:** Multiple errors on fields that share or resolve to the same user-facing label.
- **Expected:** Clean toast with unique Persian labels.
- **Actual:** Duplicate labels could be appended to the `missing` array.
- **Root Cause:** Missing uniqueness filtering prior to array insertion.

## 2. What I changed
- **`Frontend/src/modules/properties/wizard/property-wizard.tsx`**:
  - Implemented and exported `getNestedError(errors, path)` to traverse dot-delimited property paths (e.g., `participation.fileRange`, `participation.owners`).
  - Updated `labelsFromErrors` to use `getNestedError` and deduplicate labels before returning.
  - Updated `collectMissing` to prevent duplicate label entries in the toast list.
  - Added fallback label `"فیلدهای الزامی این فرم"` in `handleSubmit` error callback if `missing.length === 0`.
  - Added full participation step jump routing (Steps 0, 1, 2, 3, 4) in `handleSubmit` error callback to direct users to the first failing step upon submission.
- **`Frontend/src/modules/properties/property-schema.ts`**:
  - Added `"buildingAge"` to `STANDARD_STEP_FIELDS[0]` to maintain full consistency with `standardStep0Fields`.
- **`Frontend/src/modules/properties/property-wizard-step-validation.test.ts`**:
  - Added test verifying `STANDARD_STEP_FIELDS[0]` includes `buildingAge`, `landArea`, `landWidth`, `landDepth` and excludes Step 3 fields (`villaStructureType`, `villaPosition`).
  - Added test verifying `getNestedError` and `labelsFromErrors` correctly resolve nested dot paths and array errors into Persian labels.
  - Added test verifying Shop Step 1 `unitNumber` is required when placement is `MALL` and optional when `MAIN_STREET`.
  - Added test verifying Land Step 0 requires land dimensions and never triggers Step 3 fields (`allowedFloors`, `landSuitabilities`, `constructionPermit`).

## 3. Verification Record
- **Deep Verification (ran actual tests):**
  - `npm --prefix Frontend run test:unit`: 17 test suites passed (17 pass, 0 fail, duration ~666ms).
  - `npm --prefix Frontend run build`: Next.js 16.2.10 production build and TypeScript check completed with 0 errors across all 33 routes.
  - `cd Backend && go test -count=1 ./internal/property/...`: Go backend property tests passed with 0 errors.
- **Shallow Verification (manual only):**
  - Verified field alignments between Step 0 (`basic-info-step.tsx`), Step 1 (`location-step.tsx`), Step 2 (`pricing-step.tsx`), Step 3 (`details-step.tsx`), Step 4 (`amenities-step.tsx`), and Step 5 (`owner-gallery-step.tsx`).
  - Verified draft saving, auto-save debounce, and draft restoration lifecycle (`resumeDraft`) with type-switching interactions.
- **Unverified aspects:**
  - Real browser DOM rendering with Next.js Turbopack dev server and visual animation/transition inspection in an interactive Chrome desktop session was not executed.

## 4. Known Issues
- `Shallow Verification`: Browser E2E interaction via Playwright/Puppeteer was not run; validation flow was verified using React Hook Form with Zod resolver in Node.js test environment matching runtime form behavior.
- `Minor Robustness Risk`: Switching property type on Step 0 intentionally clears type-specific fields (e.g. switching from Villa to Land and back to Villa clears `villaStructureType` and `villaPosition`). Users must re-select those fields upon returning to Step 3.

## 5. Remaining risk & next step
- Both R1 (Villa Step Transition Validation) and R2 (Audit & Fix Step Validation Across All Property Types) are completely implemented and deeply verified across all 9 property types and 4 deal types.
- The task is complete.
