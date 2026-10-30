package activity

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
	var req CreateActivityRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if strings.TrimSpace(req.ConsultantID) == "" {
		req.ConsultantID = requestctx.UserID(c.Request().Context())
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
	q := ListActivitiesQuery{
		Page:         parseIntDefault(c.QueryParam("page"), 1),
		Limit:        parseIntDefault(c.QueryParam("limit"), 20),
		Search:       strings.TrimSpace(c.QueryParam("search")),
		SortBy:       strings.TrimSpace(c.QueryParam("sortBy")),
		SortOrder:    strings.TrimSpace(c.QueryParam("sortOrder")),
		CustomerID:          strings.TrimSpace(c.QueryParam("customerId")),
		SecondaryCustomerID: strings.TrimSpace(c.QueryParam("secondaryCustomerId")),
		LeadID:              strings.TrimSpace(c.QueryParam("leadId")),
		PropertyID:          strings.TrimSpace(c.QueryParam("propertyId")),
		DealID:              strings.TrimSpace(c.QueryParam("dealId")),
		ConsultantID:        strings.TrimSpace(c.QueryParam("consultantId")),
		Type:                strings.TrimSpace(c.QueryParam("type")),
		Status:              strings.TrimSpace(c.QueryParam("status")),
		From:                strings.TrimSpace(c.QueryParam("from")),
		To:                  strings.TrimSpace(c.QueryParam("to")),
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
	var req UpdateActivityRequest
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

func (h *Handler) Delete(c echo.Context) error {
	if err := h.service.Delete(c.Request().Context(), c.Param("id")); err != nil {
		return errormap.Map(err)
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) CheckSAAvailability(c echo.Context) error {
	var req SAAvailabilityRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.CheckSAAvailability(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) AnalyzeNote(c echo.Context) error {
	var req AIAnalyzeNoteRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.AnalyzeNote(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) PrioritizeWorkbench(c echo.Context) error {
	consultantID := strings.TrimSpace(c.QueryParam("consultantId"))
	res, err := h.service.PrioritizeWorkbench(c.Request().Context(), consultantID)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) GetPreCallBriefing(c echo.Context) error {
	ctx := requestctx.WithActivityRead(c.Request().Context())
	res, err := h.service.GetPreCallBriefing(ctx, c.Param("id"))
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
