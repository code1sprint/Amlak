package auth

import "time"

type Credentials struct {
	Email    string
	Password string
}

type TokenPair struct {
	AccessToken  string
	RefreshToken string
	ExpiresAt    time.Time
}

// SessionMeta is captured from the HTTP request when issuing a session.
type SessionMeta struct {
	UserAgent string
	IP        string
}

type Session struct {
	ID           string
	UserID       string
	FamilyID     string // refresh rotation family; reuse of an old token revokes the family
	RefreshToken string
	UserAgent    string
	IP           string
	ExpiresAt    time.Time
	CreatedAt    time.Time
	LastSeenAt   time.Time
}
