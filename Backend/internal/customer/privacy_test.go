package customer

import "testing"

func TestCanViewOwnerContact(t *testing.T) {
	ids := []string{"c-1", "c-9"}

	tests := []struct {
		name string
		vid  string
		role string
		ids  []string
		want bool
	}{
		{name: "not an owner", vid: "x", role: "CONSULTANT", ids: nil, want: true},
		{name: "super admin", vid: "x", role: "SUPER_ADMIN", ids: ids, want: true},
		{name: "manager", vid: "x", role: "MANAGER", ids: ids, want: true},
		{name: "assigned", vid: "c-1", role: "CONSULTANT", ids: ids, want: true},
		{name: "other", vid: "c-2", role: "CONSULTANT", ids: ids, want: false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := CanViewOwnerContact(tt.vid, tt.role, tt.ids)
			if got != tt.want {
				t.Fatalf("got %v want %v", got, tt.want)
			}
		})
	}
}

func TestApplyContactPrivacy_RedactsSensitiveFields(t *testing.T) {
	resp := &CustomerResponse{
		Name:         "Owner",
		Phone:        "021111",
		Mobile:       "09121111111",
		Email:        "a@b.com",
		NationalCode: "001",
		Notes:        "secret",
	}
	applyContactPrivacy(resp, "other", "CONSULTANT", []string{"owner-agent"})
	if !resp.ContactRestricted {
		t.Fatal("expected restricted")
	}
	if resp.Phone != "" || resp.Mobile != "" || resp.Email != "" || resp.NationalCode != "" || resp.Notes != "" {
		t.Fatalf("sensitive fields not cleared: %+v", resp)
	}
	if resp.Name != "Owner" {
		t.Fatal("name should remain visible")
	}
}
