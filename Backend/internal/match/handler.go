package match

import (
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) Suggest(c echo.Context) error {
	var req SuggestRequest
	// Body is optional; ignore bind errors on empty payload.
	_ = c.Bind(&req)
	res, err := h.service.Suggest(c.Request().Context(), strings.TrimSpace(c.Param("id")), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}
