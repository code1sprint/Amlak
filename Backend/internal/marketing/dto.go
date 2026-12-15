package marketing

// RecipientInput is input for a recipient in template campaign sending.
type RecipientInput struct {
	CustomerID   string `json:"customerId"`
	CustomerName string `json:"customerName"`
	Mobile       string `json:"mobile"`
}

// SendBulkRequest represents a request to send an SMS campaign via an approved sms.ir template.
type SendBulkRequest struct {
	Title          string            `json:"title"`
	TemplateID     int               `json:"templateId"`
	Parameters     map[string]string `json:"parameters"`
	AutoFillFields map[string]string `json:"autoFillFields,omitempty"`
	Recipients     []RecipientInput  `json:"recipients"`
	SendDateTime   *int64            `json:"sendDateTime"` // Unix timestamp in seconds (server-side schedule)
	IdempotencyKey string            `json:"-"`
}

// SendLikeToLikeRequest is retained only to reject legacy custom-text requests cleanly.
type SendLikeToLikeRequest struct {
	Title      string           `json:"title"`
	TemplateID int              `json:"templateId"`
	Recipients []RecipientInput `json:"recipients"`
}

// ApprovedTemplateParamDTO describes a dynamic parameter in an approved sms.ir template.
type ApprovedTemplateParamDTO struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

// ApprovedTemplateDTO represents an approved sms.ir template available for marketing campaigns.
type ApprovedTemplateDTO struct {
	ID         int                        `json:"id"`
	Title      string                     `json:"title"`
	Text       string                     `json:"text"`
	Parameters []ApprovedTemplateParamDTO `json:"parameters"`
}

// RetryCampaignRequest represents a request to retry sending to failed/remaining recipients.
type RetryCampaignRequest struct {
	RecipientIDs []string `json:"recipientIds"` // If empty, all eligible failed/remaining are retried
}

// CreateTemplateRequest represents a request to create an SMS template.
type CreateTemplateRequest struct {
	Title       string `json:"title" validate:"required,min=2"`
	Text        string `json:"text" validate:"required,min=2"`
	Description string `json:"description"`
	UsageType   string `json:"usageType"`
}

// UpdateTemplateRequest represents a request to update an SMS template.
type UpdateTemplateRequest struct {
	Title       string `json:"title" validate:"required,min=2"`
	Text        string `json:"text" validate:"required,min=2"`
	Description string `json:"description"`
	UsageType   string `json:"usageType"`
}

// UpdateSettingsRequest represents super-admin updates to SMS configuration.
type UpdateSettingsRequest struct {
	APIKey      string `json:"apiKey"`
	BaseURL     string `json:"baseUrl"`
	DefaultLine string `json:"defaultLine"`
}

// SettingsResponse returns masked settings info.
type SettingsResponse struct {
	APIKey      string `json:"apiKey"` // Masked e.g. "hTGk********25lW"
	BaseURL     string `json:"baseUrl"`
	DefaultLine string `json:"defaultLine"`
	HasAPIKey   bool   `json:"hasApiKey"`
}

// StatsResponse holds overall marketing module metrics.
type StatsResponse struct {
	TotalCampaigns int64   `json:"totalCampaigns"`
	TotalSent      int64   `json:"totalSent"`
	TotalDelivered int64   `json:"totalDelivered"`
	TotalFailed    int64   `json:"totalFailed"`
	Credit         float64 `json:"credit"`
	DefaultLine    string  `json:"defaultLine"`
}

// CampaignResponse represents a campaign summary in listings.
type CampaignResponse struct {
	ID             string  `json:"id"`
	Title          string  `json:"title"`
	Type           string  `json:"type"`
	LineNumber     string  `json:"lineNumber"`
	MessageText    string  `json:"messageText"`
	TemplateID     string  `json:"templateId,omitempty"`
	TotalRecipients int    `json:"totalRecipients"`
	BatchCount     int     `json:"batchCount"`
	AcceptedCount  int     `json:"acceptedCount"`
	DeliveredCount int     `json:"deliveredCount"`
	FailedCount    int     `json:"failedCount"`
	RemainingCount int     `json:"remainingCount"`
	TotalCost      float64 `json:"totalCost"`
	SendDateTime   *string `json:"sendDateTime,omitempty"`
	Status         string  `json:"status"`
	StatusLabel    string  `json:"statusLabel"`
	CreatedBy      string  `json:"createdBy"`
	CreatedByName  string  `json:"createdByName"`
	CreatedAt      string  `json:"createdAt"`
	UpdatedAt      string  `json:"updatedAt"`
	SentAt         *string `json:"sentAt,omitempty"`
}

