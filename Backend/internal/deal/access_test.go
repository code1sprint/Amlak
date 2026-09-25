package deal

import (
	"testing"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

func TestCanViewDeal(t *testing.T) {
	if !CanViewDeal("u1", "MANAGER", "u2", nil) {
		t.Fatal("manager should see any deal")
	}
	if !CanViewDeal("u1", "CONSULTANT", "u1", nil) {
		t.Fatal("primary should see deal")
	}
	if !CanViewDeal("u2", "CONSULTANT", "u1", []string{"u2"}) {
		t.Fatal("collaborator should see deal")
	}
	if CanViewDeal("u3", "CONSULTANT", "u1", []string{"u2"}) {
		t.Fatal("outsider must not see deal")
	}
	if CanViewDeal("u3", "ASSISTANT", "u1", nil) {
		t.Fatal("assistant outsider must not see deal")
	}
}

func TestCanOperateDealOnListing(t *testing.T) {
	if !CanOperateDealOnListing("owner", "CONSULTANT", "owner") {
		t.Fatal("listing consultant may operate")
	}
	if CanOperateDealOnListing("teammate", "CONSULTANT", "owner") {
		t.Fatal("agency teammate must not create or close on this listing")
	}
	if CanOperateDealOnListing("owner", "CONSULTANT", "") {
		t.Fatal("empty listing consultant must deny non-managers")
	}
	if !CanOperateDealOnListing("mgr", "MANAGER", "owner") {
		t.Fatal("manager may operate on any listing")
	}
	if !CanOperateDealOnListing("sa", "SUPER_ADMIN", "owner") {
		t.Fatal("super admin may operate on any listing")
	}
}

func TestCanEditCollaborators(t *testing.T) {
	if !CanEditCollaborators("u1", "MANAGER", "u2") {
		t.Fatal("manager may edit collaborators")
	}
	if !CanEditCollaborators("u1", "CONSULTANT", "u1") {
		t.Fatal("primary may edit collaborators")
	}
	if CanEditCollaborators("u2", "CONSULTANT", "u1") {
		t.Fatal("collaborator must not edit collaborators list")
	}
}

func TestErrDealListingForbiddenStatus(t *testing.T) {
	err := errDealListingForbidden()
	if err == nil {
		t.Fatal("expected error")
	}
	mapped := errormap.Map(err)
	if mapped.Code != 403 {
		t.Fatalf("want 403, got %d", mapped.Code)
	}
	if mapped.Message != "only the listing consultant can create or close a deal on this property" {
		t.Fatalf("unexpected message %q", mapped.Message)
	}
}

func TestErrDealForbiddenStatus(t *testing.T) {
	err := errDealForbidden()
	if err == nil {
		t.Fatal("expected error")
	}
	mapped := errormap.Map(err)
	if mapped.Code != 403 {
		t.Fatalf("want 403, got %d", mapped.Code)
	}
}
