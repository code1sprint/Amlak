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
	Phone        string
	Role         string
	Avatar       string
	Department   string
	IsActive     bool
	CreatedAt    time.Time
	UpdatedAt    time.Time
}

func IsValidRole(role string) bool {
	for _, r := range ValidRoles {
		if r == role {
			return true
		}
	}
	return false
}
