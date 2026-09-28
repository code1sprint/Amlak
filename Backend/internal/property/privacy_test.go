package property

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

func TestCanFullManageProperty(t *testing.T) {
	const consultantID = "c-1"

	tests := []struct {
		name     string
		viewerID string
		role     string
		want     bool
	}{
		{name: "super admin", viewerID: "other", role: "SUPER_ADMIN", want: true},
		{name: "manager", viewerID: "other", role: "MANAGER", want: true},
		{name: "assigned consultant", viewerID: consultantID, role: "CONSULTANT", want: true},
		{name: "other consultant", viewerID: "c-2", role: "CONSULTANT", want: false},
		{name: "assistant", viewerID: "a-1", role: "ASSISTANT", want: false},
		{name: "empty viewer", viewerID: "", role: "CONSULTANT", want: false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := CanFullManageProperty(tt.viewerID, tt.role, consultantID)
			if got != tt.want {
				t.Fatalf("CanFullManageProperty(%q,%q,%q)=%v want %v", tt.viewerID, tt.role, consultantID, got, tt.want)
			}
		})
	}
}

func TestCanManageProperty_AgencyTeam(t *testing.T) {
	agency := PropertyAccess{
		ConsultantID:   "c-1",
		FileOwnership:  FileOwnershipAgency,
		IsConfidential: false,
		FollowerIDs:    []string{"c-1", "c-2"},
	}

	if !CanManageProperty("c-2", "CONSULTANT", agency) {
		t.Fatal("agency team member should manage")
	}
	if CanManageProperty("c-3", "CONSULTANT", agency) {
		t.Fatal("non-team consultant should not manage agency file")
	}
	if !CanManageProperty("c-1", "CONSULTANT", agency) {
		t.Fatal("primary consultant should manage")
	}
	if !CanManageProperty("mgr", "MANAGER", agency) {
		t.Fatal("manager should manage")
	}
}

func TestCanManageProperty_Personal(t *testing.T) {
	personal := PropertyAccess{
		ConsultantID:  "c-1",
		FileOwnership: FileOwnershipConsultant,
		FollowerIDs:   []string{"c-2"},
	}
	if CanManageProperty("c-2", "CONSULTANT", personal) {
		t.Fatal("team list must not grant manage on personal files")
	}
	if !CanManageProperty("c-1", "CONSULTANT", personal) {
		t.Fatal("assigned consultant should manage personal file")
	}
	if !CanManageProperty("mgr", "MANAGER", personal) {
		t.Fatal("manager should manage personal file")
	}
}

func TestCanViewProperty_OfficeWide(t *testing.T) {
	legacyHidden := PropertyAccess{
		ConsultantID:   "c-1",
		IsConfidential: true,
	}
	if !CanViewProperty("c-2", "CONSULTANT", legacyHidden) {
		t.Fatal("legacy confidential flag must not hide listings")
	}
	if !CanViewProperty("anyone", "CONSULTANT", PropertyAccess{ConsultantID: "c-1"}) {
		t.Fatal("listings should be visible office-wide")
	}
}

func TestNormalizeOwnershipRules(t *testing.T) {
	own, conf, followers := NormalizeOwnershipRules(FileOwnershipAgency, true, "c-1", []string{"c-2"})
	if own != FileOwnershipAgency || conf {
		t.Fatalf("legacy confidential must not force personal: %q %v %v", own, conf, followers)
	}
	if len(followers) != 2 || followers[0] != "c-2" || followers[1] != "c-1" {
		t.Fatalf("agency must include consultant in team: %v", followers)
	}

	own, conf, followers = NormalizeOwnershipRules(FileOwnershipAgency, false, "c-1", []string{"c-2"})
	if own != FileOwnershipAgency || conf {
		t.Fatalf("agency should stay non-confidential: %q %v", own, conf)
	}
	if len(followers) != 2 || followers[0] != "c-2" || followers[1] != "c-1" {
		t.Fatalf("agency must include consultant in team: %v", followers)
	}

	own, conf, followers = NormalizeOwnershipRules(FileOwnershipConsultant, false, "c-1", []string{"c-2"})
	if own != FileOwnershipConsultant || conf || followers != nil {
		t.Fatalf("personal should clear team: %q %v %v", own, conf, followers)
	}
}

