package auth

import (
	"net/http"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Handler struct {
	service Service
	cookies CookieSettings
}

func NewHandler(service Service, cookies CookieSettings) *Handler {
	if cookies.Path == "" {
		cookies.Path = "/api/v1/auth"
	}
	// SameSite=None requires Secure; always set Secure so cross-origin SPA refresh works
	// (browsers treat http://localhost as a secure context for this purpose).
	cookies.Secure = true
	if cookies.MaxAge <= 0 {
		cookies.MaxAge = 168 * time.Hour
	}
	return &Handler{service: service, cookies: cookies}
}

func (h *Handler) RegisterRoutes(g *echo.Group) {
	g.POST("/login", h.Login)
	g.POST("/refresh", h.Refresh)
	g.POST("/logout", h.Logout)
}

// RegisterProtectedRoutes mounts authenticated auth endpoints.
func (h *Handler) RegisterProtectedRoutes(g *echo.Group) {
	g.GET("/sessions", h.ListSessions)
	g.DELETE("/sessions/:id", h.RevokeSession)
	g.POST("/change-password", h.ChangePassword)
	g.POST("/logout-all", h.LogoutAll)
}

func clientMeta(c echo.Context) SessionMeta {
	return SessionMeta{
		UserAgent: c.Request().UserAgent(),
		IP:        c.RealIP(),
	}
}

func (h *Handler) writeTokenResponse(c echo.Context, res *TokenResponse, status int) error {
	if res != nil {
		setRefreshCookie(c, res.RefreshToken, h.cookies)
	}
	return c.JSON(status, res)
}

func (h *Handler) Login(c echo.Context) error {
	var req LoginRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}

	res, err := h.service.Login(c.Request().Context(), req, clientMeta(c))
	if err != nil {
		return errormap.Map(err)
	}
	return h.writeTokenResponse(c, res, http.StatusOK)
}

func (h *Handler) Refresh(c echo.Context) error {
	if err := requireCSRFHeader(c); err != nil {
		return err
	}
	var req RefreshRequest
	_ = c.Bind(&req)

	token := resolveRefreshToken(c, req.RefreshToken)
	if token == "" {
		return errormap.Map(errormap.New(401, "refresh token required", errormap.ErrUnauthorized))
	}

	res, err := h.service.Refresh(c.Request().Context(), RefreshRequest{RefreshToken: token}, clientMeta(c))
	if err != nil {
		clearRefreshCookie(c, h.cookies)
		return errormap.Map(err)
	}
	return h.writeTokenResponse(c, res, http.StatusOK)
}

func (h *Handler) Logout(c echo.Context) error {
	if err := requireCSRFHeader(c); err != nil {
		return err
	}
	var req LogoutRequest
	_ = c.Bind(&req)

	token := resolveRefreshToken(c, req.RefreshToken)
	if err := h.service.Logout(c.Request().Context(), token); err != nil {
		clearRefreshCookie(c, h.cookies)
		return errormap.Map(err)
	}
	clearRefreshCookie(c, h.cookies)
	return c.JSON(http.StatusOK, LogoutResponse{
		OK:      true,
		Message: "logged out",
	})
}

func (h *Handler) LogoutAll(c echo.Context) error {
	userID := requestctx.UserID(c.Request().Context())
	if userID == "" {
		return errormap.Map(errormap.ErrUnauthorized)
	}
	if err := h.service.LogoutAll(c.Request().Context(), userID); err != nil {
		return errormap.Map(err)
	}
	clearRefreshCookie(c, h.cookies)
	return c.JSON(http.StatusOK, LogoutResponse{
		OK:      true,
		Message: "logged out from all sessions",
	})
}

func (h *Handler) ChangePassword(c echo.Context) error {
	userID := requestctx.UserID(c.Request().Context())
	if userID == "" {
		return errormap.Map(errormap.ErrUnauthorized)
	}
	var req ChangePasswordRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}

	res, err := h.service.ChangePassword(c.Request().Context(), userID, req, clientMeta(c))
	if err != nil {
		return errormap.Map(err)
	}
	return h.writeTokenResponse(c, res, http.StatusOK)
}

func (h *Handler) ListSessions(c echo.Context) error {
	userID := requestctx.UserID(c.Request().Context())
	if userID == "" {
		return errormap.Map(errormap.ErrUnauthorized)
	}
	current := resolveRefreshToken(c, "")
	res, err := h.service.ListSessions(c.Request().Context(), userID, current)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) RevokeSession(c echo.Context) error {
	userID := requestctx.UserID(c.Request().Context())
	if userID == "" {
		return errormap.Map(errormap.ErrUnauthorized)
	}
	if err := h.service.RevokeSession(c.Request().Context(), userID, c.Param("id")); err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, LogoutResponse{
		OK:      true,
		Message: "session revoked",
	})
}
