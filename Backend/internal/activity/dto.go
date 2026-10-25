package activity

type CreateActivityRequest struct {
	CustomerID          string  `json:"customerId" validate:"required"`
	SecondaryCustomerID string  `json:"secondaryCustomerId" validate:"omitempty"`
	SecondPartyRole     string  `json:"secondPartyRole" validate:"omitempty,oneof=BUYER SELLER TENANT LANDLORD OTHER"`
	LeadID              string  `json:"leadId" validate:"omitempty"`
	PropertyID          string  `json:"propertyId" validate:"omitempty"`
	DealID              string  `json:"dealId" validate:"omitempty"`
	Type                string  `json:"type" validate:"required,oneof=CALL MEETING VISIT REMINDER NOTE EMAIL WHATSAPP"`
	Title               string  `json:"title" validate:"required,min=2,max=200"`
	Description         string  `json:"description" validate:"omitempty,max=4000"`
	Status              string  `json:"status" validate:"omitempty,oneof=PENDING COMPLETED CANCELLED"`
	ScheduledAt         string  `json:"scheduledAt" validate:"required"` // RFC3339
	CompletedAt         *string `json:"completedAt" validate:"omitempty"`
	ConsultantID        string  `json:"consultantId" validate:"omitempty"`
	RequireSuperAdmin   bool    `json:"requireSuperAdmin"`
	DurationMin         *int    `json:"durationMin" validate:"omitempty,min=15,max=480"`
	Outcome             string  `json:"outcome" validate:"omitempty,oneof=CONNECTED NO_ANSWER INTERESTED NOT_INTERESTED RESCHEDULED VISIT_DONE CALLBACK_REQUESTED"`
	OutcomeNote         string  `json:"outcomeNote" validate:"omitempty,max=2000"`
}

type UpdateActivityRequest struct {
	CustomerID          *string `json:"customerId" validate:"omitempty"`
	SecondaryCustomerID *string `json:"secondaryCustomerId" validate:"omitempty"`
	SecondPartyRole     *string `json:"secondPartyRole" validate:"omitempty,oneof=BUYER SELLER TENANT LANDLORD OTHER"`
	LeadID              *string `json:"leadId" validate:"omitempty"`
	PropertyID          *string `json:"propertyId" validate:"omitempty"`
	DealID              *string `json:"dealId" validate:"omitempty"`
	Type                *string `json:"type" validate:"omitempty,oneof=CALL MEETING VISIT REMINDER NOTE EMAIL WHATSAPP"`
	Title               *string `json:"title" validate:"omitempty,min=2,max=200"`
	Description         *string `json:"description" validate:"omitempty,max=4000"`
	Status              *string `json:"status" validate:"omitempty,oneof=PENDING COMPLETED CANCELLED"`
	ScheduledAt         *string `json:"scheduledAt" validate:"omitempty"`
	CompletedAt         *string `json:"completedAt" validate:"omitempty"`
	ConsultantID        *string `json:"consultantId" validate:"omitempty"`
	RequireSuperAdmin   *bool   `json:"requireSuperAdmin"`
	DurationMin         *int    `json:"durationMin" validate:"omitempty,min=15,max=480"`
	Outcome             *string `json:"outcome" validate:"omitempty,oneof=CONNECTED NO_ANSWER INTERESTED NOT_INTERESTED RESCHEDULED VISIT_DONE CALLBACK_REQUESTED"`
	OutcomeNote         *string `json:"outcomeNote" validate:"omitempty,max=2000"`
}

type ListActivitiesQuery struct {
	Page                int
	Limit               int
	Search              string
	SortBy              string
	SortOrder           string
	CustomerID          string
	SecondaryCustomerID string
	LeadID              string
	PropertyID          string
	DealID              string
	ConsultantID        string
	Type                string
	Status              string
	From                string // RFC3339 optional
	To                  string
}

type ActivityResponse struct {
	ID                  string  `json:"id"`
	CustomerID          string  `json:"customerId"`
	SecondaryCustomerID string  `json:"secondaryCustomerId,omitempty"`
	SecondPartyRole     string  `json:"secondPartyRole,omitempty"`
	LeadID              string  `json:"leadId,omitempty"`
	PropertyID          string  `json:"propertyId,omitempty"`
	DealID              string  `json:"dealId,omitempty"`
	Type                string  `json:"type"`
	Title               string  `json:"title"`
	Description         string  `json:"description"`
	Status              string  `json:"status"`
	ScheduledAt         string  `json:"scheduledAt"`
	CompletedAt         *string `json:"completedAt"`
	ConsultantID        string  `json:"consultantId"`
	RequireSuperAdmin   bool    `json:"requireSuperAdmin"`
	DurationMin         int     `json:"durationMin"`
	Outcome             string  `json:"outcome,omitempty"`
	OutcomeNote         string  `json:"outcomeNote,omitempty"`
	CreatedAt           string  `json:"createdAt"`
	UpdatedAt           string  `json:"updatedAt"`
}

type PaginationMeta struct {
	Page        int   `json:"page"`
	Limit       int   `json:"limit"`
	Total       int64 `json:"total"`
	TotalPages  int   `json:"totalPages"`
	HasNextPage bool  `json:"hasNextPage"`
	HasPrevPage bool  `json:"hasPrevPage"`
}

type PaginatedActivitiesResponse struct {
	Data       []*ActivityResponse `json:"data"`
	Pagination PaginationMeta      `json:"pagination"`
}

type SAAvailabilityRequest struct {
	ScheduledAt       string `json:"scheduledAt" validate:"required"` // RFC3339 proposed start
	DurationMin       *int   `json:"durationMin" validate:"omitempty,min=15,max=480"`
	ExcludeActivityID string `json:"excludeActivityId"`
	// How many free slot suggestions to return (default 8).
	Limit *int `json:"limit" validate:"omitempty,min=1,max=20"`
}

type FreeSlot struct {
	Start string `json:"start"` // RFC3339
	End   string `json:"end"`
	Label string `json:"label,omitempty"`
}

type BusyBlock struct {
	ActivityID   string `json:"activityId"`
	Title        string `json:"title"`
	ScheduledAt  string `json:"scheduledAt"`
	EndsAt       string `json:"endsAt"`
	CustomerID   string `json:"customerId,omitempty"`
	ConsultantID string `json:"consultantId,omitempty"`
}

// SATimeSegment is one free or busy slice inside a local workday timeline.
type SATimeSegment struct {
	Start        string `json:"start"`
	End          string `json:"end"`
	Kind         string `json:"kind"` // "free" | "busy"
	ActivityID   string `json:"activityId,omitempty"`
	Title        string `json:"title,omitempty"`
	CustomerID   string `json:"customerId,omitempty"`
	ConsultantID string `json:"consultantId,omitempty"`
}

// SADaySchedule is the SA calendar for one local calendar day (no past days).
type SADaySchedule struct {
	Date     string          `json:"date"` // YYYY-MM-DD in Asia/Tehran
	Segments []SATimeSegment `json:"segments"`
}

type SAAvailabilityResponse struct {
	Available     bool            `json:"available"`
	Conflict      bool            `json:"conflict"`
	ProposedStart string          `json:"proposedStart"`
	ProposedEnd   string          `json:"proposedEnd"`
	DurationMin   int             `json:"durationMin"`
	Busy          []BusyBlock     `json:"busy,omitempty"`
	FreeSlots     []FreeSlot      `json:"freeSlots,omitempty"`
	Days          []SADaySchedule `json:"days,omitempty"`
	Message       string          `json:"message,omitempty"`
}
