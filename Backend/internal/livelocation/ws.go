package livelocation

import (
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/gorilla/websocket"
	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/jwt"
	"github.com/soheil/amlak/backend/pkg/middleware"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"go.uber.org/zap"
)

type WSAuth struct {
	JWT            *jwt.Manager
	Sessions       middleware.SessionValidator
	Principals     middleware.PrincipalResolver
	Log            *zap.Logger
	AllowedOrigins []string
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
}

func (auth *WSAuth) checkOrigin(r *http.Request) bool {
	origin := strings.TrimSpace(r.Header.Get("Origin"))
	if origin == "" {
		// Non-browser clients (scripts/tests) may omit Origin.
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

// ServeWS upgrades to an authenticated WebSocket. Identity always comes from
// the validated JWT — clients cannot spoof user_id.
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

	auth, _ := c.Get("liveLocationWSAuth").(*WSAuth)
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

	up := upgrader
	up.CheckOrigin = auth.checkOrigin
	conn, err := up.Upgrade(c.Response(), c.Request(), nil)
	if err != nil {
		return err
	}

	isManager := CanManageLiveLocation(role)
	client := &Client{
		UserID:    claims.UserID,
		Role:      role,
		Conn:      conn,
		Send:      make(chan []byte, 32),
		IsManager: isManager,
	}
	hub := h.service.Hub()
	hub.Register(client)
	go client.WritePump()

	_ = conn.SetReadDeadline(time.Now().Add(90 * time.Second))
	conn.SetPongHandler(func(string) error {
		_ = conn.SetReadDeadline(time.Now().Add(90 * time.Second))
		return nil
	})

	// Heartbeat ping
	go func() {
		ticker := time.NewTicker(30 * time.Second)
		defer ticker.Stop()
		for range ticker.C {
			select {
			case client.Send <- mustJSON(map[string]any{"type": "ping", "ts": time.Now().UnixMilli()}):
			default:
				return
			}
		}
	}()

	cfg := h.service.Config()
	welcome := map[string]any{
		"type": "hello",
		"data": map[string]any{
			"userId":            claims.UserID,
			"role":              role,
			"isManager":         isManager,
			"updateIntervalSec": cfg.UpdateIntervalSec,
		},
	}
	select {
	case client.Send <- mustJSON(welcome):
	default:
	}

	for {
		_, raw, err := conn.ReadMessage()
		if err != nil {
			hub.Unregister(client)
			_ = conn.Close()
			return nil
		}
		_ = conn.SetReadDeadline(time.Now().Add(90 * time.Second))

		var envelope struct {
			Type string          `json:"type"`
			Data json.RawMessage `json:"data"`
		}
		if err := json.Unmarshal(raw, &envelope); err != nil {
			continue
		}
		switch strings.ToLower(envelope.Type) {
		case "pong", "heartbeat":
			continue
		case "location":
			var p UpdatePayload
			if err := json.Unmarshal(envelope.Data, &p); err != nil {
				// also accept flat payload
				if err2 := json.Unmarshal(raw, &p); err2 != nil {
					continue
				}
			}
			ctx := requestctx.WithUserID(c.Request().Context(), claims.UserID)
			ctx = requestctx.WithUserRole(ctx, role)
			if _, err := h.service.IngestUpdate(ctx, claims.UserID, p); err != nil && auth.Log != nil {
				auth.Log.Debug("location ingest rejected", zap.String("userId", claims.UserID), zap.Error(err))
			}
		case "subscribe":
			// Managers already receive broadcasts; staff ignore.
			continue
		default:
			// Flat location payload without envelope
			var p UpdatePayload
			if err := json.Unmarshal(raw, &p); err == nil && p.Timestamp > 0 {
				ctx := requestctx.WithUserID(c.Request().Context(), claims.UserID)
				ctx = requestctx.WithUserRole(ctx, role)
				_, _ = h.service.IngestUpdate(ctx, claims.UserID, p)
			}
		}
	}
}

func mustJSON(v any) []byte {
	b, _ := json.Marshal(v)
	return b
}

// AttachWSAuth stores WS auth helpers on the echo context for ServeWS.
func AttachWSAuth(auth *WSAuth) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			c.Set("liveLocationWSAuth", auth)
			return next(c)
		}
	}
}
