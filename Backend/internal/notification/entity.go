package notification

import (
	"context"
	"time"
)

const (
	TypeLeadAssigned          = "lead.assigned"
	TypeDealAssigned          = "deal.assigned"
	TypeDealCollaboratorAdded = "deal.collaborator_added"
	TypeActivityAssigned      = "activity.assigned"
	TypeActivityOverdue       = "activity.overdue"
	TypeActivitySoon          = "activity.soon"
	TypeActivityCoWork        = "activity.cowork"
	TypeLeadSLAWarning        = "lead.sla_warning"
	TypeLeadSLABreach         = "lead.sla_breach"
	TypeLeadLost              = "lead.lost"
	TypeDealLost              = "deal.lost"
	TypeDealMilestone         = "deal.milestone"
	TypePropertyStatus        = "property.status"
	TypeSMSFailed             = "sms.failed"
	TypeManagerDigest         = "manager.digest"
	TypeManagerManual         = "manager.manual"
	TypeManagerKPIBrief       = "manager.kpi_brief"
	TypeChatMessage           = "chat.message"
	TypeLicenseQuotaWarning   = "license.quota_warning"
	TypeLicenseQuotaExceeded  = "license.quota_exceeded"
)

var AllTypes = []string{
	TypeLeadAssigned,
	TypeDealAssigned,
	TypeDealCollaboratorAdded,
	TypeActivityAssigned,
	TypeActivityOverdue,
	TypeActivitySoon,
	TypeActivityCoWork,
	TypeLeadSLAWarning,
	TypeLeadSLABreach,
	TypeLeadLost,
	TypeDealLost,
	TypeDealMilestone,
	TypePropertyStatus,
	TypeSMSFailed,
	TypeManagerDigest,
	TypeManagerManual,
	TypeManagerKPIBrief,
	TypeChatMessage,
	TypeLicenseQuotaWarning,
	TypeLicenseQuotaExceeded,
}

const (
	PriorityNormal = "normal"
	PriorityHigh   = "high"
)

const (
	ChannelOff       = "off"
	ChannelInApp     = "in_app"
	ChannelInAppPush = "in_app_push"
)

const (
	EntityLead     = "lead"
	EntityDeal     = "deal"
	EntityActivity = "activity"
	EntityProperty = "property"
	EntitySMS      = "sms"
)

const (
	DefaultTimezone   = "Asia/Tehran"
	DefaultQuietStart = "09:00"
	DefaultQuietEnd   = "18:00"
	SoonWindow        = time.Hour
)

// DefaultActiveWeekdays is Sat–Thu (Go weekday: Sun=0 … Sat=6). Friday is off.
var DefaultActiveWeekdays = []int{
	int(time.Saturday),
	int(time.Sunday),
	int(time.Monday),
	int(time.Tuesday),
	int(time.Wednesday),
	int(time.Thursday),
}

// Notification is one inbox row (source of truth). Schema is sized for phases A–C.
type Notification struct {
	ID          string
	UserID      string
	Type        string
	Priority    string
	Title       string
	Body        string
	EntityType  string
	EntityID    string
	Href        string
	DedupeKey   string
	ActorUserID string
	ReadAt      *time.Time
	SeenAt      *time.Time
	CreatedAt   time.Time
	InApp       bool
	Push        bool
	PushSentAt  *time.Time
	Meta        map[string]any
}

// Event is the write-side input to Service.Emit.
type Event struct {
	Type        string
	Priority    string
	Title       string
	Body        string
	EntityType  string
	EntityID    string
	Href        string
	DedupeKey   string
	ActorUserID string
	Recipients  []string
	Meta        map[string]any
}

// QuietHours is the user-overridable delivery window (not a silent window).
// When Enabled, Web Push is sent only on Days between Start and End in Timezone.
type QuietHours struct {
	Enabled  bool
	Timezone string
	Days     []int // Go weekday ints
	Start    string
	End      string
}

// Preferences is per-user channel + quiet-hours config.
type Preferences struct {
	UserID    string
	Types     map[string]string
	Quiet     QuietHours
	CreatedAt time.Time
	UpdatedAt time.Time
}

