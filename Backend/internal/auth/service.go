package auth

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/internal/security"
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
	// ResolvePrincipal returns the live role/active flag from the user store (never trust JWT role alone).
	ResolvePrincipal(ctx context.Context, userID string) (role string, active bool, err error)
	SetActivityRecorder(r ActivityRecorder)
}

type service struct {
	users      user.Service
	sessions   Repository
	jwt        *jwt.Manager
	policy     security.Service
	notify     security.Notifier
	pwLimit    *passwordAttemptLimiter
	loginLimit *loginAttemptLimiter
	alog       ActivityRecorder
}

func NewService(
	users user.Service,
	sessions Repository,
	jwtManager *jwt.Manager,
	policy security.Service,
	notify security.Notifier,
) Service {
	if notify == nil {
		notify = security.NewLogNotifier(nil)
	}
	return &service{
		users:      users,
		sessions:   sessions,
		jwt:        jwtManager,
		policy:     policy,
		notify:     notify,
		pwLimit:    newPasswordAttemptLimiter(),
		loginLimit: newLoginAttemptLimiter(),
	}
}

func (s *service) policyOrDefault(ctx context.Context) *security.Policy {
	if s.policy == nil {
		return security.DefaultPolicy()
	}
	p, err := s.policy.GetEntity(ctx)
	if err != nil || p == nil {
		return security.DefaultPolicy()
	}
	return p
}

func (s *service) Login(ctx context.Context, req LoginRequest, meta SessionMeta) (*TokenResponse, error) {
	email := strings.ToLower(strings.TrimSpace(req.Email))
	if !s.loginLimit.Allow(meta.IP, email) {
		return nil, errormap.New(429, "too many login attempts; try again later", errormap.ErrForbidden)
	}

	u, err := s.users.FindEntityByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, errormap.ErrNotFound) {
			s.loginLimit.Fail(meta.IP, email)
			return nil, errormap.New(401, "invalid email or password", errormap.ErrUnauthorized)
		}
		return nil, err
	}
	if !u.IsActive {
		s.loginLimit.Fail(meta.IP, email)
		return nil, errormap.New(401, "account is inactive", errormap.ErrUnauthorized)
	}
	if !s.users.VerifyPassword(u, req.Password) {
		s.loginLimit.Fail(meta.IP, email)
		return nil, errormap.New(401, "invalid email or password", errormap.ErrUnauthorized)
	}
	s.loginLimit.Reset(meta.IP, email)

	pair, err := s.issueTokens(ctx, u, meta, "")
	if err != nil {
		return nil, err
	}

	pol := s.policyOrDefault(ctx)
	if pol.NotifyOnNewLogin && u.SecurityEmailAlerts {
		_ = s.notify.Notify(ctx, security.Event{
			Type:      security.EventNewLogin,
			UserID:    u.ID,
			Email:     u.Email,
			IP:        meta.IP,
			UserAgent: meta.UserAgent,
		})
	}

	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionLogin,
		Module:      activitylog.ModuleAuth,
		Route:       "/login",
		Method:      "POST",
		Description: "کاربر وارد شد",
		UserID:      u.ID,
		UserName:    u.Name,
		UserRole:    u.Role,
		Metadata: map[string]any{
			"ip": meta.IP,
		},
	})

	return ToTokenResponse(pair, user.ToResponse(u, pol)), nil
}

