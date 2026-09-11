package auth

import "time"

func ToTokenResponse(pair *TokenPair) *TokenResponse {
	if pair == nil {
		return nil
	}
	return &TokenResponse{
		AccessToken:  pair.AccessToken,
		RefreshToken: pair.RefreshToken,
		ExpiresAt:    pair.ExpiresAt.UTC().Format(time.RFC3339),
	}
}
