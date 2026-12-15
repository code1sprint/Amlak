package marketing

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) GetStats(c echo.Context) error {
	stats, err := h.service.GetStats(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, stats)
}

func (h *Handler) GetCredit(c echo.Context) error {
	credit, err := h.service.GetCredit(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, map[string]any{"credit": credit})
}

func (h *Handler) GetLines(c echo.Context) error {
	lines, err := h.service.GetLines(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, map[string]any{"lines": lines})
}

func (h *Handler) GetSettings(c echo.Context) error {
	if requestctx.UserRole(c.Request().Context()) != user.RoleSuperAdmin {
		return errormap.Map(errormap.ErrForbidden)
	}
	res, err := h.service.GetSettings(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) UpdateSettings(c echo.Context) error {
	if requestctx.UserRole(c.Request().Context()) != user.RoleSuperAdmin {
		return errormap.Map(errormap.ErrForbidden)
	}
	var req UpdateSettingsRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	res, err := h.service.UpdateSettings(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ListApprovedTemplates(c echo.Context) error {
	refresh := strings.EqualFold(strings.TrimSpace(c.QueryParam("refresh")), "true") || c.QueryParam("refresh") == "1"
	res, err := h.service.ListApprovedTemplates(c.Request().Context(), refresh)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) SendBulk(c echo.Context) error {
	var req SendBulkRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	req.IdempotencyKey = strings.TrimSpace(c.Request().Header.Get("Idempotency-Key"))
	res, err := h.service.SendBulk(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) SendLikeToLike(c echo.Context) error {
	var req SendLikeToLikeRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	req.IdempotencyKey = strings.TrimSpace(c.Request().Header.Get("Idempotency-Key"))
	res, err := h.service.SendLikeToLike(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) ListLocalTemplates(c echo.Context) error {
	search := strings.TrimSpace(c.QueryParam("search"))
	category := strings.TrimSpace(c.QueryParam("category"))
	res, err := h.service.ListLocalTemplates(c.Request().Context(), search, category)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) CreateLocalTemplate(c echo.Context) error {
	if requestctx.UserRole(c.Request().Context()) != user.RoleSuperAdmin {
		return errormap.Map(errormap.ErrForbidden)
	}
	var req CreateLocalTemplateRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	res, err := h.service.CreateLocalTemplate(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) UpdateLocalTemplate(c echo.Context) error {
	if requestctx.UserRole(c.Request().Context()) != user.RoleSuperAdmin {
		return errormap.Map(errormap.ErrForbidden)
	}
	id := c.Param("id")
	var req UpdateLocalTemplateRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	res, err := h.service.UpdateLocalTemplate(c.Request().Context(), id, req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ToggleLocalTemplate(c echo.Context) error {
	if requestctx.UserRole(c.Request().Context()) != user.RoleSuperAdmin {
		return errormap.Map(errormap.ErrForbidden)
	}
	id := c.Param("id")
	var req ToggleLocalTemplateRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	res, err := h.service.ToggleLocalTemplate(c.Request().Context(), id, req.IsActive)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) DeleteLocalTemplate(c echo.Context) error {
	if requestctx.UserRole(c.Request().Context()) != user.RoleSuperAdmin {
		return errormap.Map(errormap.ErrForbidden)
	}
	id := c.Param("id")
	if err := h.service.DeleteLocalTemplate(c.Request().Context(), id); err != nil {
		return errormap.Map(err)
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) GetDailyRecipientStatus(c echo.Context) error {
	var req DailyStatusRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if len(req.Mobiles) > 1000 {
		return errormap.Map(errormap.New(400, "تعداد شماره‌های درخواستی بیش از حد مجاز است", errormap.ErrValidation))
	}
	res, err := h.service.GetDailyRecipientStatus(c.Request().Context(), req.Mobiles)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ListCampaigns(c echo.Context) error {
	q := ListCampaignsQuery{
		Page:      parseIntDefault(c.QueryParam("page"), 1),
		Limit:     parseIntDefault(c.QueryParam("limit"), 10),
		Search:    strings.TrimSpace(c.QueryParam("search")),
		Type:      strings.TrimSpace(c.QueryParam("type")),
		Status:    strings.TrimSpace(c.QueryParam("status")),
		StartDate: strings.TrimSpace(c.QueryParam("startDate")),
		EndDate:   strings.TrimSpace(c.QueryParam("endDate")),
		SortBy:    strings.TrimSpace(c.QueryParam("sortBy")),
		SortOrder: strings.TrimSpace(c.QueryParam("sortOrder")),
	}
	res, err := h.service.ListCampaigns(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) GetCampaign(c echo.Context) error {
	id := c.Param("id")
	res, err := h.service.GetCampaign(c.Request().Context(), id)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ListRecipients(c echo.Context) error {
	id := c.Param("id")
	q := ListRecipientsQuery{
		Page:      parseIntDefault(c.QueryParam("page"), 1),
		Limit:     parseIntDefault(c.QueryParam("limit"), 50),
		Search:    strings.TrimSpace(c.QueryParam("search")),
		Status:    strings.TrimSpace(c.QueryParam("status")),
		SortBy:    strings.TrimSpace(c.QueryParam("sortBy")),
		SortOrder: strings.TrimSpace(c.QueryParam("sortOrder")),
	}
	res, err := h.service.ListRecipients(c.Request().Context(), id, q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) RetryCampaign(c echo.Context) error {
	id := c.Param("id")
	var req RetryCampaignRequest
	_ = c.Bind(&req)
	res, err := h.service.RetryCampaign(c.Request().Context(), id, req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) CancelScheduled(c echo.Context) error {
	id := c.Param("id")
	if err := h.service.CancelScheduledCampaign(c.Request().Context(), id); err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, map[string]any{"message": "کمپین زمان‌بندی‌شده با موفقیت لغو شد"})
}

func (h *Handler) SyncDelivery(c echo.Context) error {
	id := c.Param("id")
	res, err := h.service.SyncDeliveryReport(c.Request().Context(), id)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ExportRecipients(c echo.Context) error {
	id := c.Param("id")
	data, filename, err := h.service.ExportRecipientsCSV(c.Request().Context(), id)
	if err != nil {
		return errormap.Map(err)
	}
	c.Response().Header().Set("Content-Type", "text/csv; charset=utf-8")
	c.Response().Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename=\"%s\"", filename))
	return c.Blob(http.StatusOK, "text/csv", data)
}

func (h *Handler) ListTemplates(c echo.Context) error {
	search := strings.TrimSpace(c.QueryParam("search"))
	usageType := strings.TrimSpace(c.QueryParam("usageType"))
	res, err := h.service.ListTemplates(c.Request().Context(), search, usageType)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) CreateTemplate(c echo.Context) error {
	var req CreateTemplateRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.CreateTemplate(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) GetTemplate(c echo.Context) error {
	id := c.Param("id")
	res, err := h.service.GetTemplate(c.Request().Context(), id)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) UpdateTemplate(c echo.Context) error {
	id := c.Param("id")
	var req UpdateTemplateRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.UpdateTemplate(c.Request().Context(), id, req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) DeleteTemplate(c echo.Context) error {
	id := c.Param("id")
	if err := h.service.DeleteTemplate(c.Request().Context(), id); err != nil {
		return errormap.Map(err)
	}
	return c.NoContent(http.StatusNoContent)
}

func parseIntDefault(raw string, fallback int) int {
	if raw == "" {
		return fallback
	}
	v, err := strconv.Atoi(raw)
	if err != nil || v < 1 {
		return fallback
	}
	return v
}
