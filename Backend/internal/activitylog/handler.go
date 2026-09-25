package activitylog

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) List(c echo.Context) error {
	q, err := parseListQuery(c)
	if err != nil {
		return errormap.Map(err)
	}
	res, err := h.service.List(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) GetByID(c echo.Context) error {
	res, err := h.service.GetByID(c.Request().Context(), c.Param("id"))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Meta(c echo.Context) error {
	res, err := h.service.Meta(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Export(c echo.Context) error {
	q, err := parseListQuery(c)
	if err != nil {
		return errormap.Map(err)
	}
	filename, data, err := h.service.ExportExcel(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	c.Response().Header().Set(echo.HeaderContentDisposition, "attachment; filename=\""+filename+"\"")
	return c.Blob(http.StatusOK, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", data)
}

func parseListQuery(c echo.Context) (ListQuery, error) {
	q := ListQuery{
		UserID:     strings.TrimSpace(c.QueryParam("userId")),
		UserRole:   strings.TrimSpace(c.QueryParam("userRole")),
		Module:     strings.TrimSpace(c.QueryParam("module")),
		Action:     strings.TrimSpace(c.QueryParam("action")),
		EntityType: strings.TrimSpace(c.QueryParam("entityType")),
		EntityID:   strings.TrimSpace(c.QueryParam("entityId")),
		Route:      strings.TrimSpace(c.QueryParam("route")),
		Search:     strings.TrimSpace(c.QueryParam("search")),
		Page:       parseIntDefault(c.QueryParam("page"), 1),
		Limit:      parseIntDefault(c.QueryParam("limit"), 20),
	}
	if raw := strings.TrimSpace(c.QueryParam("from")); raw != "" {
		t, err := time.Parse(time.RFC3339, raw)
		if err != nil {
			return q, errormap.New(400, "invalid from date", errormap.ErrValidation)
		}
		q.From = &t
	}
	if raw := strings.TrimSpace(c.QueryParam("to")); raw != "" {
		t, err := time.Parse(time.RFC3339, raw)
		if err != nil {
			return q, errormap.New(400, "invalid to date", errormap.ErrValidation)
		}
		q.To = &t
	}
	return q, nil
}

func parseIntDefault(raw string, def int) int {
	if strings.TrimSpace(raw) == "" {
		return def
	}
	n, err := strconv.Atoi(raw)
	if err != nil {
		return def
	}
	return n
}