func TestApplyOwnerPhonePrivacy_SetsCanManageFlags(t *testing.T) {
	agency := &PropertyResponse{
		ConsultantID:  "c-1",
		FileOwnership: FileOwnershipAgency,
		FollowerIDs:   []string{"c-1", "c-2"},
		PrivateNotes:  "secret",
		OwnerMobile:   "09120000000",
	}
	ApplyOwnerPhonePrivacy(agency, "c-2", "CONSULTANT")
	if !agency.CanManage {
		t.Fatal("team member should canManage")
	}
	if agency.CanFullManage {
		t.Fatal("team member should not canFullManage")
	}
	if agency.PrivateNotes != "" || agency.OwnerMobile != "" {
		t.Fatal("private fields should be redacted for team member")
	}

	ok := &PropertyResponse{
		ConsultantID:  "c-1",
		FileOwnership: FileOwnershipConsultant,
		PrivateNotes:  "secret",
		OwnerMobile:   "09120000000",
	}
	ApplyOwnerPhonePrivacy(ok, "c-1", "CONSULTANT")
	if !ok.CanManage || !ok.CanFullManage {
		t.Fatal("assigned consultant should full manage")
	}
	if ok.PrivateNotes != "secret" {
		t.Fatal("private notes should remain for owner")
	}

	other := &PropertyResponse{
		ConsultantID:  "c-1",
		FileOwnership: FileOwnershipConsultant,
		PrivateNotes:  "secret",
		OwnerMobile:   "09120000000",
	}
	ApplyOwnerPhonePrivacy(other, "c-2", "CONSULTANT")
	if other.CanManage || other.CanFullManage {
		t.Fatal("other consultant should not manage personal file")
	}
}

func TestLimitedUpdateForbiddenFields(t *testing.T) {
	existing := &Property{
		ConsultantID:   "c-1",
		FileOwnership:  FileOwnershipAgency,
		IsConfidential: false,
		OwnerMobile:    "09120000000",
		PrivateNotes:   "secret",
		FollowerIDs:    []string{"c-1", "c-2"},
	}

	newConsultant := "c-9"
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{ConsultantID: &newConsultant}, existing); err == nil {
		t.Fatal("changing consultantId should be forbidden")
	}
	notes := "x"
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{PrivateNotes: &notes}, existing); err == nil {
		t.Fatal("privateNotes change should be forbidden")
	}
	emptyNotes := ""
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{PrivateNotes: &emptyNotes}, existing); err != nil {
		t.Fatalf("empty redacted privateNotes should be allowed: %v", err)
	}
	mobile := "09121111111"
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{OwnerMobile: &mobile}, existing); err == nil {
		t.Fatal("ownerMobile change should be forbidden")
	}
	emptyMobile := ""
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{OwnerMobile: &emptyMobile}, existing); err != nil {
		t.Fatalf("empty redacted ownerMobile should be allowed: %v", err)
	}
	sameTeam := []string{"c-2", "c-1"}
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{FollowerIDs: sameTeam}, existing); err != nil {
		t.Fatalf("unchanged team list should be allowed: %v", err)
	}
	changedTeam := []string{"c-1", "c-3"}
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{FollowerIDs: changedTeam}, existing); err == nil {
		t.Fatal("changing team list should be forbidden")
	}
	price := 1.0
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{Price: &price}, existing); err != nil {
		t.Fatalf("price update should be allowed: %v", err)
	}
}

