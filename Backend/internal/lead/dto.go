package lead

type CreateLeadRequest struct {
	CustomerID           string   `json:"customerId" validate:"required"`
	Intent               string   `json:"intent" validate:"required,oneof=BUY RENT"`
	Stage                string   `json:"stage" validate:"omitempty,oneof=NEW CONTACTED INTERESTED NEGOTIATION CLOSED LOST"`
	Source               string   `json:"source" validate:"omitempty"`
	BudgetMin            *float64 `json:"budgetMin" validate:"omitempty"`
	BudgetMax            *float64 `json:"budgetMax" validate:"omitempty"`
	MortgageMax          *float64 `json:"mortgageMax" validate:"omitempty"`
	RentMax              *float64 `json:"rentMax" validate:"omitempty"`
	PropertyTypes        []string `json:"propertyTypes" validate:"omitempty"`
	PreferredAreas       []string `json:"preferredAreas" validate:"omitempty"`
	AreaMin              *float64 `json:"areaMin" validate:"omitempty"`
	AreaMax              *float64 `json:"areaMax" validate:"omitempty"`
	RoomsMin             *int     `json:"roomsMin" validate:"omitempty"`
	Notes                string   `json:"notes" validate:"omitempty"`
	AssignedConsultantID string   `json:"assignedConsultantId" validate:"omitempty"`
	NextContactAt        *string  `json:"nextContactAt" validate:"omitempty"` // RFC3339
	// OwnerMobile is proof of knowledge when the customer contact is restricted.
	// Omitted when the caller can already view contact. Never echoed back.
	OwnerMobile string `json:"ownerMobile" validate:"omitempty"`
}

type UpdateLeadRequest struct {
	Intent               *string  `json:"intent" validate:"omitempty,oneof=BUY RENT"`
	Stage                *string  `json:"stage" validate:"omitempty,oneof=NEW CONTACTED INTERESTED NEGOTIATION CLOSED LOST"`
	Source               *string  `json:"source" validate:"omitempty"`
	BudgetMin            *float64 `json:"budgetMin" validate:"omitempty"`
	BudgetMax            *float64 `json:"budgetMax" validate:"omitempty"`
	MortgageMax          *float64 `json:"mortgageMax" validate:"omitempty"`
	RentMax              *float64 `json:"rentMax" validate:"omitempty"`
	PropertyTypes        []string `json:"propertyTypes" validate:"omitempty"`
	PreferredAreas       []string `json:"preferredAreas" validate:"omitempty"`
	AreaMin              *float64 `json:"areaMin" validate:"omitempty"`
	AreaMax              *float64 `json:"areaMax" validate:"omitempty"`
	RoomsMin             *int     `json:"roomsMin" validate:"omitempty"`
	Notes                *string  `json:"notes" validate:"omitempty"`
	AssignedConsultantID *string  `json:"assignedConsultantId" validate:"omitempty"`
	MatchedPropertyIDs   []string `json:"matchedPropertyIds" validate:"omitempty"`
	NextContactAt        *string  `json:"nextContactAt" validate:"omitempty"` // RFC3339; empty string clears
	ClearFields          []string `json:"clearFields" validate:"omitempty"`
}

type ListLeadsQuery struct {
	Page                 int
	Limit                int
	Search               string
	SortBy               string
	SortOrder            string
	Intent               string
	Stage                string
	CustomerID           string
	AssignedConsultantID string
}

type LeadResponse struct {
	ID                      string                      `json:"id"`
	CustomerID              string                      `json:"customerId"`
	Intent                  string                      `json:"intent"`
	Stage                   string                      `json:"stage"`
	Source                  string                      `json:"source,omitempty"`
	BudgetMin               *float64                    `json:"budgetMin,omitempty"`
	BudgetMax               *float64                    `json:"budgetMax,omitempty"`
	MortgageMax             *float64                    `json:"mortgageMax,omitempty"`
	RentMax                 *float64                    `json:"rentMax,omitempty"`
	PropertyTypes           []string                    `json:"propertyTypes"`
	PreferredAreas          []string                    `json:"preferredAreas"`
	AreaMin                 *float64                    `json:"areaMin,omitempty"`
	AreaMax                 *float64                    `json:"areaMax,omitempty"`
	RoomsMin                *int                        `json:"roomsMin,omitempty"`
	Notes                   string                      `json:"notes"`
	AssignedConsultantID    string                      `json:"assignedConsultantId"`
	MatchedPropertyIDs      []string                    `json:"matchedPropertyIds"`
	NextContactAt           *string                     `json:"nextContactAt,omitempty"`
	CreatedAt               string                      `json:"createdAt"`
	UpdatedAt               string                      `json:"updatedAt"`
	ClosedAt                *string                     `json:"closedAt"`
	FirstEffectiveContactAt *string                     `json:"firstEffectiveContactAt,omitempty"`
	FirstVisitAt            *string                     `json:"firstVisitAt,omitempty"`
	ConvertedDealID         string                      `json:"convertedDealId,omitempty"`
	StageChangedAt          *string                     `json:"stageChangedAt,omitempty"`
	KPIEstimated            bool                        `json:"kpiEstimated,omitempty"`
	StageHistory            []StageHistoryEntryResponse `json:"stageHistory,omitempty"`
}

type StageHistoryEntryResponse struct {
	Stage     string `json:"stage"`
	EnteredAt string `json:"enteredAt"`
	ChangedBy string `json:"changedBy,omitempty"`
	Estimated bool   `json:"estimated,omitempty"`
}

type PaginationMeta struct {
	Page        int   `json:"page"`
	Limit       int   `json:"limit"`
	Total       int64 `json:"total"`
	TotalPages  int   `json:"totalPages"`
	HasNextPage bool  `json:"hasNextPage"`
	HasPrevPage bool  `json:"hasPrevPage"`
}

type PaginatedLeadsResponse struct {
	Data       []*LeadResponse `json:"data"`
	Pagination PaginationMeta  `json:"pagination"`
}
