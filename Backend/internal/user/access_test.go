package user

import "testing"

func TestCanRevealPasswordDisabled(t *testing.T) {
	t.Parallel()
	if CanRevealPassword(RoleSuperAdmin, RoleManager) {
		t.Fatal("password reveal must stay disabled")
	}
	if CanRevealPassword(RoleSuperAdmin, RoleConsultant) {
		t.Fatal("password reveal must stay disabled")
	}
}
