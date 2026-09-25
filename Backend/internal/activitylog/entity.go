package activitylog

import "time"

const (
	CollectionName = "activity_logs"

	RetentionDays = 31
	WarningDays   = 5

	ActionCreate       = "CREATE"
	ActionRead         = "READ"
	ActionUpdate       = "UPDATE"
	ActionDelete       = "DELETE"
	ActionStatusChange = "STATUS_CHANGE"
	ActionAssign       = "ASSIGN"
	ActionUnassign     = "UNASSIGN"
	ActionComplete     = "COMPLETE"
	ActionSendSMS      = "SEND_SMS"
	ActionExport       = "EXPORT"
	ActionLogin        = "LOGIN"
	ActionLogout       = "LOGOUT"

	ModuleLeads       = "LEADS"
	ModuleDeals       = "DEALS"
	ModuleProperties  = "PROPERTIES"
	ModuleCustomers   = "CUSTOMERS"
	ModuleFollowUps   = "FOLLOW_UPS"
	ModuleSettings    = "SETTINGS"
	ModuleActivityLog = "ACTIVITY_LOG"
	ModuleAuth        = "AUTH"

	EntityLead       = "lead"
	EntityDeal       = "deal"
	EntityProperty   = "property"
	EntityCustomer   = "customer"
	EntityActivity   = "activity"
	EntityAgency     = "agency"
	EntityLanding    = "landing"
	EntitySecurity   = "security_policy"
	EntitySMS        = "sms_settings"
	EntityActivityLog = "activity_log"
)

// FieldChange captures one field mutation for audit display.
type FieldChange struct {
	Field    string `json:"field" bson:"field"`
	OldValue any    `json:"oldValue,omitempty" bson:"oldValue,omitempty"`
	NewValue any    `json:"newValue,omitempty" bson:"newValue,omitempty"`
}

// ActivityLog is an immutable audit record retained for RetentionDays.
type ActivityLog struct {
	ID         string
	UserID     string
	UserName   string
	UserRole   string
	Action     string
	Module     string
	EntityType string
	EntityID   string
	Route      string
	Method     string
	Description string
	Timestamp  time.Time
	Changes    []FieldChange
	Metadata   map[string]any
}

// Input is the payload used by domain services to record an activity.
type Input struct {
	Action      string
	Module      string
	EntityType  string
	EntityID    string
	Route       string
	Method      string
	Description string
	Changes     []FieldChange
	Metadata    map[string]any
	// Optional actor overrides (e.g. LOGIN before requestctx is populated).
	UserID   string
	UserName string
	UserRole string
}
