package customer

import "testing"

func TestCanViewOwnerContact(t *testing.T) {
	listing := []string{"c-1", "c-9"}

	tests := []struct {
		name     string
		vid      string
		role     string
		assignee string
		ids      []string
		want     bool
	}{
		{name: "buyer other consultant", vid: "c-2", role: "CONSULTANT", assignee: "c-1", ids: nil, want: false},
		{name: "buyer assignee", vid: "c-1", role: "CONSULTANT", assignee: "c-1", ids: nil, want: true},
		{name: "buyer manager", vid: "m-1", role: "MANAGER", assignee: "c-1", ids: nil, want: true},
		{name: "buyer super admin", vid: "s-1", role: "SUPER_ADMIN", assignee: "c-1", ids: nil, want: true},
		{name: "unassigned consultant", vid: "c-2", role: "CONSULTANT", assignee: "", ids: nil, want: false},
		{name: "unassigned manager", vid: "m-1", role: "MANAGER", assignee: "", ids: nil, want: true},
		{name: "unassigned super admin", vid: "s-1", role: "SUPER_ADMIN", assignee: "  ", ids: nil, want: true},
		{name: "owner listed by other", vid: "c-2", role: "CONSULTANT", assignee: "c-9", ids: listing, want: false},
		{name: "owner listing consultant", vid: "c-1", role: "CONSULTANT", assignee: "c-9", ids: listing, want: true},
		{name: "assignee not on listing", vid: "c-9", role: "CONSULTANT", assignee: "c-9", ids: []string{"c-1"}, want: true},
		{name: "whitespace assignee does not match", vid: "c-1", role: "CONSULTANT", assignee: "  ", ids: nil, want: false},
		{name: "empty viewer", vid: "", role: "CONSULTANT", assignee: "", ids: nil, want: false},
		{name: "assistant not assignee", vid: "a-1", role: "ASSISTANT", assignee: "c-1", ids: nil, want: false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := CanViewOwnerContact(tt.vid, tt.role, tt.assignee, tt.ids)
			if got != tt.want {
				t.Fatalf("got %v want %v", got, tt.want)
			}
		})
	}
}

func TestApplyContactPrivacy_RedactsSensitiveFields(t *testing.T) {
	resp := &CustomerResponse{
		Name:                 "Buyer",
		Phone:                "021111",
		Mobile:               "09121111111",
		Email:                "a@b.com",
		NationalCode:         "001",
		Notes:                "secret",
		AssignedConsultantID: "owner-agent",
	}
	applyContactPrivacy(resp, "other", "CONSULTANT", nil)
	if !resp.ContactRestricted {
		t.Fatal("expected restricted")
	}
	if resp.MaskedMobile != "0912***1111" {
		t.Fatalf("expected masked mobile 0912***1111, got %q", resp.MaskedMobile)
	}
	if resp.Phone != "" || resp.Mobile != "" || resp.Email != "" || resp.NationalCode != "" || resp.Notes != "" {
		t.Fatalf("sensitive fields not cleared: %+v", resp)
	}
	if resp.Name != "Buyer" {
		t.Fatal("name should remain visible")
	}
	if resp.AssignedConsultantID != "owner-agent" {
		t.Fatal("assignee should remain visible")
	}
}

func TestApplyContactPrivacy_AssigneeSeesContact(t *testing.T) {
	resp := &CustomerResponse{
		Name:                 "Buyer",
		Mobile:               "09121111111",
		Notes:                "secret",
		AssignedConsultantID: "c-1",
	}
	applyContactPrivacy(resp, "c-1", "CONSULTANT", nil)
	if resp.ContactRestricted {
		t.Fatal("assignee should see contact")
	}
	if resp.Mobile != "09121111111" || resp.Notes != "secret" {
		t.Fatalf("contact cleared for assignee: %+v", resp)
	}
}

func TestApplyContactPrivacy_UnassignedConsultant(t *testing.T) {
	resp := &CustomerResponse{
		Name:   "Walk-in",
		Mobile: "09120000000",
		Email:  "a@b.com",
	}
	applyContactPrivacy(resp, "c-2", "CONSULTANT", nil)
	if !resp.ContactRestricted || resp.Mobile != "" || resp.Email != "" {
		t.Fatalf("unassigned customer should be restricted for consultants: %+v", resp)
	}
	if resp.Name != "Walk-in" {
		t.Fatal("name should remain visible")
	}
}

func TestApplyContactPrivacy_ManagerSeesUnassigned(t *testing.T) {
	resp := &CustomerResponse{
		Name:   "Walk-in",
		Mobile: "09120000000",
	}
	applyContactPrivacy(resp, "m-1", "MANAGER", nil)
	if resp.ContactRestricted || resp.Mobile != "09120000000" {
		t.Fatalf("manager should see unassigned contact: %+v", resp)
	}
}

func TestApplyContactPrivacy_ListingConsultantStillSees(t *testing.T) {
	resp := &CustomerResponse{
		Name:                 "Owner",
		Mobile:               "09121111111",
		AssignedConsultantID: "someone-else",
	}
	applyContactPrivacy(resp, "c-1", "CONSULTANT", []string{"c-1"})
	if resp.ContactRestricted || resp.Mobile != "09121111111" {
		t.Fatalf("listing consultant should see contact: %+v", resp)
	}
}
