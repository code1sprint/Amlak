package auth

import (
	"time"

	"github.com/soheil/amlak/backend/internal/user"
)

func ToTokenResponse(pair *TokenPair, u *user.UserResponse) *TokenResponse {
	if pair == nil {
		return nil
	}
	return &TokenResponse{
		AccessToken:  pair.AccessToken,
		RefreshToken: pair.RefreshToken,
		ExpiresAt:    pair.ExpiresAt.UTC().Format(time.RFC3339),
		User:         u,
	}
}

func ToSessionResponse(s *Session, currentHash string) *SessionResponse {
	if s == nil {
		return nil
	}
	lastSeen := s.LastSeenAt
	if lastSeen.IsZero() {
		lastSeen = s.CreatedAt
	}
	return &SessionResponse{
		ID:         s.ID,
		UserAgent:  s.UserAgent,
		IP:         s.IP,
		CreatedAt:  s.CreatedAt.UTC().Format(time.RFC3339),
		LastSeenAt: lastSeen.UTC().Format(time.RFC3339),
		ExpiresAt:  s.ExpiresAt.UTC().Format(time.RFC3339),
		IsCurrent:  currentHash != "" && s.RefreshToken == currentHash,
	}
}

func ToSessionResponseList(sessions []*Session, currentHash string) []*SessionResponse {
	out := make([]*SessionResponse, 0, len(sessions))
	for _, s := range sessions {
		out = append(out, ToSessionResponse(s, currentHash))
	}
	return out
}
