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
// Pass an explicit allow-list in production. An empty list keeps "*" for local development only.
func CORS(origins ...string) echo.MiddlewareFunc {
	allow := origins
	if len(allow) == 0 {
		allow = []string{"*"}
	}
	return echomw.CORSWithConfig(echomw.CORSConfig{
		AllowOrigins: allow,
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
			"X-Refresh-Token",
		},
	})
}

func JWTAuth(manager *jwt.Manager, sessions SessionValidator) echo.MiddlewareFunc {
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

			ctx := requestctx.WithUserID(c.Request().Context(), claims.UserID)
			ctx = requestctx.WithUserRole(ctx, claims.Role)
			requestctx.SetEchoContext(c, ctx)

			return next(c)
		}
	}
}

// SessionValidator checks whether a JWT-bound session is still active.
type SessionValidator interface {
	SessionActive(ctx context.Context, sessionID, userID string) (bool, error)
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
