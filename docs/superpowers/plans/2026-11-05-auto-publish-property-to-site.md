# Auto-Publish Property to Site, Consultant Attribution, & 5-Day Sold Window Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Automatically publish newly created properties to the public website by default with consultant name attribution, allow admins to toggle site publishing per property, and display sold/rented properties on the site for up to 5 days before automatic removal.

**Architecture:**
- Extend the `Property` domain model with `PublishToSite` (boolean, default true), `SoldAt` (`*time.Time`), and `ConsultantName` (`string`).
- On property creation, set `PublishToSite = true` and populate `ConsultantName` from the creator's profile.
- On status transition to `SOLD` or `RENTED`, record `SoldAt = time.Now().UTC()`; clear `SoldAt` if transitioned back to `AVAILABLE`.
- Update the public landing / listings resolution to list all active properties with `PublishToSite == true`, filter sold/rented properties whose `SoldAt` is > 5 days old, and project `ConsultantName` and sold badge into public cards.
- Add an admin toggle switch for `publishToSite` in property creation/edit wizard and property table/detail views.
- Render consultant name and "فروخته شد" / "اجاره رفت" badge on public cards and property details.

**Tech Stack:** Go (Echo, MongoDB driver), Next.js 15 (React 19, TypeScript, Tailwind CSS, Lucide icons).

**Spec:** `docs/superpowers/specs/2026-11-05-auto-publish-property-to-site-design.md`

## Global Constraints
- Iranian Jalali and Persian locale formatting (Persian digits, RTL).
- Maintain complete privacy: Owner name, owner phone, exact address/plaque, and private notes must NEVER leak to the public landing payload or HTML.
- Public listings use stable hash `lst_...` IDs, not internal MongoDB ObjectIDs.
- Backward compatibility: Existing properties with `publishToSite` missing/unset should be treated safely (defaults to false or handled without panicking).
- Test-driven development: Write tests before implementations for both backend domain logic and frontend components.

## Review Focus
1. `SoldAt` is null when property status is changed to `SOLD` directly (fallback to `UpdatedAt`).
2. Property transitioned from `SOLD` back to `AVAILABLE` must clear `SoldAt`.
3. Consultant name updated when property consultant changes.
4. Sold/rented properties older than exactly 5 days (120 hours) must be excluded from public API responses.
5. Non-admin consultants should not be able to bypass validation; admins must have one-click toggle in CRM UI.

---

### Task 1: Backend Property Domain & MongoDB Schema Updates

**Files:**
- Modify: `Backend/internal/property/entity.go:230-270`
- Modify: `Backend/internal/property/repository.go:160-210,1240-1285,1380-1425`
- Modify: `Backend/internal/property/dto.go:110-140,240-270,440-475`
- Modify: `Backend/internal/property/mapper.go:130-170`
- Test: `Backend/internal/property/property_publish_test.go`

**Interfaces:**
- Consumes: `Property` struct, `mongoRepository`, `PropertyResponse`
- Produces: `PublishToSite bool`, `SoldAt *time.Time`, `ConsultantName string` fields on `Property`, `PropertyDoc`, `CreatePropertyRequest`, `UpdatePropertyRequest`, and `PropertyResponse`.

- [ ] **Step 1: Write the failing unit test for property entity and mapper fields**

Create `Backend/internal/property/property_publish_test.go`:
```go
package property

import (
	"testing"
	"time"
)

func TestPropertyPublishAndSoldFields(t *testing.T) {
	now := time.Now().UTC()
	p := &Property{
		ID:             "prop_test_1",
		PublishToSite:  true,
		SoldAt:         &now,
		ConsultantName: "علی رضایی",
	}

	resp := ToResponse(p)
	if !resp.PublishToSite {
		t.Fatalf("expected PublishToSite to be true")
	}
	if resp.SoldAt == nil || !resp.SoldAt.Equal(now) {
		t.Fatalf("expected SoldAt to match %v, got %v", now, resp.SoldAt)
	}
	if resp.ConsultantName != "علی رضایی" {
		t.Fatalf("expected ConsultantName to be 'علی رضایی', got %q", resp.ConsultantName)
	}
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `go test -v ./Backend/internal/property -run TestPropertyPublishAndSoldFields`
Expected: FAIL due to unknown fields `PublishToSite`, `SoldAt`, `ConsultantName`.

- [ ] **Step 3: Add fields to Entity, DTO, Repository Doc, and Mapper**

In `Backend/internal/property/entity.go`:
Add `PublishToSite bool`, `SoldAt *time.Time`, `ConsultantName string` to `Property`.

In `Backend/internal/property/dto.go`:
- In `CreatePropertyRequest`: Add `PublishToSite *bool json:"publishToSite"`
- In `UpdatePropertyRequest`: Add `PublishToSite *bool json:"publishToSite"`, `SoldAt *time.Time json:"soldAt"`
- In `PropertyResponse`: Add `PublishToSite bool json:"publishToSite"`, `SoldAt *time.Time json:"soldAt,omitempty"`, `ConsultantName string json:"consultantName,omitempty"`

In `Backend/internal/property/repository.go`:
- Add `PublishToSite bool bson:"publishToSite"`, `SoldAt *time.Time bson:"soldAt,omitempty"`, `ConsultantName string bson:"consultantName,omitempty"` to `PropertyDoc`
- Map to/from `PropertyDoc` in `toDoc` and `toDomain`.

In `Backend/internal/property/mapper.go`:
- Populate `PublishToSite`, `SoldAt`, and `ConsultantName` in `ToResponse`.

- [ ] **Step 4: Run test to verify it passes**

Run: `go test -v ./Backend/internal/property -run TestPropertyPublishAndSoldFields`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add Backend/internal/property/
git commit -m "feat(property): add PublishToSite, SoldAt, and ConsultantName fields"
```

