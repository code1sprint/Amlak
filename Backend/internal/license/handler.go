package license

import (
	"net/http"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Handler struct {
	svc Service
}

func NewHandler(svc Service) *Handler {
	return &Handler{svc: svc}
}

func (h *Handler) GetStatus(c echo.Context) error {
	snap, err := h.svc.GetStatus(c.Request().Context())
	if err != nil {
		return err
	}
	return c.JSON(http.StatusOK, snap)
}

func (h *Handler) Refresh(c echo.Context) error {
	if requestctx.UserRole(c.Request().Context()) != "SUPER_ADMIN" {
		return c.JSON(http.StatusForbidden, map[string]any{
			"code":    "FORBIDDEN",
			"message": "تنها سوپرادمین می‌تواند لایسنس را همگام‌سازی کند.",
		})
	}
	snap, err := h.svc.RefreshNow(c.Request().Context())
	if err != nil {
		return c.JSON(http.StatusBadGateway, map[string]any{
			"code":    "LICENSE_REFRESH_FAILED",
			"message": err.Error(),
		})
	}
	return c.JSON(http.StatusOK, snap)
}
