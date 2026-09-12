package agency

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
	var req UpdateAgencyRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.Update(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) UploadLogo(c echo.Context) error {
	variant := strings.TrimSpace(c.FormValue("variant"))
	if variant == "" {
		variant = strings.TrimSpace(c.QueryParam("variant"))
	}
	if variant == "" {
		return errormap.Map(errormap.New(400, "variant is required (light or dark)", errormap.ErrValidation))
	}

	file, err := c.FormFile("logo")
	if err != nil {
		return errormap.Map(errormap.New(400, "logo file is required (multipart field: logo)", errormap.ErrValidation))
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

	res, err := h.service.UploadLogo(c.Request().Context(), variant, ct, io.Reader(src))
	if err != nil {
		msg := err.Error()
		if strings.Contains(msg, "file too large") {
			return errormap.Map(errormap.New(400, "file too large", errormap.ErrValidation))
		}
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}
