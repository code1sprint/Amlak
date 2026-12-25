package chat

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/notification"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.uber.org/zap"
)

type Service interface {
	EnsureIndexes(ctx context.Context) error

	ListConversations(ctx context.Context, userID, userRole string) ([]*ConversationResponse, error)
	GetConversation(ctx context.Context, conversationID, userID, userRole string) (*ConversationResponse, error)
	CreateChannel(ctx context.Context, userID, userRole string, req *CreateChannelRequest) (*ConversationResponse, error)
	UpdateChannel(ctx context.Context, channelID, userID, userRole string, req *UpdateChannelRequest) (*ConversationResponse, error)
	DeleteChannel(ctx context.Context, channelID, userID, userRole string) error
	StartDirectChat(ctx context.Context, userID, targetUserID string) (*ConversationResponse, error)

	ListMessages(ctx context.Context, conversationID, userID, userRole, beforeID string, limit int) (*MessageListResponse, error)
	SendMessage(ctx context.Context, conversationID, userID, userRole, userName, userAvatar string, req *SendMessageRequest) (*MessageResponse, error)
	EditMessage(ctx context.Context, messageID, userID, userRole, newContent string) (*MessageResponse, error)
	DeleteMessage(ctx context.Context, messageID, userID, userRole string) error
	ToggleReaction(ctx context.Context, messageID, userID, emoji string) ([]MessageReaction, error)
	MarkAsRead(ctx context.Context, conversationID, userID string) error
	GetTotalUnread(ctx context.Context, userID, userRole string) (int64, error)
	ListColleagues(ctx context.Context, currentUserID string) ([]*ColleagueInfo, error)
}

type service struct {
	repo          Repository
	userSvc       user.Service
	notifySvc     notification.Service
	hub           *Hub
	log           *zap.Logger
}

func NewService(repo Repository, userSvc user.Service, notifySvc notification.Service, hub *Hub, log *zap.Logger) Service {
	return &service{
		repo:      repo,
		userSvc:   userSvc,
		notifySvc: notifySvc,
		hub:       hub,
		log:       log,
	}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) ListConversations(ctx context.Context, userID, userRole string) ([]*ConversationResponse, error) {
	convs, err := s.repo.ListConversationsForUser(ctx, userID, userRole)
	if err != nil {
		return nil, err
	}

	result := make([]*ConversationResponse, 0, len(convs))
	for _, c := range convs {
		res, err := s.toConversationResponse(ctx, c, userID)
		if err != nil {
			continue
		}
		result = append(result, res)
	}
	return result, nil
}

func (s *service) GetConversation(ctx context.Context, conversationID, userID, userRole string) (*ConversationResponse, error) {
	c, err := s.repo.GetConversationByID(ctx, conversationID)
	if err != nil {
		return nil, err
	}

	if !s.canAccessConversation(c, userID, userRole) {
		return nil, errormap.ErrForbidden
	}

	return s.toConversationResponse(ctx, c, userID)
}

func (s *service) CreateChannel(ctx context.Context, userID, userRole string, req *CreateChannelRequest) (*ConversationResponse, error) {
	// Only SUPER_ADMIN and MANAGER can create topic channels
	if userRole != user.RoleSuperAdmin && userRole != user.RoleManager {
		return nil, errormap.ErrForbidden
	}

	c := &Conversation{
		Type:         ConvTypeChannel,
		Title:        strings.TrimSpace(req.Title),
		Topic:        strings.TrimSpace(req.Topic),
		Icon:         strings.TrimSpace(req.Icon),
		AllowedRoles: req.AllowedRoles,
		Participants: []string{userID},
		CreatedBy:    userID,
		IsReadOnly:   req.IsReadOnly,
	}

	if err := s.repo.CreateConversation(ctx, c); err != nil {
		return nil, err
	}

	res, err := s.toConversationResponse(ctx, c, userID)
	if err != nil {
		return nil, err
	}

	s.hub.Broadcast(&WSEvent{
		Type:           EventConversationUpdated,
		ConversationID: c.ID,
		Payload:        res,
	})

	return res, nil
}

