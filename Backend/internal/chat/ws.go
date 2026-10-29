package chat

import (
	"net/http"
	"strings"

	"github.com/gorilla/websocket"
	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/internal/permission"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/jwt"
	"github.com/soheil/amlak/backend/pkg/middleware"
	"go.uber.org/zap"
)

type WSAuth struct {
	JWT            *jwt.Manager
	Sessions       middleware.SessionValidator
	Principals     middleware.PrincipalResolver
	Permissions    permission.Service
	Log            *zap.Logger
	AllowedOrigins []string
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true // Origin checked in ServeWS
	},
}

func (auth *WSAuth) checkOrigin(r *http.Request) bool {
	origin := strings.TrimSpace(r.Header.Get("Origin"))
	if origin == "" {
		return true
	}
	allowed := auth.AllowedOrigins
	if len(allowed) == 0 {
		return true
	}
	for _, o := range allowed {
		if o == "*" || strings.EqualFold(strings.TrimSpace(o), origin) {
			return true
		}
	}
	return false
}

func (h *Handler) ServeWS(c echo.Context) error {
	token := strings.TrimSpace(c.QueryParam("token"))
	if token == "" {
		authHdr := c.Request().Header.Get(echo.HeaderAuthorization)
		if strings.HasPrefix(strings.ToLower(authHdr), "bearer ") {
			token = strings.TrimSpace(authHdr[7:])
		}
	}
	if token == "" {
		return echo.NewHTTPError(http.StatusUnauthorized, "token الزامی است")
	}

	auth, _ := c.Get("chatWSAuth").(*WSAuth)
	if auth == nil || auth.JWT == nil {
		return echo.NewHTTPError(http.StatusInternalServerError, "ws auth not configured")
	}

	claims, err := auth.JWT.Parse(token)
	if err != nil || claims == nil || claims.UserID == "" {
		return echo.NewHTTPError(http.StatusUnauthorized, "توکن نامعتبر است")
	}

	if claims.SessionID != "" && auth.Sessions != nil {
		ok, err := auth.Sessions.SessionActive(c.Request().Context(), claims.SessionID, claims.UserID)
		if err != nil || !ok {
			return echo.NewHTTPError(http.StatusUnauthorized, "نشست منقضی شده است")
		}
	}

	role := claims.Role
	if auth.Principals != nil {
		if liveRole, active, err := auth.Principals.ResolvePrincipal(c.Request().Context(), claims.UserID); err == nil && active && liveRole != "" {
			role = liveRole
		} else if err == nil && !active {
			return echo.NewHTTPError(http.StatusUnauthorized, "حساب کاربری غیرفعال است")
		}
	}

	if auth.Permissions != nil && role != user.RoleSuperAdmin {
		allowed, err := auth.Permissions.HasPermission(c.Request().Context(), role, permission.ModuleChat, permission.ActionView)
		if err != nil || !allowed {
			return echo.NewHTTPError(http.StatusForbidden, "دسترسی به بخش چت مجاز نیست")
		}
	}

	up := upgrader
	up.CheckOrigin = auth.checkOrigin
	conn, err := up.Upgrade(c.Response(), c.Request(), nil)
	if err != nil {
		return err
	}

	client := &Client{
		Hub:    h.hub,
		Conn:   conn,
		UserID: claims.UserID,
		Role:   role,
		Send:   make(chan []byte, 256),
	}

	h.hub.register <- client

	go client.WritePump()
	go client.ReadPump()

	return nil
}

func AttachWSAuth(auth *WSAuth) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			c.Set("chatWSAuth", auth)
			return next(c)
		}
	}
}
