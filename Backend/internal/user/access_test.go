package user

import "testing"

func TestCanRevealPassword(t *testing.T) {
	t.Parallel()

	cases := []struct {
		viewer string
		target string
		want   bool
	}{
		{RoleSuperAdmin, RoleManager, true},
		{RoleSuperAdmin, RoleConsultant, true},
		{RoleSuperAdmin, RoleAssistant, true},
		{RoleSuperAdmin, RoleSuperAdmin, false},
		{RoleManager, RoleConsultant, false},
		{RoleConsultant, RoleAssistant, false},
		{RoleAssistant, RoleManager, false},
		{"", RoleConsultant, false},
	}

	for _, tc := range cases {
		got := CanRevealPassword(tc.viewer, tc.target)
		if got != tc.want {
			t.Fatalf("CanRevealPassword(%q, %q) = %v, want %v", tc.viewer, tc.target, got, tc.want)
		}
	}
}
