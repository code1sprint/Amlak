package activitylog

import "time"

type ListQuery struct {
	UserID     string
	UserRole   string
	Module     string
	Action     string
	EntityType string
	EntityID   string
	Route      string
	Search     string
	From       *time.Time
	To         *time.Time
	Page       int
	Limit      int
}

type RetentionStats struct {
	Total                 int64      `json:"total"`
	OldestTimestamp       *time.Time `json:"oldestTimestamp,omitempty"`
	EstimatedDeletionAt   *time.Time `json:"estimatedDeletionAt,omitempty"`
	DaysUntilDeletion     *int       `json:"daysUntilDeletion,omitempty"`
	ApproachingExpiration int64      `json:"approachingExpiration"`
	ShowWarning           bool       `json:"showWarning"`
	RetentionDays         int        `json:"retentionDays"`
	WarningDays           int        `json:"warningDays"`
}

type ActivityLogResponse struct {
	ID          string         `json:"id"`
	UserID      string         `json:"userId"`
	UserName    string         `json:"userName"`
	UserRole    string         `json:"userRole"`
	UserAvatar  string         `json:"userAvatar,omitempty"`
	Action      string         `json:"action"`
	Module      string         `json:"module"`
	EntityType  string         `json:"entityType"`
	EntityID    string         `json:"entityId"`
	Route       string         `json:"route"`
	Method      string         `json:"method"`
	Description string         `json:"description"`
	Timestamp   time.Time      `json:"timestamp"`
	Changes     []FieldChange  `json:"changes,omitempty"`
	Metadata    map[string]any `json:"metadata,omitempty"`
}

type PaginatedResponse struct {
	Data  []*ActivityLogResponse `json:"data"`
	Total int64                  `json:"total"`
	Page  int                    `json:"page"`
	Limit int                    `json:"limit"`
}

type MetaResponse struct {
	Stats   *RetentionStats `json:"stats"`
	Actions []string        `json:"actions"`
	Modules []string        `json:"modules"`
}

func ToResponse(log *ActivityLog) *ActivityLogResponse {
	if log == nil {
		return nil
	}
	changes := log.Changes
	if changes == nil {
		changes = []FieldChange{}
	}
	return &ActivityLogResponse{
		ID:          log.ID,
		UserID:      log.UserID,
		UserName:    log.UserName,
		UserRole:    log.UserRole,
		Action:      log.Action,
		Module:      log.Module,
		EntityType:  log.EntityType,
		EntityID:    log.EntityID,
		Route:       log.Route,
		Method:      log.Method,
		Description: log.Description,
		Timestamp:   log.Timestamp,
		Changes:     changes,
		Metadata:    log.Metadata,
	}
}
