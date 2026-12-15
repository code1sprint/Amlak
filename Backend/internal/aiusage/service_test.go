package aiusage

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

func withRole(role string) context.Context {
	ctx := context.Background()
	ctx = requestctx.WithUserID(ctx, "test-user")
	return requestctx.WithUserRole(ctx, role)
}

func TestService_AccessControl(t *testing.T) {
	svc := NewService(nil)

	// Non-superadmin should be denied
	ctx := withRole(user.RoleConsultant)
	_, err := svc.GetCredit(ctx, false)
	if err == nil {
		t.Fatal("expected error for consultant role")
	}

	// Superadmin with nil client should get 503
	adminCtx := withRole(user.RoleSuperAdmin)
	_, err = svc.GetCredit(adminCtx, false)
	if err == nil {
		t.Fatal("expected 503 error for unconfigured client")
	}
}

func TestClient_GetEndpoints(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/v1/usage/credit":
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"remaining_irt": 500000}`))
		case "/v1/usage/summary":
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"summary": [{"model":"deepseek-chat"}]}`))
		case "/v1/usage/transactions":
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte(`{"transactions": [{"id":"tx-1"}]}`))
		default:
			http.NotFound(w, r)
		}
	}))
	defer server.Close()

	client := NewClient(server.URL, 0)
	svc := NewService(client)
	ctx := withRole(user.RoleSuperAdmin)

	creditRaw, err := svc.GetCredit(ctx, true)
	if err != nil {
		t.Fatalf("GetCredit failed: %v", err)
	}
	if string(creditRaw) != `{"remaining_irt": 500000}` {
		t.Fatalf("unexpected credit raw: %s", string(creditRaw))
	}

	sumRaw, err := svc.GetSummary(ctx, SummaryQuery{HoursAgo: 24})
	if err != nil {
		t.Fatalf("GetSummary failed: %v", err)
	}
	if string(sumRaw) != `{"summary": [{"model":"deepseek-chat"}]}` {
		t.Fatalf("unexpected summary raw: %s", string(sumRaw))
	}

	txRaw, err := svc.GetTransactions(ctx, TransactionsQuery{Page: 1, PageSize: 10})
	if err != nil {
		t.Fatalf("GetTransactions failed: %v", err)
	}
	if string(txRaw) != `{"transactions": [{"id":"tx-1"}]}` {
		t.Fatalf("unexpected tx raw: %s", string(txRaw))
	}
}

type memSettingsRepo struct {
	st *Settings
}

func (m *memSettingsRepo) Get(ctx context.Context) (*Settings, error) {
	if m.st == nil {
		return nil, nil
	}
	cp := *m.st
	return &cp, nil
}

func (m *memSettingsRepo) Upsert(ctx context.Context, s *Settings) error {
	cp := *s
	m.st = &cp
	return nil
}

func TestService_GetSettings_RequiresSuperAdmin(t *testing.T) {
	repo := &memSettingsRepo{}
	svc := NewServiceWithSettings(nil, repo, "sk-env-9999")

	_, err := svc.GetSettings(withRole(user.RoleConsultant))
	if err == nil {
		t.Fatal("expected forbidden error for non-superadmin")
	}

	resp, err := svc.GetSettings(withRole(user.RoleSuperAdmin))
	if err != nil {
		t.Fatalf("GetSettings failed: %v", err)
	}
	if !resp.APIKeyConfigured || resp.APIKeyFromPanel || resp.APIKeyMasked != "••••9999" {
		t.Fatalf("unexpected settings response: %+v", resp)
	}
}

func TestService_UpdateSettings_SetAndPreserveAndClear(t *testing.T) {
	repo := &memSettingsRepo{}
	svc := NewServiceWithSettings(nil, repo, "sk-env-9999")
	adminCtx := withRole(user.RoleSuperAdmin)

	key := "sk-panel-12345678"
	resp, err := svc.UpdateSettings(adminCtx, UpdateSettingsRequest{APIKey: &key})
	if err != nil {
		t.Fatalf("UpdateSettings set failed: %v", err)
	}
	if !resp.APIKeyConfigured || !resp.APIKeyFromPanel || resp.APIKeyMasked != "••••5678" {
		t.Fatalf("unexpected response after set: %+v", resp)
	}

	empty := "   "
	resp, err = svc.UpdateSettings(adminCtx, UpdateSettingsRequest{APIKey: &empty})
	if err != nil {
		t.Fatalf("UpdateSettings preserve failed: %v", err)
	}
	if !resp.APIKeyFromPanel || resp.APIKeyMasked != "••••5678" {
		t.Fatalf("expected existing key preserved, got: %+v", resp)
	}

	clearTrue := true
	resp, err = svc.UpdateSettings(adminCtx, UpdateSettingsRequest{ClearAPIKey: &clearTrue})
	if err != nil {
		t.Fatalf("UpdateSettings clear failed: %v", err)
	}
	if !resp.APIKeyConfigured || resp.APIKeyFromPanel || resp.APIKeyMasked != "••••9999" {
		t.Fatalf("expected fallback to env after clear, got: %+v", resp)
	}
}

func TestService_ResolveAPIKey(t *testing.T) {
	repo := &memSettingsRepo{}
	svc := NewServiceWithSettings(nil, repo, "sk-env-fallback")

	if got := svc.ResolveAPIKey(context.Background()); got != "sk-env-fallback" {
		t.Fatalf("expected env fallback, got %q", got)
	}

	key := "sk-panel-active"
	if _, err := svc.UpdateSettings(withRole(user.RoleSuperAdmin), UpdateSettingsRequest{APIKey: &key}); err != nil {
		t.Fatalf("UpdateSettings failed: %v", err)
	}
	if got := svc.ResolveAPIKey(context.Background()); got != "sk-panel-active" {
		t.Fatalf("expected panel key, got %q", got)
	}
}

func TestClient_SendsAPIKeyHeaderWhenResolverSet(t *testing.T) {
	var gotHeader string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotHeader = r.Header.Get("X-Avalai-Api-Key")
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"remaining_irt": 100}`))
	}))
	defer server.Close()

	client := NewClient(server.URL, 0)
	client.SetAPIKeyResolver(func(ctx context.Context) string {
		return "sk-panel-test"
	})

	if _, err := client.GetCredit(context.Background(), false); err != nil {
		t.Fatalf("GetCredit failed: %v", err)
	}
	if gotHeader != "sk-panel-test" {
		t.Fatalf("expected X-Avalai-Api-Key header %q, got %q", "sk-panel-test", gotHeader)
	}
}