func TestVerifyOwnerMobileProof(t *testing.T) {
	const stored = "09121112233"

	t.Run("empty entered", func(t *testing.T) {
		err := verifyOwnerMobileProof("", stored)
		if err == nil {
			t.Fatal("expected error")
		}
		var app *errormap.AppError
		if !errors.As(err, &app) || app.Code != 400 {
			t.Fatalf("want 400 AppError, got %v", err)
		}
		if !strings.Contains(app.Message, "ownerMobile is required") {
			t.Fatalf("message=%q", app.Message)
		}
		if strings.Contains(app.Message, stored) {
			t.Fatal("must not leak stored mobile")
		}
	})

	t.Run("wrong mobile", func(t *testing.T) {
		err := verifyOwnerMobileProof("09129998877", stored)
		if err == nil {
			t.Fatal("expected error")
		}
		var app *errormap.AppError
		if !errors.As(err, &app) || app.Code != 400 {
			t.Fatalf("want 400 AppError, got %v", err)
		}
		if app.Message != "owner mobile does not match" {
			t.Fatalf("message=%q", app.Message)
		}
		if strings.Contains(app.Message, stored) {
			t.Fatal("must not leak stored mobile")
		}
	})

	t.Run("matching mobile normalized", func(t *testing.T) {
		if err := verifyOwnerMobileProof("+98 912 111 2233", stored); err != nil {
			t.Fatalf("expected match: %v", err)
		}
	})
}

func TestApplyLinkedOwnerContact_Restricted(t *testing.T) {
	const storedMobile = "09121112233"

	t.Run("empty mobile fails without backfill", func(t *testing.T) {
		req := &CreatePropertyRequest{OwnerName: "Ali"}
		err := applyLinkedOwnerContact(false, "Ali", storedMobile, req)
		if err == nil {
			t.Fatal("expected error")
		}
		if req.OwnerMobile == storedMobile {
			t.Fatal("must not backfill restricted mobile")
		}
		if req.OwnerMobile != "" {
			t.Fatalf("mobile should stay empty, got %q", req.OwnerMobile)
		}
	})

	t.Run("wrong mobile fails", func(t *testing.T) {
		req := &CreatePropertyRequest{OwnerMobile: "09120000000"}
		err := applyLinkedOwnerContact(false, "Ali", storedMobile, req)
		if err == nil {
			t.Fatal("expected error")
		}
		var app *errormap.AppError
		if !errors.As(err, &app) || app.Message != "owner mobile does not match" {
			t.Fatalf("got %v", err)
		}
	})

	t.Run("matching mobile succeeds and normalizes", func(t *testing.T) {
		req := &CreatePropertyRequest{OwnerMobile: "9121112233"}
		if err := applyLinkedOwnerContact(false, "Ali", storedMobile, req); err != nil {
			t.Fatalf("expected success: %v", err)
		}
		if req.OwnerMobile != storedMobile {
			t.Fatalf("got mobile %q want %q", req.OwnerMobile, storedMobile)
		}
		if req.OwnerName != "Ali" {
			t.Fatalf("name should fill from customer when empty, got %q", req.OwnerName)
		}
	})

	t.Run("fills name when restricted", func(t *testing.T) {
		req := &CreatePropertyRequest{OwnerMobile: storedMobile}
		if err := applyLinkedOwnerContact(false, "Owner Name", storedMobile, req); err != nil {
			t.Fatal(err)
		}
		if req.OwnerName != "Owner Name" {
			t.Fatalf("got name %q", req.OwnerName)
		}
	})
}

func TestApplyLinkedOwnerContact_Unrestricted(t *testing.T) {
	const storedMobile = "09121112233"

	t.Run("empty mobile backfills", func(t *testing.T) {
		req := &CreatePropertyRequest{}
		if err := applyLinkedOwnerContact(true, "Sara", storedMobile, req); err != nil {
			t.Fatal(err)
		}
		if req.OwnerName != "Sara" || req.OwnerMobile != storedMobile {
			t.Fatalf("got name=%q mobile=%q", req.OwnerName, req.OwnerMobile)
		}
	})

	t.Run("provided mobile kept", func(t *testing.T) {
		req := &CreatePropertyRequest{OwnerName: "X", OwnerMobile: "09123334455"}
		if err := applyLinkedOwnerContact(true, "Sara", storedMobile, req); err != nil {
			t.Fatal(err)
		}
		if req.OwnerName != "X" || req.OwnerMobile != "09123334455" {
			t.Fatalf("got name=%q mobile=%q", req.OwnerName, req.OwnerMobile)
		}
	})
}

