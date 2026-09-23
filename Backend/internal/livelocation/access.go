package livelocation

import (
	"github.com/soheil/amlak/backend/internal/user"
)

// CanManageLiveLocation is true only for «مدیر ارشد» (SUPER_ADMIN).
func CanManageLiveLocation(role string) bool {
	return role == user.RoleSuperAdmin
}
