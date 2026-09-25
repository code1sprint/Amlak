package user

import (
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/security"
)

var defaultTeamAccents = []string{
	"var(--chart-blue)",
	"var(--chart-emerald)",
	"var(--chart-violet)",
	"var(--chart-amber)",
	"var(--chart-rose)",
	"var(--chart-cyan)",
	"var(--chart-indigo)",
}

func RoleLabelFA(role string) string {
	switch role {
	case RoleSuperAdmin:
		return "مدیر ارشد"
	case RoleManager:
		return "مدیر"
	case RoleConsultant:
		return "مشاور"
	case RoleAssistant:
		return "دستیار"
	default:
		return role
	}
}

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
	langs := u.Languages
	if langs == nil {
		langs = []string{}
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
		ShowOnWebsite:       u.ShowOnWebsite,
		JobTitle:            u.JobTitle,
		Specialty:           u.Specialty,
		Experience:          u.Experience,
		Languages:           langs,
		Accent:              u.Accent,
		Rating:              u.Rating,
		Deals:               u.Deals,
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

func ToPublicTeamMember(u *User, index int) *PublicTeamMember {
	if u == nil {
		return nil
	}
	title := strings.TrimSpace(u.JobTitle)
	if title == "" {
		title = RoleLabelFA(u.Role)
	}
	specialty := strings.TrimSpace(u.Specialty)
	if specialty == "" {
		specialty = strings.TrimSpace(u.Department)
	}
	langs := u.Languages
	if langs == nil {
		langs = []string{}
	}
	accent := strings.TrimSpace(u.Accent)
	if accent == "" && len(defaultTeamAccents) > 0 {
		accent = defaultTeamAccents[index%len(defaultTeamAccents)]
	}
	rating := u.Rating
	if rating <= 0 {
		rating = 5
	}
	return &PublicTeamMember{
		ID:         u.ID,
		Name:       u.Name,
		Role:       u.Role,
		JobTitle:   title,
		Specialty:  specialty,
		Experience: u.Experience,
		Languages:  langs,
		Deals:      u.Deals,
		Rating:     rating,
		Avatar:     u.Avatar,
		Accent:     accent,
		Phone:      u.Phone,
	}
}

func ToPublicTeamList(users []*User) []*PublicTeamMember {
	out := make([]*PublicTeamMember, 0, len(users))
	for i, u := range users {
		out = append(out, ToPublicTeamMember(u, i))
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
