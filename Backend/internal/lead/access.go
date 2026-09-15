package lead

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

func CanViewLead(viewerID, viewerRole, assignedConsultantID string) bool {
	if IsManagerRole(viewerRole) {
		return true
	}
	viewerID = strings.TrimSpace(viewerID)
	return viewerID != "" && viewerID == strings.TrimSpace(assignedConsultantID)
}

func CanManageLead(viewerID, viewerRole, assignedConsultantID string) bool {
	return CanViewLead(viewerID, viewerRole, assignedConsultantID)
}

func errLeadForbidden() error {
	return errormap.New(403, "lead access denied", errormap.ErrForbidden)
}

func errLeadReassignForbidden() error {
	return errormap.New(403, "lead reassignment requires REASSIGN permission", errormap.ErrForbidden)
}
