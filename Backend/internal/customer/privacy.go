package customer

import (
	"context"
	"strings"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

// OwnerPropertyLookup resolves which consultants own listings for a customer.
type OwnerPropertyLookup interface {
	ConsultantIDsForOwner(ctx context.Context, ownerCustomerID string) ([]string, error)
}

// CanViewOwnerContact reports whether the viewer may see phone, mobile, email,
// national code, and notes. Name stays visible.
// SUPER_ADMIN and MANAGER always may. A consultant may when they registered the
// customer (assignedConsultantID) or already list a non-deleted property where
// this customer is the owner (consultantIDs). Empty assignee and an empty
// listing list fail closed for everyone else.
func CanViewOwnerContact(viewerID, viewerRole, assignedConsultantID string, consultantIDs []string) bool {
	switch viewerRole {
	case user.RoleSuperAdmin, user.RoleManager:
		return true
	}
	viewerID = strings.TrimSpace(viewerID)
	assignedConsultantID = strings.TrimSpace(assignedConsultantID)
	if viewerID != "" && assignedConsultantID != "" && assignedConsultantID == viewerID {
		return true
	}
	for _, id := range consultantIDs {
		id = strings.TrimSpace(id)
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
	// Assignee comes from the stored customer record mapped onto the response.
	if CanViewOwnerContact(viewerID, viewerRole, resp.AssignedConsultantID, consultantIDs) {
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

func canViewFromCtx(ctx context.Context, assignedConsultantID string, consultantIDs []string) bool {
	return CanViewOwnerContact(requestctx.UserID(ctx), requestctx.UserRole(ctx), assignedConsultantID, consultantIDs)
}
