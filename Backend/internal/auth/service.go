package auth

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/jwt"
)

type Service interface {
	Login(ctx context.Context, req LoginRequest) (*TokenResponse, error)
	Refresh(ctx context.Context, req RefreshRequest) (*TokenResponse, error)
	Logout(ctx context.Context, refreshToken string) error
}

type service struct {
	users    user.Service
	sessions Repository
	jwt      *jwt.Manager
}

func NewService(users user.Service, sessions Repository, jwtManager *jwt.Manager) Service {
	return &service{
		users:    users,
		sessions: sessions,
		jwt:      jwtManager,
	}
}

func (s *service) Login(ctx context.Context, req LoginRequest) (*TokenResponse, error) {
	u, err := s.users.FindEntityByEmail(ctx, strings.ToLower(strings.TrimSpace(req.Email)))
	if err != nil {
		if errors.Is(err, errormap.ErrNotFound) {
			return nil, errormap.New(401, "invalid email or password", errormap.ErrUnauthorized)
		}
		return nil, err
	}
	if !u.IsActive {
		return nil, errormap.New(401, "account is inactive", errormap.ErrUnauthorized)
	}
	if !s.users.VerifyPassword(u, req.Password) {
		return nil, errormap.New(401, "invalid email or password", errormap.ErrUnauthorized)
	}

	pair, err := s.issueTokens(ctx, u)
	if err != nil {
		return nil, err
	}
	return ToTokenResponse(pair, user.ToResponse(u)), nil
}

func (s *service) Refresh(ctx context.Context, req RefreshRequest) (*TokenResponse, error) {
	hash := hashToken(req.RefreshToken)
	session, err := s.sessions.FindSessionByRefreshToken(ctx, hash)
	if err != nil {
		if errors.Is(err, errormap.ErrNotFound) {
			return nil, errormap.New(401, "invalid refresh token", errormap.ErrUnauthorized)
		}
		return nil, err
	}
	if time.Now().UTC().After(session.ExpiresAt) {
		_ = s.sessions.DeleteSession(ctx, session.ID)
		return nil, errormap.New(401, "refresh token expired", errormap.ErrUnauthorized)
	}

	u, err := s.users.FindEntityByID(ctx, session.UserID)
	if err != nil {
		return nil, errormap.New(401, "invalid refresh token", errormap.ErrUnauthorized)
	}
	if !u.IsActive {
		_ = s.sessions.DeleteSession(ctx, session.ID)
		return nil, errormap.New(401, "account is inactive", errormap.ErrUnauthorized)
	}

	_ = s.sessions.DeleteSession(ctx, session.ID)
	pair, err := s.issueTokens(ctx, u)
	if err != nil {
		return nil, err
	}
	return ToTokenResponse(pair, user.ToResponse(u)), nil
}

func (s *service) Logout(ctx context.Context, refreshToken string) error {
	if refreshToken == "" {
		return nil
	}
	hash := hashToken(refreshToken)
	session, err := s.sessions.FindSessionByRefreshToken(ctx, hash)
	if err != nil {
		if errors.Is(err, errormap.ErrNotFound) {
			return nil
		}
		return err
	}
	return s.sessions.DeleteSession(ctx, session.ID)
}

func (s *service) issueTokens(ctx context.Context, u *user.User) (*TokenPair, error) {
	access, accessExp, err := s.jwt.GenerateAccessToken(u.ID, u.Role)
	if err != nil {
		return nil, err
	}
	refresh, refreshExp, err := s.jwt.GenerateRefreshToken(u.ID, u.Role)
	if err != nil {
		return nil, err
	}

	session := &Session{
		UserID:       u.ID,
		RefreshToken: hashToken(refresh),
		ExpiresAt:    refreshExp,
		CreatedAt:    time.Now().UTC(),
	}
	if err := s.sessions.SaveSession(ctx, session); err != nil {
		return nil, err
	}

	return &TokenPair{
		AccessToken:  access,
		RefreshToken: refresh,
		ExpiresAt:    accessExp,
	}, nil
}

func hashToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}
