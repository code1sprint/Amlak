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
	// PasswordPlain is deprecated and must never be persisted; kept only for BSON decode of legacy docs.
	PasswordPlain string
	Phone         string
	Role          string
	Avatar        string
	Department    string
	IsActive      bool
	// ShowOnWebsite controls whether this staff member appears on the public landing team section.
	ShowOnWebsite bool
	// JobTitle is the public display title (e.g. "مشاور ارشد فروش"); falls back to role label when empty.
	JobTitle string
	// Specialty is the public focus area; falls back to Department when empty.
	Specialty  string
	Experience string
	Languages  []string
	Accent     string
	Rating     float64
	// Deals is the public "managed listings" count shown on the landing card.
	Deals int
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

// PasswordRevealableRoles kept for compatibility with older admin UX docs.
var PasswordRevealableRoles = []string{RoleManager, RoleConsultant, RoleAssistant}

// CanRevealPassword always returns false — recoverable plaintext passwords are not stored.
func CanRevealPassword(viewerRole, targetRole string) bool {
	_, _ = viewerRole, targetRole
	return false
}
