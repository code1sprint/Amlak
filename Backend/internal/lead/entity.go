package lead

import "time"

const (
	IntentBuy  = "BUY"
	IntentRent = "RENT"
)

var ValidIntents = []string{IntentBuy, IntentRent}

const (
	StageNew         = "NEW"
	StageContacted   = "CONTACTED"
	StageInterested  = "INTERESTED"
	StageNegotiation = "NEGOTIATION"
	StageClosed      = "CLOSED"
	StageLost        = "LOST"
)

var ValidStages = []string{
	StageNew,
	StageContacted,
	StageInterested,
	StageNegotiation,
	StageClosed,
	StageLost,
}

type Lead struct {
	ID                   string
	CustomerID           string
	Intent               string
	Stage                string
	Source               string
	BudgetMin            *float64
	BudgetMax            *float64
	MortgageMax          *float64
	RentMax              *float64
	PropertyTypes        []string
	PreferredAreas       []string
	AreaMin              *float64
	AreaMax              *float64
	RoomsMin             *int
	Notes                string
	AssignedConsultantID string
	MatchedPropertyIDs   []string
	NextContactAt        *time.Time // next planned follow-up on this demand intent
	CreatedAt            time.Time
	UpdatedAt            time.Time
	ClosedAt             *time.Time
}

func IsValidIntent(v string) bool {
	for _, x := range ValidIntents {
		if x == v {
			return true
		}
	}
	return false
}

func IsValidStage(v string) bool {
	for _, x := range ValidStages {
		if x == v {
			return true
		}
	}
	return false
}
