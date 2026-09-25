package user

import "testing"

func TestCanRevealPassword(t *testing.T) {
	t.Parallel()
	if !CanRevealPassword(RoleSuperAdmin, RoleManager) {
		t.Fatal("SUPER_ADMIN must see manager passwords")
	}
	if !CanRevealPassword(RoleSuperAdmin, RoleConsultant) {
		t.Fatal("SUPER_ADMIN must see consultant passwords")
	}
	if !CanRevealPassword(RoleSuperAdmin, RoleAssistant) {
		t.Fatal("SUPER_ADMIN must see assistant passwords")
	}
	if CanRevealPassword(RoleSuperAdmin, RoleSuperAdmin) {
		t.Fatal("SUPER_ADMIN must not see other SUPER_ADMIN passwords")
	}
	if CanRevealPassword(RoleManager, RoleConsultant) {
		t.Fatal("manager must not see staff passwords")
	}
}

func TestRecoverablePassword(t *testing.T) {
	t.Parallel()
	if got := RecoverablePassword(RoleConsultant, "secret-1"); got != "secret-1" {
		t.Fatalf("staff password should be stored, got %q", got)
	}
	if got := RecoverablePassword(RoleSuperAdmin, "secret-1"); got != "" {
		t.Fatalf("SUPER_ADMIN password must not be stored, got %q", got)
	}
}

func TestToResponseForViewerPassword(t *testing.T) {
	t.Parallel()
	staff := &User{Role: RoleConsultant, PasswordPlain: "staff-secret"}
	admin := &User{Role: RoleSuperAdmin, PasswordPlain: "should-never-leak"}

	if got := ToResponseForViewer(staff, nil, RoleSuperAdmin); got.Password != "staff-secret" {
		t.Fatalf("SUPER_ADMIN should receive staff password, got %q", got.Password)
	}
	if got := ToResponseForViewer(staff, nil, RoleManager); got.Password != "" {
		t.Fatalf("manager must not receive staff password, got %q", got.Password)
	}
	if got := ToResponseForViewer(admin, nil, RoleSuperAdmin); got.Password != "" {
		t.Fatalf("SUPER_ADMIN password must never be returned, got %q", got.Password)
	}
	if got := ToResponse(staff, nil); got.Password != "" {
		t.Fatalf("ToResponse without viewer must omit password, got %q", got.Password)
	}
}
