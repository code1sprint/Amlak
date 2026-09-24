package user

type CreateUserRequest struct {
	Name          string   `json:"name" validate:"required,min=2"`
	Email         string   `json:"email" validate:"required,email"`
	Password      string   `json:"password" validate:"required,min=6"`
	Phone         string   `json:"phone" validate:"omitempty"`
	Role          string   `json:"role" validate:"required,oneof=SUPER_ADMIN MANAGER CONSULTANT ASSISTANT"`
	Avatar        string   `json:"avatar" validate:"omitempty"`
	Department    string   `json:"department" validate:"omitempty"`
	IsActive      *bool    `json:"isActive" validate:"omitempty"`
	ShowOnWebsite *bool    `json:"showOnWebsite" validate:"omitempty"`
	JobTitle      string   `json:"jobTitle" validate:"omitempty"`
	Specialty     string   `json:"specialty" validate:"omitempty"`
	Experience    string   `json:"experience" validate:"omitempty"`
	Languages     []string `json:"languages" validate:"omitempty"`
	Accent        string   `json:"accent" validate:"omitempty"`
	Rating        *float64 `json:"rating" validate:"omitempty,gte=0,lte=5"`
	Deals         *int     `json:"deals" validate:"omitempty,gte=0"`
}

type UpdateUserRequest struct {
	Name          *string  `json:"name" validate:"omitempty,min=2"`
	Email         *string  `json:"email" validate:"omitempty,email"`
	Password      *string  `json:"password" validate:"omitempty,min=6"`
	Phone         *string  `json:"phone" validate:"omitempty"`
	Role          *string  `json:"role" validate:"omitempty,oneof=SUPER_ADMIN MANAGER CONSULTANT ASSISTANT"`
	Avatar        *string  `json:"avatar" validate:"omitempty"`
	Department    *string  `json:"department" validate:"omitempty"`
	IsActive      *bool    `json:"isActive" validate:"omitempty"`
	ShowOnWebsite *bool    `json:"showOnWebsite" validate:"omitempty"`
	JobTitle      *string  `json:"jobTitle" validate:"omitempty"`
	Specialty     *string  `json:"specialty" validate:"omitempty"`
	Experience    *string  `json:"experience" validate:"omitempty"`
	Languages     []string `json:"languages" validate:"omitempty"`
	Accent        *string  `json:"accent" validate:"omitempty"`
	Rating        *float64 `json:"rating" validate:"omitempty,gte=0,lte=5"`
	Deals         *int     `json:"deals" validate:"omitempty,gte=0"`
}

type UpdateStatusRequest struct {
	IsActive bool `json:"isActive"`
}

// UpdateMeRequest is for the authenticated user updating their own profile.
type UpdateMeRequest struct {
	Name                *string `json:"name" validate:"omitempty,min=2"`
	Email               *string `json:"email" validate:"omitempty,email"`
	Phone               *string `json:"phone" validate:"omitempty"`
	TwoFactorEnabled    *bool   `json:"twoFactorEnabled" validate:"omitempty"`
	SecurityEmailAlerts *bool   `json:"securityEmailAlerts" validate:"omitempty"`
}

type ListUsersQuery struct {
	Page      int
	Limit     int
	Search    string
	SortBy    string
	SortOrder string
	Role      string
	IsActive  *bool
}

type UserResponse struct {
	ID                  string   `json:"id"`
	Name                string   `json:"name"`
	Email               string   `json:"email"`
	Phone               string   `json:"phone"`
	Role                string   `json:"role"`
	Avatar              string   `json:"avatar"`
	Department          string   `json:"department"`
	IsActive            bool     `json:"isActive"`
	ShowOnWebsite       bool     `json:"showOnWebsite"`
	JobTitle            string   `json:"jobTitle"`
	Specialty           string   `json:"specialty"`
	Experience          string   `json:"experience"`
	Languages           []string `json:"languages"`
	Accent              string   `json:"accent"`
	Rating              float64  `json:"rating"`
	Deals               int      `json:"deals"`
	TwoFactorEnabled    bool     `json:"twoFactorEnabled"`
	SecurityEmailAlerts bool     `json:"securityEmailAlerts"`
	// TwoFactorRequired is true when org policy requires 2FA for this user's role (OTP enrollment is phase-2).
	TwoFactorRequired bool   `json:"twoFactorRequired"`
	// Password is the recoverable staff password; only set for SUPER_ADMIN viewers.
	Password  string `json:"password,omitempty"`
	CreatedAt string `json:"createdAt"`
	UpdatedAt string `json:"updatedAt"`
}

// PublicTeamMember is a safe, public-facing staff card for the landing page (no email).
type PublicTeamMember struct {
	ID         string   `json:"id"`
	Name       string   `json:"name"`
	Role       string   `json:"role"`
	JobTitle   string   `json:"jobTitle"`
	Specialty  string   `json:"specialty"`
	Experience string   `json:"experience"`
	Languages  []string `json:"languages"`
	Deals      int      `json:"deals"`
	Rating     float64  `json:"rating"`
	Avatar     string   `json:"avatar"`
	Accent     string   `json:"accent"`
	Phone      string   `json:"phone"`
}

type PaginationMeta struct {
	Page        int   `json:"page"`
	Limit       int   `json:"limit"`
	Total       int64 `json:"total"`
	TotalPages  int   `json:"totalPages"`
	HasNextPage bool  `json:"hasNextPage"`
	HasPrevPage bool  `json:"hasPrevPage"`
}

type PaginatedUsersResponse struct {
	Data       []*UserResponse `json:"data"`
	Pagination PaginationMeta  `json:"pagination"`
}
