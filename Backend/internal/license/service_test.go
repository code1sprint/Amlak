package license

import (
	"context"
	"crypto/ed25519"
	"errors"
	"net/http"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/soheil/amlak/backend/internal/notification"
	"github.com/soheil/amlak/backend/pkg/config"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.uber.org/zap"
)

type mockControlClient struct {
	token string
	err   error
	hb    []HeartbeatPayload
}

func (m *mockControlClient) FetchLicense(ctx context.Context) (string, error) {
	return m.token, m.err
}

func (m *mockControlClient) SendHeartbeat(ctx context.Context, payload HeartbeatPayload) error {
	m.hb = append(m.hb, payload)
	return nil
}

type mockNotifier struct {
	events []notification.Event
}

func (m *mockNotifier) Emit(ctx context.Context, ev notification.Event) error {
	m.events = append(m.events, ev)
	return nil
}

type mockStats struct {
	activeUsers     int64
	propertiesCount int64
	customersCount  int64
	smsSegments     int64
	chatbotMsgs     int64
	superAdminIDs   []string
}

func (s *mockStats) Snapshot(ctx context.Context, periodStart, periodEnd time.Time) (PeriodStats, error) {
	return PeriodStats{
		ActiveUsers:               s.activeUsers,
		PropertiesCount:           s.propertiesCount,
		CustomersCount:            s.customersCount,
		SMSSegmentsUsedPeriod:     s.smsSegments,
		ChatbotMessagesUsedPeriod: s.chatbotMsgs,
	}, nil
}

func (s *mockStats) SuperAdminUserIDs(ctx context.Context) ([]string, error) {
	return s.superAdminIDs, nil
}

func makeLicenseJWT(t *testing.T, priv ed25519.PrivateKey, plan, status string, limits, credits map[string]int64, features []string, now time.Time) string {
	t.Helper()
	periodEnd := now.Add(30 * 24 * time.Hour)
	return signTestJWT(t, priv, jwt.MapClaims{
		"iss":              ExpectedIssuer,
		"aud":              ExpectedAudience,
		"sub":              "cust_1",
		"tid":              "tenant_1",
		"iid":              "inst_1",
		"plan":             plan,
		"features":         features,
		"limits":           limits,
		"creditsRemaining": credits,
		"status":           status,
		"period_start":     now.Unix(),
		"period_end":       periodEnd.Unix(),
		"issued_at":        now.Unix(),
		"exp":              periodEnd.Add(7 * 24 * time.Hour).Unix(),
	})
}

func TestService_UnconfiguredAllowsAll(t *testing.T) {
	svc := NewService(config.LicenseConfig{}, NewMemoryRepository(), nil, zap.NewNop())
	if !svc.HasFeature(FeatureAIChatbot) {
		t.Fatal("unconfigured dev mode should allow all features")
	}
	ok, code := svc.IsWritable()
	if !ok || code != "" {
		t.Fatalf("unconfigured dev mode should be writable, got ok=%v code=%q", ok, code)
	}
	if err := svc.ConsumeSMSQuota(context.Background(), 99999, false); err != nil {
		t.Fatalf("unconfigured dev mode should not block SMS: %v", err)
	}
}

func TestService_SuspendedAndReadOnly(t *testing.T) {
	priv, pubPEM := generateTestEd25519(t)
	now := time.Now().UTC()
	tok := makeLicenseJWT(t, priv, PlanProfessional, StatusReadOnly, map[string]int64{"maxUsers": 10}, nil, []string{FeatureTrash}, now)

	cfg := config.LicenseConfig{ControlPlaneURL: "http://cp", InstanceID: "inst_1", InstanceKey: "k", PublicKeyPEM: pubPEM}
	client := &mockControlClient{token: tok}
	svc := NewService(cfg, NewMemoryRepository(), client, zap.NewNop())

	if _, err := svc.RefreshNow(context.Background()); err != nil {
		t.Fatalf("RefreshNow failed: %v", err)
	}
	if ok, code := svc.IsWritable(); ok || code != "SUBSCRIPTION_READ_ONLY" {
		t.Fatalf("expected SUBSCRIPTION_READ_ONLY, got ok=%v code=%q", ok, code)
	}

	// Control plane returns 403 INSTANCE_SUSPENDED -> immediate suspended transition
	client.err = ErrInstanceSuspended
	_, _ = svc.RefreshNow(context.Background())
	if ok, code := svc.IsWritable(); ok || code != "SUBSCRIPTION_SUSPENDED" {
		t.Fatalf("expected SUBSCRIPTION_SUSPENDED, got ok=%v code=%q", ok, code)
	}
}

