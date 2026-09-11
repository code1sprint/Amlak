package property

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

func (h *Handler) Create(c echo.Context) error {
	var req CreatePropertyRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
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
	q := ListPropertiesQuery{
		Page:            parseIntDefault(c.QueryParam("page"), 1),
		Limit:           parseIntDefault(c.QueryParam("limit"), 10),
		Search:          strings.TrimSpace(c.QueryParam("search")),
		SortBy:          strings.TrimSpace(c.QueryParam("sortBy")),
		SortOrder:       strings.TrimSpace(c.QueryParam("sortOrder")),
		Status:          strings.TrimSpace(c.QueryParam("status")),
		DealType:        strings.TrimSpace(c.QueryParam("dealType")),
		PropertyType:    strings.TrimSpace(c.QueryParam("propertyType")),
		OwnerCustomerID: strings.TrimSpace(firstNonEmpty(c.QueryParam("ownerCustomerId"), c.QueryParam("ownerId"))),
		ConsultantID:    strings.TrimSpace(c.QueryParam("consultantId")),
		City:            strings.TrimSpace(c.QueryParam("city")),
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

func (h *Handler) Update(c echo.Context) error {
	var req UpdatePropertyRequest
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

func firstNonEmpty(values ...string) string {
	for _, v := range values {
		if strings.TrimSpace(v) != "" {
			return v
		}
	}
	return ""
}