func (s *service) UpdateChannel(ctx context.Context, channelID, userID, userRole string, req *UpdateChannelRequest) (*ConversationResponse, error) {
	c, err := s.repo.GetConversationByID(ctx, channelID)
	if err != nil {
		return nil, err
	}

	if c.Type != ConvTypeChannel {
		return nil, errors.New("cannot update direct conversation as channel")
	}

	if userRole != user.RoleSuperAdmin && userRole != user.RoleManager && c.CreatedBy != userID {
		return nil, errormap.ErrForbidden
	}

	c.Title = strings.TrimSpace(req.Title)
	c.Topic = strings.TrimSpace(req.Topic)
	c.Icon = strings.TrimSpace(req.Icon)
	c.AllowedRoles = req.AllowedRoles
	c.IsReadOnly = req.IsReadOnly

	if err := s.repo.UpdateConversation(ctx, c); err != nil {
		return nil, err
	}

	res, err := s.toConversationResponse(ctx, c, userID)
	if err != nil {
		return nil, err
	}

	s.hub.Broadcast(&WSEvent{
		Type:           EventConversationUpdated,
		ConversationID: channelID,
		Payload:        res,
	})

	return res, nil
}

func (s *service) DeleteChannel(ctx context.Context, channelID, userID, userRole string) error {
	c, err := s.repo.GetConversationByID(ctx, channelID)
	if err != nil {
		return err
	}

	if c.Type != ConvTypeChannel {
		return errors.New("cannot delete direct conversation as channel")
	}

	if c.CreatedBy != userID && userRole != user.RoleSuperAdmin && userRole != user.RoleManager {
		return errormap.ErrForbidden
	}

	if err := s.repo.DeleteConversation(ctx, channelID); err != nil {
		return err
	}

	if s.hub != nil {
		s.hub.Broadcast(&WSEvent{
			Type:           EventConversationDeleted,
			ConversationID: channelID,
			Payload: map[string]interface{}{
				"conversationId": channelID,
			},
		})
	}

	return nil
}

func (s *service) StartDirectChat(ctx context.Context, userID, targetUserID string) (*ConversationResponse, error) {
	if userID == targetUserID {
		return nil, errors.New("cannot start chat with yourself")
	}

	// Verify target user exists
	targetUser, err := s.userSvc.GetByID(ctx, targetUserID)
	if err != nil {
		return nil, fmt.Errorf("target user not found: %w", err)
	}

	// Check if direct chat already exists
	existing, err := s.repo.FindDirectConversation(ctx, userID, targetUserID)
	if err == nil && existing != nil {
		return s.toConversationResponse(ctx, existing, userID)
	}

	currentUser, err := s.userSvc.GetByID(ctx, userID)
	if err != nil {
		return nil, err
	}

	title := fmt.Sprintf("%s و %s", currentUser.Name, targetUser.Name)
	c := &Conversation{
		Type:         ConvTypeDirect,
		Title:        title,
		Participants: []string{userID, targetUserID},
		CreatedBy:    userID,
		IsReadOnly:   false,
	}

	if err := s.repo.CreateConversation(ctx, c); err != nil {
		return nil, err
	}

	res, err := s.toConversationResponse(ctx, c, userID)
	if err != nil {
		return nil, err
	}

	s.hub.Broadcast(&WSEvent{
		Type:           EventConversationUpdated,
		ConversationID: c.ID,
		Payload:        res,
	})

	return res, nil
}