func TestApplyLinkedOwnerContact_ManagerUnrestrictedPath(t *testing.T) {
	// Managers use canView=true via CanViewOwnerContact; exercise the fill path.
	req := &CreatePropertyRequest{}
	if err := applyLinkedOwnerContact(true, "Mgr Owner", "09124445566", req); err != nil {
		t.Fatal(err)
	}
	if req.OwnerMobile != "09124445566" {
		t.Fatalf("manager path should backfill, got %q", req.OwnerMobile)
	}
}

type stubOwnerConsultants struct {
	Repository
	ids []string
}

func (s stubOwnerConsultants) DistinctConsultantIDsByOwner(context.Context, string) ([]string, error) {
	if s.ids == nil {
		return []string{}, nil
	}
	return append([]string(nil), s.ids...), nil
}

type stubOwnerContact struct {
	name     string
	mobile   string
	assignee string
}

func (s stubOwnerContact) GetByID(context.Context, string) (*customer.CustomerResponse, error) {
	return &customer.CustomerResponse{Name: s.name, AssignedConsultantID: s.assignee}, nil
}

func (s stubOwnerContact) GetOwnerContact(context.Context, string) (string, string, string, error) {
	return s.name, s.mobile, s.assignee, nil
}

func consultantCtx(userID, role string) context.Context {
	return requestctx.WithUserRole(requestctx.WithUserID(context.Background(), userID), role)
}

func assertNoMobileLeak(t *testing.T, err error, stored string) {
	t.Helper()
	if err == nil {
		t.Fatal("expected error")
	}
	var app *errormap.AppError
	if !errors.As(err, &app) || app.Code != 400 {
		t.Fatalf("want 400 AppError, got %v", err)
	}
	if strings.Contains(app.Message, stored) || strings.Contains(err.Error(), stored) {
		t.Fatalf("error leaked stored mobile: message=%q err=%q", app.Message, err.Error())
	}
}

func TestFillOwnerFromCustomer_RestrictedBuyer(t *testing.T) {
	const stored = "09121112233"
	svc := &service{
		repo: stubOwnerConsultants{},
		customers: stubOwnerContact{
			name:     "Buyer",
			mobile:   stored,
			assignee: "consultant-x",
		},
	}
	ctx := consultantCtx("consultant-y", "CONSULTANT")

	t.Run("empty mobile fails without backfill", func(t *testing.T) {
		req := &CreatePropertyRequest{OwnerName: "Buyer"}
		err := svc.fillOwnerFromCustomer(ctx, "cust-1", req)
		assertNoMobileLeak(t, err, stored)
		if req.OwnerMobile != "" {
			t.Fatalf("must not backfill, got %q", req.OwnerMobile)
		}
		var app *errormap.AppError
		if !errors.As(err, &app) || !strings.Contains(app.Message, "ownerMobile is required") {
			t.Fatalf("message=%v", err)
		}
	})

	t.Run("wrong mobile fails", func(t *testing.T) {
		req := &CreatePropertyRequest{OwnerMobile: "09120000000"}
		err := svc.fillOwnerFromCustomer(ctx, "cust-1", req)
		assertNoMobileLeak(t, err, stored)
		var app *errormap.AppError
		if !errors.As(err, &app) || app.Message != "owner mobile does not match" {
			t.Fatalf("got %v", err)
		}
		if req.OwnerMobile == stored {
			t.Fatal("must not replace typed mobile with the stored number")
		}
	})

	t.Run("matching mobile succeeds", func(t *testing.T) {
		req := &CreatePropertyRequest{OwnerMobile: "9121112233"}
		if err := svc.fillOwnerFromCustomer(ctx, "cust-1", req); err != nil {
			t.Fatal(err)
		}
		if req.OwnerMobile != stored {
			t.Fatalf("got %q want normalized stored mobile", req.OwnerMobile)
		}
		if req.OwnerName != "Buyer" {
			t.Fatalf("name=%q", req.OwnerName)
		}
	})
}

