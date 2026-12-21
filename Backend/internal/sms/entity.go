package sms

import "time"

const (
	SettingsKey = "default"

	KindConfirmation = "CONFIRMATION"
	KindReminder     = "REMINDER"
	KindRetry        = "RETRY"

	StatusPending   = "PENDING"
	StatusSent      = "SENT"
	StatusFailed    = "FAILED"
	StatusCancelled = "CANCELLED"

	DefaultTemplateID      = 292972
	DefaultStaffTemplateID = 233799
	DefaultBaseURL         = "https://api.sms.ir/v1"

	RecipientTypeCustomer          = "customer"
	RecipientTypeConsultant        = "consultant"
	RecipientTypeSuperAdmin        = "super_admin"
	RecipientTypeConsultantPartner = "consultant_partner"
)

// Settings is the singleton SMS panel configuration.
// APIKey may be stored in DB (panel); when empty, the service falls back to SMS_API_KEY env.
type Settings struct {
	ID                string
	Key               string
	Enabled           bool
	TemplateID        int // customer template (NAME, DATE, TIME, ACTIVITY_TYPE)
	StaffTemplateID   int // staff template (NAME, DATE, TIME, CUSTOMER_NAME, ACTIVITY_TYPE)
	LineNumber        int64
	SenderName        string
	ReminderOffsetMin int
	// AllowedIP is informational (sms.ir panel whitelist); not enforced here.
	AllowedIP string
	// APIKey is the sms.ir x-api-key when set via Super Admin panel. Never expose in list APIs.
	APIKey    string
	CreatedAt time.Time
	UpdatedAt time.Time
}

const DefaultSenderName = "املاک پالیز"

func DefaultSettings() *Settings {
	now := time.Now().UTC()
	return &Settings{
		Key:               SettingsKey,
		Enabled:           true,
		TemplateID:        DefaultTemplateID,
		StaffTemplateID:   DefaultStaffTemplateID,
		LineNumber:        0,
		SenderName:        DefaultSenderName,
		ReminderOffsetMin: 60,
		AllowedIP:         "192.168.1.1",
		CreatedAt:         now,
		UpdatedAt:         now,
	}
}

// Log is an audit trail entry for one SMS attempt (immediate or scheduled).
type Log struct {
	ID             string
	Kind           string
	Status         string
	Mobile         string
	RecipientName  string
	RecipientType  string // customer | consultant | super_admin
	TemplateID     int
	Params         map[string]string
	BodyPreview    string
	MessageID      int64
	Cost           float64
	ProviderStatus int
	ProviderMsg    string
	PackID         string
	Error          string

	SentByUserID string
	SentByName   string
	SentByRole   string

	CustomerID   string
	CustomerName string
	ActivityID   string
	// ConsultantUserID is the assigned consultant for this activity SMS.
	// Non–super-admins see logs where they are sender OR assigned consultant.
	ConsultantUserID string

	AppointmentAt time.Time
	ScheduledFor  *time.Time // when PENDING reminder should send; nil for immediate

	CreatedAt time.Time
	SentAt    *time.Time
	UpdatedAt time.Time
}
