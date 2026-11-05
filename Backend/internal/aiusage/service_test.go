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
