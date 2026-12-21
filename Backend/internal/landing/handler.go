package landing

import (
	"io"
	"net/http"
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

func (h *Handler) Get(c echo.Context) error {
	var (
		res *LandingResponse
		err error
	)
	if c.QueryParam("raw") == "1" {
		res, err = h.service.GetRaw(c.Request().Context())
	} else {
		res, err = h.service.Get(c.Request().Context())
	}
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
	mediaID := strings.TrimSpace(c.FormValue("id"))
	if mediaID == "" {
		mediaID = strings.TrimSpace(c.QueryParam("id"))
	}

	file, err := c.FormFile("file")
	if err != nil {
		return errormap.Map(errormap.New(400, "file is required (multipart field: file)", errormap.ErrValidation))
	}

	src, err := file.Open()
	if err != nil {
		return errormap.Map(err)
	}
	defer src.Close()

	res, err := h.service.UploadMedia(c.Request().Context(), kind, mediaID, file.Header.Get("Content-Type"), io.Reader(src))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}