---

### Task 2: Backend Service Logic (Default Publish on Create, SoldAt Tracking, Quick Toggle)

**Files:**
- Modify: `Backend/internal/property/service.go:660-840,990-1040,1310-1340`
- Modify: `Backend/internal/property/handler.go:120-145`
- Test: `Backend/internal/property/service_publish_test.go`

**Interfaces:**
- Consumes: `PropertyService.Create`, `PropertyService.Update`, `UserFinder` or User lookup
- Produces: Default `PublishToSite = true` on creation, `SoldAt` tracking on transition to/from `SOLD`/`RENTED`, `SetPublishToSite(ctx, id, publish)` service method and HTTP route.

- [ ] **Step 1: Write failing tests for service creation default and status transition tracking**

Create `Backend/internal/property/service_publish_test.go`:
```go
package property

import (
	"context"
	"testing"
	"time"
)

func TestCreateProperty_DefaultsPublishToSiteTrue(t *testing.T) {
	// verifies that when req.PublishToSite is nil, the created property has PublishToSite == true
}

func TestUpdateStatus_SetsAndClearsSoldAt(t *testing.T) {
	// verifies transitioning to StatusSold sets SoldAt to approx now;
	// transitioning from StatusSold to StatusAvailable clears SoldAt to nil.
}
```

- [ ] **Step 2: Run test to verify failure**

Run: `go test -v ./Backend/internal/property -run TestCreateProperty_DefaultsPublishToSiteTrue`
Expected: FAIL.

- [ ] **Step 3: Implement creation default, SoldAt tracking, and Toggle method**

In `Backend/internal/property/service.go`:
1. In `Create`:
   - If `req.PublishToSite == nil`, default to `true`. Otherwise use `*req.PublishToSite`.
   - Populate `p.ConsultantName` using the consultant user profile.
2. In `Update` and `SetStatusInternal`:
   - If status changes to `StatusSold` or `StatusRented`, set `SoldAt = &now`.
   - If status changes from `StatusSold`/`StatusRented` to any active status (`StatusAvailable`, etc.), set `SoldAt = nil`.
   - If `req.PublishToSite != nil`, update `p.PublishToSite = *req.PublishToSite`.
3. Add `TogglePublishToSite(ctx context.Context, id string, publish bool) (*PropertyResponse, error)` method to `Service`.

In `Backend/internal/property/handler.go`:
Add `TogglePublishToSite(c echo.Context) error` handler for `PATCH /properties/:id/publish-to-site`.
Register the route in `Backend/cmd/api/bootstrap/routes.go`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `go test -v ./Backend/internal/property -run "TestCreateProperty|TestUpdateStatus"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add Backend/internal/property/ Backend/cmd/api/bootstrap/routes.go
git commit -m "feat(property): enforce default publishToSite and auto-track soldAt"
```

---

### Task 3: Public Listing 5-Day Window & Auto-Inclusion of Published Properties

**Files:**
- Modify: `Backend/internal/landing/public_listing.go:85-115,240-270`
- Modify: `Backend/internal/landing/resolve_featured.go:25-85`
- Modify: `Backend/internal/landing/entity.go:165-215`
- Test: `Backend/internal/landing/public_listing_test.go`
- Test: `Backend/internal/landing/public_sold_window_test.go`

**Interfaces:**
- Consumes: `Property.PublishToSite`, `Property.SoldAt`, `Property.ConsultantName`, `PropertyFinder`
- Produces: `isPubliclyListable(p *property.Property) bool` with 5-day sold window, `FeaturedPropertyItem.ConsultantName`, `FeaturedPropertyItem.IsSold`, `FeaturedPropertyItem.SoldAt`.

