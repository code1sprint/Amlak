package sms

type UpdateSettingsRequest struct {
	Enabled           *bool   `json:"enabled"`
	TemplateID        *int    `json:"templateId" validate:"omitempty,min=1"`
	StaffTemplateID   *int    `json:"staffTemplateId" validate:"omitempty,min=1"`
	LineNumber        *int64  `json:"lineNumber" validate:"omitempty,min=0"`
	SenderName        *string `json:"senderName" validate:"omitempty,max=64"`
	ReminderOffsetMin *int    `json:"reminderOffsetMin" validate:"omitempty,min=5,max=10080"`
	AllowedIP         *string `json:"allowedIp" validate:"omitempty,max=64"`
	// APIKey: non-empty updates the stored key. Empty/omitted keeps the existing DB key
	// (secret-field UX). Use ClearAPIKey to wipe the DB key (env fallback still applies).
	APIKey      *string `json:"apiKey" validate:"omitempty,max=256"`
	ClearAPIKey *bool   `json:"clearApiKey"`
}

type SettingsResponse struct {
	ID                string `json:"id"`
	Enabled           bool   `json:"enabled"`
	TemplateID        int    `json:"templateId"`
	StaffTemplateID   int    `json:"staffTemplateId"`
	LineNumber        int64  `json:"lineNumber"`
	SenderName        string `json:"senderName"`
	ReminderOffsetMin int    `json:"reminderOffsetMin"`
	AllowedIP         string `json:"allowedIp"`
	APIKeyConfigured  bool   `json:"apiKeyConfigured"`
	// APIKey is the effective key (panel || env) for SUPER_ADMIN settings GET/PUT only.
	// Other SMS endpoints never include this field. Omitempty keeps it out when unset.
	APIKey string `json:"apiKey,omitempty"`
	// APIKeyMasked shows last 4 chars only (e.g. ••••abcd) for summary display.
	APIKeyMasked string `json:"apiKeyMasked,omitempty"`
	// APIKeyFromPanel is true when a key is stored in sms_settings (vs env-only).
	APIKeyFromPanel bool   `json:"apiKeyFromPanel"`
	BaseURL         string `json:"baseUrl"`
	KeyType         string `json:"keyType"`
	CreatedAt       string `json:"createdAt"`
	UpdatedAt       string `json:"updatedAt"`
}

type CreditResponse struct {
	Credit float64 `json:"credit"`
}

type PreviewAppointmentRequest struct {
	CustomerID            string `json:"customerId"`
	CustomerName          string `json:"customerName" validate:"required,min=1,max=80"`
	Mobile                string `json:"mobile" validate:"required"`
	SecondPartyCustomerID string `json:"secondPartyCustomerId,omitempty"`
	SecondPartyName       string `json:"secondPartyName,omitempty"`
	SecondPartyMobile     string `json:"secondPartyMobile,omitempty"`
	SecondPartyRole       string `json:"secondPartyRole,omitempty"`
	ConsultantID          string `json:"consultantId"`
	ConsultantName        string `json:"consultantName" validate:"omitempty,max=80"`
	ConsultantMobile      string `json:"consultantMobile"`
	AppointmentAt         string `json:"appointmentAt" validate:"required"` // RFC3339
	DateJalali            string `json:"dateJalali" validate:"required,max=25"`
	TimeJalali            string `json:"timeJalali" validate:"required,max=25"`
	ActivityID            string `json:"activityId"`
	ActivityType          string `json:"activityType,omitempty"`
	SendReminder          *bool  `json:"sendReminder"`
	// NotifySuperAdmin: when true (حضور حتمی مدیر ارشد), include SUPER_ADMIN in staff SMS.
	NotifySuperAdmin *bool `json:"notifySuperAdmin"`
}

type StaffRecipientPreview struct {
	Name          string `json:"name"`
	Mobile        string `json:"mobile,omitempty"`
	Role          string `json:"role"` // consultant | super_admin | second_party
	WillSend      bool   `json:"willSend"`
	SkippedReason string `json:"skippedReason,omitempty"`
}

type PreviewAppointmentResponse struct {
	Enabled                 bool                    `json:"enabled"`
	Mobile                  string                  `json:"mobile"`
	RecipientName           string                  `json:"recipientName"`
	SecondPartyMobile       string                  `json:"secondPartyMobile,omitempty"`
	SecondPartyName         string                  `json:"secondPartyName,omitempty"`
	SecondPartyRole         string                  `json:"secondPartyRole,omitempty"`
	WillSendSecondParty     bool                    `json:"willSendSecondParty"`
	SecondPartySkippedReason string                 `json:"secondPartySkippedReason,omitempty"`
	SecondPartyBodyPreview  string                  `json:"secondPartyBodyPreview,omitempty"`
	ConsultantMobile        string                  `json:"consultantMobile,omitempty"`
	ConsultantName          string                  `json:"consultantName,omitempty"`
	WillSendConsultant      bool                    `json:"willSendConsultant"`
	ConsultantSkippedReason string                  `json:"consultantSkippedReason,omitempty"`
	WillSendSuperAdmins     bool                    `json:"willSendSuperAdmins"`
	StaffRecipients         []StaffRecipientPreview `json:"staffRecipients,omitempty"`
	TemplateID              int                     `json:"templateId"`
	StaffTemplateID         int                     `json:"staffTemplateId"`
	Params                  map[string]string       `json:"params"`
	BodyPreview             string                  `json:"bodyPreview"`
	ConsultantBodyPreview   string                  `json:"consultantBodyPreview,omitempty"`
	StaffBodyPreview        string                  `json:"staffBodyPreview,omitempty"`
	AppointmentAt           string                  `json:"appointmentAt"`
	ReminderAt              *string                 `json:"reminderAt,omitempty"`
	WillSendConfirm         bool                    `json:"willSendConfirm"`
	WillSendReminder        bool                    `json:"willSendReminder"`
	ReminderSkippedNear     bool                    `json:"reminderSkippedNear"`
	EstimatedCostHint       string                  `json:"estimatedCostHint"`
	Warning                 string                  `json:"warning,omitempty"`
}

