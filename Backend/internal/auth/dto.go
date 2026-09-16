package auth

import "github.com/soheil/amlak/backend/internal/user"

type LoginRequest struct {
	Email    string `json:"email" validate:"required,email"`
	Password string `json:"password" validate:"required,min=6"`
}

type TokenResponse struct {
	AccessToken  string             `json:"accessToken"`
	RefreshToken string             `json:"refreshToken"`
	ExpiresAt    string             `json:"expiresAt"`
	User         *user.UserResponse `json:"user"`
}

type RefreshRequest struct {
	// Optional when the HttpOnly refresh cookie is present.
	RefreshToken string `json:"refreshToken" validate:"omitempty"`
}

type LogoutRequest struct {
	RefreshToken string `json:"refreshToken" validate:"omitempty"`
}

type LogoutResponse struct {
	OK      bool   `json:"ok"`
	Message string `json:"message"`
}

type ChangePasswordRequest struct {
	CurrentPassword string `json:"currentPassword" validate:"required,min=1"`
	NewPassword     string `json:"newPassword" validate:"required,min=6"`
}

type SessionResponse struct {
	ID         string `json:"id"`
	UserAgent  string `json:"userAgent"`
	IP         string `json:"ip"`
	CreatedAt  string `json:"createdAt"`
	LastSeenAt string `json:"lastSeenAt"`
	ExpiresAt  string `json:"expiresAt"`
	IsCurrent  bool   `json:"isCurrent"`
}

type SessionsListResponse struct {
	Sessions []*SessionResponse `json:"sessions"`
}
