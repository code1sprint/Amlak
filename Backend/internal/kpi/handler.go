package kpi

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

func (h *Handler) Get(c echo.Context) error {
	res, err := h.service.Get(c.Request().Context(), Query{
		From:         strings.TrimSpace(c.QueryParam("from")),
		To:           strings.TrimSpace(c.QueryParam("to")),
		ConsultantID: strings.TrimSpace(c.QueryParam("consultantId")),
	})
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}
