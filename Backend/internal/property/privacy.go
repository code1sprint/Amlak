package property

import (
	"context"
	"strings"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

const (
	FileOwnershipAgency     = "AGENCY"
	FileOwnershipConsultant = "CONSULTANT"
)

// PropertyAccess carries the fields needed for ownership / confidentiality checks.
type PropertyAccess struct {
	ConsultantID   string
	FileOwnership  string
	IsConfidential bool
	FollowerIDs    []string
}

func accessFromProperty(p *Property) PropertyAccess {
	if p == nil {
		return PropertyAccess{}
	}
	return PropertyAccess{
		ConsultantID:   p.ConsultantID,
		FileOwnership:  p.FileOwnership,
		IsConfidential: p.IsConfidential,
		FollowerIDs:    p.FollowerIDs,
	}
}

func accessFromResponse(resp *PropertyResponse) PropertyAccess {
	if resp == nil {
		return PropertyAccess{}
	}
	return PropertyAccess{
		ConsultantID:   resp.ConsultantID,
		FileOwnership:  resp.FileOwnership,
		IsConfidential: resp.IsConfidential,
		FollowerIDs:    resp.FollowerIDs,
	}
}

func IsManagerRole(role string) bool {
	switch role {
	case user.RoleSuperAdmin, user.RoleManager:
		return true
	}
	return false
}

func isTeamMember(viewerID string, followerIDs []string) bool {
	if viewerID == "" {
		return false
	}
	for _, id := range followerIDs {
		if id != "" && id == viewerID {
			return true
		}
	}
	return false
}

func effectiveOwnership(ownership string) string {
	ownership = strings.TrimSpace(ownership)
	if ownership == "" {
		return FileOwnershipAgency
	}
	return ownership
}

// CanFullManageProperty reports whether the viewer is the primary consultant or a manager.
// Full manage: change consultantId, private notes, owner phone, ownership/confidentiality, delete.
func CanFullManageProperty(viewerID, viewerRole, consultantID string) bool {
	if IsManagerRole(viewerRole) {
		return true
	}
	if viewerID == "" || consultantID == "" {
		return false
	}
	return viewerID == consultantID
}

// CanManageProperty reports whether the viewer may update the listing (full or limited team edit).
// Personal/confidential: consultant + managers only.
// Agency: consultant, managers, or a member of followerIds (team collaborators).
func CanManageProperty(viewerID, viewerRole string, a PropertyAccess) bool {
	if CanFullManageProperty(viewerID, viewerRole, a.ConsultantID) {
		return true
	}
	if a.IsConfidential {
		return false
	}
	if effectiveOwnership(a.FileOwnership) != FileOwnershipAgency {
		return false
	}
	return isTeamMember(viewerID, a.FollowerIDs)
}

// CanViewProperty reports whether the viewer may see the listing at all.
// Confidential files are visible only to the assigned consultant and managers.
func CanViewProperty(viewerID, viewerRole string, a PropertyAccess) bool {
	if !a.IsConfidential {
		return true
	}
	return CanFullManageProperty(viewerID, viewerRole, a.ConsultantID)
}

// CanViewPrivatePropertyFields is owner phone + private notes (full manage only).
func CanViewPrivatePropertyFields(viewerID, viewerRole, consultantID string) bool {
	return CanFullManageProperty(viewerID, viewerRole, consultantID)
}

// CanViewOwnerPhone is kept for existing call sites and tests.
func CanViewOwnerPhone(viewerID, viewerRole, consultantID string) bool {
	return CanFullManageProperty(viewerID, viewerRole, consultantID)
}

func CanViewOwnerPhoneFromCtx(ctx context.Context, consultantID string) bool {
	return CanFullManageProperty(requestctx.UserID(ctx), requestctx.UserRole(ctx), consultantID)
}

func CanFullManagePropertyFromCtx(ctx context.Context, consultantID string) bool {
	return CanFullManageProperty(requestctx.UserID(ctx), requestctx.UserRole(ctx), consultantID)
}

func CanManagePropertyFromCtx(ctx context.Context, a PropertyAccess) bool {
	return CanManageProperty(requestctx.UserID(ctx), requestctx.UserRole(ctx), a)
}

func CanViewPropertyFromCtx(ctx context.Context, a PropertyAccess) bool {
	return CanViewProperty(requestctx.UserID(ctx), requestctx.UserRole(ctx), a)
}

func manageForbiddenErr() error {
	return errormap.New(403, "only the listing consultant, managers, or agency team members can modify this property", errormap.ErrForbidden)
}

func fullManageForbiddenErr() error {
	return errormap.New(403, "only the listing consultant or managers can perform this action", errormap.ErrForbidden)
}

func viewForbiddenErr() error {
	return errormap.New(403, "you do not have access to this property", errormap.ErrForbidden)
}

func requireCanView(ctx context.Context, a PropertyAccess) error {
	if !CanViewPropertyFromCtx(ctx, a) {
		return viewForbiddenErr()
	}
	return nil
}

func requireCanManage(ctx context.Context, a PropertyAccess) error {
	if !CanManagePropertyFromCtx(ctx, a) {
		return manageForbiddenErr()
	}
	return nil
}

func requireCanFullManage(ctx context.Context, consultantID string) error {
	if !CanFullManagePropertyFromCtx(ctx, consultantID) {
		return fullManageForbiddenErr()
	}
	return nil
}

// NormalizeOwnershipRules enforces AGENCY ↔ confidential mutual exclusion and
// ensures the primary consultant is on the agency team list.
func NormalizeOwnershipRules(fileOwnership string, isConfidential bool, consultantID string, followerIDs []string) (ownership string, confidential bool, followers []string) {
	ownership = effectiveOwnership(fileOwnership)
	confidential = isConfidential
	consultantID = strings.TrimSpace(consultantID)

	if confidential {
		ownership = FileOwnershipConsultant
		return ownership, true, nil
	}
	if ownership == FileOwnershipAgency {
		return ownership, false, ensureIDInSlice(followerIDs, consultantID)
	}
	// Personal consultant file: team list is unused for access.
	return FileOwnershipConsultant, false, nil
}

func ensureIDInSlice(ids []string, id string) []string {
	id = strings.TrimSpace(id)
	out := make([]string, 0, len(ids)+1)
	seen := make(map[string]struct{}, len(ids)+1)
	for _, x := range ids {
		x = strings.TrimSpace(x)
		if x == "" {
			continue
		}
		if _, ok := seen[x]; ok {
			continue
		}
		seen[x] = struct{}{}
		out = append(out, x)
	}
	if id != "" {
		if _, ok := seen[id]; !ok {
			out = append(out, id)
		}
	}
	return out
}

// ApplyOwnerPhonePrivacy redacts owner contact and private notes when unauthorized.
// Sets CanManage (any edit) and CanFullManage (delete / sensitive fields).
func ApplyOwnerPhonePrivacy(resp *PropertyResponse, viewerID, viewerRole string) {
	if resp == nil {
		return
	}
	a := accessFromResponse(resp)
	full := CanFullManageProperty(viewerID, viewerRole, a.ConsultantID)
	canManage := CanManageProperty(viewerID, viewerRole, a)
	resp.CanFullManage = full
	resp.CanManage = canManage
	if full {
		resp.OwnerPhoneHidden = false
		return
	}
	resp.OwnerMobile = ""
	resp.OwnerPhoneHidden = true
	resp.HideOwnerPhone = true
	resp.PrivateNotes = ""
	if resp.Participation != nil && len(resp.Participation.Owners) > 0 {
		owners := make([]ParticipationOwner, len(resp.Participation.Owners))
		copy(owners, resp.Participation.Owners)
		for i := range owners {
			owners[i].Phone = ""
		}
		part := *resp.Participation
		part.Owners = owners
		resp.Participation = &part
	}
}

func ApplyOwnerPhonePrivacyFromCtx(ctx context.Context, resp *PropertyResponse) {
	ApplyOwnerPhonePrivacy(resp, requestctx.UserID(ctx), requestctx.UserRole(ctx))
}

func ApplyOwnerPhonePrivacyListFromCtx(ctx context.Context, items []*PropertyResponse) {
	viewerID := requestctx.UserID(ctx)
	viewerRole := requestctx.UserRole(ctx)
	for _, item := range items {
		ApplyOwnerPhonePrivacy(item, viewerID, viewerRole)
	}
}

// LimitedUpdateForbiddenFields returns an error if a non–full-manage viewer
// attempts to change restricted fields on an agency team update.
// Empty privateNotes/ownerMobile are treated as redacted client payloads (ignored).
func LimitedUpdateForbiddenFields(req UpdatePropertyRequest, existing *Property) error {
	if existing == nil {
		return nil
	}
	if req.ConsultantID != nil && strings.TrimSpace(*req.ConsultantID) != existing.ConsultantID {
		return fullManageForbiddenErr()
	}
	if req.PrivateNotes != nil {
		notes := strings.TrimSpace(*req.PrivateNotes)
		if notes != "" && notes != existing.PrivateNotes {
			return fullManageForbiddenErr()
		}
	}
	if req.OwnerMobile != nil {
		mobile := strings.TrimSpace(*req.OwnerMobile)
		if mobile != "" && mobile != existing.OwnerMobile {
			return errormap.New(403, "owner contact is restricted", errormap.ErrForbidden)
		}
	}
	if req.FileOwnership != nil && effectiveOwnership(*req.FileOwnership) != effectiveOwnership(existing.FileOwnership) {
		return fullManageForbiddenErr()
	}
	if req.IsConfidential != nil && *req.IsConfidential != existing.IsConfidential {
		return fullManageForbiddenErr()
	}
	if req.FollowerIDs != nil && !sameIDSet(req.FollowerIDs, existing.FollowerIDs) {
		return fullManageForbiddenErr()
	}
	return nil
}

func sameIDSet(a, b []string) bool {
	normalize := func(ids []string) map[string]struct{} {
		out := make(map[string]struct{}, len(ids))
		for _, id := range ids {
			id = strings.TrimSpace(id)
			if id == "" {
				continue
			}
			out[id] = struct{}{}
		}
		return out
	}
	left := normalize(a)
	right := normalize(b)
	if len(left) != len(right) {
		return false
	}
	for id := range left {
		if _, ok := right[id]; !ok {
			return false
		}
	}
	return true
}
