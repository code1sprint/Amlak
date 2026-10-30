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

type AINextActivitySuggestion struct {
	ShouldSchedule bool   `json:"shouldSchedule"`
	Type           string `json:"type"`
	Title          string `json:"title"`
	SuggestedDays  int    `json:"suggestedDays"`
	SuggestedHour  *int   `json:"suggestedHour,omitempty"`
	Reason         string `json:"reason,omitempty"`
}

type AIAnalyzeNoteRequest struct {
	ActivityType     string `json:"activityType" validate:"required,oneof=CALL MEETING VISIT REMINDER NOTE EMAIL WHATSAPP"`
	RawNote          string `json:"rawNote" validate:"required,min=2,max=4000"`
	CurrentLeadStage string `json:"currentLeadStage,omitempty"`
	CustomerName     string `json:"customerName,omitempty"`
}

type AIAnalyzeNoteResponse struct {
	Outcome            string                    `json:"outcome"`
	OutcomeNote        string                    `json:"outcomeNote"`
	SuggestedLeadStage *string                   `json:"suggestedLeadStage,omitempty"`
	StageReason        *string                   `json:"stageReason,omitempty"`
	NextActivity       *AINextActivitySuggestion `json:"nextActivity,omitempty"`
	Model              string                    `json:"model"`
	Engine             string                    `json:"engine"`
}

type AIActivityItemIn struct {
	ID            string `json:"id"`
	Type          string `json:"type"`
	Title         string `json:"title"`
	Description   string `json:"description"`
	ScheduledAt   string `json:"scheduledAt"`
	IsOverdue     bool   `json:"isOverdue"`
	LeadID        string `json:"leadId,omitempty"`
	LeadStage     string `json:"leadStage,omitempty"`
	CustomerName  string `json:"customerName,omitempty"`
	PropertyTitle string `json:"propertyTitle,omitempty"`
}

type AIWorkbenchPrioritizeRequest struct {
	Activities     []AIActivityItemIn `json:"activities"`
	ConsultantName string             `json:"consultantName,omitempty"`
	CurrentTime    string             `json:"currentTime,omitempty"`
}

type AIPrioritizedActivityItem struct {
	ActivityID           string  `json:"activityId"`
	Priority             string  `json:"priority"` // CRITICAL, HIGH, MEDIUM, LOW
	Score                int     `json:"score"`
	Reason               string  `json:"reason"`
	SuggestedAction      string  `json:"suggestedAction"`
	SuggestedTimeSlot    string  `json:"suggestedTimeSlot"`
	SuggestedScheduledAt *string `json:"suggestedScheduledAt,omitempty"`
}

type AIDailyTimelineBlock struct {
	TimeSlot         string   `json:"timeSlot"`
	Title            string   `json:"title"`
	ActivityIDs      []string `json:"activityIds"`
	FocusDescription string   `json:"focusDescription"`
}

type AIWorkbenchPrioritizeResponse struct {
	Summary               string                       `json:"summary"`
	PrioritizedActivities []AIPrioritizedActivityItem `json:"prioritizedActivities"`
	DailyTimeline         []AIDailyTimelineBlock       `json:"dailyTimeline"`
	Model                 string                       `json:"model"`
	Engine                string                       `json:"engine"`
}

type AIBriefingCustomerInfo struct {
	ID     string `json:"id"`
	Name   string `json:"name"`
	Mobile string `json:"mobile"`
	Notes  string `json:"notes"`
}

type AIBriefingLeadInfo struct {
	ID             string   `json:"id"`
	Intent         string   `json:"intent"`
	Stage          string   `json:"stage"`
	BudgetMin      *float64 `json:"budgetMin,omitempty"`
	BudgetMax      *float64 `json:"budgetMax,omitempty"`
	MortgageMax    *float64 `json:"mortgageMax,omitempty"`
	RentMax        *float64 `json:"rentMax,omitempty"`
	PropertyTypes  []string `json:"propertyTypes"`
	PreferredAreas []string `json:"preferredAreas"`
	AreaMin        *float64 `json:"areaMin,omitempty"`
	AreaMax        *float64 `json:"areaMax,omitempty"`
	RoomsMin       *int     `json:"roomsMin,omitempty"`
	Notes          string   `json:"notes"`
}

type AIBriefingHistoryItem struct {
	ActivityID   string  `json:"activityId"`
	Type         string  `json:"type"`
	Title        string  `json:"title"`
	Outcome      *string `json:"outcome,omitempty"`
	OutcomeNote  *string `json:"outcomeNote,omitempty"`
	PropertyCode *string `json:"propertyCode,omitempty"`
	ScheduledAt  *string `json:"scheduledAt,omitempty"`
	CompletedAt  *string `json:"completedAt,omitempty"`
}

type AIBriefingPropertyItem struct {
	PropertyID string   `json:"propertyId"`
	Code       string   `json:"code"`
	Title      string   `json:"title"`
	DealType   string   `json:"dealType"`
	Price      float64  `json:"price"`
	Mortgage   float64  `json:"mortgage"`
	Rent       float64  `json:"rent"`
	District   string   `json:"district"`
	City       string   `json:"city"`
	Rooms      int      `json:"rooms"`
	Area       float64  `json:"area"`
	Score      int      `json:"score"`
	Reasons    []string `json:"reasons"`
}

type AICommunicationDrafts struct {
	VisitReminder       string `json:"visitReminder"`
	PostMeetingFollowup string `json:"postMeetingFollowup"`
	NewOptionsPitch     string `json:"newOptionsPitch"`
}

type AIPreCallBriefingRequest struct {
	ActivityID          string                   `json:"activityId"`
	ActivityType        string                   `json:"activityType"`
	ActivityTitle       string                   `json:"activityTitle"`
	ActivityDescription string                   `json:"activityDescription"`
	ScheduledAt         *string                  `json:"scheduledAt,omitempty"`
	ConsultantName      string                   `json:"consultantName"`
	AgencyName          string                   `json:"agencyName"`
	Customer            *AIBriefingCustomerInfo  `json:"customer,omitempty"`
	Lead                *AIBriefingLeadInfo      `json:"lead,omitempty"`
	RecentHistory       []AIBriefingHistoryItem  `json:"recentHistory"`
	MatchingProperties  []AIBriefingPropertyItem `json:"matchingProperties"`
}

type AIPreCallBriefingResponse struct {
	ThreeLineSummary    []string                 `json:"threeLineSummary"`
	KeyTalkingPoints    []string                 `json:"keyTalkingPoints"`
	MatchedProperties   []AIBriefingPropertyItem `json:"matchedProperties"`
	CommunicationDrafts AICommunicationDrafts    `json:"communicationDrafts"`
	Model               string                   `json:"model"`
	Engine              string                   `json:"engine"`
}



