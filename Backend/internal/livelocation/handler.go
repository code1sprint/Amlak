package livelocation

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Handler struct {
	service Service
}

func NewHandler(svc Service) *Handler {
	return &Handler{service: svc}
}

func (h *Handler) RegisterRoutes(g *echo.Group) {
	g.GET("/me", h.GetMe)
	g.PUT("/me/enabled", h.SetEnabled)
	g.POST("/me/update", h.PostUpdate) // optional REST fallback
	g.GET("/staff", h.ListStaff)
	g.GET("/staff/:userId/history", h.GetHistory)
	g.GET("/staff/:userId/export", h.ExportHistory)
	g.GET("/retention-alerts", h.RetentionAlerts)
}

// RegisterWS registers the WebSocket endpoint outside JWT middleware.
// Auth is performed inside ServeWS via ?token= (browsers cannot set Authorization on WS).
func (h *Handler) RegisterWS(g *echo.Group) {
	g.GET("/ws", h.ServeWS)
}

func (h *Handler) GetMe(c echo.Context) error {
	res, err := h.service.GetMyStatus(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) SetEnabled(c echo.Context) error {
	var req EnableRequest
	if err := c.Bind(&req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, "بدنه درخواست نامعتبر است")
	}
	res, err := h.service.SetEnabled(c.Request().Context(), req.Enabled)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) PostUpdate(c echo.Context) error {
	var p UpdatePayload
	if err := c.Bind(&p); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, "بدنه درخواست نامعتبر است")
	}
	userID := requestctx.UserID(c.Request().Context())
	pres, err := h.service.IngestUpdate(c.Request().Context(), userID, p)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, pres)
}

func (h *Handler) ListStaff(c echo.Context) error {
	res, err := h.service.ListStaff(c.Request().Context(), c.QueryParam("q"), c.QueryParam("status"))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) GetHistory(c echo.Context) error {
	q, err := parseHistoryQuery(c)
	if err != nil {
		return err
	}
	res, err := h.service.GetHistory(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ExportHistory(c echo.Context) error {
	q, err := parseHistoryQuery(c)
	if err != nil {
		return err
	}
	name, ctype, body, err := h.service.ExportHistory(c.Request().Context(), q, c.QueryParam("format"))
	if err != nil {
		return errormap.Map(err)
	}
	c.Response().Header().Set(echo.HeaderContentDisposition, "attachment; filename="+name)
	return c.Blob(http.StatusOK, ctype, body)
}

func (h *Handler) RetentionAlerts(c echo.Context) error {
	res, err := h.service.ListRetentionAlerts(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func parseHistoryQuery(c echo.Context) (HistoryQuery, error) {
	q := HistoryQuery{
		UserID: c.Param("userId"),
		Preset: c.QueryParam("preset"),
	}
	if from := strings.TrimSpace(c.QueryParam("from")); from != "" {
		t, err := time.Parse(time.RFC3339, from)
		if err != nil {
			if ms, err2 := strconv.ParseInt(from, 10, 64); err2 == nil {
				t = time.UnixMilli(ms)
			} else {
				return q, echo.NewHTTPError(http.StatusBadRequest, "from نامعتبر است")
			}
		}
		q.From = t
	}
	if to := strings.TrimSpace(c.QueryParam("to")); to != "" {
		t, err := time.Parse(time.RFC3339, to)
		if err != nil {
			if ms, err2 := strconv.ParseInt(to, 10, 64); err2 == nil {
				t = time.UnixMilli(ms)
			} else {
				return q, echo.NewHTTPError(http.StatusBadRequest, "to نامعتبر است")
			}
		}
		q.To = t
	}
	return q, nil
}
