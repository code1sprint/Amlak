package security

import "time"

func ToResponse(p *Policy, accessTTLMinutes int) *PolicyResponse {
	if p == nil {
		return nil
	}
	return &PolicyResponse{
		ID:                        p.ID,
		PasswordMinLength:         p.PasswordMinLength,
		PasswordRequireNumber:     p.PasswordRequireNumber,
		PasswordRequireLetter:     p.PasswordRequireLetter,
		PasswordRequireSpecial:    p.PasswordRequireSpecial,
		SessionIdleTimeoutMinutes: p.SessionIdleTimeoutMinutes,
		SessionMaxAgeMinutes:      p.SessionMaxAgeMinutes,
		MaxConcurrentSessions:     p.MaxConcurrentSessions,
		NotifyOnNewLogin:          p.NotifyOnNewLogin,
		NotifyOnPasswordChange:    p.NotifyOnPasswordChange,
		AccessTokenTTLMinutes:     accessTTLMinutes,
		CreatedAt:                 p.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:                 p.UpdatedAt.UTC().Format(time.RFC3339),
	}
}
