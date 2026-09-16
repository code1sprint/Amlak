package deal

import (
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/storage"
)

// FileAccessMiddleware runs after JWT auth and denies deal file reads when the
// caller cannot CanViewDeal the owning deal. Unauthenticated requests never
// reach this middleware (JWT returns 401 first).
func FileAccessMiddleware(svc Service, publicPrefix string) echo.MiddlewareFunc {
	prefix := strings.TrimRight(strings.TrimSpace(publicPrefix), "/")
	if prefix == "" {
		prefix = "/uploads"
	}
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			folder, ok := storage.DealFolderFromPublicPath(prefix, c.Request().URL.Path)
			if !ok {
				return echo.NewHTTPError(http.StatusNotFound, "file not found")
			}
			if err := svc.AuthorizeFileAccess(c.Request().Context(), folder); err != nil {
				return errormap.Map(err)
			}
			return next(c)
		}
	}
}
