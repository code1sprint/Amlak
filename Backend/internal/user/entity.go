package user

import "time"

const (
	RoleSuperAdmin  = "SUPER_ADMIN"
	RoleManager     = "MANAGER"
	RoleConsultant  = "CONSULTANT"
	RoleAssistant   = "ASSISTANT"
)

var ValidRoles = []string{
	RoleSuperAdmin,
	RoleManager,
	RoleConsultant,
	RoleAssistant,
}

type User struct {
	ID           string
	Name         string
	Email        string
	PasswordHash string
	// PasswordPlain is a recoverable copy for SUPER_ADMIN reveal of staff accounts.
	// Never returned for SUPER_ADMIN targets or to non–SUPER_ADMIN callers.
	PasswordPlain string
	Phone         string
	Role          string
	Avatar        string
	Department    string
	IsActive      bool
	// TwoFactorEnabled is a persisted preference; OTP challenge is not yet enforced at login.
	TwoFactorEnabled bool
	// SecurityEmailAlerts controls whether the user wants security emails (subject to org policy).
	SecurityEmailAlerts bool
	CreatedAt           time.Time
	UpdatedAt           time.Time
}

func IsValidRole(role string) bool {
	for _, r := range ValidRoles {
		if r == role {
			return true
		}
	}
	return false
}

// PasswordRevealableRoles are staff roles whose password may be shown to SUPER_ADMIN.
var PasswordRevealableRoles = []string{RoleManager, RoleConsultant, RoleAssistant}

// CanRevealPassword reports whether viewerRole may see targetRole's stored plaintext password.
func CanRevealPassword(viewerRole, targetRole string) bool {
	if viewerRole != RoleSuperAdmin {
		return false
	}
	for _, r := range PasswordRevealableRoles {
		if targetRole == r {
			return true
		}
	}
	return false
}
