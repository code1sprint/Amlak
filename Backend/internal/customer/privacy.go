package customer

import (
	"context"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

// OwnerPropertyLookup resolves which consultants own listings for a customer.
type OwnerPropertyLookup interface {
	ConsultantIDsForOwner(ctx context.Context, ownerCustomerID string) ([]string, error)
}

// CanViewOwnerContact reports whether the viewer may see sensitive owner fields
// for a customer linked as owner on one or more properties.
// If consultantIDs is empty, the customer is not a property owner → visible.
func CanViewOwnerContact(viewerID, viewerRole string, consultantIDs []string) bool {
	if len(consultantIDs) == 0 {
		return true
	}
	switch viewerRole {
	case user.RoleSuperAdmin, user.RoleManager:
		return true
	}
	for _, id := range consultantIDs {
		if id != "" && id == viewerID {
			return true
		}
	}
	return false
}

func applyContactPrivacy(resp *CustomerResponse, viewerID, viewerRole string, consultantIDs []string) {
	if resp == nil {
		return
	}
	if CanViewOwnerContact(viewerID, viewerRole, consultantIDs) {
		resp.ContactRestricted = false
		return
	}
	// Restricted viewers: identity + listing agent only. No direct contact channels.
	resp.Phone = ""
	resp.Mobile = ""
	resp.Email = ""
	resp.NationalCode = ""
	resp.Notes = ""
	resp.ContactRestricted = true
}

func restrictedErr() error {
	return errormap.New(403, "owner contact is restricted", errormap.ErrForbidden)
}

func canViewFromCtx(ctx context.Context, consultantIDs []string) bool {
	return CanViewOwnerContact(requestctx.UserID(ctx), requestctx.UserRole(ctx), consultantIDs)
}
