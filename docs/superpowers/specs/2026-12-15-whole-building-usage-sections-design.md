# Whole-Building Usage Sections with Area — Short Design

## Intent & Why
Whole-building (`WHOLE_BUILDING` / «یکجا») listings frequently combine multiple usages across floors with different areas (for example, ground/1st floor commercial, upper floors service/office, and a penthouse/baharkhab residential unit). Currently, `usageSections` («جزئیات کاربری بخش‌ها») only captures `name` and `usage`, forcing consultants to write per-floor areas in free-text notes, while the `WHOLE_BUILDING` form also shows and requires single-unit fields (`unitNumber`, `floor`) and hides optional `landArea`.

## Goals
- Add an optional `area` (`float64`, square meters) field to each item in `usageSections` on both Backend (`UsageSection`) and Frontend (`PropertyUsageSection`).
- Show the `area` input in the wizard's `usageSections` rows, along with a live **sum of section areas** helper and a one-click **"اعمال به متراژ کل"** action (plus a non-blocking mismatch hint if total `area` differs).
- Tailor `WHOLE_BUILDING` wizard fields: hide/drop single-unit `unitNumber` and `floor` requirements (Backend & Frontend), keep `buildingFloors`, and expose optional `landArea` (متراژ زمین / عرصه).
- Render section areas (when `> 0`) in Property Detail, Printable A4 Sheet (`property-sheet-data.ts`), Divar Ad Text (`divar-ad-text.ts`), and AI property embedding text (`BuildEmbedText`).

## Non-Goals & Anti-Goals
- **Non-goal:** Splitting a `WHOLE_BUILDING` listing into child/sub-property documents, per-section pricing, or querying `minArea`/`maxArea` filters against individual section areas.
- **Anti-goal:** Requiring section `area` or hard-blocking save when the sum of section areas differs from total `area` (common areas, courtyards, or partial breakdowns may differ legitimately).
- **Anti-goal:** Breaking existing MongoDB documents or drafts where `usageSections` items omit `area`.

## Constraints
- Backwards-compatible MongoDB/JSON schema: `area` in `UsageSection` is optional (`omitempty`, rejected only if `< 0`, normalized to `0`/omitted when unset).
- `LAND` listings continue clearing `usageSections`; `SHOP` continues hiding `usageSections` in the wizard.
- In full-wizard mode (`!isQuickEntry`), `WHOLE_BUILDING` must no longer fail validation for missing `unitNumber` or `floor`.

## Approaches Considered
1. **Extend `usageSections` with optional `area` + tailor `WHOLE_BUILDING` fields (Selected):** Builds directly on the existing `UsageSection` model, keeps entry fast for consultants, preserves total `area` filtering/sorting, and improves display/print/Divar output with minimal risk.
2. **Full per-floor sub-entity table with per-section rooms, pricing, and area search indexing (Rejected):** Adds heavy form friction for consultants and creates confusing search results when a 500 m² building matches a 100 m² area filter.

## Key Decisions
- **Section shape:** `UsageSection { name, usage, area? }` (`area > 0` displayed as `<area> متر`; `<= 0` invalid if negative, omitted if blank).
- **Total vs. sections:** `Property.Area` remains the canonical total building area; section sum is advisory and can be applied to `area` with one click.
- **Whole-building form cleanup:** `WHOLE_BUILDING` skips `unitNumber` and `floor` in `location-step.tsx`, `property-schema.ts`, and `Backend/internal/property/service.go`, and shows optional `landArea` in `basic-info-step.tsx`.

## Left to Builder
- Exact responsive grid layout for the 3-input `usageSections` row (`name`, `usage`, `area`) in `basic-info-step.tsx`.
- Unit tests covering `UsageSection.Area` normalization/validation in `usage_test.go`, `WHOLE_BUILDING` schema validation in `property-wizard-step-validation.test.ts`, and `divar-ad-text.test.ts`.