- [ ] **Step 1: Write failing tests for 5-day sold window and consultant attribution**

Create `Backend/internal/landing/public_sold_window_test.go`:
```go
package landing

import (
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/property"
)

func TestIsPubliclyListable_SoldUnder5Days(t *testing.T) {
	now := time.Now().UTC()
	fourDaysAgo := now.Add(-4 * 24 * time.Hour)
	p := &property.Property{
		Status:        property.StatusSold,
		PublishToSite: true,
		SoldAt:        &fourDaysAgo,
	}
	if !isPubliclyListable(p) {
		t.Fatalf("expected sold property under 5 days to be publicly listable")
	}
}

func TestIsPubliclyListable_SoldOver5Days(t *testing.T) {
	now := time.Now().UTC()
	sixDaysAgo := now.Add(-6 * 24 * time.Hour)
	p := &property.Property{
		Status:        property.StatusSold,
		PublishToSite: true,
		SoldAt:        &sixDaysAgo,
	}
	if isPubliclyListable(p) {
		t.Fatalf("expected sold property over 5 days NOT to be publicly listable")
	}
}

func TestIsPubliclyListable_PublishToSiteFalse(t *testing.T) {
	p := &property.Property{
		Status:        property.StatusAvailable,
		PublishToSite: false,
	}
	if isPubliclyListable(p) {
		t.Fatalf("expected property with PublishToSite=false NOT to be publicly listable")
	}
}
```

- [ ] **Step 2: Run tests to verify failure**

Run: `go test -v ./Backend/internal/landing -run "TestIsPubliclyListable_Sold"`
Expected: FAIL.

- [ ] **Step 3: Implement `isPubliclyListable` rules and projection**

In `Backend/internal/landing/public_listing.go`:
```go
func isPubliclyListable(p *property.Property) bool {
	if p == nil || !p.PublishToSite {
		return false
	}
	switch p.Status {
	case property.StatusArchived, property.StatusDraft:
		return false
	case property.StatusSold, property.StatusRented:
		refTime := p.SoldAt
		if refTime == nil {
			refTime = &p.UpdatedAt
		}
		return time.Since(*refTime) <= 5*24*time.Hour
	default:
		return true
	}
}
```

In `Backend/internal/landing/entity.go`:
Add fields to `FeaturedPropertyItem`:
- `ConsultantName string json:"consultantName,omitempty"`
- `IsSold bool json:"isSold,omitempty"`
- `SoldAt *time.Time json:"soldAt,omitempty"`

In `Backend/internal/landing/resolve_featured.go`:
- Populate `ConsultantName`, `IsSold`, `SoldAt` in `propertyToFeaturedItem`.
- In `resolveFeaturedItems`: Also include published properties (`publishToSite == true && isPubliclyListable(p)`) that are not already in `f.Listings`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `go test -v ./Backend/internal/landing -run "TestIsPubliclyListable"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add Backend/internal/landing/
git commit -m "feat(landing): implement 5-day sold window and consultant attribution"
```

---

### Task 4: Frontend Types, Schema, and Property Wizard Switch

**Files:**
- Modify: `Frontend/src/types/index.ts:1250-1280,1460-1510`
- Modify: `Frontend/src/modules/properties/property-schema.ts:375-395,1630-1650,1815-1835,2130-2140`
- Modify: `Frontend/src/modules/properties/wizard/steps/basic-info-step.tsx` or `details-step.tsx`
- Test: `Frontend/src/modules/properties/property-schema.test.ts`

**Interfaces:**
- Consumes: `Property`, `LandingFeaturedProperty`
- Produces: `publishToSite: boolean` on property models and wizard form with default `true`.

- [ ] **Step 1: Write failing test for schema defaults**

In `Frontend/src/modules/properties/property-schema.test.ts` (or create if needed):
Verify that default property values have `publishToSite === true`.

- [ ] **Step 2: Run test to verify failure**

Run: `npm --prefix Frontend test property-schema`
Expected: FAIL.

- [ ] **Step 3: Update TypeScript types and Zod schema**

- In `Frontend/src/types/index.ts`:
  Add `publishToSite?: boolean`, `soldAt?: string`, `consultantName?: string` to `Property`.
  Add `consultantName?: string`, `isSold?: boolean`, `soldAt?: string` to `LandingFeaturedProperty`.
- In `Frontend/src/modules/properties/property-schema.ts`:
  Add `publishToSite: z.boolean().default(true)`.
- In property wizard:
  Add a clear Switch/Toggle component: «انتشار در سایت عمومی» with helper text: «فایل به صورت خودکار در وب‌سایت عمومی نمایش داده می‌شود».

