package bootstrap

import (
	"net/http"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/middleware"
)

func (a *App) registerMiddleware() {
	a.Echo.Use(middleware.RequestID())
	a.Echo.Use(middleware.Recover(a.Log))
	a.Echo.Use(middleware.ZapLogger(a.Log))
	a.Echo.Use(middleware.CORS())
}

func (a *App) registerRoutes() {
	a.Echo.GET("/health", func(c echo.Context) error {
		status := map[string]any{
			"status":  "ok",
			"service": a.Config.App.Name,
			"env":     a.Config.App.Env,
			"mongo":   a.Mongo != nil,
			"redis":   a.Redis != nil,
		}
		return c.JSON(http.StatusOK, status)
	})

	api := a.Echo.Group("/api/v1")

	authGroup := api.Group("/auth")
	a.AuthHandler.RegisterRoutes(authGroup)

	protected := api.Group("")
	protected.Use(middleware.JWTAuth(a.JWT))

	userGroup := protected.Group("/users")
	a.UserHandler.RegisterRoutes(userGroup)
}