func TestService_SMSQuotaWarningAndHardStop(t *testing.T) {
	priv, pubPEM := generateTestEd25519(t)
	now := time.Now().UTC()
	// limit 100 + credit 20 = 120
	tok := makeLicenseJWT(
		t, priv, PlanProfessional, StatusActive,
		map[string]int64{"maxUsers": 10, "smsSegments": 100, "chatbotMessages": 0},
		map[string]int64{"smsSegments": 20},
		[]string{FeatureSMSAutomation, FeatureSMSMarketingBasic},
		now,
	)

	cfg := config.LicenseConfig{ControlPlaneURL: "http://cp", InstanceID: "inst_1", InstanceKey: "k", PublicKeyPEM: pubPEM}
	stats := &mockStats{smsSegments: 95, superAdminIDs: []string{"sa_1"}}
	notifier := &mockNotifier{}
	svc := NewService(cfg, NewMemoryRepository(), &mockControlClient{token: tok}, zap.NewNop())
	svc.SetStatsProvider(stats)
	svc.SetNotifier(notifier)
	if _, err := svc.RefreshNow(context.Background()); err != nil {
		t.Fatalf("RefreshNow failed: %v", err)
	}

	// 95 + 1 = 96 -> 80% of 120 -> emits 1 warning
	if err := svc.ConsumeSMSQuota(context.Background(), 1, false); err != nil {
		t.Fatalf("expected 96/120 to succeed: %v", err)
	}
	stats.smsSegments = 96
	// 96 + 1 = 97 -> still >=80%, should NOT duplicate warning
	if err := svc.ConsumeSMSQuota(context.Background(), 1, false); err != nil {
		t.Fatalf("expected 97/120 to succeed: %v", err)
	}
	if len(notifier.events) != 1 {
		t.Fatalf("expected 1 warning event, got %d", len(notifier.events))
	}

	// At 120, adding 1 exceeds 120 -> 403 QUOTA_EXCEEDED + exceeded notification
	stats.smsSegments = 120
	err := svc.ConsumeSMSQuota(context.Background(), 1, false)
	var apiErr *errormap.AppError
	if !errors.As(err, &apiErr) || apiErr.Code != http.StatusForbidden {
		t.Fatalf("expected 403 AppError on quota exceeded, got %v", err)
	}
	if len(notifier.events) != 2 {
		t.Fatalf("expected 2nd event (exceeded), got %d", len(notifier.events))
	}
}

func TestService_EnterpriseCustomSMSBypass(t *testing.T) {
	priv, pubPEM := generateTestEd25519(t)
	now := time.Now().UTC()
	tok := makeLicenseJWT(
		t, priv, PlanEnterprise, StatusActive,
		map[string]int64{"maxUsers": 20, "smsSegments": 100, "chatbotMessages": 50},
		nil,
		[]string{FeatureSMSAutomation, FeatureAIChatbot},
		now,
	)

	cfg := config.LicenseConfig{ControlPlaneURL: "http://cp", InstanceID: "inst_1", InstanceKey: "k", PublicKeyPEM: pubPEM}
	stats := &mockStats{smsSegments: 500, chatbotMsgs: 50}
	svc := NewService(cfg, NewMemoryRepository(), &mockControlClient{token: tok}, zap.NewNop())
	svc.SetStatsProvider(stats)
	if _, err := svc.RefreshNow(context.Background()); err != nil {
		t.Fatalf("RefreshNow failed: %v", err)
	}

	// Enterprise + custom panel key bypasses SMS quota even at 500/100
	if err := svc.ConsumeSMSQuota(context.Background(), 10, true); err != nil {
		t.Fatalf("expected enterprise custom SMS bypass to succeed: %v", err)
	}

	// Chatbot quota still enforces 50/50 -> blocks 1 more
	if err := svc.ConsumeChatbotQuota(context.Background(), 1); err == nil {
		t.Fatal("expected chatbot quota exceeded at 50/50")
	}
}