// BatchResponse represents a single batch of up to 100 SMS messages.
type BatchResponse struct {
	ID             string  `json:"id"`
	BatchIndex     int     `json:"batchIndex"`
	PackID         string  `json:"packId"`
	Status         string  `json:"status"`
	RecipientCount int     `json:"recipientCount"`
	AcceptedCount  int     `json:"acceptedCount"`
	FailedCount    int     `json:"failedCount"`
	Cost           float64 `json:"cost"`
	Error          string  `json:"error,omitempty"`
	SentAt         *string `json:"sentAt,omitempty"`
	CreatedAt      string  `json:"createdAt"`
}

// CampaignDetailResponse includes full campaign metadata and its batches.
type CampaignDetailResponse struct {
	Campaign CampaignResponse `json:"campaign"`
	Batches  []BatchResponse  `json:"batches"`
}

// RecipientResponse represents an individual recipient in a campaign.
type RecipientResponse struct {
	ID                string  `json:"id"`
	CampaignID        string  `json:"campaignId"`
	CustomerID        string  `json:"customerId,omitempty"`
	CustomerName      string  `json:"customerName"`
	Mobile            string  `json:"mobile"`
	MessageText       string  `json:"messageText"`
	Status            string  `json:"status"`
	StatusLabel       string  `json:"statusLabel"`
	MessageID         int64   `json:"messageId,omitempty"`
	PackID            string  `json:"packId,omitempty"`
	BatchIndex        int     `json:"batchIndex"`
	Cost              float64 `json:"cost"`
	SentAt            *string `json:"sentAt,omitempty"`
	DeliveredAt       *string `json:"deliveredAt,omitempty"`
	DeliveryState     int     `json:"deliveryState,omitempty"`
	DeliveryStateName string  `json:"deliveryStateName,omitempty"`
	Attempts          int     `json:"attempts"`
	LastError         string  `json:"lastError,omitempty"`
	LastAttemptAt     *string `json:"lastAttemptAt,omitempty"`
	CreatedAt         string  `json:"createdAt"`
}

// TemplateResponse represents an SMS template.
type TemplateResponse struct {
	ID          string `json:"id"`
	Title       string `json:"title"`
	Text        string `json:"text"`
	Description string `json:"description"`
	UsageType   string `json:"usageType"`
	IsDefault   bool   `json:"isDefault"`
	CreatedBy   string `json:"createdBy"`
	CreatedByName string `json:"createdByName"`
	CreatedAt   string `json:"createdAt"`
	UpdatedAt   string `json:"updatedAt"`
}

// PaginationMeta pagination metadata
type PaginationMeta struct {
	Page        int   `json:"page"`
	Limit       int   `json:"limit"`
	Total       int64 `json:"total"`
	TotalPages  int   `json:"totalPages"`
	HasNextPage bool  `json:"hasNextPage"`
	HasPrevPage bool  `json:"hasPrevPage"`
}

// PaginatedCampaignsResponse paginated list of campaigns
type PaginatedCampaignsResponse struct {
	Data       []CampaignResponse `json:"data"`
	Pagination PaginationMeta     `json:"pagination"`
}

// PaginatedRecipientsResponse paginated list of campaign recipients
type PaginatedRecipientsResponse struct {
	Data       []RecipientResponse `json:"data"`
	Pagination PaginationMeta      `json:"pagination"`
}

// ListCampaignsQuery query parameters for listing campaigns
type ListCampaignsQuery struct {
	Page      int
	Limit     int
	Search    string
	Type      string
	Status    string
	StartDate string
	EndDate   string
	SortBy    string
	SortOrder string
}

// ListRecipientsQuery query parameters for listing recipients of a campaign
type ListRecipientsQuery struct {
	Page      int
	Limit     int
	Search    string
	Status    string
	SortBy    string
	SortOrder string
}
