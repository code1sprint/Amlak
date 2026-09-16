package auth

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/labstack/echo/v4"
)

func TestRequireCSRFHeader(t *testing.T) {
	e := echo.New()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/refresh", nil)
	rec := httptest.NewRecorder()
	c := e.NewContext(req, rec)
	if err := requireCSRFHeader(c); err == nil {
		t.Fatal("expected CSRF failure without header")
	}

	req.Header.Set(CSRFHeader, CSRFHeaderValue)
	if err := requireCSRFHeader(c); err != nil {
		t.Fatalf("expected CSRF ok: %v", err)
	}
}

func TestResolveRefreshTokenOrder(t *testing.T) {
	e := echo.New()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/refresh", nil)
	req.AddCookie(&http.Cookie{Name: RefreshCookieName, Value: "from-cookie"})
	rec := httptest.NewRecorder()
	c := e.NewContext(req, rec)

	if got := resolveRefreshToken(c, ""); got != "from-cookie" {
		t.Fatalf("cookie fallback: got %q", got)
	}
	if got := resolveRefreshToken(c, "from-body"); got != "from-body" {
		t.Fatalf("body should win: got %q", got)
	}
	req.Header.Set("X-Session-Key", "from-header")
	if got := resolveRefreshToken(c, ""); got != "from-header" {
		t.Fatalf("header should beat cookie: got %q", got)
	}
}