func TestFillOwnerFromCustomer_AssigneeBackfills(t *testing.T) {
	const stored = "09121112233"
	svc := &service{
		repo: stubOwnerConsultants{},
		customers: stubOwnerContact{
			name:     "Buyer",
			mobile:   stored,
			assignee: "consultant-x",
		},
	}
	req := &CreatePropertyRequest{}
	if err := svc.fillOwnerFromCustomer(consultantCtx("consultant-x", "CONSULTANT"), "cust-1", req); err != nil {
		t.Fatal(err)
	}
	if req.OwnerName != "Buyer" || req.OwnerMobile != stored {
		t.Fatalf("assignee should backfill, got name=%q mobile=%q", req.OwnerName, req.OwnerMobile)
	}
}

func TestFillOwnerFromCustomer_UnassignedConsultantNoBackfill(t *testing.T) {
	const stored = "09123334455"
	svc := &service{
		repo:      stubOwnerConsultants{},
		customers: stubOwnerContact{name: "Walk-in", mobile: stored, assignee: ""},
	}
	req := &CreatePropertyRequest{}
	err := svc.fillOwnerFromCustomer(consultantCtx("consultant-y", "CONSULTANT"), "cust-1", req)
	assertNoMobileLeak(t, err, stored)
	if req.OwnerMobile != "" {
		t.Fatalf("unassigned customer must not backfill for a consultant, got %q", req.OwnerMobile)
	}
}

func TestFillOwnerFromCustomer_ManagerBackfillsUnassigned(t *testing.T) {
	const stored = "09123334455"
	svc := &service{
		repo:      stubOwnerConsultants{},
		customers: stubOwnerContact{name: "Walk-in", mobile: stored},
	}
	req := &CreatePropertyRequest{}
	if err := svc.fillOwnerFromCustomer(consultantCtx("m-1", "MANAGER"), "cust-1", req); err != nil {
		t.Fatal(err)
	}
	if req.OwnerMobile != stored {
		t.Fatalf("manager should backfill, got %q", req.OwnerMobile)
	}
}

func TestFillOwnerFromCustomer_ListingConsultantVsOther(t *testing.T) {
	const stored = "09124445566"
	svc := &service{
		repo: stubOwnerConsultants{ids: []string{"consultant-x"}},
		customers: stubOwnerContact{
			name:     "Owner",
			mobile:   stored,
			assignee: "someone-else",
		},
	}

	other := &CreatePropertyRequest{}
	err := svc.fillOwnerFromCustomer(consultantCtx("consultant-y", "CONSULTANT"), "cust-1", other)
	assertNoMobileLeak(t, err, stored)
	if other.OwnerMobile != "" {
		t.Fatalf("non-listing consultant must not backfill, got %q", other.OwnerMobile)
	}

	listed := &CreatePropertyRequest{}
	if err := svc.fillOwnerFromCustomer(consultantCtx("consultant-x", "CONSULTANT"), "cust-1", listed); err != nil {
		t.Fatal(err)
	}
	if listed.OwnerMobile != stored {
		t.Fatalf("listing consultant should backfill, got %q", listed.OwnerMobile)
	}
}

func TestRequireOwnerLinkProof_RestrictedBuyer(t *testing.T) {
	const stored = "09121112233"
	svc := &service{
		repo: stubOwnerConsultants{},
		customers: stubOwnerContact{
			name:     "Buyer",
			mobile:   stored,
			assignee: "consultant-x",
		},
	}
	ctx := consultantCtx("consultant-y", "CONSULTANT")

	err := svc.requireOwnerLinkProof(ctx, "cust-1", "")
	assertNoMobileLeak(t, err, stored)

	err = svc.requireOwnerLinkProof(ctx, "cust-1", "09120000000")
	assertNoMobileLeak(t, err, stored)

	if err := svc.requireOwnerLinkProof(ctx, "cust-1", stored); err != nil {
		t.Fatal(err)
	}
	if err := svc.requireOwnerLinkProof(consultantCtx("consultant-x", "CONSULTANT"), "cust-1", ""); err != nil {
		t.Fatalf("assignee should skip proof: %v", err)
	}
}
