package lead

import "time"

const (
	IntentBuy  = "BUY"
	IntentRent = "RENT"

	// MinBuyBudgetToman is the floor for BUY budgetMin/budgetMax.
	// Values below this are almost always unit typos (e.g. 15 instead of 15e9)
	// relative to Iranian property prices in تومان.
	MinBuyBudgetToman = 10_000_000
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

	// KPI v1 denormalized fields (write-once for first* and convertedDealId).
	FirstEffectiveContactAt *time.Time
	FirstVisitAt            *time.Time
	ConvertedDealID         string
	StageChangedAt          *time.Time
	KPIEstimated            bool
	BackfilledAt            *time.Time

	// KPI v2 append-only funnel history. Never rewrite existing rows.
	StageHistory []StageHistoryEntry
}

// StageHistoryEntry is one observed (or backfilled) entry into a lead stage.
type StageHistoryEntry struct {
	Stage     string
	EnteredAt time.Time
	ChangedBy string
	Estimated bool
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

// AppendStageHistory appends one history row. Callers must not rewrite prior rows.
func AppendStageHistory(l *Lead, stage, changedBy string, at time.Time, estimated bool) {
	if l == nil || stage == "" {
		return
	}
	if at.IsZero() {
		at = time.Now().UTC()
	}
	l.StageHistory = append(l.StageHistory, StageHistoryEntry{
		Stage:     stage,
		EnteredAt: at.UTC(),
		ChangedBy: changedBy,
		Estimated: estimated,
	})
}

// RecordStageChange updates stage + stageChangedAt and appends history.
// No-op when the stage is unchanged. Never rewrites prior history.
func RecordStageChange(l *Lead, newStage, changedBy string, at time.Time) {
	if l == nil || newStage == "" || newStage == l.Stage {
		return
	}
	if at.IsZero() {
		at = time.Now().UTC()
	}
	utc := at.UTC()
	l.Stage = newStage
	l.StageChangedAt = &utc
	AppendStageHistory(l, newStage, changedBy, utc, false)
	if newStage == StageClosed || newStage == StageLost {
		l.ClosedAt = &utc
	} else {
		l.ClosedAt = nil
	}
}

// IncompleteStageHistory reconstructs history when none was recorded.
// Does not invent skipped middle stages. All synthesized rows are estimated.
func IncompleteStageHistory(stage string, createdAt time.Time, stageChangedAt *time.Time) []StageHistoryEntry {
	if createdAt.IsZero() {
		createdAt = time.Now().UTC()
	}
	out := []StageHistoryEntry{{
		Stage:     StageNew,
		EnteredAt: createdAt.UTC(),
		Estimated: true,
	}}
	if stage != "" && stage != StageNew {
		at := createdAt
		if stageChangedAt != nil && !stageChangedAt.IsZero() {
			at = *stageChangedAt
		}
		out = append(out, StageHistoryEntry{
			Stage:     stage,
			EnteredAt: at.UTC(),
			Estimated: true,
		})
	}
	return out
}
