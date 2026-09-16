package auth

import (
	"net/http"
	"strings"
	"time"

	"github.com/labstack/echo/v4"
)

const (
	// RefreshCookieName is the HttpOnly cookie holding the refresh JWT.
	RefreshCookieName = "amlak_rt"
	// CSRFHeader is required on cookie-authenticated mutating auth endpoints.
	CSRFHeader = "X-Requested-With"
	// CSRFHeaderValue is the expected value (any non-empty also accepted for flexibility).
	CSRFHeaderValue = "XMLHttpRequest"
)

// CookieSettings controls the refresh-token cookie.
type CookieSettings struct {
	// Secure should be true whenever SameSite=None (required by browsers).
	Secure bool
	// MaxAge is the cookie lifetime; typically JWT refresh TTL.
	MaxAge time.Duration
	// Path scopes the cookie to auth routes so it is not sent on every API call.
	Path string
}

func (s CookieSettings) path() string {
	if strings.TrimSpace(s.Path) == "" {
		return "/api/v1/auth"
	}
	return s.Path
}

func (s CookieSettings) maxAgeSeconds() int {
	if s.MaxAge <= 0 {
		return int((168 * time.Hour).Seconds())
	}
	return int(s.MaxAge.Seconds())
}

func setRefreshCookie(c echo.Context, token string, settings CookieSettings) {
	token = strings.TrimSpace(token)
	if token == "" {
		clearRefreshCookie(c, settings)
		return
	}
	c.SetCookie(&http.Cookie{
		Name:     RefreshCookieName,
		Value:    token,
		Path:     settings.path(),
		HttpOnly: true,
		Secure:   settings.Secure,
		SameSite: http.SameSiteNoneMode,
		MaxAge:   settings.maxAgeSeconds(),
	})
}

func clearRefreshCookie(c echo.Context, settings CookieSettings) {
	c.SetCookie(&http.Cookie{
		Name:     RefreshCookieName,
		Value:    "",
		Path:     settings.path(),
		HttpOnly: true,
		Secure:   settings.Secure,
		SameSite: http.SameSiteNoneMode,
		MaxAge:   -1,
	})
}

func readRefreshCookie(c echo.Context) string {
	cookie, err := c.Cookie(RefreshCookieName)
	if err != nil || cookie == nil {
		return ""
	}
	return strings.TrimSpace(cookie.Value)
}

// resolveRefreshToken prefers the request body/header, then the HttpOnly cookie.
func resolveRefreshToken(c echo.Context, fromBody string) string {
	if t := strings.TrimSpace(fromBody); t != "" {
		return t
	}
	if t := strings.TrimSpace(c.Request().Header.Get("X-Session-Key")); t != "" {
		return t
	}
	if t := strings.TrimSpace(c.Request().Header.Get("X-Refresh-Token")); t != "" {
		return t
	}
	return readRefreshCookie(c)
}

// requireCSRFHeader blocks simple cross-site form posts that could abuse cookies.
// Call on refresh/logout (and any other cookie-auth mutating endpoint).
func requireCSRFHeader(c echo.Context) error {
	v := strings.TrimSpace(c.Request().Header.Get(CSRFHeader))
	if v == "" {
		// Also accept an explicit CSRF token header if clients prefer it.
		v = strings.TrimSpace(c.Request().Header.Get("X-CSRF-Token"))
	}
	if v == "" {
		return echo.NewHTTPError(http.StatusForbidden, "missing CSRF header")
	}
	return nil
}
