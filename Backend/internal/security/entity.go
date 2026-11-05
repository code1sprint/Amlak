package security

import "time"

// SingletonKey identifies the single org security policy document.
const SingletonKey = "default"

// Policy is the agency-level security configuration (one document).
type Policy struct {
	ID  string
	Key string

	PasswordMinLength      int
	PasswordRequireNumber  bool
	PasswordRequireLetter  bool
	PasswordRequireSpecial bool

	// SessionIdleTimeoutMinutes: revoke session after this many minutes without activity (0 = off).
	SessionIdleTimeoutMinutes int
	// SessionMaxAgeMinutes: absolute refresh/session lifetime (0 = use JWT_REFRESH_TTL).
	SessionMaxAgeMinutes int
	// MaxConcurrentSessions: 0 = unlimited.
	MaxConcurrentSessions int

	NotifyOnNewLogin       bool
	NotifyOnPasswordChange bool

	CreatedAt time.Time
	UpdatedAt time.Time
}

// DefaultPolicy returns sensible defaults aligned with current JWT refresh (168h) and mock idle (30m).
func DefaultPolicy() *Policy {
	now := time.Now().UTC()
	return &Policy{
		Key:                       SingletonKey,
		PasswordMinLength:         8,
		PasswordRequireNumber:     false,
		PasswordRequireLetter:     true,
		PasswordRequireSpecial:    false,
		SessionIdleTimeoutMinutes: 30,
		SessionMaxAgeMinutes:      10080, // 7 days — matches default JWT_REFRESH_TTL
		MaxConcurrentSessions:     0,
		NotifyOnNewLogin:          true,
		NotifyOnPasswordChange:    true,
		CreatedAt:                 now,
		UpdatedAt:                 now,
	}
}