func (s *service) Refresh(ctx context.Context, req RefreshRequest, meta SessionMeta) (*TokenResponse, error) {
	hash := hashToken(req.RefreshToken)
	session, err := s.sessions.ConsumeSessionByRefreshToken(ctx, hash)
	if err != nil {
		if errors.Is(err, errormap.ErrNotFound) {
			// Reuse of a rotated refresh token → revoke the whole family (theft signal).
			if familyID, userID, findErr := s.sessions.FindRotatedRefresh(ctx, hash); findErr == nil {
				if familyID != "" {
					_ = s.sessions.DeleteSessionsByFamilyID(ctx, familyID)
				} else if userID != "" {
					_ = s.sessions.DeleteSessionsByUserID(ctx, userID)
				}
				return nil, errormap.New(401, "refresh token reuse detected", errormap.ErrUnauthorized)
			}
			return nil, errormap.New(401, "invalid refresh token", errormap.ErrUnauthorized)
		}
		return nil, err
	}
	if time.Now().UTC().After(session.ExpiresAt) {
		return nil, errormap.New(401, "refresh token expired", errormap.ErrUnauthorized)
	}

	pol := s.policyOrDefault(ctx)
	if idleExpired(session, pol) {
		return nil, errormap.New(401, "session idle timeout", errormap.ErrUnauthorized)
	}

	u, err := s.users.FindEntityByID(ctx, session.UserID)
	if err != nil {
		return nil, errormap.New(401, "invalid refresh token", errormap.ErrUnauthorized)
	}
	if !u.IsActive {
		return nil, errormap.New(401, "account is inactive", errormap.ErrUnauthorized)
	}

	// Prefer previous device labels if the new request omits them.
	if meta.UserAgent == "" {
		meta.UserAgent = session.UserAgent
	}
	if meta.IP == "" {
		meta.IP = session.IP
	}

	familyID := session.FamilyID
	if familyID == "" {
		familyID = session.ID
	}
	_ = s.sessions.RecordRotatedRefresh(ctx, hash, familyID, session.UserID, session.ExpiresAt)

	pair, err := s.issueTokens(ctx, u, meta, familyID)
	if err != nil {
		return nil, err
	}
	return ToTokenResponse(pair, user.ToResponse(u, pol)), nil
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
	if err := s.sessions.DeleteSession(ctx, session.ID); err != nil {
		return err
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionLogout,
		Module:      activitylog.ModuleAuth,
		Route:       "/login",
		Method:      "POST",
		Description: "کاربر خارج شد",
		UserID:      session.UserID,
	})
	return nil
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

	pol := s.policyOrDefault(ctx)
	if pol.NotifyOnPasswordChange && u.SecurityEmailAlerts {
		_ = s.notify.Notify(ctx, security.Event{
			Type:      security.EventPasswordChange,
			UserID:    u.ID,
			Email:     u.Email,
			IP:        meta.IP,
			UserAgent: meta.UserAgent,
		})
	}

	pair, err := s.issueTokens(ctx, u, meta, "")
	if err != nil {
		return nil, err
	}
	return ToTokenResponse(pair, user.ToResponse(u, pol)), nil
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
	now := time.Now().UTC()
	if now.After(sess.ExpiresAt) {
		_ = s.sessions.DeleteSession(ctx, sess.ID)
		return false, nil
	}

	pol := s.policyOrDefault(ctx)
	if idleExpired(sess, pol) {
		_ = s.sessions.DeleteSession(ctx, sess.ID)
		return false, nil
	}

	// Throttle lastSeen writes, but always refresh before idle expiry so short
	// timeouts (e.g. 1 minute) don't kick active users.
	last := sess.LastSeenAt
	if last.IsZero() {
		last = sess.CreatedAt
	}
	if now.Sub(last) >= lastSeenTouchInterval(pol) {
		_ = s.sessions.TouchSession(ctx, sess.ID, now, SessionMeta{})
	}
	return true, nil
}

func idleExpired(sess *Session, pol *security.Policy) bool {
	if pol == nil || pol.SessionIdleTimeoutMinutes <= 0 || sess == nil {
		return false
	}
	last := sess.LastSeenAt
	if last.IsZero() {
		last = sess.CreatedAt
	}
	idle := time.Duration(pol.SessionIdleTimeoutMinutes) * time.Minute
	return time.Now().UTC().After(last.Add(idle))
}

// lastSeenTouchInterval caps DB writes while staying well below the idle
// timeout, so authenticated traffic renews the idle clock in time.
func lastSeenTouchInterval(pol *security.Policy) time.Duration {
	const (
		defaultInterval = time.Minute
		minInterval     = 5 * time.Second
	)
	if pol == nil || pol.SessionIdleTimeoutMinutes <= 0 {
		return defaultInterval
	}
	idle := time.Duration(pol.SessionIdleTimeoutMinutes) * time.Minute
	interval := idle / 3
	if interval > defaultInterval {
		interval = defaultInterval
	}
	if interval < minInterval {
		interval = minInterval
	}
	return interval
}

func (s *service) ResolvePrincipal(ctx context.Context, userID string) (role string, active bool, err error) {
	if userID == "" {
		return "", false, nil
	}
	u, err := s.users.FindEntityByID(ctx, userID)
	if err != nil {
		if errors.Is(err, errormap.ErrNotFound) {
			return "", false, nil
		}
		return "", false, err
	}
	return u.Role, u.IsActive, nil
}

func (s *service) issueTokens(ctx context.Context, u *user.User, meta SessionMeta, familyID string) (*TokenPair, error) {
	now := time.Now().UTC()
	sessionID := primitive.NewObjectID().Hex()
	if familyID == "" {
		familyID = sessionID
	}

	pol := s.policyOrDefault(ctx)
	if pol.MaxConcurrentSessions > 0 {
		if err := s.sessions.EnforceMaxSessions(ctx, u.ID, pol.MaxConcurrentSessions); err != nil {
			return nil, err
		}
	}

	access, accessExp, err := s.jwt.GenerateAccessToken(u.ID, u.Role, sessionID)
	if err != nil {
		return nil, err
	}

	refreshTTL := s.jwt.RefreshTTL()
	if pol.SessionMaxAgeMinutes > 0 {
		policyTTL := time.Duration(pol.SessionMaxAgeMinutes) * time.Minute
		if policyTTL < refreshTTL {
			refreshTTL = policyTTL
		}
	}

	refresh, refreshExp, err := s.jwt.GenerateRefreshTokenTTL(u.ID, u.Role, sessionID, refreshTTL)
	if err != nil {
		return nil, err
	}

	session := &Session{
		ID:           sessionID,
		UserID:       u.ID,
		FamilyID:     familyID,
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