// PushSubscription is a browser Web Push endpoint (Phase B).
type PushSubscription struct {
	ID        string
	UserID    string
	Endpoint  string
	P256dh    string
	Auth      string
	UserAgent string
	CreatedAt time.Time
	UpdatedAt time.Time
}

// CueActivity is a worker-facing activity row (no activity package import).
type CueActivity struct {
	ID           string
	ConsultantID string
	Title        string
}

// ActivityCueSource is implemented in bootstrap to avoid an import cycle.
type ActivityCueSource interface {
	ListPendingOverdue(ctx context.Context, now time.Time, limit int) ([]CueActivity, error)
	ListPendingSoon(ctx context.Context, from, to time.Time, limit int) ([]CueActivity, error)
}

// SLALead is a worker-facing lead row (Phase C).
type SLALead struct {
	ID                   string
	AssignedConsultantID string
	CreatedAt            time.Time
}

// LeadSLASource is implemented in bootstrap (Phase C).
type LeadSLASource interface {
	ListNewWithoutFirstContact(ctx context.Context, limit int) ([]SLALead, error)
}

// ManagerSource lists active managers for digests (Phase C).
type ManagerSource interface {
	ListManagerIDs(ctx context.Context) ([]string, error)
}

// DigestCounts feeds the morning manager digest (Phase C).
type DigestCounts struct {
	SLABreaches  int
	LostLeads    int
	LostDeals    int
	SMSFailures  int
}

// DigestSource is implemented in bootstrap (Phase C).
type DigestSource interface {
	CountYesterdayExceptions(ctx context.Context, now time.Time) (DigestCounts, error)
}

// KPIBriefSource returns org-scoped current-month KPI JSON (same shape as GET /reports/kpi).
type KPIBriefSource interface {
	OrgKPIJSON(ctx context.Context) ([]byte, error)
}

// KPIBriefAI calls the AI sidecar for Persian narrative. Tests may inject a mock.
type KPIBriefAI interface {
	KPIBrief(ctx context.Context, kpiJSON []byte) (title, body, model string, err error)
}

const (
	ManualDailyLimit  = 3
	ManualTitleMax    = 80
	ManualBodyMax     = 280
	ManualDefaultHref = "/dashboard"
)

// StaffMember is a directory row used to resolve manual-send recipients.
type StaffMember struct {
	ID     string
	Role   string
	Active bool
}

// StaffSource is implemented in bootstrap (user service) to avoid an import cycle.
type StaffSource interface {
	GetByID(ctx context.Context, id string) (*StaffMember, error)
	ListActiveByRole(ctx context.Context, role string) ([]StaffMember, error)
}

func DefaultQuietHours() QuietHours {
	days := make([]int, len(DefaultActiveWeekdays))
	copy(days, DefaultActiveWeekdays)
	return QuietHours{
		Enabled:  true,
		Timezone: DefaultTimezone,
		Days:     days,
		Start:    DefaultQuietStart,
		End:      DefaultQuietEnd,
	}
}

func DefaultPreferences(userID string) *Preferences {
	now := time.Now().UTC()
	types := make(map[string]string, len(AllTypes))
	for _, t := range AllTypes {
		types[t] = ChannelInAppPush
	}
	return &Preferences{
		UserID:    userID,
		Types:     types,
		Quiet:     DefaultQuietHours(),
		CreatedAt: now,
		UpdatedAt: now,
	}
}

func (p *Preferences) ChannelFor(typ string) string {
	if p != nil && p.Types != nil {
		if v, ok := p.Types[typ]; ok {
			switch v {
			case ChannelOff, ChannelInApp, ChannelInAppPush:
				return v
			}
		}
	}
	return ChannelInAppPush
}

// BypassQuiet reports types that may send Web Push outside the delivery window.
func BypassQuiet(typ string) bool {
	switch typ {
	case TypeActivitySoon, TypeActivityOverdue, TypeLeadSLAWarning, TypeLeadSLABreach:
		return true
	default:
		return false
	}
}

func IsValidType(v string) bool {
	for _, t := range AllTypes {
		if t == v {
			return true
		}
	}
	return false
}

func IsValidChannel(v string) bool {
	switch v {
	case ChannelOff, ChannelInApp, ChannelInAppPush:
		return true
	default:
		return false
	}
}
