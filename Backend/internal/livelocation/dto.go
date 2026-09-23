package livelocation

import "time"

type EnableRequest struct {
	Enabled bool `json:"enabled"`
}

type MyStatusResponse struct {
	Enabled           bool       `json:"enabled"`
	Status            string     `json:"status"`
	LastSeen          *time.Time `json:"lastSeen,omitempty"`
	Lat               *float64   `json:"lat,omitempty"`
	Lng               *float64   `json:"lng,omitempty"`
	Accuracy          *float64   `json:"accuracy,omitempty"`
	UpdateIntervalSec int        `json:"updateIntervalSec"`
	StaleAfterSec     int        `json:"staleAfterSec"`
	OfflineAfterSec   int        `json:"offlineAfterSec"`
	RetentionMonths   int        `json:"retentionMonths"`
	WSPath            string     `json:"wsPath"`
}

type StaffLocationResponse struct {
	UserID     string     `json:"userId"`
	Name       string     `json:"name"`
	Phone      string     `json:"phone"`
	Role       string     `json:"role"`
	RoleLabel  string     `json:"roleLabel"`
	Avatar     string     `json:"avatar"`
	Enabled    bool       `json:"enabled"`
	Status     string     `json:"status"`
	Lat        *float64   `json:"lat,omitempty"`
	Lng        *float64   `json:"lng,omitempty"`
	Accuracy   *float64   `json:"accuracy,omitempty"`
	LastSeen   *time.Time `json:"lastSeen,omitempty"`
	OfflineSince *time.Time `json:"offlineSince,omitempty"`
}

type StaffListResponse struct {
	Items  []StaffLocationResponse `json:"items"`
	Counts StatusCounts            `json:"counts"`
}

type StatusCounts struct {
	Live     int `json:"live"`
	Online   int `json:"online"`
	Stale    int `json:"stale"`
	Offline  int `json:"offline"`
	Disabled int `json:"disabled"`
	Total    int `json:"total"`
}

type HistoryQuery struct {
	UserID string
	From   time.Time
	To     time.Time
	// Preset: today | yesterday | week | custom
	Preset string
}

type HistoryPointResponse struct {
	Lat       float64   `json:"lat"`
	Lng       float64   `json:"lng"`
	Accuracy  float64   `json:"accuracy"`
	Timestamp time.Time `json:"timestamp"`
}

type HistoryResponse struct {
	UserID      string                 `json:"userId"`
	From        time.Time              `json:"from"`
	To          time.Time              `json:"to"`
	Points      []HistoryPointResponse `json:"points"`
	Downsampled bool                   `json:"downsampled"`
	Cutoff      time.Time              `json:"retentionCutoff"`
}

type RetentionAlertResponse struct {
	UserID     string    `json:"userId"`
	Name       string    `json:"name"`
	DaysBefore int       `json:"daysBefore"`
	ExpireAt   time.Time `json:"expireAt"`
	OldestAt   time.Time `json:"oldestAt"`
	Message    string    `json:"message"`
}

type ConfigSnapshot struct {
	UpdateIntervalSec  int
	StaleAfter         time.Duration
	OfflineAfter       time.Duration
	RedisTTL           time.Duration
	SampleMinInterval  time.Duration
	SampleMinDistanceM float64
	RetentionMonths    int
	HistoryMaxPoints   int
	WSPath             string
}
