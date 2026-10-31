package neighborhood

import (
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Handler struct {
	svc Service
}

func NewHandler(svc Service) *Handler {
	return &Handler{svc: svc}
}

type AddRequest struct {
	Name string `json:"name"`
	City string `json:"city"`
}

func (h *Handler) List(c echo.Context) error {
	city := strings.TrimSpace(c.QueryParam("city"))
	if city == "" {
		city = "اردبیل"
	}
	names, err := h.svc.List(c.Request().Context(), city)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, map[string]any{
		"data": names,
	})
}

func (h *Handler) Create(c echo.Context) error {
	var req AddRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	userID := requestctx.UserID(c.Request().Context())
	added, err := h.svc.Add(c.Request().Context(), req.Name, req.City, userID)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, map[string]any{
		"data": added,
	})
}
