package deal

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

func isCollaborator(viewerID string, collaboratorIDs []string) bool {
	viewerID = strings.TrimSpace(viewerID)
	if viewerID == "" {
		return false
	}
	for _, id := range collaboratorIDs {
		if strings.TrimSpace(id) == viewerID {
			return true
		}
	}
	return false
}

func CanViewDeal(viewerID, viewerRole, primaryConsultantID string, collaboratorIDs []string) bool {
	if IsManagerRole(viewerRole) {
		return true
	}
	viewerID = strings.TrimSpace(viewerID)
	if viewerID == "" {
		return false
	}
	if viewerID == strings.TrimSpace(primaryConsultantID) {
		return true
	}
	return isCollaborator(viewerID, collaboratorIDs)
}

func CanManageDeal(viewerID, viewerRole, primaryConsultantID string, collaboratorIDs []string) bool {
	return CanViewDeal(viewerID, viewerRole, primaryConsultantID, collaboratorIDs)
}

func CanEditCollaborators(viewerID, viewerRole, primaryConsultantID string) bool {
	if IsManagerRole(viewerRole) {
		return true
	}
	return strings.TrimSpace(viewerID) != "" && strings.TrimSpace(viewerID) == strings.TrimSpace(primaryConsultantID)
}

func errDealForbidden() error {
	return errormap.New(403, "deal access denied", errormap.ErrForbidden)
}

func errDealReassignForbidden() error {
	return errormap.New(403, "deal reassignment requires REASSIGN permission", errormap.ErrForbidden)
}

func errDealCollaboratorsForbidden() error {
	return errormap.New(403, "only primary consultant or manager can edit collaborators", errormap.ErrForbidden)
}
