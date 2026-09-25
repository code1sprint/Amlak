package deal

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
	var req CreateDealRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	if strings.TrimSpace(req.PrimaryConsultantID) == "" {
		req.PrimaryConsultantID = requestctx.UserID(c.Request().Context())
	}
	res, err := h.service.Create(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) List(c echo.Context) error {
	statusesRaw := strings.TrimSpace(c.QueryParam("statuses"))
	var statuses []string
	if statusesRaw != "" {
		for _, part := range strings.Split(statusesRaw, ",") {
			part = strings.TrimSpace(part)
			if part != "" {
				statuses = append(statuses, part)
			}
		}
	}
	q := ListDealsQuery{
		Page:                parseIntDefault(c.QueryParam("page"), 1),
		Limit:               parseIntDefault(c.QueryParam("limit"), 10),
		Search:              strings.TrimSpace(c.QueryParam("search")),
		SortBy:              strings.TrimSpace(c.QueryParam("sortBy")),
		SortOrder:           strings.TrimSpace(c.QueryParam("sortOrder")),
		Type:                strings.TrimSpace(c.QueryParam("type")),
		Status:              strings.TrimSpace(c.QueryParam("status")),
		Statuses:            statuses,
		PropertyID:          strings.TrimSpace(c.QueryParam("propertyId")),
		LeadID:              strings.TrimSpace(c.QueryParam("leadId")),
		CustomerID:          strings.TrimSpace(c.QueryParam("customerId")),
		PrimaryConsultantID: strings.TrimSpace(c.QueryParam("primaryConsultantId")),
		SettlementStatus:    strings.TrimSpace(c.QueryParam("settlementStatus")),
		ClosedFrom:          strings.TrimSpace(c.QueryParam("closedFrom")),
		ClosedTo:            strings.TrimSpace(c.QueryParam("closedTo")),
		CreatedFrom:         strings.TrimSpace(c.QueryParam("createdFrom")),
		CreatedTo:           strings.TrimSpace(c.QueryParam("createdTo")),
	}
	res, err := h.service.List(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Stats(c echo.Context) error {
	res, err := h.service.Stats(
		c.Request().Context(),
		strings.TrimSpace(c.QueryParam("primaryConsultantId")),
		strings.TrimSpace(firstNonEmptyQuery(c.QueryParam("from"), c.QueryParam("closedFrom"))),
		strings.TrimSpace(firstNonEmptyQuery(c.QueryParam("to"), c.QueryParam("closedTo"))),
	)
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
	var req UpdateDealRequest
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

func (h *Handler) Transition(c echo.Context) error {
	var req TransitionDealRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.Transition(c.Request().Context(), c.Param("id"), req)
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

func (h *Handler) UploadDocument(c echo.Context) error {
	docType := strings.TrimSpace(c.FormValue("type"))
	file, err := c.FormFile("file")
	if err != nil {
		return errormap.Map(errormap.New(400, "file is required", errormap.ErrValidation))
	}
	src, err := file.Open()
	if err != nil {
		return errormap.Map(err)
	}
	defer src.Close()

	mime := file.Header.Get("Content-Type")
	res, err := h.service.AddDocument(
		c.Request().Context(),
		c.Param("id"),
		docType,
		file.Filename,
		mime,
		file.Size,
		src,
	)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) DeleteDocument(c echo.Context) error {
	res, err := h.service.DeleteDocument(c.Request().Context(), c.Param("id"), c.Param("docId"))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func parseIntDefault(raw string, fallback int) int {
	if raw == "" {
		return fallback
	}
	n, err := strconv.Atoi(raw)
	if err != nil || n < 1 {
		return fallback
	}
	return n
}

func firstNonEmptyQuery(values ...string) string {
	for _, v := range values {
		if strings.TrimSpace(v) != "" {
			return v
		}
	}
	return ""
}
