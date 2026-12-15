package middleware

import (
	"context"
	"net/http"
	"strings"

	"github.com/google/uuid"
	"github.com/labstack/echo/v4"
	echomw "github.com/labstack/echo/v4/middleware"
	"github.com/soheil/amlak/backend/pkg/jwt"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"go.uber.org/zap"
)

func RequestID() echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			id := c.Request().Header.Get(echo.HeaderXRequestID)
			if id == "" {
				id = uuid.NewString()
			}
			c.Response().Header().Set(echo.HeaderXRequestID, id)
			requestctx.SetEchoContext(c, requestctx.WithRequestID(c.Request().Context(), id))
			return next(c)
		}
	}
}

func ZapLogger(log *zap.Logger) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			err := next(c)
			req := c.Request()
			res := c.Response()
			fields := []zap.Field{
				zap.String("method", req.Method),
				zap.String("path", req.URL.Path),
				zap.Int("status", res.Status),
				zap.String("request_id", requestctx.RequestID(req.Context())),
			}
			if err != nil {
				fields = append(fields, zap.Error(err))
				log.Error("request failed", fields...)
			} else {
				log.Info("request", fields...)
			}
			return err
		}
	}
}

func Recover(log *zap.Logger) echo.MiddlewareFunc {
	return echomw.RecoverWithConfig(echomw.RecoverConfig{
		LogErrorFunc: func(c echo.Context, err error, stack []byte) error {
			log.Error("panic recovered",
				zap.Error(err),
				zap.ByteString("stack", stack),
				zap.String("path", c.Path()),
			)
			return err
		},
	})
}

// CORS configures browser cross-origin access.
// Prefer an explicit allow-list. Empty defaults to localhost for credentialed cookies;
// "*" disables credentials (cannot pair wildcard origins with AllowCredentials).
func CORS(allowedOrigins ...string) echo.MiddlewareFunc {
	origins := make([]string, 0, len(allowedOrigins))
	for _, o := range allowedOrigins {
		o = strings.TrimSpace(o)
		if o != "" {
			origins = append(origins, o)
		}
	}
	if len(origins) == 0 {
		origins = []string{"http://localhost:3000", "http://127.0.0.1:3000"}
	}
	allowAll := false
	for _, o := range origins {
		if o == "*" {
			allowAll = true
			break
		}
	}
	cfg := echomw.CORSConfig{
		AllowMethods: []string{
			http.MethodGet,
			http.MethodHead,
			http.MethodPut,
			http.MethodPatch,
			http.MethodPost,
			http.MethodDelete,
			http.MethodOptions,
		},
		AllowHeaders: []string{
			echo.HeaderOrigin,
			echo.HeaderContentType,
			echo.HeaderAccept,
			echo.HeaderAuthorization,
			echo.HeaderXRequestID,
			"X-Session-Key",
			"X-Refresh-Token", // legacy alias during client transition
			"X-Requested-With",
			"X-CSRF-Token",
			"Idempotency-Key",
		},
		ExposeHeaders: []string{
			echo.HeaderXRequestID,
		},
	}
	if allowAll {
		// Credentials cannot be paired with wildcard origins.
		cfg.AllowOrigins = []string{"*"}
		cfg.AllowCredentials = false
	} else {
		cfg.AllowOrigins = origins
		cfg.AllowCredentials = true
	}
	return echomw.CORSWithConfig(cfg)
}

// SecureHeaders sets baseline browser security headers on API responses.
func SecureHeaders() echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			h := c.Response().Header()
			h.Set("X-Content-Type-Options", "nosniff")
			h.Set("X-Frame-Options", "DENY")
			h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
			// microphone=(self) — chat voice notes; geolocation=(self) — Live Location.
			// Empty allowlists () would block those features in the browser.
			h.Set("Permissions-Policy", "camera=(), microphone=(self), geolocation=(self)")
			h.Set("Cross-Origin-Opener-Policy", "same-origin")
			// API responses are not HTML; a restrictive CSP still helps if content-type is confused.
			h.Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
			return next(c)
		}
	}
}

func JWTAuth(manager *jwt.Manager, sessions SessionValidator, principals PrincipalResolver) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			header := c.Request().Header.Get(echo.HeaderAuthorization)
			if header == "" {
				return echo.NewHTTPError(http.StatusUnauthorized, "missing authorization header")
			}

			parts := strings.SplitN(header, " ", 2)
			if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
				return echo.NewHTTPError(http.StatusUnauthorized, "invalid authorization header")
			}

			claims, err := manager.Parse(parts[1])
			if err != nil {
				return echo.NewHTTPError(http.StatusUnauthorized, err.Error())
			}

			if claims.SessionID == "" {
				return echo.NewHTTPError(http.StatusUnauthorized, "session revoked")
			}
			if sessions != nil {
				ok, err := sessions.SessionActive(c.Request().Context(), claims.SessionID, claims.UserID)
				if err != nil {
					return echo.NewHTTPError(http.StatusInternalServerError, "session check failed")
				}
				if !ok {
					return echo.NewHTTPError(http.StatusUnauthorized, "session revoked")
				}
			}

			role := claims.Role
			if principals != nil {
				liveRole, active, err := principals.ResolvePrincipal(c.Request().Context(), claims.UserID)
				if err != nil {
					return echo.NewHTTPError(http.StatusInternalServerError, "principal check failed")
				}
				if !active || liveRole == "" {
					return echo.NewHTTPError(http.StatusUnauthorized, "account is inactive")
				}
				role = liveRole
			}

			ctx := requestctx.WithUserID(c.Request().Context(), claims.UserID)
			ctx = requestctx.WithUserRole(ctx, role)
			requestctx.SetEchoContext(c, ctx)

			return next(c)
		}
	}
}

// SessionValidator checks whether a JWT-bound session is still active.
type SessionValidator interface {
	SessionActive(ctx context.Context, sessionID, userID string) (bool, error)
}

// PrincipalResolver loads the authoritative role/active state for authorization.
type PrincipalResolver interface {
	ResolvePrincipal(ctx context.Context, userID string) (role string, active bool, err error)
}

// PermissionChecker looks up whether a role has a module/action grant.
type PermissionChecker interface {
	HasPermission(ctx context.Context, role, module, action string) (bool, error)
}

func RequirePermission(checker PermissionChecker, module, action string) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			role := requestctx.UserRole(c.Request().Context())
			if role == "" {
				return echo.NewHTTPError(http.StatusUnauthorized, "unauthorized")
			}
			ok, err := checker.HasPermission(c.Request().Context(), role, module, action)
			if err != nil {
				return echo.NewHTTPError(http.StatusInternalServerError, "permission check failed")
			}
			if !ok {
				return echo.NewHTTPError(http.StatusForbidden, "forbidden")
			}
			return next(c)
		}
	}
}
