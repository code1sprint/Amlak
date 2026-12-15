package marketing

import (
	"time"
)

// Campaign type constants
const (
	CampaignTypeBulk       = "BULK"
	CampaignTypeLikeToLike = "LIKE_TO_LIKE"
)

// Campaign status constants
const (
	CampaignStatusDraft         = "DRAFT"
	CampaignStatusScheduled     = "SCHEDULED"
	CampaignStatusSending       = "SENDING"
	CampaignStatusCompleted     = "COMPLETED"
	CampaignStatusPartialFailed = "PARTIALLY_FAILED"
	CampaignStatusFailed        = "FAILED"
	CampaignStatusCancelled     = "CANCELLED"
)

// Recipient status constants
const (
	RecipientStatusPending        = "PENDING"          // در انتظار ارسال
	RecipientStatusSending        = "SENDING"          // در حال ارسال
	RecipientStatusAccepted       = "ACCEPTED"         // پذیرفته‌شده توسط سرویس
	RecipientStatusDelivered      = "DELIVERED"        // تحویل‌شده
	RecipientStatusUndelivered    = "UNDELIVERED"      // تحویل‌نشده
	RecipientStatusFailed         = "FAILED"           // ارسال ناموفق
	RecipientStatusTemporaryError = "TEMPORARY_ERROR"   // خطای موقت
	RecipientStatusCancelled      = "CANCELLED"        // لغوشده
)

// Delivery State constants according to SMS.ir
const (
	DeliveryStateDeliveredToHandset = 1 // رسیده به گوشی
	DeliveryStateUndeliveredHandset = 2 // نرسیده به گوشی
	DeliveryStateDeliveredTelecom   = 3 // رسیده به مخابرات
	DeliveryStateUndeliveredTelecom = 4 // نرسیده به مخابرات
	DeliveryStateDeliveredOperator  = 5 // رسیده به اپراتور
	DeliveryStateFailed             = 6 // ناموفق
	DeliveryStateBlacklist          = 7 // لیست سیاه
	DeliveryStateUnknown            = 8 // نامشخص
)

// DeliveryStateLabel returns the Persian label for a delivery state code.
func DeliveryStateLabel(state int) string {
	switch state {
	case DeliveryStateDeliveredToHandset:
		return "رسیده به گوشی"
	case DeliveryStateUndeliveredHandset:
		return "نرسیده به گوشی"
	case DeliveryStateDeliveredTelecom:
		return "رسیده به مخابرات"
	case DeliveryStateUndeliveredTelecom:
		return "نرسیده به مخابرات"
	case DeliveryStateDeliveredOperator:
		return "رسیده به اپراتور"
	case DeliveryStateFailed:
		return "ناموفق"
	case DeliveryStateBlacklist:
		return "لیست سیاه"
	default:
		return "نامشخص"
	}
}

// RecipientStatusLabel returns Persian label for internal recipient status.
func RecipientStatusLabel(status string) string {
	switch status {
	case RecipientStatusPending:
		return "در انتظار ارسال"
	case RecipientStatusSending:
		return "در حال ارسال"
	case RecipientStatusAccepted:
		return "پذیرفته‌شده توسط سرویس"
	case RecipientStatusDelivered:
		return "تحویل‌شده"
	case RecipientStatusUndelivered:
		return "تحویل‌نشده"
	case RecipientStatusFailed:
		return "ارسال ناموفق"
	case RecipientStatusTemporaryError:
		return "خطای موقت"
	case RecipientStatusCancelled:
		return "لغوشده"
	default:
		return status
	}
}

// Campaign represents an SMS marketing campaign.
type Campaign struct {
	ID             string     `bson:"publicId"`
	Title          string     `bson:"title"`
	Type           string     `bson:"type"` // BULK | LIKE_TO_LIKE
	LineNumber     string            `bson:"lineNumber"`
	MessageText    string            `bson:"messageText"` // Template text preview for reporting
	TemplateID     string            `bson:"templateId,omitempty"`
	Parameters     map[string]string `bson:"parameters,omitempty"`
	AutoFillFields map[string]string `bson:"autoFillFields,omitempty"`
	TotalRecipients int       `bson:"totalRecipients"`
	BatchCount     int        `bson:"batchCount"`
	AcceptedCount  int        `bson:"acceptedCount"`
	DeliveredCount int        `bson:"deliveredCount"`
	FailedCount    int        `bson:"failedCount"`
	RemainingCount int        `bson:"remainingCount"`
	TotalCost      float64    `bson:"totalCost"`
	SendDateTime   *time.Time `bson:"sendDateTime,omitempty"`
	Status         string     `bson:"status"`
	CreatedBy      string     `bson:"createdBy"`
	CreatedByName  string     `bson:"createdByName"`
	CreatedAt      time.Time  `bson:"createdAt"`
	UpdatedAt      time.Time  `bson:"updatedAt"`
	SentAt         *time.Time `bson:"sentAt,omitempty"`
}

