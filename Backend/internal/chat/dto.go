package chat

import "time"

type CreateChannelRequest struct {
	Title        string   `json:"title" validate:"required,min=2,max=100"`
	Topic        string   `json:"topic" validate:"max=2000"`
	Icon         string   `json:"icon" validate:"max=50"`
	AllowedRoles []string `json:"allowedRoles" validate:"required,min=1"`
	IsReadOnly   bool     `json:"isReadOnly"`
}

type UpdateChannelRequest struct {
	Title        string   `json:"title" validate:"required,min=2,max=100"`
	Topic        string   `json:"topic" validate:"max=2000"`
	Icon         string   `json:"icon" validate:"max=50"`
	AllowedRoles []string `json:"allowedRoles" validate:"required,min=1"`
	IsReadOnly   bool     `json:"isReadOnly"`
}

type StartDirectChatRequest struct {
	TargetUserID string `json:"targetUserId" validate:"required"`
}

type SendMessageRequest struct {
	Type             string          `json:"type" validate:"required,oneof=TEXT IMAGE VOICE FILE PROPERTY_CARD"`
	Content          string          `json:"content" validate:"max=4000"`
	Metadata         MessageMetadata `json:"metadata"`
	ReplyToMessageID string          `json:"replyToMessageId,omitempty"`
}

type EditMessageRequest struct {
	Content string `json:"content" validate:"required,min=1,max=4000"`
}

type ToggleReactionRequest struct {
	Emoji string `json:"emoji" validate:"required,min=1,max=10"`
}

type ConversationResponse struct {
	ID             string           `json:"id"`
	Type           string           `json:"type"`
	Title          string           `json:"title"`
	Topic          string           `json:"topic,omitempty"`
	Icon           string           `json:"icon,omitempty"`
	AllowedRoles   []string         `json:"allowedRoles,omitempty"`
	Participants   []string         `json:"participants"`
	CreatedBy      string           `json:"createdBy"`
	IsReadOnly     bool             `json:"isReadOnly"`
	LastMessage    *LastMessageInfo `json:"lastMessage,omitempty"`
	UnreadCount    int64            `json:"unreadCount"`
	TargetUser     *ColleagueInfo   `json:"targetUser,omitempty"` // For DIRECT chats
	CreatedAt      time.Time        `json:"createdAt"`
	UpdatedAt      time.Time        `json:"updatedAt"`
}

type ColleagueInfo struct {
	ID       string `json:"id"`
	FullName string `json:"fullName"`
	Role     string `json:"role"`
	Avatar   string `json:"avatar,omitempty"`
	IsOnline bool   `json:"isOnline"`
}

type MessageResponse struct {
	ID             string          `json:"id"`
	ConversationID string          `json:"conversationId"`
	SenderID       string          `json:"senderId"`
	SenderName     string          `json:"senderName"`
	SenderRole     string          `json:"senderRole"`
	SenderAvatar   string          `json:"senderAvatar,omitempty"`
	Type           string          `json:"type"`
	Content        string          `json:"content"`
	Metadata       MessageMetadata `json:"metadata,omitempty"`
	ReadBy         []string          `json:"readBy"`
	DeliveredBy    []string          `json:"deliveredBy,omitempty"`
	ReplyTo        *ReplyToInfo      `json:"replyTo,omitempty"`
	Reactions      []MessageReaction `json:"reactions,omitempty"`
	IsDeleted      bool              `json:"isDeleted"`
	IsEdited       bool            `json:"isEdited"`
	CreatedAt      time.Time       `json:"createdAt"`
}

type MessageListResponse struct {
	Messages   []*MessageResponse `json:"messages"`
	NextCursor string             `json:"nextCursor,omitempty"`
	HasMore    bool               `json:"hasMore"`
}

type UploadResponse struct {
	FileURL  string  `json:"fileUrl"`
	FileName string  `json:"fileName"`
	FileSize int64   `json:"fileSize"`
	MimeType string  `json:"mimeType"`
	Duration float64 `json:"duration,omitempty"`
}
