package storage

import (
	"io"
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
)

// IsPrivateObjectKey reports whether an object key (without public prefix) must not be
// served anonymously. Deal documents are private; agency/landing/property marketing assets
// and user avatars remain publicly readable (avatars are loaded via <img> without Bearer).
func IsPrivateObjectKey(objectKey string) bool {
	key := strings.TrimPrefix(strings.TrimSpace(objectKey), "/")
	return strings.HasPrefix(key, PrefixDeals+"/")
}

// RegisterPublicRoutes serves stored files under PublicPath (e.g. /uploads/*).
// Private prefixes (deals/, users/) require authMiddleware when provided.
// Works for both local disk and MinIO (bucket remains private; API is the gate).
func RegisterPublicRoutes(e *echo.Echo, store Store, authMiddleware ...echo.MiddlewareFunc) {
	if e == nil || store == nil {
		return
	}
	prefix := strings.TrimRight(store.PublicPath(), "/")
	if prefix == "" {
		prefix = "/uploads"
	}

	serve := func(c echo.Context) error {
		reqPath := c.Request().URL.Path
		rc, contentType, err := store.Open(c.Request().Context(), reqPath)
		if err != nil {
			return echo.NewHTTPError(http.StatusNotFound, "file not found")
		}
		defer rc.Close()
		if contentType == "" {
			contentType = "application/octet-stream"
		}
		c.Response().Header().Set(echo.HeaderContentType, contentType)
		c.Response().Header().Set("Cache-Control", "private, max-age=86400")
		c.Response().Header().Set("X-Content-Type-Options", "nosniff")
		if c.Request().Method == http.MethodHead {
			return c.NoContent(http.StatusOK)
		}
		c.Response().WriteHeader(http.StatusOK)
		_, err = io.Copy(c.Response(), rc)
		return err
	}

	gatePrivate := func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			reqPath := c.Request().URL.Path
			rel := strings.TrimPrefix(reqPath, prefix)
			rel = strings.TrimPrefix(rel, "/")
			if IsPrivateObjectKey(rel) {
				if len(authMiddleware) == 0 {
					return echo.NewHTTPError(http.StatusUnauthorized, "authentication required")
				}
				// Run JWT (and optional session) middleware chain, then serve.
				h := next
				for i := len(authMiddleware) - 1; i >= 0; i-- {
					h = authMiddleware[i](h)
				}
				return h(c)
			}
			return next(c)
		}
	}

	e.GET(prefix+"/*", serve, gatePrivate)
	e.HEAD(prefix+"/*", serve, gatePrivate)
}
