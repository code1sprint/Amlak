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
