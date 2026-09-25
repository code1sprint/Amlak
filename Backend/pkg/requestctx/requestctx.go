package requestctx

import (
	"context"

	"github.com/labstack/echo/v4"
)

type ctxKey string

const (
	UserIDKey          ctxKey = "user_id"
	UserRoleKey        ctxKey = "user_role"
	RequestIDKey       ctxKey = "request_id"
	BypassOwnershipKey ctxKey = "bypass_ownership"
	ActivityReadKey    ctxKey = "activity_read"
)

func WithUserID(ctx context.Context, userID string) context.Context {
	return context.WithValue(ctx, UserIDKey, userID)
}

func UserID(ctx context.Context) string {
	if v, ok := ctx.Value(UserIDKey).(string); ok {
		return v
	}
	return ""
}

func WithUserRole(ctx context.Context, role string) context.Context {
	return context.WithValue(ctx, UserRoleKey, role)
}

func UserRole(ctx context.Context) string {
	if v, ok := ctx.Value(UserRoleKey).(string); ok {
		return v
	}
	return ""
}

func WithRequestID(ctx context.Context, requestID string) context.Context {
	return context.WithValue(ctx, RequestIDKey, requestID)
}

func RequestID(ctx context.Context) string {
	if v, ok := ctx.Value(RequestIDKey).(string); ok {
		return v
	}
	return ""
}

// WithBypassOwnership marks cross-module internal calls that must not apply
// row-level CRM ownership checks (e.g. deal → lead side effects).
func WithBypassOwnership(ctx context.Context) context.Context {
	return context.WithValue(ctx, BypassOwnershipKey, true)
}

func BypassOwnership(ctx context.Context) bool {
	v, ok := ctx.Value(BypassOwnershipKey).(bool)
	return ok && v
}

// WithActivityRead marks a direct HTTP entity read that should be audited.
func WithActivityRead(ctx context.Context) context.Context {
	return context.WithValue(ctx, ActivityReadKey, true)
}

func ActivityRead(ctx context.Context) bool {
	v, ok := ctx.Value(ActivityReadKey).(bool)
	return ok && v
}

func FromEcho(c echo.Context) context.Context {
	return c.Request().Context()
}

func SetEchoContext(c echo.Context, ctx context.Context) {
	c.SetRequest(c.Request().WithContext(ctx))
}