func (s *service) ListMessages(ctx context.Context, conversationID, userID, userRole, beforeID string, limit int) (*MessageListResponse, error) {
	c, err := s.repo.GetConversationByID(ctx, conversationID)
	if err != nil {
		return nil, err
	}

	if !s.canAccessConversation(c, userID, userRole) {
		return nil, errormap.ErrForbidden
	}

	items, hasMore, err := s.repo.ListMessages(ctx, conversationID, beforeID, limit)
	if err != nil {
		return nil, err
	}

	var nextCursor string
	if len(items) > 0 && hasMore {
		nextCursor = items[0].ID
	}

	msgs := make([]*MessageResponse, 0, len(items))
	for _, m := range items {
		msgs = append(msgs, s.toMessageResponse(m))
	}

	// Mark messages as read asynchronously or right away
	_ = s.repo.MarkMessagesAsRead(ctx, conversationID, userID)

	return &MessageListResponse{
		Messages:   msgs,
		NextCursor: nextCursor,
		HasMore:    hasMore,
	}, nil
}

func (s *service) SendMessage(ctx context.Context, conversationID, userID, userRole, userName, userAvatar string, req *SendMessageRequest) (*MessageResponse, error) {
	c, err := s.repo.GetConversationByID(ctx, conversationID)
	if err != nil {
		return nil, err
	}

	if !s.canAccessConversation(c, userID, userRole) {
		return nil, errormap.ErrForbidden
	}

	if c.IsReadOnly && userRole != user.RoleSuperAdmin && userRole != user.RoleManager && c.CreatedBy != userID {
		return nil, errors.New("this channel is read-only for members")
	}

	deliveredBy := []string{userID}
	if s.hub != nil {
		for _, pID := range c.Participants {
			if pID != userID && s.hub.IsUserOnline(pID) {
				deliveredBy = append(deliveredBy, pID)
			}
		}
	}

	msg := &Message{
		ConversationID: conversationID,
		SenderID:       userID,
		SenderName:     userName,
		SenderRole:     userRole,
		SenderAvatar:   userAvatar,
		Type:           req.Type,
		Content:        strings.TrimSpace(req.Content),
		Metadata:       req.Metadata,
		ReadBy:         []string{userID},
		DeliveredBy:    deliveredBy,
	}

	if strings.TrimSpace(req.ReplyToMessageID) != "" {
		replied, err := s.repo.GetMessageByID(ctx, strings.TrimSpace(req.ReplyToMessageID))
		if err == nil && replied != nil {
			contentPreview := replied.Content
			if replied.IsDeleted {
				contentPreview = "این پیام حذف شده است"
			} else if replied.Type == MsgTypeVoice {
				contentPreview = "پیام صوتی 🎙️"
			} else if replied.Type == MsgTypeImage {
				contentPreview = "تصویر 🖼️"
			} else if replied.Type == MsgTypePropertyCard {
				contentPreview = "کارت ملک 🏢"
			} else if replied.Type == MsgTypeFile {
				contentPreview = "فایل پیوست 📎"
			}
			if len(contentPreview) > 100 {
				contentPreview = contentPreview[:100] + "..."
			}
			msg.ReplyTo = &ReplyToInfo{
				ID:         replied.ID,
				SenderID:   replied.SenderID,
				SenderName: replied.SenderName,
				Type:       replied.Type,
				Content:    contentPreview,
			}
		}
	}

	if err := s.repo.CreateMessage(ctx, msg); err != nil {
		return nil, err
	}

	resp := s.toMessageResponse(msg)

	// Broadcast via WebSocket
	var targetIDs []string
	if c.Type == ConvTypeDirect {
		targetIDs = c.Participants
	}

	s.hub.Broadcast(&WSEvent{
		Type:           EventNewMessage,
		ConversationID: conversationID,
		TargetUserIDs:  targetIDs,
		Payload:        resp,
	})

	// Queue notification for offline participants (or participants not active)
	if s.notifySvc != nil {
		contentPreview := msg.Content
		if msg.Type == MsgTypeVoice {
			contentPreview = "پیام صوتی جدید"
		} else if msg.Type == MsgTypeImage {
			contentPreview = "تصویر جدید"
		} else if msg.Type == MsgTypePropertyCard {
			contentPreview = "کارت ملک ارسال شد"
		}

		for _, pID := range c.Participants {
			if pID != userID && !s.hub.IsUserOnline(pID) {
				title := fmt.Sprintf("پیام جدید از %s", userName)
				if c.Type == ConvTypeChannel {
					title = fmt.Sprintf("%s (%s)", c.Title, userName)
				}
				_ = s.notifySvc.Emit(ctx, notification.Event{
					Type:        notification.TypeChatMessage,
					Priority:    notification.PriorityNormal,
					Title:       title,
					Body:        contentPreview,
					EntityType:  "CHAT",
					EntityID:    conversationID,
					Href:        "/chat",
					ActorUserID: userID,
					Recipients:  []string{pID},
					DedupeKey:   fmt.Sprintf("chat:%s:%s:%s", conversationID, msg.ID, pID),
				})
			}
		}
	}

	return resp, nil
}

