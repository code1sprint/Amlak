package activity

import (
	"strings"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

func IsManagerRole(role string) bool {
	switch role {
	case user.RoleSuperAdmin, user.RoleManager:
		return true
	}
	return false
}

func CanViewActivity(viewerID, viewerRole, consultantID string) bool {
	if IsManagerRole(viewerRole) {
		return true
	}
	viewerID = strings.TrimSpace(viewerID)
	return viewerID != "" && viewerID == strings.TrimSpace(consultantID)
}

func CanManageActivity(viewerID, viewerRole, consultantID string) bool {
	return CanViewActivity(viewerID, viewerRole, consultantID)
}

func errActivityForbidden() error {
	return errormap.New(403, "دسترسی به این فعالیت ندارید", errormap.ErrForbidden)
}

func errAssignForbidden() error {
	return errormap.New(403, "امکان واگذاری فعالیت به مشاور دیگر وجود ندارد", errormap.ErrForbidden)
}

func errSAConflict() error {
	return errormap.New(409, "زمان انتخاب‌شده با حضور حتمی مدیر ارشد تداخل دارد", errormap.ErrConflict)
}
