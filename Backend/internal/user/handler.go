package user

import (
	"io"
	"net/http"
	"strconv"
	"strings"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"github.com/soheil/amlak/backend/pkg/storage"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) RegisterRoutes(g *echo.Group) {
	g.GET("/me", h.GetMe)
	g.PUT("/me", h.UpdateMe)
	g.POST("/me/avatar", h.UploadAvatar)
	g.DELETE("/me/avatar", h.DeleteAvatar)
	g.GET("/active", h.ListActive)
	g.POST("", h.Create)
	g.GET("", h.List)
	g.GET("/:id", h.GetByID)
	g.PUT("/:id", h.Update)
	g.PATCH("/:id/status", h.UpdateStatus)
}

func (h *Handler) GetMe(c echo.Context) error {
	res, err := h.service.GetMe(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) UpdateMe(c echo.Context) error {
	var req UpdateMeRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.UpdateMe(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) UploadAvatar(c echo.Context) error {
	userID := requestctx.UserID(c.Request().Context())
	if userID == "" {
		return errormap.Map(errormap.ErrUnauthorized)
	}

	file, err := c.FormFile("avatar")
	if err != nil {
		return errormap.Map(errormap.New(400, "avatar file is required (multipart field: avatar)", errormap.ErrValidation))
	}

	ct := file.Header.Get("Content-Type")
	if storage.ExtFromContentType(ct) == "" {
		// Fallback: sniff extension from filename
		name := strings.ToLower(file.Filename)
		switch {
		case strings.HasSuffix(name, ".jpg"), strings.HasSuffix(name, ".jpeg"):
			ct = "image/jpeg"
		case strings.HasSuffix(name, ".png"):
			ct = "image/png"
		case strings.HasSuffix(name, ".webp"):
			ct = "image/webp"
		case strings.HasSuffix(name, ".gif"):
			ct = "image/gif"
		default:
			return errormap.Map(errormap.New(400, "unsupported image type (jpeg, png, webp, gif)", errormap.ErrValidation))
		}
	}

	src, err := file.Open()
	if err != nil {
		return errormap.Map(err)
	}
	defer src.Close()

	res, err := h.service.UploadAvatar(c.Request().Context(), userID, ct, io.Reader(src))
	if err != nil {
		msg := err.Error()
		if strings.Contains(msg, "file too large") {
			return errormap.Map(errormap.New(400, "file too large", errormap.ErrValidation))
		}
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) DeleteAvatar(c echo.Context) error {
	userID := requestctx.UserID(c.Request().Context())
	if userID == "" {
		return errormap.Map(errormap.ErrUnauthorized)
	}
	res, err := h.service.DeleteAvatar(c.Request().Context(), userID)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Create(c echo.Context) error {
	var req CreateUserRequest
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

func (h *Handler) GetByID(c echo.Context) error {
	res, err := h.service.GetByID(c.Request().Context(), c.Param("id"))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Update(c echo.Context) error {
	var req UpdateUserRequest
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

func (h *Handler) UpdateStatus(c echo.Context) error {
	var req UpdateStatusRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}

	res, err := h.service.UpdateStatus(c.Request().Context(), c.Param("id"), req.IsActive)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) List(c echo.Context) error {
	q := ListUsersQuery{
		Page:      parseIntDefault(c.QueryParam("page"), 1),
		Limit:     parseIntDefault(c.QueryParam("limit"), 10),
		Search:    strings.TrimSpace(c.QueryParam("search")),
		SortBy:    c.QueryParam("sortBy"),
		SortOrder: c.QueryParam("sortOrder"),
		Role:      c.QueryParam("role"),
	}
	if raw := c.QueryParam("isActive"); raw != "" {
		v := raw == "true" || raw == "1"
		q.IsActive = &v
	}

	res, err := h.service.List(c.Request().Context(), q)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ListActive(c echo.Context) error {
	res, err := h.service.ListActive(c.Request().Context())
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
