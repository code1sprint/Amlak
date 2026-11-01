package customer

import "time"

const (
	RoleBuyer                 = "BUYER"
	RoleSeller                = "SELLER"
	RoleTenant                = "TENANT"
	RoleLandlord              = "LANDLORD"
	RoleInvestor              = "INVESTOR"
	RoleParticipationPartner  = "PARTICIPATION_PARTNER"
)

var ValidRoles = []string{
	RoleBuyer,
	RoleSeller,
	RoleTenant,
	RoleLandlord,
	RoleInvestor,
	RoleParticipationPartner,
}

type Customer struct {
	ID                   string
	Name                 string
	Phone                string
	Mobile               string
	Email                string
	NationalCode         string
	Roles                []string
	Notes                string
	AssignedConsultantID string
	Tags                 []string
	IsActive             bool
	MarketingOptOut      bool
	CreatedAt            time.Time
	UpdatedAt            time.Time

	DeletedAt      *time.Time
	DeletedBy      string
	DeletedByName  string
	DeletedByRole  string
	UserPurgedAt   *time.Time
	StatusAtDelete string

	OriginalConsultantID   string
	OriginalConsultantName string
	OwnershipTransferredAt *time.Time
	OwnershipTransferredBy string
}

func IsValidRole(role string) bool {
	for _, r := range ValidRoles {
		if r == role {
			return true
		}
	}
	return false
}

func NormalizeRoles(roles []string) []string {
	seen := make(map[string]struct{}, len(roles))
	out := make([]string, 0, len(roles))
	for _, role := range roles {
		if !IsValidRole(role) {
			continue
		}
		if _, ok := seen[role]; ok {
			continue
		}
		seen[role] = struct{}{}
		out = append(out, role)
	}
	return out
}
