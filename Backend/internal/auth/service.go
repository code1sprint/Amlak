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
	"go.mongodb.org/mongo-driver/bson/primitive"
)

type Service interface {
	Login(ctx context.Context, req LoginRequest, meta SessionMeta) (*TokenResponse, error)
	Refresh(ctx context.Context, req RefreshRequest, meta SessionMeta) (*TokenResponse, error)
	Logout(ctx context.Context, refreshToken string) error
	LogoutAll(ctx context.Context, userID string) error
	ChangePassword(ctx context.Context, userID string, req ChangePasswordRequest, meta SessionMeta) (*TokenResponse, error)
	ListSessions(ctx context.Context, userID, currentRefreshToken string) (*SessionsListResponse, error)
	RevokeSession(ctx context.Context, userID, sessionID string) error
	// SessionActive reports whether the session still exists for the user (JWT middleware).
	SessionActive(ctx context.Context, sessionID, userID string) (bool, error)
}

type service struct {
	users    user.Service
	sessions Repository
	jwt      *jwt.Manager
	pwLimit  *passwordAttemptLimiter
}

func NewService(users user.Service, sessions Repository, jwtManager *jwt.Manager) Service {
	return &service{
		users:    users,
		sessions: sessions,
		jwt:      jwtManager,
		pwLimit:  newPasswordAttemptLimiter(),
	}
}

func (s *service) Login(ctx context.Context, req LoginRequest, meta SessionMeta) (*TokenResponse, error) {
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

	pair, err := s.issueTokens(ctx, u, meta)
	if err != nil {
		return nil, err
	}
	return ToTokenResponse(pair, user.ToResponse(u)), nil
}

func (s *service) Refresh(ctx context.Context, req RefreshRequest, meta SessionMeta) (*TokenResponse, error) {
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

	// Prefer previous device labels if the new request omits them.
	if meta.UserAgent == "" {
		meta.UserAgent = session.UserAgent
	}
	if meta.IP == "" {
		meta.IP = session.IP
	}

	_ = s.sessions.DeleteSession(ctx, session.ID)
	pair, err := s.issueTokens(ctx, u, meta)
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

func (s *service) LogoutAll(ctx context.Context, userID string) error {
	if userID == "" {
		return errormap.ErrUnauthorized
	}
	return s.sessions.DeleteSessionsByUserID(ctx, userID)
}

func (s *service) ChangePassword(ctx context.Context, userID string, req ChangePasswordRequest, meta SessionMeta) (*TokenResponse, error) {
	if userID == "" {
		return nil, errormap.New(401, "unauthorized", errormap.ErrUnauthorized)
	}
	if !s.pwLimit.Allow(userID) {
		return nil, errormap.New(429, "too many password change attempts; try again later", errormap.ErrForbidden)
	}

	err := s.users.ChangePassword(ctx, userID, req.CurrentPassword, req.NewPassword)
	if err != nil {
		var appErr *errormap.AppError
		if errors.As(err, &appErr) && appErr.Code == 401 {
			s.pwLimit.Fail(userID)
		}
		return nil, err
	}
	s.pwLimit.Reset(userID)

	_ = s.sessions.DeleteSessionsByUserID(ctx, userID)

	u, err := s.users.FindEntityByID(ctx, userID)
	if err != nil {
		return nil, err
	}
	pair, err := s.issueTokens(ctx, u, meta)
	if err != nil {
		return nil, err
	}
	return ToTokenResponse(pair, user.ToResponse(u)), nil
}

func (s *service) ListSessions(ctx context.Context, userID, currentRefreshToken string) (*SessionsListResponse, error) {
	if userID == "" {
		return nil, errormap.New(401, "unauthorized", errormap.ErrUnauthorized)
	}
	sessions, err := s.sessions.ListSessionsByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}

	currentHash := ""
	if currentRefreshToken != "" {
		currentHash = hashToken(currentRefreshToken)
		for _, sess := range sessions {
			if sess.RefreshToken == currentHash {
				_ = s.sessions.TouchSession(ctx, sess.ID, time.Now().UTC(), SessionMeta{})
				sess.LastSeenAt = time.Now().UTC()
				break
			}
		}
	}

	return &SessionsListResponse{
		Sessions: ToSessionResponseList(sessions, currentHash),
	}, nil
}

func (s *service) RevokeSession(ctx context.Context, userID, sessionID string) error {
	if userID == "" {
		return errormap.New(401, "unauthorized", errormap.ErrUnauthorized)
	}
	sess, err := s.sessions.FindSessionByID(ctx, sessionID)
	if err != nil {
		if errors.Is(err, errormap.ErrNotFound) {
			return errormap.New(404, "session not found", errormap.ErrNotFound)
		}
		return err
	}
	if sess.UserID != userID {
		return errormap.New(404, "session not found", errormap.ErrNotFound)
	}
	return s.sessions.DeleteSession(ctx, sessionID)
}

func (s *service) SessionActive(ctx context.Context, sessionID, userID string) (bool, error) {
	if sessionID == "" || userID == "" {
		return false, nil
	}
	sess, err := s.sessions.FindSessionByID(ctx, sessionID)
	if err != nil {
		if errors.Is(err, errormap.ErrNotFound) {
			return false, nil
		}
		return false, err
	}
	if sess.UserID != userID {
		return false, nil
	}
	if time.Now().UTC().After(sess.ExpiresAt) {
		_ = s.sessions.DeleteSession(ctx, sess.ID)
		return false, nil
	}
	return true, nil
}

func (s *service) issueTokens(ctx context.Context, u *user.User, meta SessionMeta) (*TokenPair, error) {
	now := time.Now().UTC()
	sessionID := primitive.NewObjectID().Hex()

	access, accessExp, err := s.jwt.GenerateAccessToken(u.ID, u.Role, sessionID)
	if err != nil {
		return nil, err
	}
	refresh, refreshExp, err := s.jwt.GenerateRefreshToken(u.ID, u.Role, sessionID)
	if err != nil {
		return nil, err
	}

	session := &Session{
		ID:           sessionID,
		UserID:       u.ID,
		RefreshToken: hashToken(refresh),
		UserAgent:    strings.TrimSpace(meta.UserAgent),
		IP:           strings.TrimSpace(meta.IP),
		ExpiresAt:    refreshExp,
		CreatedAt:    now,
		LastSeenAt:   now,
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
