package chat

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"github.com/soheil/amlak/backend/pkg/storage"
	"go.uber.org/zap"
)

type Handler struct {
	svc     Service
	userSvc user.Service
	hub     *Hub
	store   storage.Store
	log     *zap.Logger
}

func NewHandler(svc Service, userSvc user.Service, hub *Hub, store storage.Store, log *zap.Logger) *Handler {
	return &Handler{
		svc:     svc,
		userSvc: userSvc,
		hub:     hub,
		store:   store,
		log:     log,
	}
}

func (h *Handler) RegisterRoutes(g *echo.Group) {
	g.GET("/conversations", h.ListConversations)
	g.GET("/conversations/:id", h.GetConversation)
	g.POST("/channels", h.CreateChannel)
	g.PUT("/channels/:id", h.UpdateChannel)
	g.DELETE("/channels/:id", h.DeleteChannel)
	g.POST("/direct", h.StartDirectChat)
	g.GET("/conversations/:id/messages", h.ListMessages)
	g.POST("/conversations/:id/messages", h.SendMessage)
	g.POST("/conversations/:id/read", h.MarkAsRead)
	g.GET("/unread", h.GetTotalUnread)
	g.GET("/colleagues", h.ListColleagues)
	g.POST("/upload", h.UploadAttachment)
	g.PUT("/messages/:id", h.EditMessage)
	g.DELETE("/messages/:id", h.DeleteMessage)
	g.POST("/messages/:id/reactions", h.ToggleReaction)
}

func (h *Handler) ListConversations(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	userRole := requestctx.UserRole(ctx)

	list, err := h.svc.ListConversations(ctx, userID, userRole)
	if err != nil {
		return echo.NewHTTPError(http.StatusInternalServerError, err.Error())
	}
	return c.JSON(http.StatusOK, list)
}

func (h *Handler) GetConversation(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	userRole := requestctx.UserRole(ctx)
	id := c.Param("id")

	res, err := h.svc.GetConversation(ctx, id, userID, userRole)
	if err != nil {
		return echo.NewHTTPError(http.StatusNotFound, err.Error())
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) CreateChannel(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	userRole := requestctx.UserRole(ctx)

	var req CreateChannelRequest
	if err := c.Bind(&req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, "اطلاعات ورودی نامعتبر است")
	}

	res, err := h.svc.CreateChannel(ctx, userID, userRole, &req)
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) UpdateChannel(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	userRole := requestctx.UserRole(ctx)
	id := c.Param("id")

	var req UpdateChannelRequest
	if err := c.Bind(&req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, "اطلاعات ورودی نامعتبر است")
	}

	res, err := h.svc.UpdateChannel(ctx, id, userID, userRole, &req)
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) DeleteChannel(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	userRole := requestctx.UserRole(ctx)
	id := c.Param("id")

	if err := h.svc.DeleteChannel(ctx, id, userID, userRole); err != nil {
		if errors.Is(err, errormap.ErrForbidden) {
			return echo.NewHTTPError(http.StatusForbidden, "فقط سازنده کانال یا مدیر ارشد مجاز به حذف کانال است")
		}
		if errors.Is(err, errormap.ErrNotFound) {
			return echo.NewHTTPError(http.StatusNotFound, "کانال مورد نظر یافت نشد")
		}
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) StartDirectChat(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)

	var req StartDirectChatRequest
	if err := c.Bind(&req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, "اطلاعات ورودی نامعتبر است")
	}

	res, err := h.svc.StartDirectChat(ctx, userID, req.TargetUserID)
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) ListMessages(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	userRole := requestctx.UserRole(ctx)
	id := c.Param("id")
	beforeID := c.QueryParam("before")
	limit, _ := strconv.Atoi(c.QueryParam("limit"))

	res, err := h.svc.ListMessages(ctx, id, userID, userRole, beforeID, limit)
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) SendMessage(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	userRole := requestctx.UserRole(ctx)
	id := c.Param("id")

	var req SendMessageRequest
	if err := c.Bind(&req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, "اطلاعات ورودی نامعتبر است")
	}

	userName := "همکار"
	userAvatar := ""
	if u, err := h.userSvc.GetByID(ctx, userID); err == nil && u != nil {
		userName = u.Name
		userAvatar = u.Avatar
	}

	res, err := h.svc.SendMessage(ctx, id, userID, userRole, userName, userAvatar, &req)
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) MarkAsRead(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	id := c.Param("id")

	if err := h.svc.MarkAsRead(ctx, id, userID); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) GetTotalUnread(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	userRole := requestctx.UserRole(ctx)

	count, err := h.svc.GetTotalUnread(ctx, userID, userRole)
	if err != nil {
		return echo.NewHTTPError(http.StatusInternalServerError, err.Error())
	}
	return c.JSON(http.StatusOK, map[string]int64{"unreadCount": count})
}

func (h *Handler) ListColleagues(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)

	list, err := h.svc.ListColleagues(ctx, userID)
	if err != nil {
		return echo.NewHTTPError(http.StatusInternalServerError, err.Error())
	}
	return c.JSON(http.StatusOK, list)
}

func (h *Handler) EditMessage(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	userRole := requestctx.UserRole(ctx)
	msgID := c.Param("id")

	var req EditMessageRequest
	if err := c.Bind(&req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, "درخواست نامعتبر است")
	}

	resp, err := h.svc.EditMessage(ctx, msgID, userID, userRole, req.Content)
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return c.JSON(http.StatusOK, resp)
}

func (h *Handler) DeleteMessage(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	userRole := requestctx.UserRole(ctx)
	msgID := c.Param("id")

	if err := h.svc.DeleteMessage(ctx, msgID, userID, userRole); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) ToggleReaction(c echo.Context) error {
	ctx := c.Request().Context()
	userID := requestctx.UserID(ctx)
	msgID := c.Param("id")

	var req ToggleReactionRequest
	if err := c.Bind(&req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, "درخواست نامعتبر است")
	}

	reactions, err := h.svc.ToggleReaction(ctx, msgID, userID, req.Emoji)
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}
	return c.JSON(http.StatusOK, reactions)
}

func (h *Handler) UploadAttachment(c echo.Context) error {
	file, err := c.FormFile("file")
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, "فایل ارسالی نامعتبر است")
	}

	conversationID := c.FormValue("conversationId")
	if conversationID == "" {
		conversationID = "general"
	}

	src, err := file.Open()
	if err != nil {
		return echo.NewHTTPError(http.StatusInternalServerError, "خطا در خواندن فایل")
	}
	defer src.Close()

	res, err := h.store.SaveChatFile(conversationID, file.Filename, src)
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, fmt.Sprintf("خطا در پردازش و ذخیره فایل: %v", err))
	}

	duration, _ := strconv.ParseFloat(c.FormValue("duration"), 64)

	return c.JSON(http.StatusOK, UploadResponse{
		FileURL:  res.URL,
		FileName: file.Filename,
		FileSize: res.Size,
		MimeType: res.MIME,
		Duration: duration,
	})
}
