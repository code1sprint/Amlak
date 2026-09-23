package notification

type NotificationResponse struct {
	ID          string         `json:"id"`
	UserID      string         `json:"userId"`
	Type        string         `json:"type"`
	Priority    string         `json:"priority"`
	Title       string         `json:"title"`
	Body        string         `json:"body"`
	EntityType  string         `json:"entityType,omitempty"`
	EntityID    string         `json:"entityId,omitempty"`
	Href        string         `json:"href"`
	DedupeKey   string         `json:"dedupeKey,omitempty"`
	ActorUserID string         `json:"actorUserId,omitempty"`
	ReadAt      *string        `json:"readAt"`
	SeenAt      *string        `json:"seenAt"`
	CreatedAt   string         `json:"createdAt"`
	InApp       bool           `json:"inApp"`
	Push        bool           `json:"push"`
	PushSentAt  *string        `json:"pushSentAt,omitempty"`
	Meta        map[string]any `json:"meta,omitempty"`
}

type PaginationMeta struct {
	Page        int   `json:"page"`
	Limit       int   `json:"limit"`
	Total       int64 `json:"total"`
	TotalPages  int   `json:"totalPages"`
	HasNextPage bool  `json:"hasNextPage"`
	HasPrevPage bool  `json:"hasPrevPage"`
}

type ListQuery struct {
	Page   int
	Limit  int
	Unread bool
}

type ListResponse struct {
	Data       []NotificationResponse `json:"data"`
	Pagination PaginationMeta         `json:"pagination"`
}

type UnreadCountResponse struct {
	Count int64 `json:"count"`
}

type ReadAllResponse struct {
	Updated int64 `json:"updated"`
}

type QuietHoursRequest struct {
	Enabled  *bool   `json:"enabled"`
	Timezone *string `json:"timezone" validate:"omitempty,max=64"`
	Days     []int   `json:"days" validate:"omitempty,dive,min=0,max=6"`
	Start    *string `json:"start" validate:"omitempty,max=5"`
	End      *string `json:"end" validate:"omitempty,max=5"`
}

type QuietHoursResponse struct {
	Enabled  bool   `json:"enabled"`
	Timezone string `json:"timezone"`
	Days     []int  `json:"days"`
	Start    string `json:"start"`
	End      string `json:"end"`
}

type PreferencesResponse struct {
	UserID    string              `json:"userId"`
	Types     map[string]string   `json:"types"`
	Quiet     QuietHoursResponse  `json:"quietHours"`
	UpdatedAt string              `json:"updatedAt"`
}

type UpdatePreferencesRequest struct {
	Types *map[string]string `json:"types"`
	Quiet *QuietHoursRequest `json:"quietHours"`
}

type VAPIDResponse struct {
	PublicKey   string `json:"publicKey"`
	Configured  bool   `json:"configured"`
}

type SubscribePushRequest struct {
	Endpoint  string            `json:"endpoint" validate:"required,url"`
	Keys      SubscribePushKeys `json:"keys"`
	UserAgent string            `json:"userAgent" validate:"omitempty,max=512"`
}

type SubscribePushKeys struct {
	P256dh string `json:"p256dh" validate:"required,min=1"`
	Auth   string `json:"auth" validate:"required,min=1"`
}

type UnsubscribePushRequest struct {
	Endpoint string `json:"endpoint" validate:"required,url"`
}

type PushSubscriptionResponse struct {
	ID        string `json:"id"`
	Endpoint  string `json:"endpoint"`
	CreatedAt string `json:"createdAt"`
}

type SendManualRequest struct {
	RecipientUserIDs []string `json:"recipientUserIds"`
	Role             string   `json:"role" validate:"omitempty,oneof=CONSULTANT ASSISTANT MANAGER"`
	AllActive        bool     `json:"allActive"`
	Title            string   `json:"title" validate:"required,max=80"`
	Body             string   `json:"body" validate:"required,max=280"`
	Href             string   `json:"href" validate:"omitempty,max=256"`
	EntityType       string   `json:"entityType" validate:"omitempty,oneof=lead deal property"`
	EntityID         string   `json:"entityId" validate:"omitempty,max=64"`
}

type SendManualResponse struct {
	Sent           int    `json:"sent"`
	RemainingToday int    `json:"remainingToday"`
	SendID         string `json:"sendId,omitempty"`
}

type ManualQuotaResponse struct {
	Limit     int    `json:"limit"`
	Used      int    `json:"used"`
	Remaining int    `json:"remaining"`
	Date      string `json:"date,omitempty"`
}