type ScheduleAppointmentRequest struct {
	CustomerID            string `json:"customerId"`
	CustomerName          string `json:"customerName" validate:"required,min=1,max=80"`
	Mobile                string `json:"mobile" validate:"required"`
	SecondPartyCustomerID string `json:"secondPartyCustomerId,omitempty"`
	SecondPartyName       string `json:"secondPartyName,omitempty"`
	SecondPartyMobile     string `json:"secondPartyMobile,omitempty"`
	SecondPartyRole       string `json:"secondPartyRole,omitempty"`
	ConsultantID          string `json:"consultantId"`
	ConsultantName        string `json:"consultantName" validate:"omitempty,max=80"`
	ConsultantMobile      string `json:"consultantMobile"`
	AppointmentAt         string `json:"appointmentAt" validate:"required"`
	DateJalali            string `json:"dateJalali" validate:"required,max=25"`
	TimeJalali            string `json:"timeJalali" validate:"required,max=25"`
	ActivityID            string `json:"activityId"`
	ActivityType          string `json:"activityType,omitempty"`
	SendReminder          *bool  `json:"sendReminder"`
	NotifySuperAdmin      *bool  `json:"notifySuperAdmin"`
	Confirmed             bool   `json:"confirmed"`
}

type ScheduleAppointmentResponse struct {
	Confirmation             *LogResponse  `json:"confirmation"`
	Reminder                 *LogResponse  `json:"reminder,omitempty"`
	SecondPartyConfirmation  *LogResponse  `json:"secondPartyConfirmation,omitempty"`
	SecondPartyReminder      *LogResponse  `json:"secondPartyReminder,omitempty"`
	SecondPartySkippedReason string        `json:"secondPartySkippedReason,omitempty"`
	ConsultantConfirmation   *LogResponse  `json:"consultantConfirmation,omitempty"`
	ConsultantReminder       *LogResponse  `json:"consultantReminder,omitempty"`
	ConsultantSkippedReason  string        `json:"consultantSkippedReason,omitempty"`
	SuperAdminConfirmations  []LogResponse `json:"superAdminConfirmations,omitempty"`
	SuperAdminReminders      []LogResponse `json:"superAdminReminders,omitempty"`
	SuperAdminSkippedReasons []string      `json:"superAdminSkippedReasons,omitempty"`
	StaffSkippedReasons      []string      `json:"staffSkippedReasons,omitempty"`
}

type LogResponse struct {
	ID               string            `json:"id"`
	Kind             string            `json:"kind"`
	Status           string            `json:"status"`
	Mobile           string            `json:"mobile"`
	RecipientName    string            `json:"recipientName"`
	RecipientType    string            `json:"recipientType,omitempty"`
	TemplateID       int               `json:"templateId"`
	Params           map[string]string `json:"params"`
	BodyPreview      string            `json:"bodyPreview"`
	MessageID        int64             `json:"messageId,omitempty"`
	Cost             float64           `json:"cost,omitempty"`
	ProviderStatus   int               `json:"providerStatus,omitempty"`
	ProviderMsg      string            `json:"providerMsg,omitempty"`
	Error            string            `json:"error,omitempty"`
	SentByUserID     string            `json:"sentByUserId"`
	SentByName       string            `json:"sentByName"`
	SentByRole       string            `json:"sentByRole"`
	CustomerID       string            `json:"customerId,omitempty"`
	CustomerName     string            `json:"customerName,omitempty"`
	ActivityID       string            `json:"activityId,omitempty"`
	ConsultantUserID string            `json:"consultantUserId,omitempty"`
	AppointmentAt    string            `json:"appointmentAt,omitempty"`
	ScheduledFor     *string           `json:"scheduledFor,omitempty"`
	CreatedAt        string            `json:"createdAt"`
	SentAt           *string           `json:"sentAt,omitempty"`
	UpdatedAt        string            `json:"updatedAt"`
}

type ListLogsQuery struct {
	Page     int
	Limit    int
	Status   string
	Kind     string
	Search   string
	OnlyMine bool
}

type ListLogsResponse struct {
	Data  []LogResponse `json:"data"`
	Total int64         `json:"total"`
	Page  int           `json:"page"`
	Limit int           `json:"limit"`
}

type StatsResponse struct {
	Total   int64 `json:"total"`
	Sent    int64 `json:"sent"`
	Failed  int64 `json:"failed"`
	Pending int64 `json:"pending"`
}
