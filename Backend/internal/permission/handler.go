package permission

import (
	"net/http"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) RegisterRoutes(g *echo.Group) {
	g.GET("", h.List)
	g.GET("/me", h.Me)
	g.GET("/roles/:role", h.ListByRole)
	g.PATCH("", h.Toggle)
	g.POST("/roles/:role/reset", h.ResetRole)
}

func (h *Handler) List(c echo.Context) error {
	res, err := h.service.List(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Me(c echo.Context) error {
	res, err := h.service.Me(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ListByRole(c echo.Context) error {
	res, err := h.service.ListByRole(c.Request().Context(), c.Param("role"))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Toggle(c echo.Context) error {
	var req TogglePermissionRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.Toggle(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ResetRole(c echo.Context) error {
	res, err := h.service.ResetRole(c.Request().Context(), c.Param("role"))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}