func (s *service) EditMessage(ctx context.Context, messageID, userID, userRole, newContent string) (*MessageResponse, error) {
	m, err := s.repo.GetMessageByID(ctx, messageID)
	if err != nil {
		return nil, err
	}

	if m.IsDeleted {
		return nil, errors.New("cannot edit a deleted message")
	}

	if m.SenderID != userID {
		return nil, errormap.ErrForbidden
	}

	newContent = strings.TrimSpace(newContent)
	if newContent == "" {
		return nil, errors.New("content cannot be empty")
	}

	if err := s.repo.UpdateMessageContent(ctx, messageID, newContent); err != nil {
		return nil, err
	}

	m.Content = newContent
	m.IsEdited = true
	m.UpdatedAt = time.Now().UTC()

	resp := s.toMessageResponse(m)

	c, _ := s.repo.GetConversationByID(ctx, m.ConversationID)
	var targetIDs []string
	if c != nil && c.Type == ConvTypeDirect {
		targetIDs = c.Participants
	}

	s.hub.Broadcast(&WSEvent{
		Type:           EventMessageEdited,
		ConversationID: m.ConversationID,
		TargetUserIDs:  targetIDs,
		Payload:        resp,
	})

	return resp, nil
}

func (s *service) DeleteMessage(ctx context.Context, messageID, userID, userRole string) error {
	m, err := s.repo.GetMessageByID(ctx, messageID)
	if err != nil {
		return err
	}

	if m.IsDeleted {
		return nil
	}

	if m.SenderID != userID && userRole != user.RoleSuperAdmin && userRole != user.RoleManager {
		return errormap.ErrForbidden
	}

	if err := s.repo.SoftDeleteMessage(ctx, messageID); err != nil {
		return err
	}

	c, _ := s.repo.GetConversationByID(ctx, m.ConversationID)
	var targetIDs []string
	if c != nil && c.Type == ConvTypeDirect {
		targetIDs = c.Participants
	}

	s.hub.Broadcast(&WSEvent{
		Type:           EventMessageDeleted,
		ConversationID: m.ConversationID,
		TargetUserIDs:  targetIDs,
		Payload: map[string]interface{}{
			"messageId":      messageID,
			"conversationId": m.ConversationID,
		},
	})

	return nil
}

func (s *service) ToggleReaction(ctx context.Context, messageID, userID, emoji string) ([]MessageReaction, error) {
	m, err := s.repo.GetMessageByID(ctx, messageID)
	if err != nil {
		return nil, err
	}
	if m.IsDeleted {
		return nil, errors.New("cannot react to a deleted message")
	}

	reactions, err := s.repo.ToggleReaction(ctx, messageID, userID, emoji)
	if err != nil {
		return nil, err
	}

	c, _ := s.repo.GetConversationByID(ctx, m.ConversationID)
	var targetIDs []string
	if c != nil && c.Type == ConvTypeDirect {
		targetIDs = c.Participants
	}

	s.hub.Broadcast(&WSEvent{
		Type:           EventMessageReaction,
		ConversationID: m.ConversationID,
		TargetUserIDs:  targetIDs,
		Payload: map[string]interface{}{
			"messageId":      messageID,
			"conversationId": m.ConversationID,
			"reactions":      reactions,
		},
	})

	return reactions, nil
}

