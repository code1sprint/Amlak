package sms

import (
	"net/http"
	"strconv"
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

func (h *Handler) GetSettings(c echo.Context) error {
	res, err := h.service.GetSettings(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) UpdateSettings(c echo.Context) error {
	var req UpdateSettingsRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.UpdateSettings(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) GetCredit(c echo.Context) error {
	res, err := h.service.GetCredit(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) PreviewAppointment(c echo.Context) error {
	var req PreviewAppointmentRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.PreviewAppointment(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ScheduleAppointment(c echo.Context) error {
	var req ScheduleAppointmentRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.ScheduleAppointment(c.Request().Context(), req)
	if err != nil {
		// still return partial body when confirmation failed after insert
		if res != nil {
			return c.JSON(http.StatusBadGateway, map[string]any{
				"message": err.Error(),
				"data":    res,
			})
		}
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) CancelByActivity(c echo.Context) error {
	n, err := h.service.CancelByActivity(c.Request().Context(), c.Param("activityId"))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, map[string]any{"cancelled": n})
}

func (h *Handler) RetryLog(c echo.Context) error {
	res, err := h.service.RetryLog(c.Request().Context(), c.Param("id"))
	if err != nil {
		if res != nil {
			return c.JSON(http.StatusBadGateway, map[string]any{
				"message": err.Error(),
				"data":    res,
			})
		}
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ListLogs(c echo.Context) error {
	q := ListLogsQuery{
		Page:   parseIntDefault(c.QueryParam("page"), 1),
		Limit:  parseIntDefault(c.QueryParam("limit"), 20),
		Status: strings.TrimSpace(c.QueryParam("status")),
		Kind:   strings.TrimSpace(c.QueryParam("kind")),
		Search: strings.TrimSpace(c.QueryParam("search")),
	}
	if raw := c.QueryParam("onlyMine"); raw == "true" || raw == "1" {
		q.OnlyMine = true
	}
	res, err := h.service.ListLogs(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Stats(c echo.Context) error {
	res, err := h.service.Stats(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func parseIntDefault(raw string, def int) int {
	if raw == "" {
		return def
	}
	n, err := strconv.Atoi(raw)
	if err != nil {
		return def
	}
	return n
}
