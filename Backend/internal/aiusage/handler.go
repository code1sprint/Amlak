package aiusage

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

func (h *Handler) GetCredit(c echo.Context) error {
	refresh := strings.EqualFold(strings.TrimSpace(c.QueryParam("refresh")), "true")
	raw, err := h.service.GetCredit(c.Request().Context(), refresh)
	if err != nil {
		return errormap.Map(err)
	}
	return c.Blob(http.StatusOK, "application/json", raw)
}

func (h *Handler) GetSummary(c echo.Context) error {
	hoursAgo, _ := strconv.Atoi(c.QueryParam("hours_ago"))
	refresh := strings.EqualFold(strings.TrimSpace(c.QueryParam("refresh")), "true")
	q := SummaryQuery{
		HoursAgo:  hoursAgo,
		StartDate: strings.TrimSpace(c.QueryParam("start_date")),
		EndDate:   strings.TrimSpace(c.QueryParam("end_date")),
		GroupBy:   strings.TrimSpace(c.QueryParam("group_by")),
		Refresh:   refresh,
	}
	raw, err := h.service.GetSummary(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.Blob(http.StatusOK, "application/json", raw)
}

func (h *Handler) GetTransactions(c echo.Context) error {
	hoursAgo, _ := strconv.Atoi(c.QueryParam("hours_ago"))
	page, _ := strconv.Atoi(c.QueryParam("page"))
	pageSize, _ := strconv.Atoi(c.QueryParam("page_size"))
	statusCode, _ := strconv.Atoi(c.QueryParam("status_code"))
	refresh := strings.EqualFold(strings.TrimSpace(c.QueryParam("refresh")), "true")

	q := TransactionsQuery{
		HoursAgo:   hoursAgo,
		StartDate:  strings.TrimSpace(c.QueryParam("start_date")),
		EndDate:    strings.TrimSpace(c.QueryParam("end_date")),
		Page:       page,
		PageSize:   pageSize,
		Model:      strings.TrimSpace(c.QueryParam("model")),
		StatusCode: statusCode,
		Refresh:    refresh,
	}
	raw, err := h.service.GetTransactions(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.Blob(http.StatusOK, "application/json", raw)
}

func (h *Handler) GetSettings(c echo.Context) error {
	resp, err := h.service.GetSettings(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, resp)
}

func (h *Handler) UpdateSettings(c echo.Context) error {
	var req UpdateSettingsRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.New(http.StatusBadRequest, "فرمت درخواست نامعتبر است", errormap.ErrBadRequest))
	}
	if req.APIKey != nil && len(strings.TrimSpace(*req.APIKey)) > 256 {
		return errormap.Map(errormap.New(http.StatusBadRequest, "طول کلید API بیش از حد مجاز است", errormap.ErrBadRequest))
	}
	resp, err := h.service.UpdateSettings(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, resp)
}
