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

// CanOperateDealOnListing reports whether the actor may create a deal on a
// property or close a deal tied to it. Only the listing consultant (not
// agency team followers) or a manager.
func CanOperateDealOnListing(viewerID, viewerRole, listingConsultantID string) bool {
	if IsManagerRole(viewerRole) {
		return true
	}
	viewerID = strings.TrimSpace(viewerID)
	listingConsultantID = strings.TrimSpace(listingConsultantID)
	return viewerID != "" && listingConsultantID != "" && viewerID == listingConsultantID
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

func errDealListingForbidden() error {
	return errormap.New(403, "only the listing consultant can create or close a deal on this property", errormap.ErrForbidden)
}
