package license

import (
	"context"
	"errors"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/soheil/amlak/backend/internal/notification"
	"github.com/soheil/amlak/backend/pkg/config"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.uber.org/zap"
)

type PeriodStats struct {
	ActiveUsers               int64
	MaxUsersObserved          int64
	PropertiesCount           int64
	CustomersCount            int64
	SMSSegmentsUsedPeriod     int64
	ChatbotMessagesUsedPeriod int64
	LastStaffActivityAt       *string
}

type StatsProvider interface {
	Snapshot(ctx context.Context, periodStart, periodEnd time.Time) (PeriodStats, error)
	SuperAdminUserIDs(ctx context.Context) ([]string, error)
}

type UsageSnapshot struct {
	ActiveUsers               int64 `json:"activeUsers"`
	SMSSegmentsUsed           int64 `json:"smsSegmentsUsed"`
	ChatbotMessagesUsed       int64 `json:"chatbotMessagesUsed"`
}

type StatusSnapshot struct {
	Configured               bool             `json:"configured"`
	Plan                     string           `json:"plan"`
	Status                   string           `json:"status"`
	Features                 []string         `json:"features"`
	Limits                   map[string]int64 `json:"limits"`
	CreditsRemaining         map[string]int64 `json:"creditsRemaining"`
	Usage                    UsageSnapshot    `json:"usage"`
	PeriodStart              *time.Time       `json:"periodStart,omitempty"`
	PeriodEnd                *time.Time       `json:"periodEnd,omitempty"`
	GraceEnd                 *time.Time       `json:"graceEnd,omitempty"`
	LastSyncedAt             *time.Time       `json:"lastSyncedAt,omitempty"`
	LastError                string           `json:"lastError,omitempty"`
	EnterpriseCustomSMSActive bool            `json:"enterpriseCustomSmsActive"`
}

type Service interface {
	LoadCached(ctx context.Context) error
	StartWorkers(ctx context.Context) context.CancelFunc
	RefreshNow(ctx context.Context) (*StatusSnapshot, error)
	SendHeartbeatNow(ctx context.Context) error
	GetStatus(ctx context.Context) (*StatusSnapshot, error)

	HasFeature(flag string) bool
	IsWritable() (bool, string)
	IsSuspended() bool

	CheckUserCapacity(ctx context.Context) error
	ConsumeSMSQuota(ctx context.Context, segments int, hasCustomPanelKey bool) error
	ConsumeChatbotQuota(ctx context.Context, messages int) error

	SetStatsProvider(p StatsProvider)
	SetNotifier(n notification.Emitter)
	SetCustomSMSChecker(fn func(context.Context) bool)
}

type service struct {
	cfg           config.LicenseConfig
	repo          Repository
	client        ControlClient
	log           *zap.Logger
	stats         StatsProvider
	notifier      notification.Emitter
	customSMSFn   func(context.Context) bool

	mu           sync.RWMutex
	claims       *Claims
	suspended    bool
	lastSyncedAt *time.Time
	lastError    string
}

func NewService(cfg config.LicenseConfig, repo Repository, client ControlClient, log *zap.Logger) Service {
	if log == nil {
		log = zap.NewNop()
	}
	return &service{
		cfg:    cfg,
		repo:   repo,
		client: client,
		log:    log,
	}
}

func (s *service) SetStatsProvider(p StatsProvider) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.stats = p
}

func (s *service) SetNotifier(n notification.Emitter) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.notifier = n
}

func (s *service) SetCustomSMSChecker(fn func(context.Context) bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.customSMSFn = fn
}

