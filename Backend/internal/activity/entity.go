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

// SuperAdminMandatoryDuration is the minimum conflict window when SA presence is required (~1 hour).
const SuperAdminMandatoryDuration = 60 * time.Minute

// DefaultDuration is used when requireSuperAdmin is false (informational only).
const DefaultDuration = 30 * time.Minute

type Activity struct {
	ID                 string
	CustomerID         string
	Type               string
	Title              string
	Description        string
	Status             string
	ScheduledAt        time.Time
	CompletedAt        *time.Time
	ConsultantID       string
	RequireSuperAdmin  bool
	DurationMin        int // stored minutes; when RequireSuperAdmin and <60, treated as 60
	CreatedAt          time.Time
	UpdatedAt          time.Time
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
