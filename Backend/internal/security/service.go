package security

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

type Service interface {
	Get(ctx context.Context) (*PolicyResponse, error)
	GetEntity(ctx context.Context) (*Policy, error)
	Update(ctx context.Context, req UpdatePolicyRequest) (*PolicyResponse, error)
	EnsureIndexes(ctx context.Context) error
	EnsureDefault(ctx context.Context) error
	ValidatePassword(ctx context.Context, password string) error
	SetActivityRecorder(r ActivityRecorder)
}

type service struct {
	repo              Repository
	accessTTLMinutes  int
	defaultRefreshMin int
	alog              ActivityRecorder
}

func NewService(repo Repository, accessTTL, refreshTTL time.Duration) Service {
	accessMin := int(accessTTL.Minutes())
	if accessMin < 1 {
		accessMin = 15
	}
	refreshMin := int(refreshTTL.Minutes())
	if refreshMin < 1 {
		refreshMin = 10080
	}
	return &service{
		repo:              repo,
		accessTTLMinutes:  accessMin,
		defaultRefreshMin: refreshMin,
	}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) EnsureDefault(ctx context.Context) error {
	_, err := s.repo.Get(ctx)
	if err == nil {
		return nil
	}
	if err != errormap.ErrNotFound {
		return err
	}
	def := DefaultPolicy()
	if s.defaultRefreshMin > 0 {
		def.SessionMaxAgeMinutes = s.defaultRefreshMin
	}
	return s.repo.Upsert(ctx, def)
}

func (s *service) Get(ctx context.Context) (*PolicyResponse, error) {
	p, err := s.getOrDefault(ctx)
	if err != nil {
		return nil, err
	}
	return ToResponse(p, s.accessTTLMinutes), nil
}

func (s *service) GetEntity(ctx context.Context) (*Policy, error) {
	return s.getOrDefault(ctx)
}

func (s *service) ValidatePassword(ctx context.Context, password string) error {
	p, err := s.getOrDefault(ctx)
	if err != nil {
		return err
	}
	return CheckPassword(p, password)
}

func (s *service) getOrDefault(ctx context.Context) (*Policy, error) {
	p, err := s.repo.Get(ctx)
	if err == nil {
		return normalize(p), nil
	}
	def := DefaultPolicy()
	if s.defaultRefreshMin > 0 {
		def.SessionMaxAgeMinutes = s.defaultRefreshMin
	}
	if err != errormap.ErrNotFound {
		return normalize(def), nil
	}
	if upsertErr := s.repo.Upsert(ctx, def); upsertErr != nil {
		return normalize(def), nil
	}
	return normalize(def), nil
}

func normalize(p *Policy) *Policy {
	if p == nil {
		return DefaultPolicy()
	}
	if p.PasswordMinLength < 6 {
		p.PasswordMinLength = 6
	}
	if p.Require2FARoles == nil {
		p.Require2FARoles = []string{}
	}
	return p
}

func (s *service) Update(ctx context.Context, req UpdatePolicyRequest) (*PolicyResponse, error) {
	p, err := s.getOrDefault(ctx)
	if err != nil {
		return nil, err
	}

	if req.PasswordMinLength != nil {
		if *req.PasswordMinLength < 6 {
			return nil, errormap.New(400, "حداقل طول رمز عبور باید ۶ یا بیشتر باشد", errormap.ErrValidation)
		}
		p.PasswordMinLength = *req.PasswordMinLength
	}
	if req.PasswordRequireNumber != nil {
		p.PasswordRequireNumber = *req.PasswordRequireNumber
	}
	if req.PasswordRequireLetter != nil {
		p.PasswordRequireLetter = *req.PasswordRequireLetter
	}
	if req.PasswordRequireSpecial != nil {
		p.PasswordRequireSpecial = *req.PasswordRequireSpecial
	}
	if req.SessionIdleTimeoutMinutes != nil {
		if *req.SessionIdleTimeoutMinutes < 0 {
			return nil, errormap.New(400, "مهلت بیکاری نامعتبر است", errormap.ErrValidation)
		}
		p.SessionIdleTimeoutMinutes = *req.SessionIdleTimeoutMinutes
	}
	if req.SessionMaxAgeMinutes != nil {
		if *req.SessionMaxAgeMinutes < 0 {
			return nil, errormap.New(400, "حداکثر عمر نشست نامعتبر است", errormap.ErrValidation)
		}
		p.SessionMaxAgeMinutes = *req.SessionMaxAgeMinutes
	}
	if req.MaxConcurrentSessions != nil {
		if *req.MaxConcurrentSessions < 0 {
			return nil, errormap.New(400, "حداکثر نشست‌های همزمان نامعتبر است", errormap.ErrValidation)
		}
		p.MaxConcurrentSessions = *req.MaxConcurrentSessions
	}
	if req.Require2FAGlobal != nil {
		p.Require2FAGlobal = *req.Require2FAGlobal
	}
	if req.Require2FARoles != nil {
		roles, err := sanitizeRoles(*req.Require2FARoles)
		if err != nil {
			return nil, err
		}
		p.Require2FARoles = roles
	}
	if req.NotifyOnNewLogin != nil {
		p.NotifyOnNewLogin = *req.NotifyOnNewLogin
	}
	if req.NotifyOnPasswordChange != nil {
		p.NotifyOnPasswordChange = *req.NotifyOnPasswordChange
	}

	p.UpdatedAt = time.Now().UTC()
	if p.CreatedAt.IsZero() {
		p.CreatedAt = p.UpdatedAt
	}
	if p.Key == "" {
		p.Key = SingletonKey
	}

	if err := s.repo.Upsert(ctx, p); err != nil {
		return nil, err
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionUpdate,
		Module:      activitylog.ModuleSettings,
		EntityType:  activitylog.EntitySecurity,
		Route:       "/settings",
		Method:      "PUT",
		Description: "سیاست امنیتی به‌روزرسانی شد",
		Changes: activitylog.SnapshotFields(map[string]any{
			"passwordMinLength":          p.PasswordMinLength,
			"passwordRequireNumber":      p.PasswordRequireNumber,
			"passwordRequireLetter":      p.PasswordRequireLetter,
			"passwordRequireSpecial":     p.PasswordRequireSpecial,
			"sessionIdleTimeoutMinutes":  p.SessionIdleTimeoutMinutes,
			"sessionMaxAgeMinutes":       p.SessionMaxAgeMinutes,
			"maxConcurrentSessions":      p.MaxConcurrentSessions,
			"require2FAGlobal":           p.Require2FAGlobal,
		}),
	})
	return ToResponse(p, s.accessTTLMinutes), nil
}

func sanitizeRoles(roles []string) ([]string, error) {
	valid := map[string]struct{}{
		"SUPER_ADMIN": {},
		"MANAGER":     {},
		"CONSULTANT":  {},
		"ASSISTANT":   {},
	}
	out := make([]string, 0, len(roles))
	seen := map[string]struct{}{}
	for _, r := range roles {
		r = strings.TrimSpace(r)
		if r == "" {
			continue
		}
		if _, ok := valid[r]; !ok {
			return nil, errormap.New(400, "نقش نامعتبر در سیاست ۲FA: "+r, errormap.ErrValidation)
		}
		if _, ok := seen[r]; ok {
			continue
		}
		seen[r] = struct{}{}
		out = append(out, r)
	}
	return out, nil
}