- [ ] **Step 4: Run tests to verify passing**

Run: `npm --prefix Frontend test property-schema`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add Frontend/src/types/index.ts Frontend/src/modules/properties/
git commit -m "feat(frontend): add publishToSite to property schema and wizard"
```

---

### Task 5: Admin Panel Quick Toggle in Properties Table & Details

**Files:**
- Modify: `Frontend/src/services/property-service.ts`
- Modify: `Frontend/src/modules/properties/property-card.tsx`
- Modify: `Frontend/src/app/(dashboard)/properties/page.tsx`
- Modify: `Frontend/src/app/(dashboard)/properties/[id]/page.tsx`

**Interfaces:**
- Consumes: `propertyService.togglePublishToSite(id, publish)`
- Produces: Quick toggle switch / badge in admin property table and property details page with instant feedback toast.

- [ ] **Step 1: Add service method for togglePublishToSite**

In `Frontend/src/services/property-service.ts`:
```typescript
export async function togglePropertyPublishToSite(id: string, publishToSite: boolean): Promise<Property> {
  return apiRequest<Property>(`/api/v1/properties/${encodeURIComponent(id)}/publish-to-site`, {
    method: "PATCH",
    body: { publishToSite },
  });
}
```

- [ ] **Step 2: Add toggle UI in property card / table row**

In `property-card.tsx` or property table:
Add a clickable Badge or Switch with Globe icon:
- Green / active badge: «در سایت»
- Muted / inactive badge: «عدم انتشار»
- Clicking toggles state via `togglePropertyPublishToSite`, shows toast notification, and updates local state.

- [ ] **Step 3: Add toggle in property detail page**

In `Frontend/src/app/(dashboard)/properties/[id]/page.tsx`:
Add a section or header action for «وضعیت انتشار در سایت عمومی» with Switch.

- [ ] **Step 4: Verify visually and run linter/typecheck**

Run: `npm --prefix Frontend run typecheck`
Expected: PASS with 0 errors.

- [ ] **Step 5: Commit**

```bash
git add Frontend/src/services/property-service.ts Frontend/src/modules/properties/ Frontend/src/app/\(dashboard\)/properties/
git commit -m "feat(frontend): add quick publish toggle in admin properties views"
```

---

### Task 6: Public Website Display (Consultant Name & Sold Badge)

**Files:**
- Modify: `Frontend/src/components/landing/mockup/property-card.tsx`
- Modify: `Frontend/src/components/landing/property-detail-view.tsx`
- Modify: `Frontend/src/lib/landing-listing.ts`

**Interfaces:**
- Consumes: `property.consultantName`, `property.isSold`, `property.status`
- Produces:
  1. Consultant name badge on cards and detail view («مشاور: [نام مشاور]»).
  2. Distinct «فروخته شد» or «اجاره رفت» badge on cards when `isSold` is true.

- [ ] **Step 1: Update PropertyCard to render Consultant and Sold badge**

In `Frontend/src/components/landing/mockup/property-card.tsx`:
- If `property.isSold` or `property.status === "SOLD"`:
  Render prominent badge: «فروخته شد» (or «اجاره رفت» for rent) with amber/rose accent.
- In card footer or meta section:
  If `property.consultantName`, render:
  `<span className="text-xs text-muted-foreground flex items-center gap-1"><UserIcon className="h-3.5 w-3.5" /> مشاور: {property.consultantName}</span>`.

- [ ] **Step 2: Update PropertyDetailView to render Consultant and Sold banner**

In `Frontend/src/components/landing/property-detail-view.tsx`:
- Show a prominent notification banner if the property is sold: «این ملک واگذار گردیده و به زودی از سایت برداشته خواهد شد.»
- In the agent / consultant section: display the assigned consultant's name with title «مشاور پرونده».

- [ ] **Step 3: Run frontend build and tests**

Run: `npm --prefix Frontend run build`
Expected: Build succeeds with no errors.

- [ ] **Step 4: Commit**

```bash
git add Frontend/src/components/landing/ Frontend/src/lib/landing-listing.ts
git commit -m "feat(public): display consultant name and 5-day sold badge on site"
```

---

### Task 7: End-to-End Verification & Sanity Test

**Files:**
- Test all components end-to-end.

- [ ] **Step 1: Run full Backend test suite**

Run: `cd Backend && go test ./...`
Expected: All tests pass.

- [ ] **Step 2: Run full Frontend test suite & typecheck**

Run: `npm --prefix Frontend run typecheck && npm --prefix Frontend test`
Expected: All tests pass with zero type errors.

- [ ] **Step 3: Verification commit**

```bash
git status
```
Ensure working tree is clean.
