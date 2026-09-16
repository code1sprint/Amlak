package storage

import (
	"io"
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
)

// RegisterPublicRoutes serves stored files under PublicPath (e.g. /uploads/*).
// Works for both local disk and MinIO (bucket remains private; API is the gate).
func RegisterPublicRoutes(e *echo.Echo, store Store) {
	if e == nil || store == nil {
		return
	}
	prefix := strings.TrimRight(store.PublicPath(), "/")
	if prefix == "" {
		prefix = "/uploads"
	}

	handler := func(c echo.Context) error {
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
		if c.Request().Method == http.MethodHead {
			return c.NoContent(http.StatusOK)
		}
		c.Response().WriteHeader(http.StatusOK)
		_, err = io.Copy(c.Response(), rc)
		return err
	}
	e.GET(prefix+"/*", handler)
	e.HEAD(prefix+"/*", handler)
}