// CampaignRecipient represents an individual recipient in a campaign.
type CampaignRecipient struct {
	ID                string     `bson:"publicId"`
	CampaignID        string     `bson:"campaignId"`
	CustomerID        string     `bson:"customerId,omitempty"`
	CustomerName      string     `bson:"customerName"`
	Mobile            string     `bson:"mobile"`
	MessageText       string     `bson:"messageText"`
	Status            string     `bson:"status"`
	MessageID         int64      `bson:"messageId,omitempty"`
	PackID            string     `bson:"packId,omitempty"`
	BatchIndex        int        `bson:"batchIndex"`
	Cost              float64    `bson:"cost"`
	SentAt            *time.Time `bson:"sentAt,omitempty"`
	DeliveredAt       *time.Time `bson:"deliveredAt,omitempty"`
	DeliveryState     int        `bson:"deliveryState,omitempty"`
	DeliveryStateName string     `bson:"deliveryStateName,omitempty"`
	Attempts          int        `bson:"attempts"`
	LastError         string     `bson:"lastError,omitempty"`
	LastAttemptAt     *time.Time `bson:"lastAttemptAt,omitempty"`
	CreatedAt         time.Time  `bson:"createdAt"`
	UpdatedAt         time.Time  `bson:"updatedAt"`
}

// SendBatch tracks a specific batch sent to SMS.ir (max 100 per batch).
type SendBatch struct {
	ID                string     `bson:"publicId"`
	CampaignID        string     `bson:"campaignId"`
	BatchIndex        int        `bson:"batchIndex"`
	PackID            string     `bson:"packId,omitempty"`
	Status            string     `bson:"status"` // PENDING | ACCEPTED | FAILED | CANCELLED
	RecipientCount    int        `bson:"recipientCount"`
	AcceptedCount     int        `bson:"acceptedCount"`
	FailedCount       int        `bson:"failedCount"`
	Cost              float64    `bson:"cost"`
	Error             string     `bson:"error,omitempty"`
	ScheduledDateTime *int64     `bson:"scheduledDateTime,omitempty"`
	SentAt            *time.Time `bson:"sentAt,omitempty"`
	CreatedAt         time.Time  `bson:"createdAt"`
}

// MessageTemplate represents a reusable SMS template.
type MessageTemplate struct {
	ID          string    `bson:"publicId"`
	Title       string    `bson:"title"`
	Text        string    `bson:"text"`
	Description string    `bson:"description"`
	UsageType   string    `bson:"usageType"`
	IsDefault   bool      `bson:"isDefault"`
	CreatedBy   string    `bson:"createdBy"`
	CreatedByName string  `bson:"createdByName"`
	CreatedAt   time.Time `bson:"createdAt"`
	UpdatedAt   time.Time `bson:"updatedAt"`
}

// Local template category constants
const (
	LocalTemplateCategoryPromo    = "promo"
	LocalTemplateCategorySeasonal = "seasonal"
)

// Daily send log status constants
const (
	DailySendStatusPending = "pending"
	DailySendStatusSent    = "sent"
	DailySendStatusFailed  = "failed"
)

// LocalTemplate represents a promotional SMS template stored in the local database (Mode B).
type LocalTemplate struct {
	ID            string     `bson:"publicId"`
	SeedKey       string     `bson:"seedKey,omitempty"`
	Title         string     `bson:"title"`
	Body          string     `bson:"body"`
	Category      string     `bson:"category"` // promo | seasonal
	IsActive      bool       `bson:"isActive"`
	CreatedBy     string     `bson:"createdBy"`
	CreatedByName string     `bson:"createdByName"`
	UpdatedBy     string     `bson:"updatedBy"`
	UpdatedByName string     `bson:"updatedByName"`
	CreatedAt     time.Time  `bson:"createdAt"`
	UpdatedAt     time.Time  `bson:"updatedAt"`
	DeletedAt     *time.Time `bson:"deletedAt,omitempty"`
}

// DailySendLog tracks per-recipient daily marketing SMS reservations/sends in Asia/Tehran timezone.
type DailySendLog struct {
	ID            string    `bson:"publicId"`
	Mobile        string    `bson:"mobile"`   // Normalized 09xxxxxxxxx
	SendDate      string    `bson:"sendDate"` // YYYY-MM-DD in Asia/Tehran
	Mode          string    `bson:"mode"`     // sms_ir | local
	TemplateRef   string    `bson:"templateRef"`
	CampaignID    string    `bson:"campaignId"`
	CampaignTitle string    `bson:"campaignTitle"`
	MessageText   string    `bson:"messageText,omitempty"`
	Status        string    `bson:"status"` // pending | sent | failed
	MessageID     int64     `bson:"messageId,omitempty"`
	ErrorCode     int       `bson:"errorCode,omitempty"`
	ErrorMessage  string    `bson:"errorMessage,omitempty"`
	CreatedAt     time.Time `bson:"createdAt"`
	UpdatedAt     time.Time `bson:"updatedAt"`
}

// MarketingSettings stores SMS.ir configuration overrides in the database.
type MarketingSettings struct {
	APIKey      string    `bson:"apiKey"`
	BaseURL     string    `bson:"baseUrl"`
	DefaultLine string    `bson:"defaultLine"`
	UpdatedAt   time.Time `bson:"updatedAt"`
	UpdatedBy   string    `bson:"updatedBy"`
}