func (s *service) MarkAsRead(ctx context.Context, conversationID, userID string) error {
	if err := s.repo.MarkMessagesAsRead(ctx, conversationID, userID); err != nil {
		return err
	}
	s.hub.Broadcast(&WSEvent{
		Type:           EventMessagesRead,
		ConversationID: conversationID,
		Payload: map[string]interface{}{
			"conversationId": conversationID,
			"readBy":         userID,
		},
	})
	return nil
}

func (s *service) GetTotalUnread(ctx context.Context, userID, userRole string) (int64, error) {
	return s.repo.CountTotalUnread(ctx, userID, userRole)
}

func (s *service) ListColleagues(ctx context.Context, currentUserID string) ([]*ColleagueInfo, error) {
	users, err := s.userSvc.ListActive(ctx)
	if err != nil {
		return nil, err
	}

	result := make([]*ColleagueInfo, 0, len(users))
	for _, u := range users {
		if u.ID == currentUserID {
			continue
		}
		result = append(result, &ColleagueInfo{
			ID:       u.ID,
			FullName: u.Name,
			Role:     u.Role,
			Avatar:   u.Avatar,
			IsOnline: s.hub.IsUserOnline(u.ID),
		})
	}
	return result, nil
}

func (s *service) canAccessConversation(c *Conversation, userID, userRole string) bool {
	if c.Type == ConvTypeDirect {
		for _, p := range c.Participants {
			if p == userID {
				return true
			}
		}
		return false
	}

	if userRole == user.RoleSuperAdmin {
		return true
	}

	if len(c.AllowedRoles) == 0 {
		return true
	}

	for _, r := range c.AllowedRoles {
		if r == userRole {
			return true
		}
	}

	for _, u := range c.AllowedUserIDs {
		if u == userID {
			return true
		}
	}

	for _, p := range c.Participants {
		if p == userID {
			return true
		}
	}

	return false
}

func (s *service) toConversationResponse(ctx context.Context, c *Conversation, userID string) (*ConversationResponse, error) {
	unread, _ := s.repo.CountUnread(ctx, c.ID, userID)

	res := &ConversationResponse{
		ID:           c.ID,
		Type:         c.Type,
		Title:        c.Title,
		Topic:        c.Topic,
		Icon:         c.Icon,
		AllowedRoles: c.AllowedRoles,
		Participants: c.Participants,
		CreatedBy:    c.CreatedBy,
		IsReadOnly:   c.IsReadOnly,
		LastMessage:  c.LastMessage,
		UnreadCount:  unread,
		CreatedAt:    c.CreatedAt,
		UpdatedAt:    c.UpdatedAt,
	}

	if c.Type == ConvTypeDirect {
		for _, pID := range c.Participants {
			if pID != userID {
				u, err := s.userSvc.GetByID(ctx, pID)
				if err == nil {
					res.TargetUser = &ColleagueInfo{
						ID:       u.ID,
						FullName: u.Name,
						Role:     u.Role,
						Avatar:   u.Avatar,
						IsOnline: s.hub.IsUserOnline(u.ID),
					}
					res.Title = u.Name
				}
				break
			}
		}
	}

	return res, nil
}

func (s *service) toMessageResponse(m *Message) *MessageResponse {
	return &MessageResponse{
		ID:             m.ID,
		ConversationID: m.ConversationID,
		SenderID:       m.SenderID,
		SenderName:     m.SenderName,
		SenderRole:     m.SenderRole,
		SenderAvatar:   m.SenderAvatar,
		Type:           m.Type,
		Content:        m.Content,
		Metadata:       m.Metadata,
		ReadBy:         m.ReadBy,
		DeliveredBy:    m.DeliveredBy,
		ReplyTo:        m.ReplyTo,
		Reactions:      m.Reactions,
		IsDeleted:      m.IsDeleted,
		IsEdited:       m.IsEdited,
		CreatedAt:      m.CreatedAt,
	}
}
