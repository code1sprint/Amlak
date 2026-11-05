package customer

type CreateCustomerRequest struct {
	Name                 string   `json:"name" validate:"required,min=2"`
	Phone                string   `json:"phone" validate:"omitempty"`
	Mobile               string   `json:"mobile" validate:"required,min=11"`
	Email                string   `json:"email" validate:"omitempty,email"`
	NationalCode         string   `json:"nationalCode" validate:"omitempty"`
	Roles                []string `json:"roles" validate:"required,min=1,dive,oneof=BUYER SELLER TENANT LANDLORD INVESTOR PARTICIPATION_PARTNER"`
	Notes                string   `json:"notes" validate:"omitempty"`
	AssignedConsultantID string   `json:"assignedConsultantId" validate:"required"`
	Tags                 []string `json:"tags" validate:"omitempty"`
	IsActive             *bool    `json:"isActive" validate:"omitempty"`
	MarketingOptOut      *bool    `json:"marketingOptOut" validate:"omitempty"`
}

type UpdateCustomerRequest struct {
	Name                 *string  `json:"name" validate:"omitempty,min=2"`
	Phone                *string  `json:"phone" validate:"omitempty"`
	Mobile               *string  `json:"mobile" validate:"omitempty,min=11"`
	Email                *string  `json:"email"` // optional; empty string clears. Format checked in service.
	NationalCode         *string  `json:"nationalCode" validate:"omitempty"`
	Roles                []string `json:"roles" validate:"omitempty,min=1,dive,oneof=BUYER SELLER TENANT LANDLORD INVESTOR PARTICIPATION_PARTNER"`
	Notes                *string  `json:"notes" validate:"omitempty"`
	AssignedConsultantID *string  `json:"assignedConsultantId" validate:"omitempty"`
	Tags                 []string `json:"tags" validate:"omitempty"`
	IsActive             *bool    `json:"isActive" validate:"omitempty"`
	MarketingOptOut      *bool    `json:"marketingOptOut" validate:"omitempty"`
}

type UpdateStatusRequest struct {
	IsActive bool `json:"isActive"`
}

type ListCustomersQuery struct {
	Page                 int
	Limit                int
	Search               string
	SortBy               string
	SortOrder            string
	Role                 string
	AssignedConsultantID string
	IsActive             *bool
}

type CustomerResponse struct {
	ID                   string   `json:"id"`
	Name                 string   `json:"name"`
	Phone                string   `json:"phone"`
	Mobile               string   `json:"mobile"`
	Email                string   `json:"email"`
	NationalCode         string   `json:"nationalCode"`
	Roles                []string `json:"roles"`
	Notes                string   `json:"notes"`
	AssignedConsultantID string   `json:"assignedConsultantId"`
	Tags                 []string `json:"tags"`
	IsActive             bool     `json:"isActive"`
	MarketingOptOut      bool     `json:"marketingOptOut"`
	ContactRestricted    bool     `json:"contactRestricted"`
	MaskedMobile         string   `json:"maskedMobile,omitempty"`
	CreatedAt            string   `json:"createdAt"`
	UpdatedAt            string   `json:"updatedAt"`
}

type PaginationMeta struct {
	Page        int   `json:"page"`
	Limit       int   `json:"limit"`
	Total       int64 `json:"total"`
	TotalPages  int   `json:"totalPages"`
	HasNextPage bool  `json:"hasNextPage"`
	HasPrevPage bool  `json:"hasPrevPage"`
}

type PaginatedCustomersResponse struct {
	Data       []*CustomerResponse `json:"data"`
	Pagination PaginationMeta      `json:"pagination"`
}
