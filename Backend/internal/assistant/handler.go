package assistant

import (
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

func (h *Handler) CreateThread(c echo.Context) error {
	var req CreateThreadRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.CreateThread(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) ListThreads(c echo.Context) error {
	res, err := h.service.ListThreads(c.Request().Context())
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ListMessages(c echo.Context) error {
	res, err := h.service.ListMessages(c.Request().Context(), c.Param("id"))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) SendMessage(c echo.Context) error {
	var req SendMessageRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.SendMessage(c.Request().Context(), c.Param("id"), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) TranscribeAudio(c echo.Context) error {
	var req TranscribeAudioRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.TranscribeAudio(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) SynthesizeSpeech(c echo.Context) error {
	var req SynthesizeSpeechRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	accept := c.Request().Header.Get("Accept")
	if strings.Contains(accept, "audio/") {
		raw, err := h.service.SynthesizeSpeechRaw(c.Request().Context(), req)
		if err != nil {
			return errormap.Map(err)
		}
		return c.Blob(http.StatusOK, "audio/mpeg", raw)
	}
	res, err := h.service.SynthesizeSpeech(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}
