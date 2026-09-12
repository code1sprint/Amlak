package security

type UpdatePolicyRequest struct {
	PasswordMinLength         *int      `json:"passwordMinLength" validate:"omitempty,min=6,max=128"`
	PasswordRequireNumber     *bool     `json:"passwordRequireNumber" validate:"omitempty"`
	PasswordRequireLetter     *bool     `json:"passwordRequireLetter" validate:"omitempty"`
	PasswordRequireSpecial    *bool     `json:"passwordRequireSpecial" validate:"omitempty"`
	SessionIdleTimeoutMinutes *int      `json:"sessionIdleTimeoutMinutes" validate:"omitempty,min=0,max=43200"`
	SessionMaxAgeMinutes      *int      `json:"sessionMaxAgeMinutes" validate:"omitempty,min=0,max=525600"`
	MaxConcurrentSessions     *int      `json:"maxConcurrentSessions" validate:"omitempty,min=0,max=100"`
	Require2FAGlobal          *bool     `json:"require2FAGlobal" validate:"omitempty"`
	Require2FARoles           *[]string `json:"require2FARoles" validate:"omitempty"`
	NotifyOnNewLogin          *bool     `json:"notifyOnNewLogin" validate:"omitempty"`
	NotifyOnPasswordChange    *bool     `json:"notifyOnPasswordChange" validate:"omitempty"`
}

type PolicyResponse struct {
	ID                        string   `json:"id"`
	PasswordMinLength         int      `json:"passwordMinLength"`
	PasswordRequireNumber     bool     `json:"passwordRequireNumber"`
	PasswordRequireLetter     bool     `json:"passwordRequireLetter"`
	PasswordRequireSpecial    bool     `json:"passwordRequireSpecial"`
	SessionIdleTimeoutMinutes int      `json:"sessionIdleTimeoutMinutes"`
	SessionMaxAgeMinutes      int      `json:"sessionMaxAgeMinutes"`
	MaxConcurrentSessions     int      `json:"maxConcurrentSessions"`
	Require2FAGlobal          bool     `json:"require2FAGlobal"`
	Require2FARoles           []string `json:"require2FARoles"`
	NotifyOnNewLogin          bool     `json:"notifyOnNewLogin"`
	NotifyOnPasswordChange    bool     `json:"notifyOnPasswordChange"`
	// AccessTokenTTLMinutes is env-based (JWT_ACCESS_TTL) and not editable via this API.
	AccessTokenTTLMinutes int    `json:"accessTokenTTLMinutes"`
	CreatedAt             string `json:"createdAt"`
	UpdatedAt             string `json:"updatedAt"`
}
