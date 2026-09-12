package landing

import (
	"io"
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/storage"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) Get(c echo.Context) error {
	res, err := h.service.Get(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Update(c echo.Context) error {
	var req UpdateLandingRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	res, err := h.service.Update(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) UploadMedia(c echo.Context) error {
	kind := strings.TrimSpace(c.FormValue("kind"))
	if kind == "" {
		kind = strings.TrimSpace(c.QueryParam("kind"))
	}

	file, err := c.FormFile("file")
	if err != nil {
		return errormap.Map(errormap.New(400, "file is required (multipart field: file)", errormap.ErrValidation))
	}

	ct := file.Header.Get("Content-Type")
	if storage.ExtFromContentType(ct) == "" {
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

	res, err := h.service.UploadMedia(c.Request().Context(), kind, ct, io.Reader(src))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}
