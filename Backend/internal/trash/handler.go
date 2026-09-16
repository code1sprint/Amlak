package trash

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

func (h *Handler) ListTrash(c echo.Context) error {
	q := ListQuery{
		EntityType: strings.TrimSpace(c.QueryParam("entityType")),
		Page:       parseIntDefault(c.QueryParam("page"), 1),
		Limit:      parseIntDefault(c.QueryParam("limit"), 20),
	}
	res, err := h.service.ListTrash(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Restore(c echo.Context) error {
	entityType := c.Param("entityType")
	id := c.Param("id")
	if err := h.service.Restore(c.Request().Context(), entityType, id); err != nil {
		return errormap.Map(err)
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) Purge(c echo.Context) error {
	entityType := c.Param("entityType")
	id := c.Param("id")
	if err := h.service.PurgeFromTrash(c.Request().Context(), entityType, id); err != nil {
		return errormap.Map(err)
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) ListDeletionLog(c echo.Context) error {
	q := ListQuery{
		EntityType: strings.TrimSpace(c.QueryParam("entityType")),
		Page:       parseIntDefault(c.QueryParam("page"), 1),
		Limit:      parseIntDefault(c.QueryParam("limit"), 20),
	}
	res, err := h.service.ListDeletionLog(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) AdminRecover(c echo.Context) error {
	var req RecoverRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	entityType := c.Param("entityType")
	id := c.Param("id")
	if err := h.service.AdminRecover(c.Request().Context(), entityType, id, req); err != nil {
		return errormap.Map(err)
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) AdminHardDelete(c echo.Context) error {
	entityType := c.Param("entityType")
	id := c.Param("id")
	if err := h.service.AdminHardDelete(c.Request().Context(), entityType, id); err != nil {
		return errormap.Map(err)
	}
	return c.NoContent(http.StatusNoContent)
}

func parseIntDefault(raw string, def int) int {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return def
	}
	n, err := strconv.Atoi(raw)
	if err != nil {
		return def
	}
	return n
}
