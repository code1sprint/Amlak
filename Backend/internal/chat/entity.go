package chat

import (
	"time"
)

const (
	ConvTypeDirect  = "DIRECT"
	ConvTypeChannel = "CHANNEL"

	MsgTypeText         = "TEXT"
	MsgTypeImage        = "IMAGE"
	MsgTypeVoice        = "VOICE"
	MsgTypeFile         = "FILE"
	MsgTypePropertyCard = "PROPERTY_CARD"
)

type MessageMetadata struct {
	PropertyID    string  `bson:"property_id,omitempty" json:"propertyId,omitempty"`
	PropertyCode  string  `bson:"property_code,omitempty" json:"propertyCode,omitempty"`
	PropertyTitle string  `bson:"property_title,omitempty" json:"propertyTitle,omitempty"`
	PropertyPrice int64   `bson:"property_price,omitempty" json:"propertyPrice,omitempty"`
	PropertyImage string  `bson:"property_image,omitempty" json:"propertyImage,omitempty"`
	FileURL       string  `bson:"file_url,omitempty" json:"fileUrl,omitempty"`
	FileName      string  `bson:"file_name,omitempty" json:"fileName,omitempty"`
	FileSize      int64   `bson:"file_size,omitempty" json:"fileSize,omitempty"`
	Duration      float64 `bson:"duration,omitempty" json:"duration,omitempty"` // For audio in seconds
	MimeType      string  `bson:"mime_type,omitempty" json:"mimeType,omitempty"`
}

type LastMessageInfo struct {
	ID        string    `bson:"id" json:"id"`
	SenderID  string    `bson:"sender_id" json:"senderId"`
	Type      string    `bson:"type" json:"type"`
	Content   string    `bson:"content" json:"content"`
	CreatedAt time.Time `bson:"created_at" json:"createdAt"`
}

type Conversation struct {
	ID             string           `bson:"_id,omitempty" json:"id"`
	Type           string           `bson:"type" json:"type"` // DIRECT or CHANNEL
	Title          string           `bson:"title" json:"title"`
	Topic          string           `bson:"topic,omitempty" json:"topic,omitempty"`
	Icon           string           `bson:"icon,omitempty" json:"icon,omitempty"`
	AllowedRoles   []string         `bson:"allowed_roles,omitempty" json:"allowedRoles,omitempty"`
	AllowedUserIDs []string         `bson:"allowed_user_ids,omitempty" json:"allowedUserIds,omitempty"`
	Participants   []string         `bson:"participants" json:"participants"` // User IDs
	CreatedBy      string           `bson:"created_by" json:"createdBy"`
	IsReadOnly     bool             `bson:"is_read_only" json:"isReadOnly"`
	LastMessage    *LastMessageInfo `bson:"last_message,omitempty" json:"lastMessage,omitempty"`
	CreatedAt      time.Time        `bson:"created_at" json:"createdAt"`
	UpdatedAt      time.Time        `bson:"updated_at" json:"updatedAt"`
}

type ReplyToInfo struct {
	ID         string `bson:"id" json:"id"`
	SenderID   string `bson:"sender_id" json:"senderId"`
	SenderName string `bson:"sender_name" json:"senderName"`
	Type       string `bson:"type" json:"type"`
	Content    string `bson:"content" json:"content"`
}

type MessageReaction struct {
	Emoji   string   `bson:"emoji" json:"emoji"`
	UserIDs []string `bson:"user_ids" json:"userIds"`
}

type Message struct {
	ID             string            `bson:"_id,omitempty" json:"id"`
	ConversationID string            `bson:"conversation_id" json:"conversationId"`
	SenderID       string            `bson:"sender_id" json:"senderId"`
	SenderName     string            `bson:"sender_name" json:"senderName"`
	SenderRole     string            `bson:"sender_role" json:"senderRole"`
	SenderAvatar   string            `bson:"sender_avatar,omitempty" json:"senderAvatar,omitempty"`
	Type           string            `bson:"type" json:"type"`
	Content        string            `bson:"content" json:"content"`
	Metadata       MessageMetadata   `bson:"metadata,omitempty" json:"metadata,omitempty"`
	ReadBy         []string          `bson:"read_by" json:"readBy"`
	DeliveredBy    []string          `bson:"delivered_by,omitempty" json:"deliveredBy,omitempty"`
	ReplyTo        *ReplyToInfo      `bson:"reply_to,omitempty" json:"replyTo,omitempty"`
	Reactions      []MessageReaction `bson:"reactions,omitempty" json:"reactions,omitempty"`
	IsDeleted      bool              `bson:"is_deleted" json:"isDeleted"`
	IsEdited       bool              `bson:"is_edited" json:"isEdited"`
	CreatedAt      time.Time         `bson:"created_at" json:"createdAt"`
	UpdatedAt      time.Time         `bson:"updated_at" json:"updatedAt"`
}
