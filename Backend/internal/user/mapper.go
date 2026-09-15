package user

import (
	"time"

	"github.com/soheil/amlak/backend/internal/security"
)

func ToResponse(u *User, pol *security.Policy) *UserResponse {
	return ToResponseForViewer(u, pol, "")
}

// ToResponseForViewer maps a user and optionally includes the recoverable password
// when the viewer is SUPER_ADMIN and the target is a revealable staff role.
func ToResponseForViewer(u *User, pol *security.Policy, viewerRole string) *UserResponse {
	if u == nil {
		return nil
	}
	required := false
	if pol != nil {
		required = pol.RoleRequires2FA(u.Role)
	}
	res := &UserResponse{
		ID:                  u.ID,
		Name:                u.Name,
		Email:               u.Email,
		Phone:               u.Phone,
		Role:                u.Role,
		Avatar:              u.Avatar,
		Department:          u.Department,
		IsActive:            u.IsActive,
		TwoFactorEnabled:    u.TwoFactorEnabled,
		SecurityEmailAlerts: u.SecurityEmailAlerts,
		TwoFactorRequired:   required,
		CreatedAt:           u.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:           u.UpdatedAt.UTC().Format(time.RFC3339),
	}
	if CanRevealPassword(viewerRole, u.Role) && u.PasswordPlain != "" {
		res.Password = u.PasswordPlain
	}
	return res
}

func ToResponseList(users []*User, pol *security.Policy) []*UserResponse {
	return ToResponseListForViewer(users, pol, "")
}

func ToResponseListForViewer(users []*User, pol *security.Policy, viewerRole string) []*UserResponse {
	out := make([]*UserResponse, 0, len(users))
	for _, u := range users {
		out = append(out, ToResponseForViewer(u, pol, viewerRole))
	}
	return out
}

func BuildPagination(page, limit int, total int64) PaginationMeta {
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 10
	}
	totalPages := int(total) / limit
	if int(total)%limit != 0 {
		totalPages++
	}
	if total == 0 {
		totalPages = 0
	}
	return PaginationMeta{
		Page:        page,
		Limit:       limit,
		Total:       total,
		TotalPages:  totalPages,
		HasNextPage: page < totalPages,
		HasPrevPage: page > 1 && totalPages > 0,
	}
}
