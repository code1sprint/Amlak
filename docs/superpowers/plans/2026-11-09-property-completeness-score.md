# Property Completeness Score Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a 100-point Property Completeness Score with visual badges on property cards, an actionable completion widget on the property detail page, and a real-time progress indicator in the property wizard.

**Architecture:** A pure, deterministic utility module `property-completeness.ts` computes the score, sub-scores, level tier, and missing recommendation items from any Property object or form values. A dedicated UI badge component renders the score with animated progress and color tiers (emerald for ≥80%, amber for 50–79%, slate/rose for <50%). This is integrated into `PropertyCard`, `/properties/[id]`, and `PropertyWizard`.

**Tech Stack:** TypeScript, Next.js, React, Tailwind CSS, Lucide icons, Framer Motion, Node.js test runner (`node --test`).

**Spec:**
- 100-point weighting:
  - Base essential metrics (Area, Price/Rent, City, District, Owner Contact, Rooms): 40 pts
  - Gallery images: 20 pts (1 image = 10 pts, ≥3 images = 20 pts)
  - Address & Map: 15 pts (Street/Alley/Plaque = 5 pts, Coordinates pin = 10 pts)
  - Technical & Interior Specifications: 15 pts (Architecture, Facade, Flooring, Cabinets, Parking, Elevator, Condition, Age)
  - Amenities & Deed status: 10 pts (Amenities = 5 pts, Deed/Delivery status = 5 pts)
- Adapts to deal types:
  - `RENT`: Evaluates mortgage/rent & lease/vacancy.
  - `PRE_SALE`: Evaluates delivery year, stage, and down payment.
  - `PARTICIPATION`: Evaluates land frontage, position, permit status, shares, and owners.

## Global Constraints
- Must not break any existing property cards, detail views, or wizard functionality.
- Performance: Computation must be zero-overhead and memoizable.
- All existing 32 unit tests and type checks must continue to pass.

---

### Task 1: Core Completeness Calculation Engine & Unit Tests
**Files:**
- Create: `Frontend/src/modules/properties/property-completeness.ts`
- Create: `Frontend/src/modules/properties/property-completeness.test.ts`

- [ ] Write failing unit test in `property-completeness.test.ts` covering minimal sale (40 pts), 100% complete sale, rent specific rules, pre-sale rules, participation rules, and missing recommendations list.
- [ ] Run test to verify it fails (`node --experimental-strip-types --test src/modules/properties/property-completeness.test.ts`).
- [ ] Implement `calculatePropertyCompleteness` and helper types in `property-completeness.ts`.
- [ ] Run tests and verify 100% pass.

### Task 2: Reusable Completeness Badge & Bar Components
**Files:**
- Create: `Frontend/src/modules/properties/property-completeness-badge.tsx`

- [ ] Build `PropertyCompletenessBadge` (compact chip for cards with tooltip/popover of breakdown).
- [ ] Build `PropertyCompletenessWidget` (card for property detail page with progress bar and actionable missing items list).

### Task 3: Integrate Badge into PropertyCard
**Files:**
- Modify: `Frontend/src/modules/properties/property-card.tsx`

- [ ] Import `calculatePropertyCompleteness` and `PropertyCompletenessBadge`.
- [ ] Render the badge on the card header/overlay without cluttering existing badges (e.g. adjacent to type badge or next to code).
- [ ] Verify card layout in both grid and compact contexts.

### Task 4: Integrate Completeness Widget into Property Detail Page
**Files:**
- Modify: `Frontend/src/app/(dashboard)/properties/[id]/page.tsx`

- [ ] Add the Completeness Widget in the right summary sidebar of `/properties/[id]`.
- [ ] Display missing items as clickable pills that open edit mode or inform the agent what to complete.

### Task 5: Integrate Real-time Indicator in Property Wizard
**Files:**
- Modify: `Frontend/src/modules/properties/wizard/property-wizard.tsx`

- [ ] Watch form values and calculate completeness score dynamically.
- [ ] Display a live completion progress indicator in the wizard stepper header.

### Task 6: Verification & Test Suite Run
- [ ] Run `cd Frontend && npm run test:unit`.
- [ ] Run `cd Frontend && npx tsc --noEmit`.
- [ ] Verify build and tests pass with 0 errors.
