package lead

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) Create(c echo.Context) error {
	var req CreateLeadRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if strings.TrimSpace(req.AssignedConsultantID) == "" {
		req.AssignedConsultantID = requestctx.UserID(c.Request().Context())
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.Create(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) List(c echo.Context) error {
	q := ListLeadsQuery{
		Page:                 parseIntDefault(c.QueryParam("page"), 1),
		Limit:                parseIntDefault(c.QueryParam("limit"), 10),
		Search:               strings.TrimSpace(c.QueryParam("search")),
		SortBy:               strings.TrimSpace(c.QueryParam("sortBy")),
		SortOrder:            strings.TrimSpace(c.QueryParam("sortOrder")),
		Intent:               strings.TrimSpace(c.QueryParam("intent")),
		Stage:                strings.TrimSpace(c.QueryParam("stage")),
		CustomerID:           strings.TrimSpace(c.QueryParam("customerId")),
		AssignedConsultantID: strings.TrimSpace(c.QueryParam("assignedConsultantId")),
	}
	res, err := h.service.List(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) GetByID(c echo.Context) error {
	ctx := requestctx.WithActivityRead(c.Request().Context())
	res, err := h.service.GetByID(ctx, c.Param("id"))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Update(c echo.Context) error {
	var req UpdateLeadRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.Update(c.Request().Context(), c.Param("id"), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func parseIntDefault(raw string, fallback int) int {
	if raw == "" {
		return fallback
	}
	v, err := strconv.Atoi(raw)
	if err != nil {
		return fallback
	}
	return v
}
