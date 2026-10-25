package activity

import "time"

const (
	TypeCall     = "CALL"
	TypeMeeting  = "MEETING"
	TypeVisit    = "VISIT"
	TypeReminder = "REMINDER"
	TypeNote     = "NOTE"
	TypeEmail    = "EMAIL"
	TypeWhatsApp = "WHATSAPP"
)

var ValidTypes = []string{
	TypeCall, TypeMeeting, TypeVisit, TypeReminder, TypeNote, TypeEmail, TypeWhatsApp,
}

const (
	StatusPending   = "PENDING"
	StatusCompleted = "COMPLETED"
	StatusCancelled = "CANCELLED"
)

var ValidStatuses = []string{StatusPending, StatusCompleted, StatusCancelled}

// Sales outcome codes for Iranian real-estate follow-ups (English enum, CALL-style).
const (
	OutcomeConnected         = "CONNECTED"
	OutcomeNoAnswer          = "NO_ANSWER"
	OutcomeInterested        = "INTERESTED"
	OutcomeNotInterested     = "NOT_INTERESTED"
	OutcomeRescheduled       = "RESCHEDULED"
	OutcomeVisitDone         = "VISIT_DONE"
	OutcomeCallbackRequested = "CALLBACK_REQUESTED"
)

var ValidOutcomes = []string{
	OutcomeConnected,
	OutcomeNoAnswer,
	OutcomeInterested,
	OutcomeNotInterested,
	OutcomeRescheduled,
	OutcomeVisitDone,
	OutcomeCallbackRequested,
}

// Types that should carry an outcome when marked COMPLETED.
var OutcomePreferredTypes = map[string]bool{
	TypeCall:    true,
	TypeMeeting: true,
	TypeVisit:   true,
}

// SuperAdminMandatoryDuration is the minimum conflict window when SA presence is required (~1 hour).
const SuperAdminMandatoryDuration = 60 * time.Minute

// DefaultDuration is used when requireSuperAdmin is false (informational only).
const DefaultDuration = 30 * time.Minute

const (
	PartyBuyer    = "BUYER"
	PartySeller   = "SELLER"
	PartyTenant   = "TENANT"
	PartyLandlord = "LANDLORD"
	PartyOther    = "OTHER"
)

var ValidPartyRoles = []string{
	PartyBuyer, PartySeller, PartyTenant, PartyLandlord, PartyOther,
}

func IsValidPartyRole(v string) bool {
	if v == "" {
		return true
	}
	for _, x := range ValidPartyRoles {
		if x == v {
			return true
		}
	}
	return false
}

type Activity struct {
	ID                  string
	CustomerID          string
	SecondaryCustomerID string // optional — second party (e.g. seller/landlord in joint meetings)
	SecondPartyRole     string // optional — SELLER | LANDLORD | BUYER | TENANT | OTHER
	LeadID              string // optional — demand intent / funnel card
	PropertyID          string // optional — linked file (supply)
	DealID              string // optional — formal transaction case
	Type                string
	Title               string
	Description         string
	Status              string
	ScheduledAt         time.Time
	CompletedAt         *time.Time
	ConsultantID        string
	RequireSuperAdmin   bool
	DurationMin         int // stored minutes; when RequireSuperAdmin and <60, treated as 60
	Outcome             string
	OutcomeNote         string
	CreatedAt           time.Time
	UpdatedAt           time.Time
}

func IsValidType(v string) bool {
	for _, x := range ValidTypes {
		if x == v {
			return true
		}
	}
	return false
}

func IsValidStatus(v string) bool {
	for _, x := range ValidStatuses {
		if x == v {
			return true
		}
	}
	return false
}

func IsValidOutcome(v string) bool {
	for _, x := range ValidOutcomes {
		if x == v {
			return true
		}
	}
	return false
}

func RequiresOutcomeOnComplete(activityType string) bool {
	return OutcomePreferredTypes[activityType]
}

// EffectiveDuration returns the busy window length for conflict checks.
func (a *Activity) EffectiveDuration() time.Duration {
	if a == nil {
		return DefaultDuration
	}
	if a.RequireSuperAdmin {
		d := time.Duration(a.DurationMin) * time.Minute
		if d < SuperAdminMandatoryDuration {
			return SuperAdminMandatoryDuration
		}
		return d
	}
	if a.DurationMin > 0 {
		return time.Duration(a.DurationMin) * time.Minute
	}
	return DefaultDuration
}

func (a *Activity) BusyEnd() time.Time {
	return a.ScheduledAt.Add(a.EffectiveDuration())
}
