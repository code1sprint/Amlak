package match

// SuggestRequest is the optional body for POST /leads/:id/match.
type SuggestRequest struct {
	Limit             *int     `json:"limit"`
	PriceTolerancePct *float64 `json:"priceTolerancePct"`
	IncludeReserved   *bool    `json:"includeReserved"`
	// IncludeAi requests optional LLM explain/reorder when AI sidecar is configured.
	IncludeAi *bool `json:"includeAi"`
}

// CriteriaEcho summarizes hard-filter inputs applied for this suggestion.
type CriteriaEcho struct {
	Intent            string   `json:"intent"`
	DealTypes         []string `json:"dealTypes"`
	PropertyTypes     []string `json:"propertyTypes"`
	PreferredAreas    []string `json:"preferredAreas"`
	// ExpandedAreas is preferredAreas after M2 synonym expansion (filter input).
	ExpandedAreas     []string `json:"expandedAreas,omitempty"`
	BudgetMin         *float64 `json:"budgetMin,omitempty"`
	BudgetMax         *float64 `json:"budgetMax,omitempty"`
	MortgageMax       *float64 `json:"mortgageMax,omitempty"`
	RentMax           *float64 `json:"rentMax,omitempty"`
	AreaMin           *float64 `json:"areaMin,omitempty"`
	AreaMax           *float64 `json:"areaMax,omitempty"`
	RoomsMin          *int     `json:"roomsMin,omitempty"`
	PriceTolerancePct float64  `json:"priceTolerancePct"`
	Statuses          []string `json:"statuses"`
}

// Candidate is one scored property suggestion (draft only).
type Candidate struct {
	PropertyID   string   `json:"propertyId"`
	Code         string   `json:"code"`
	Title        string   `json:"title"`
	PropertyType string   `json:"propertyType,omitempty"`
	DealType     string   `json:"dealType"`
	Status       string   `json:"status"`
	Price      float64  `json:"price"`
	Mortgage   float64  `json:"mortgage,omitempty"`
	Rent       float64  `json:"rent,omitempty"`
	District   string   `json:"district"`
	City       string   `json:"city"`
	Area       float64  `json:"area"`
	Rooms      int      `json:"rooms"`
	HasImages  bool     `json:"hasImages"`
	Score      int      `json:"score"`
	Reasons    []string `json:"reasons"`
	Cautions   []string `json:"cautions,omitempty"`
}

// Meta describes engine telemetry for the response.
type Meta struct {
	Scanned           int           `json:"scanned"`
	Returned          int           `json:"returned"`
	Engine            string        `json:"engine"`
	AiLatencyMs       *int64        `json:"aiLatencyMs,omitempty"`
	EmbedBonusApplied bool          `json:"embedBonusApplied,omitempty"`
	// RejectCounts is set when the result set is empty: first-failure tallies
	// over a broader status+dealType scan (helps explain «هیچی»).
	RejectCounts *RejectCounts `json:"rejectCounts,omitempty"`
	// BudgetScaleIssue is set when BUY budgetMin/Max look like a unit typo
	// (below lead.MinBuyBudgetToman) — usually on legacy rows that predate write validation.
	BudgetScaleIssue string `json:"budgetScaleIssue,omitempty"`
	// NearMisses are optional same-area samples that failed primarily on type/rooms/size
	// (empty-state UX hint; max 3).
	NearMisses []NearMiss `json:"nearMisses,omitempty"`
}

// NearMiss is a property that almost matched (hard criteria failed on type/rooms/size).
type NearMiss struct {
	PropertyID string `json:"propertyId"`
	Code       string `json:"code"`
	Title      string `json:"title"`
	District   string `json:"district"`
	PropertyType string `json:"propertyType"`
	Area       float64 `json:"area"`
	Rooms      int     `json:"rooms"`
	Price      float64 `json:"price,omitempty"`
	RejectReason string `json:"rejectReason"` // type | rooms | size
}

// SuggestResponse is the match draft payload.
type SuggestResponse struct {
	LeadID     string       `json:"leadId"`
	Criteria   CriteriaEcho `json:"criteria"`
	Candidates []Candidate  `json:"candidates"`
	Meta       Meta         `json:"meta"`
}
