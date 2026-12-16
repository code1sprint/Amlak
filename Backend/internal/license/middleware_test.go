package license

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/config"
	"go.uber.org/zap"
)

func TestMiddleware_ReadOnlyAndFeatureGate(t *testing.T) {
	priv, pubPEM := generateTestEd25519(t)
	now := time.Now().UTC()
	tok := makeLicenseJWT(
		t, priv, PlanCore, StatusReadOnly,
		map[string]int64{"maxUsers": 5},
		nil,
		[]string{FeatureTrash},
		now,
	)

	cfg := config.LicenseConfig{ControlPlaneURL: "http://cp", InstanceID: "inst_1", InstanceKey: "k", PublicKeyPEM: pubPEM}
	svc := NewService(cfg, NewMemoryRepository(), &mockControlClient{token: tok}, zap.NewNop())
	if _, err := svc.RefreshNow(context.Background()); err != nil {
		t.Fatalf("RefreshNow failed: %v", err)
	}

	e := echo.New()
	api := e.Group("/api/v1", RequireWritableSubscription(svc))
	api.GET("/properties/export", func(c echo.Context) error { return c.String(http.StatusOK, "csv") })
	api.POST("/properties", func(c echo.Context) error { return c.String(http.StatusCreated, "ok") })
	api.POST("/auth/login", func(c echo.Context) error { return c.String(http.StatusOK, "logged-in") })
	api.POST("/license/refresh", func(c echo.Context) error { return c.String(http.StatusOK, "refreshed") })
	api.GET("/leads/match", func(c echo.Context) error { return c.String(http.StatusOK, "matched") }, RequireFeature(svc, FeatureSmartMatching))

	// Read-only allows GET export
	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/api/v1/properties/export", nil)
	e.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("GET export got %d, want 200", rec.Code)
	}

	// Read-only blocks POST /properties
	rec = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodPost, "/api/v1/properties", nil)
	e.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("POST properties got %d, want 403", rec.Code)
	}
	var body map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &body)
	if body["code"] != "SUBSCRIPTION_READ_ONLY" {
		t.Fatalf("expected code SUBSCRIPTION_READ_ONLY, got %v", body)
	}

	// Read-only still allows /auth/login and /license/refresh
	for _, p := range []string{"/api/v1/auth/login", "/api/v1/license/refresh"} {
		rec = httptest.NewRecorder()
		req = httptest.NewRequest(http.MethodPost, p, nil)
		e.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("POST %s got %d, want 200", p, rec.Code)
		}
	}

	// Feature gate blocks smart_matching on Core plan
	rec = httptest.NewRecorder()
	req = httptest.NewRequest(http.MethodGet, "/api/v1/leads/match", nil)
	e.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("GET /leads/match got %d, want 403", rec.Code)
	}
}
