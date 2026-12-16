package license

import (
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
)

func isWriteMethod(method string) bool {
	switch method {
	case http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete:
		return true
	default:
		return false
	}
}

func isAlwaysWritablePath(path string) bool {
	return strings.HasPrefix(path, "/api/v1/auth/") ||
		strings.HasPrefix(path, "/api/v1/license/")
}

// RequireWritableSubscription blocks mutating requests when the subscription is
// read_only, canceled, or suspended, while keeping GET/HEAD/OPTIONS and auth/license endpoints open.
func RequireWritableSubscription(svc Service) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			if svc == nil {
				return next(c)
			}
			req := c.Request()
			if !isWriteMethod(req.Method) || isAlwaysWritablePath(req.URL.Path) {
				return next(c)
			}
			if ok, code := svc.IsWritable(); !ok {
				msg := "اشتراک شما در حالت فقط‌خواندنی است. لطفاً برای ثبت تغییرات اشتراک را تمدید کنید."
				if code == "SUBSCRIPTION_SUSPENDED" {
					msg = "اشتراک این سامانه معلق شده است."
				}
				return c.JSON(http.StatusForbidden, map[string]any{
					"code":    code,
					"message": msg,
				})
			}
			return next(c)
		}
	}
}

// RequireFeature gates a route group or endpoint behind a canonical KaraPardaz feature flag.
func RequireFeature(svc Service, flag string) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			if svc == nil || svc.HasFeature(flag) {
				return next(c)
			}
			return c.JSON(http.StatusForbidden, map[string]any{
				"code":    "FEATURE_NOT_IN_PLAN",
				"feature": flag,
				"message": "این قابلیت در پلن اشتراک فعلی شما فعال نیست. برای استفاده، پلن خود را ارتقا دهید.",
			})
		}
	}
}
