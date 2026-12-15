# Industrial Property Type (`INDUSTRIAL`) — Design

## Intent & Why
Add **`INDUSTRIAL` («صنعتی»)** as a first-class `PropertyType` so consultants and customers can list, filter, match, print, and advertise industrial properties—such as sheds (سوله), workshops (کارگاه), factories (کارخانه), warehouses (انبار), and cold storage facilities (سردخانه)—with the real quantitative and structural specs that matter in industrial real estate, without irrelevant residential/apartment fields.

## Goals
- Add `TypeIndustrial = "INDUSTRIAL"` across Backend (`entity.go`, `dto.go`, `usage.go`, `condition.go`, `rent.go`, `export.go`, `match/embed.go`, `match/scorer.go`, `assistant/catalog.go`, `landing/resolve_featured.go`) and Frontend (`types/index.ts`, `constants/index.ts`, `property-visuals.ts`, `lead-schema.ts`, `property-schema.ts`, `property-completeness.ts`, `divar-ad-text.ts`).
- Support both **`SALE`** (فروش) and **`RENT`** (رهن و اجاره) for `INDUSTRIAL` (excluding `PRE_SALE` and `PARTICIPATION`, matching `SHOP`).
- Exempt `INDUSTRIAL` from residential/apartment fields across Backend, schema validation, payload clearing, wizard UI, and completeness scoring:
  - **BasicInfo / Location / Rent:** hide and clear `rooms`, `masterRooms`, `unitNumber`, `unitsPerFloor`, `floor`, `buildingFloors`, `furnishing`, `petsAllowed`, and `commercialRentSubject`.
  - **DetailsStep:** hide and clear `cabinetType`, `architectureStyle`, `elevator`, `elevatorType`, `warehouse`, `unitPosition`, `facadeMaterial`, and `flooringType` (using `INDUSTRIAL_AMENITY_GROUPS` tags such as `کف بتنی / اپوکسی` instead of residential flooring/cabinet enums).
- Add structured industrial fields on `Property` (modeled after `VILLA` / `SHOP`):
  - `industrialStructureType` (`نوع سازه صنعتی`: `SHED` «سوله» | `WORKSHOP` «کارگاه» | `FACTORY` «کارخانه» | `WAREHOUSE` «انبار» | `COLD_STORAGE` «سردخانه»): required in full-wizard (`!isQuickEntry`), optional in `SALE`/`RENT` quick-entry; cleared when `propertyType != INDUSTRIAL`.
  - `area`: hall / built area (`متراژ سالن / زیربنا`, m², required `> 0`).
  - `landArea`: total land / yard area (`متراژ زمین / محوطه`, m², optional `>= 0`).
  - `ceilingHeight`: clear ceiling / ridge height (`ارتفاع سقف / تاج`, meters `float64`, optional `>= 0`; cleared when `propertyType != INDUSTRIAL`).
  - `hasThreePhasePower`: reuse existing `Property.HasThreePhasePower` boolean (`برق سه‌فاز`, optional) as the single source of truth for `INDUSTRIAL`.
  - `powerAmperage`: electrical capacity (`آمپر برق`, `int`, optional `>= 0`; cleared when `propertyType != INDUSTRIAL` or `!hasThreePhasePower`).
- Show in `DetailsStep` for `INDUSTRIAL`: `industrialStructureType`, `ceilingHeight`, `hasThreePhasePower`, `powerAmperage`, `propertyCondition` (`basePropertyConditions`, optional in quick-entry), `parkingType`/`parking` (optional in quick-entry), and `guardName`/`guardPhone` (optional).
- Provide tailored **`INDUSTRIAL_AMENITY_GROUPS`** in `AmenitiesStep` for taggable industrial features (`گاز فشار قوی`, `آب صنعتی`, `تلفن`, `جرثقیل سقفی`, `باسکول`, `دسترسی تریلی`, `رمپ بارگیری`, `سیستم اطفاء حریق`, `دوربین مداربسته`, `نگهبانی ۲۴ ساعته`, `فضای اداری / کارگری`, `کف بتنی / اپوکسی`), intentionally omitting `"برق سه‌فاز"` so `hasThreePhasePower` remains the single source of truth.
- Allow usages `[INDUSTRIAL, WAREHOUSE, SERVICE, COMMERCIAL, OFFICE]` and keep `usageSections` enabled (so compounds with a hall + office + showroom work with section areas).
- Surface industrial specs cleanly across Property Detail, Printable A4 Sheet, Divar Ad Text, AI embedding (`BuildEmbedText`), and Lead matching/filtering.

