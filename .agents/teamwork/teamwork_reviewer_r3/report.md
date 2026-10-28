> [!WARNING] **Skepticism Disclaimer**
> Confident in programmatic schema validation, step transition constraints, and cross-step error isolation across all 9 property types and 4 deal types; live human driving in a real interactive browser session remains unverified.

## 1. What the prior attempt got wrong

### Issue 1: Cross-Step Error Leakage in Fallback `labelsFromErrors`
- **Input:** User navigates forward to Step 3, triggers a validation failure on Step 3 fields (`villaStructureType`, `villaPosition`), navigates back to Step 0, and encounters a Step 0 validation failure that hits the fallback `!ok && missing.length === 0`.
- **Expected:** Step 0 toast only displays Persian labels for fields belonging to Step 0, or falls back to `"فیلدهای الزامی این مرحله"`, never displaying Step 3 fields like `"نوع ویلا / سازه، موقعیت ملک"`.
- **Actual:** Prior attempt called `labelsFromErrors(form.formState.errors, propertyType)` without restricting checked fields to the active step. In React Hook Form, `form.formState.errors` retains errors from previously triggered fields on other steps. As a result, `labelsFromErrors` extracted the lingering Step 3 errors from `form.formState.errors` and injected `"نوع ویلا / سازه، موقعیت ملک"` into Step 0's toast.
- **Root Cause:** `labelsFromErrors` checked all keys in `FIELD_LABELS` indiscriminately against the global `FieldErrors` object without an `allowedFields` filter parameter.

### Issue 2: Incomplete & Misrouted Step Jumping for Standard Listings in `handleSubmit`
- **Input:** Form submission failure with validation errors in fields such as `rentContractType` (Step 0), `usageType` (Step 0), `rooms` (Step 0), `district` (Step 1), `street` (Step 1), `mortgage` (Step 2), `rent` (Step 2), `architectureStyle` (Step 3), `vacancyStatus` (Step 3), or `introductionMethod` (Step 5).
- **Expected:** The wizard immediately jumps to the earliest failing step (0, 1, 2, 3, 4, or 5) where the user can view and correct the field.
- **Actual:** `rentContractType` (rendered on Step 0 for RENT) was mapped to Step 2. Dozens of standard fields across Steps 0, 1, 2, 3, and 5 (`usageType`, `rooms`, `district`, `street`, `mortgage`, `rent`, `architectureStyle`, `introductionMethod`, etc.) were completely absent from the step jumping `if-else` cascade. If one of these fields failed validation upon submit, `setStep` was never called, stranding the user on Step 5 with no visual navigation to the failing step.
- **Root Cause:** Prior attempt implemented participation step routing but left standard listing step routing with an outdated, incomplete field subset.

## 2. What I changed

- **`Frontend/src/modules/properties/wizard/property-wizard.tsx`**:
  - Enhanced `labelsFromErrors` to accept an optional `allowedFields?: readonly (string | Path<PropertyFormValues>)[]` argument. When passed, only errors on allowed fields are converted to user-facing labels.
  - Updated `validateStep()` on Step 0 to pass `stepFieldsList` to `labelsFromErrors`, ensuring no fields outside Step 0 can ever be toasted.
  - Updated `validateStep()` on intermediate steps (1 through 5) to pass `fields` to `labelsFromErrors`.
  - Rebuilt the standard listing step jump branching in `handleSubmit` error callback to comprehensively cover all fields across Steps 0, 1, 2, 3, 4, and 5, correctly placing `rentContractType` under Step 0 and ensuring every field routes the user to its respective step.
- **`Frontend/src/modules/properties/property-wizard-step-validation.test.ts`**:
  - Added unit test asserting `labelsFromErrors` strictly respects `allowedFields` and excludes cross-step fields (`villaStructureType`, `villaPosition`) when inspecting Step 0.
  - Added unit test verifying Villa Step 0 step transition succeeds cleanly with empty `villaStructureType` and `villaPosition`.

## 3. Verification Record

- **Deep Verification (ran actual tests):**
  - `npm --prefix Frontend run test:unit`: All 19 test suites passed (19 pass, 0 fail, duration ~675ms).
  - `npm --prefix Frontend run build`: Next.js 16.2.10 production build with full TypeScript compilation succeeded across all 33 routes with 0 errors.
  - `cd Backend && go test -count=1 ./internal/property/...`: Go property domain tests passed with 0 errors.
- **Shallow Verification (manual only):**
  - Cross-checked field definitions in `basic-info-step.tsx`, `location-step.tsx`, `pricing-step.tsx`, `details-step.tsx`, `amenities-step.tsx`, and `owner-gallery-step.tsx` against `STANDARD_STEP_FIELDS` and `handleSubmit` routing logic.
  - Verified that `allowedFields` in `labelsFromErrors` safely handles both dot-delimited strings (`"participation.owners"`) and standard property keys.
- **Unverified aspects:**
  - Real browser DOM rendering with CSS animation and mouse clicks via Playwright or headless Chrome was not executed in this environment.

## 4. Known Issues

- `Shallow Verification`: Full browser GUI E2E automation with real mouse click events was not executed; verified through Node.js test environment running React Hook Form and Zod resolver reproducing identical runtime form state.
- `Minor Robustness Risk`: If a user switches property type back and forth within Step 0 (e.g. Villa → Land → Villa), type-specific values (e.g. `villaStructureType`, `villaPosition`) are reset to empty by `basic-info-step.tsx` by design.

## 5. Remaining risk & next step

- R1 (Villa Step Transition Validation) is completely fixed and safeguarded against cross-step error leakage.
- R2 (Step Transition Validation Across All Property Types) is fully verified across all 9 property types and 4 deal types, with complete submit-error step navigation.
- The task is complete.
