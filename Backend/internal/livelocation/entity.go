package livelocation

import "time"

// Presence / connection status values exposed to clients.
const (
	StatusLive             = "LIVE"
	StatusOnline           = "ONLINE" // alias of LIVE for UI compatibility
	StatusStale            = "STALE"
	StatusOffline          = "OFFLINE"
	StatusDisabled         = "DISABLED"
	StatusPermissionDenied = "PERMISSION_DENIED"
	StatusConnecting       = "CONNECTING"
)

const (
	collectionHistory  = "employee_location_history"
	collectionSettings = "employee_location_settings"
	collectionAlerts   = "employee_location_alerts"
)

const redisPresenceKeyPrefix = "employee:location:"
const redisPrefKeyPrefix = "employee:location:pref:"

// HistoryPoint is a sampled location persisted in MongoDB.
type HistoryPoint struct {
	ID        string
	UserID    string
	Lat       float64
	Lng       float64
	Accuracy  float64
	Timestamp time.Time
	CreatedAt time.Time
}

// Settings is the server-side enable/disable preference (source of truth).
type Settings struct {
	UserID    string
	Enabled   bool
	UpdatedAt time.Time
}

// Presence is the hot current location stored in Redis.
type Presence struct {
	UserID    string    `json:"userId"`
	Lat       float64   `json:"lat"`
	Lng       float64   `json:"lng"`
	Accuracy  float64   `json:"accuracy"`
	LastSeen  time.Time `json:"lastSeen"`
	Status    string    `json:"status"`
	UpdatedAt time.Time `json:"updatedAt"`
	Enabled   bool      `json:"enabled"`
}

// UpdatePayload is the small WebSocket / REST location frame.
type UpdatePayload struct {
	Lat       float64 `json:"lat"`
	Lng       float64 `json:"lng"`
	Accuracy  float64 `json:"accuracy"`
	Timestamp int64   `json:"timestamp"` // unix ms
}

// RetentionAlert tracks deduped manager alerts before history expires.
type RetentionAlert struct {
	ID        string
	UserID    string
	DaysBefore int
	ExpireAt  time.Time
	SentAt    time.Time
}