## Non-Goals & Anti-Goals
- **Non-goal:** Supporting `PRE_SALE` for `INDUSTRIAL` or adding dedicated numeric filter range inputs for `ceilingHeight` / `powerAmperage` in the property list filter bar (standard `propertyType`, `usageType`, `minArea`/`maxArea`, and `minPrice`/`maxPrice` filters apply).
- **Non-goal:** Turning every industrial tag (crane, weighbridge, truck access, industrial gas) into separate MongoDB columns when `amenities` tags already cover them cleanly.
- **Anti-goal:** Requiring `rooms`, `masterRooms`, `floor`, `unitNumber`, `buildingFloors`, `cabinetType`, `architectureStyle`, `elevator`, `warehouse`, `unitPosition`, `furnishing`, or `commercialRentSubject` for `INDUSTRIAL` listings.
- **Anti-goal:** Making `landArea`, `ceilingHeight`, or `powerAmperage` mandatory in quick-entry (`SALE`/`RENT`), or duplicating `برق سه‌فاز` in both `hasThreePhasePower` and `INDUSTRIAL_AMENITY_GROUPS`.

## Constraints
- Existing `UsageType.INDUSTRIAL` («صنعتی») and `ArchitectureStyle.INDUSTRIAL` («صنعتی») remain distinct enums and must not collide with `PropertyType.INDUSTRIAL`.
- `Property.HasThreePhasePower` is currently cleared when `propertyType != LAND`; Backend (`service.go`) and Frontend (`basic-info-step.tsx`, `details-step.tsx`, `property-schema.ts`) must preserve `hasThreePhasePower` for both `LAND` and `INDUSTRIAL` (and keep `landUseType`-gated clearing only for `LAND`).
- `Property.LandArea` is preserved for `HOUSE`/`VILLA`, `WHOLE_BUILDING`, and `INDUSTRIAL` (and cleared for other types).
- `Property.BuildingAge` remains optional in `SALE`/`RENT` quick-entry and validated as a 4-digit Jalali year when provided (`BasicInfoStep` for `INDUSTRIAL`).
- Backwards-compatible MongoDB schema: all new fields (`industrialStructureType`, `ceilingHeight`, `powerAmperage`) are `omitempty` / optional.

## Approaches Considered
1. **Lightweight `INDUSTRIAL` `PropertyType` using only existing `area`/`landArea`/`hasThreePhasePower` (Not selected):** Fast to wire, but lacks `industrialStructureType` (سوله vs. کارگاه vs. کارخانه vs. انبار vs. سردخانه), `ceilingHeight`, `powerAmperage`, and industrial-specific amenity presets that industrial buyers/tenants immediately ask for.
2. **Specialized `INDUSTRIAL` `PropertyType` with structured core specs + `INDUSTRIAL_AMENITY_GROUPS` (Selected):** Adds the 3 key missing quantitative/structural fields (`industrialStructureType`, `ceilingHeight`, `powerAmperage`), reuses `area`, `landArea`, and `hasThreePhasePower`, groups all binary/taggable features into `INDUSTRIAL_AMENITY_GROUPS`, removes residential `DetailsStep`/`LocationStep` clutter, and supports both `SALE` and `RENT`.

## Key Decisions (Calls Made & Confirmed)
- **Residential field cleanup (Confirmed):** `INDUSTRIAL` hides, skips validation for, and clears `rooms`, `masterRooms`, `floor`, `unitNumber`, `unitsPerFloor`, `buildingFloors`, `cabinetType`, `architectureStyle`, `elevator`/`elevatorType`, `warehouse`, `unitPosition`, `facadeMaterial`, `flooringType`, `furnishing`, and `petsAllowed`.
- **Single source of truth for `برق سه‌فاز` (Call made):** Stored via `hasThreePhasePower` (+ optional `powerAmperage`) in `DetailsStep`, omitted from `INDUSTRIAL_AMENITY_GROUPS` to prevent contradictory values and duplicate print/Divar output.
- **Deal types & rent rules (Call made):** `SALE` and `RENT` enabled; `commercialRentSubject`, `furnishing`, and `petsAllowed` are not required/shown for `INDUSTRIAL`.
- **Allowed conditions & `buildingAge` placement (Call made):** `basePropertyConditions` (`EXCELLENT`, `GOOD`, `AVERAGE`, `NEEDS_RENOVATION`, `UNDER_CONSTRUCTION`); `buildingAge` shown in `BasicInfoStep` alongside `area` and `landArea` (like `HOUSE`/`VILLA`).
- **Completeness score (Call made):** Dedicated `isIndustrial` handling in `property-completeness.ts` (scoring `area`, `industrialStructureType`/`ceilingHeight`/`hasThreePhasePower`, `propertyCondition`/`parking`, `deedStatuses`/`amenities`, and omitting `rooms`/`cabinetType`/`elevator`/`warehouse` penalties).

## Left to Builder
- Exact responsive grid layout in `BasicInfoStep` and `DetailsStep`.
- Exact icon selection (`FactoryIcon` or `WarehouseIcon` from `lucide-react`) in `property-visuals.ts` and label wording in `lead-schema.ts` (`"صنعتی / سوله و انبار"`).
- Unit tests across Backend (`property`, `match`, `assistant`) and Frontend (`property-schema`, `property-completeness`, `divar-ad-text`).