func (s *service) LoadCached(ctx context.Context) error {
	if !s.cfg.IsConfigured() || s.repo == nil {
		return nil
	}
	st, err := s.repo.Get(ctx)
	if err != nil || st == nil {
		return err
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	s.suspended = st.Suspended
	s.lastError = st.LastError
	if !st.LastSyncedAt.IsZero() {
		t := st.LastSyncedAt
		s.lastSyncedAt = &t
	}
	if st.Token != "" {
		if claims, vErr := VerifyToken(st.Token, s.cfg.PublicKeyPEM, s.cfg.InstanceID, time.Now().UTC()); vErr == nil {
			s.claims = claims
		}
	}
	return nil
}

func (s *service) StartWorkers(ctx context.Context) context.CancelFunc {
	if !s.cfg.IsConfigured() {
		return func() {}
	}
	wCtx, cancel := context.WithCancel(ctx)
	go func() {
		if _, err := s.RefreshNow(wCtx); err != nil {
			s.log.Warn("initial license refresh failed", zap.Error(err))
		}
		refreshTicker := time.NewTicker(s.cfg.RefreshInterval)
		defer refreshTicker.Stop()
		for {
			select {
			case <-wCtx.Done():
				return
			case <-refreshTicker.C:
				if _, err := s.RefreshNow(wCtx); err != nil {
					s.log.Warn("periodic license refresh failed", zap.Error(err))
				}
			}
		}
	}()

	go func() {
		hbTicker := time.NewTicker(s.cfg.HeartbeatInterval)
		defer hbTicker.Stop()
		for {
			select {
			case <-wCtx.Done():
				return
			case <-hbTicker.C:
				if err := s.SendHeartbeatNow(wCtx); err != nil {
					s.log.Warn("periodic heartbeat failed", zap.Error(err))
				}
			}
		}
	}()

	return cancel
}

func (s *service) RefreshNow(ctx context.Context) (*StatusSnapshot, error) {
	if !s.cfg.IsConfigured() || s.client == nil {
		return s.GetStatus(ctx)
	}
	tokenStr, err := s.client.FetchLicense(ctx)
	if err != nil {
		now := time.Now().UTC()
		s.mu.Lock()
		if errors.Is(err, ErrInstanceSuspended) {
			s.suspended = true
		}
		s.lastError = err.Error()
		st := &PersistedState{
			Suspended:    s.suspended,
			LastSyncedAt: now,
			LastError:    s.lastError,
		}
		if s.claims != nil && s.repo != nil {
			if existing, _ := s.repo.Get(ctx); existing != nil {
				st.Token = existing.Token
			}
		}
		s.mu.Unlock()
		if s.repo != nil {
			_ = s.repo.Save(ctx, st)
		}
		return s.GetStatus(ctx)
	}

	now := time.Now().UTC()
	claims, err := VerifyToken(tokenStr, s.cfg.PublicKeyPEM, s.cfg.InstanceID, now)
	if err != nil {
		s.mu.Lock()
		s.lastError = err.Error()
		s.mu.Unlock()
		return nil, err
	}

	s.mu.Lock()
	s.claims = claims
	s.suspended = claims.Status == StatusSuspended
	s.lastSyncedAt = &now
	s.lastError = ""
	suspended := s.suspended
	s.mu.Unlock()

	if s.repo != nil {
		_ = s.repo.Save(ctx, &PersistedState{
			Token:        tokenStr,
			Suspended:    suspended,
			LastSyncedAt: now,
		})
	}
	return s.GetStatus(ctx)
}

func (s *service) SendHeartbeatNow(ctx context.Context) error {
	if !s.cfg.IsConfigured() || s.client == nil {
		return nil
	}
	s.mu.RLock()
	claims := s.claims
	statsProvider := s.stats
	s.mu.RUnlock()

	if claims == nil {
		return nil
	}

	var stats PeriodStats
	if statsProvider != nil {
		pStart := time.Unix(claims.PeriodStart, 0).UTC()
		pEnd := time.Unix(claims.PeriodEnd, 0).UTC()
		if got, err := statsProvider.Snapshot(ctx, pStart, pEnd); err == nil {
			stats = got
		}
	}

	maxObserved := stats.MaxUsersObserved
	if maxObserved < stats.ActiveUsers {
		maxObserved = stats.ActiveUsers
	}

	payload := HeartbeatPayload{
		ActiveUsers:               stats.ActiveUsers,
		MaxUsersObserved:          maxObserved,
		PropertiesCount:           stats.PropertiesCount,
		CustomersCount:            stats.CustomersCount,
		SMSSegmentsUsedPeriod:     stats.SMSSegmentsUsedPeriod,
		ChatbotMessagesUsedPeriod: stats.ChatbotMessagesUsedPeriod,
		LastStaffActivityAt:       stats.LastStaffActivityAt,
		CRMVersion:                s.cfg.CRMVersion,
		Health:                    "ok",
		TenantID:                  claims.TenantID,
	}
	return s.client.SendHeartbeat(ctx, payload)
}

func (s *service) currentClaims() (*Claims, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.claims, s.suspended
}

func (s *service) HasFeature(flag string) bool {
	if !s.cfg.IsConfigured() {
		return true
	}
	claims, suspended := s.currentClaims()
	if suspended {
		return false
	}
	if claims == nil {
		return !s.cfg.FailClosed
	}
	if time.Now().UTC().Unix() > claims.ExpiresAt {
		return false
	}
	return claims.HasFeature(flag)
}

func (s *service) IsSuspended() bool {
	if !s.cfg.IsConfigured() {
		return false
	}
	claims, suspended := s.currentClaims()
	return suspended || (claims != nil && claims.Status == StatusSuspended)
}

func (s *service) IsWritable() (bool, string) {
	if !s.cfg.IsConfigured() {
		return true, ""
	}
	claims, suspended := s.currentClaims()
	if suspended || (claims != nil && claims.Status == StatusSuspended) {
		return false, "SUBSCRIPTION_SUSPENDED"
	}
	if claims == nil {
		if s.cfg.FailClosed {
			return false, "SUBSCRIPTION_READ_ONLY"
		}
		return true, ""
	}
	if time.Now().UTC().Unix() > claims.ExpiresAt {
		return false, "SUBSCRIPTION_READ_ONLY"
	}
	if claims.Status == StatusReadOnly || claims.Status == StatusCanceled {
		return false, "SUBSCRIPTION_READ_ONLY"
	}
	return true, ""
}

func (s *service) CheckUserCapacity(ctx context.Context) error {
	if !s.cfg.IsConfigured() {
		return nil
	}
	claims, suspended := s.currentClaims()
	if suspended {
		return errormap.New(http.StatusForbidden, "اشتراک این سامانه معلق شده است", errormap.ErrForbidden)
	}
	if claims == nil {
		return nil
	}
	maxUsers, ok := claims.Limits[LimitMaxUsers]
	if !ok || maxUsers < 0 {
		return nil
	}
	s.mu.RLock()
	statsProvider := s.stats
	s.mu.RUnlock()
	if statsProvider == nil {
		return nil
	}
	pStart := time.Unix(claims.PeriodStart, 0).UTC()
	pEnd := time.Unix(claims.PeriodEnd, 0).UTC()
	stats, err := statsProvider.Snapshot(ctx, pStart, pEnd)
	if err != nil {
		return nil
	}
	if stats.ActiveUsers >= maxUsers {
		return errormap.New(http.StatusForbidden, "سقف تعداد کاربران فعال در پلن فعلی تکمیل شده است", errormap.ErrForbidden)
	}
	return nil
}

func (s *service) ConsumeSMSQuota(ctx context.Context, segments int, hasCustomPanelKey bool) error {
	if !s.cfg.IsConfigured() || segments <= 0 {
		return nil
	}
	claims, suspended := s.currentClaims()
	if suspended {
		return errormap.New(http.StatusForbidden, "اشتراک این سامانه معلق شده است", errormap.ErrForbidden)
	}
	if claims == nil {
		return nil
	}
	if claims.Plan == PlanEnterprise && hasCustomPanelKey {
		return nil
	}
	return s.checkAndAlertQuota(ctx, claims, LimitSMSSegments, "پیامک", segments, func(st PeriodStats) int64 {
		return st.SMSSegmentsUsedPeriod
	})
}

func (s *service) ConsumeChatbotQuota(ctx context.Context, messages int) error {
	if !s.cfg.IsConfigured() || messages <= 0 {
		return nil
	}
	claims, suspended := s.currentClaims()
	if suspended {
		return errormap.New(http.StatusForbidden, "اشتراک این سامانه معلق شده است", errormap.ErrForbidden)
	}
	if claims == nil {
		return nil
	}
	return s.checkAndAlertQuota(ctx, claims, LimitChatbotMessages, "چت‌بات هوشمند", messages, func(st PeriodStats) int64 {
		return st.ChatbotMessagesUsedPeriod
	})
}

func (s *service) checkAndAlertQuota(
	ctx context.Context,
	claims *Claims,
	limitKey string,
	label string,
	delta int,
	extractUsed func(PeriodStats) int64,
) error {
	baseLimit, ok := claims.Limits[limitKey]
	if ok && baseLimit < 0 {
		return nil
	}
	totalQuota := baseLimit + claims.CreditsRemaining[limitKey]
	if totalQuota <= 0 {
		return errormap.New(http.StatusForbidden, "سهمیه "+label+" در پلن فعلی شما فعال نیست یا به پایان رسیده است", errormap.ErrForbidden)
	}

	s.mu.RLock()
	statsProvider := s.stats
	notifier := s.notifier
	s.mu.RUnlock()

	var used int64
	if statsProvider != nil {
		pStart := time.Unix(claims.PeriodStart, 0).UTC()
		pEnd := time.Unix(claims.PeriodEnd, 0).UTC()
		if st, err := statsProvider.Snapshot(ctx, pStart, pEnd); err == nil {
			used = extractUsed(st)
		}
	}

	projected := used + int64(delta)
	periodKey := strconv.FormatInt(claims.PeriodStart, 10) + ":" + limitKey

	if projected > totalQuota {
		s.emitQuotaAlert(ctx, statsProvider, notifier, "exceeded:"+periodKey, func(ids []string) notification.Event {
			return notification.LicenseQuotaExceeded(ids, label, "quota:exceeded:"+periodKey, used, totalQuota)
		})
		return errormap.New(http.StatusForbidden, "سقف سهمیه "+label+" تکمیل شده است. لطفاً بسته شارژ مازاد تهیه کنید", errormap.ErrForbidden)
	}

	// 80% threshold check (integer arithmetic: projected * 100 >= totalQuota * 80)
	if projected*100 >= totalQuota*80 {
		s.emitQuotaAlert(ctx, statsProvider, notifier, "warn80:"+periodKey, func(ids []string) notification.Event {
			return notification.LicenseQuotaWarning(ids, label, "quota:warn80:"+periodKey, projected, totalQuota)
		})
	}
	return nil
}

func (s *service) emitQuotaAlert(
	ctx context.Context,
	statsProvider StatsProvider,
	notifier notification.Emitter,
	dedupeKey string,
	build func(ids []string) notification.Event,
) {
	if notifier == nil || statsProvider == nil || s.repo == nil {
		return
	}
	firstTime, err := s.repo.MarkAlertSent(ctx, dedupeKey)
	if err != nil || !firstTime {
		return
	}
	ids, err := statsProvider.SuperAdminUserIDs(ctx)
	if err != nil || len(ids) == 0 {
		return
	}
	_ = notifier.Emit(ctx, build(ids))
}

func (s *service) GetStatus(ctx context.Context) (*StatusSnapshot, error) {
	if !s.cfg.IsConfigured() {
		return &StatusSnapshot{
			Configured: false,
			Plan:       PlanEnterprise,
			Status:     StatusActive,
			Features:   append([]string(nil), AllFeatureFlags...),
			Limits: map[string]int64{
				LimitMaxUsers:        -1,
				LimitSMSSegments:     -1,
				LimitChatbotMessages: -1,
				LimitDivarRegions:    -1,
			},
			CreditsRemaining: map[string]int64{},
		}, nil
	}

	s.mu.RLock()
	claims := s.claims
	suspended := s.suspended
	lastSynced := s.lastSyncedAt
	lastErr := s.lastError
	statsProvider := s.stats
	customSMSFn := s.customSMSFn
	s.mu.RUnlock()

	snap := &StatusSnapshot{
		Configured:       true,
		Status:           StatusReadOnly,
		Features:         []string{},
		Limits:           map[string]int64{},
		CreditsRemaining: map[string]int64{},
		LastSyncedAt:     lastSynced,
		LastError:        lastErr,
	}

	if claims != nil {
		snap.Plan = claims.Plan
		snap.Status = claims.Status
		snap.Features = append([]string(nil), claims.Features...)
		snap.Limits = claims.Limits
		if claims.CreditsRemaining != nil {
			snap.CreditsRemaining = claims.CreditsRemaining
		}
		ps := time.Unix(claims.PeriodStart, 0).UTC()
		pe := time.Unix(claims.PeriodEnd, 0).UTC()
		snap.PeriodStart = &ps
		snap.PeriodEnd = &pe
		if claims.GraceEnd != nil {
			ge := time.Unix(*claims.GraceEnd, 0).UTC()
			snap.GraceEnd = &ge
		}
		if statsProvider != nil {
			if st, err := statsProvider.Snapshot(ctx, ps, pe); err == nil {
				snap.Usage = UsageSnapshot{
					ActiveUsers:         st.ActiveUsers,
					SMSSegmentsUsed:     st.SMSSegmentsUsedPeriod,
					ChatbotMessagesUsed: st.ChatbotMessagesUsedPeriod,
				}
			}
		}
		if claims.Plan == PlanEnterprise && customSMSFn != nil {
			snap.EnterpriseCustomSMSActive = customSMSFn(ctx)
		}
	}

	if suspended {
		snap.Status = StatusSuspended
	}
	return snap, nil
}
