package user

type CreateUserRequest struct {
	Name       string `json:"name" validate:"required,min=2"`
	Email      string `json:"email" validate:"required,email"`
	Password   string `json:"password" validate:"required,min=6"`
	Phone      string `json:"phone" validate:"omitempty"`
	Role       string `json:"role" validate:"required,oneof=SUPER_ADMIN MANAGER CONSULTANT ASSISTANT"`
	Avatar     string `json:"avatar" validate:"omitempty"`
	Department string `json:"department" validate:"omitempty"`
	IsActive   *bool  `json:"isActive" validate:"omitempty"`
}

type UpdateUserRequest struct {
	Name       *string `json:"name" validate:"omitempty,min=2"`
	Email      *string `json:"email" validate:"omitempty,email"`
	Password   *string `json:"password" validate:"omitempty,min=6"`
	Phone      *string `json:"phone" validate:"omitempty"`
	Role       *string `json:"role" validate:"omitempty,oneof=SUPER_ADMIN MANAGER CONSULTANT ASSISTANT"`
	Avatar     *string `json:"avatar" validate:"omitempty"`
	Department *string `json:"department" validate:"omitempty"`
	IsActive   *bool   `json:"isActive" validate:"omitempty"`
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
	ID                  string `json:"id"`
	Name                string `json:"name"`
	Email               string `json:"email"`
	Phone               string `json:"phone"`
	Role                string `json:"role"`
	Avatar              string `json:"avatar"`
	Department          string `json:"department"`
	IsActive            bool   `json:"isActive"`
	TwoFactorEnabled    bool   `json:"twoFactorEnabled"`
	SecurityEmailAlerts bool   `json:"securityEmailAlerts"`
	// TwoFactorRequired is true when org policy requires 2FA for this user's role (OTP enrollment is phase-2).
	TwoFactorRequired bool `json:"twoFactorRequired"`
	// Password is only populated for SUPER_ADMIN viewers on MANAGER/CONSULTANT/ASSISTANT targets.
	Password  string `json:"password,omitempty"`
	CreatedAt string `json:"createdAt"`
	UpdatedAt string `json:"updatedAt"`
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
