package chat

import (
	"context"
	"errors"
	"time"

	"github.com/soheil/amlak/backend/pkg/database"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

const (
	conversationsCollection = "chat_conversations"
	messagesCollection      = "chat_messages"
)

type Repository interface {
	EnsureIndexes(ctx context.Context) error

	CreateConversation(ctx context.Context, c *Conversation) error
	UpdateConversation(ctx context.Context, c *Conversation) error
	DeleteConversation(ctx context.Context, id string) error
	GetConversationByID(ctx context.Context, id string) (*Conversation, error)
	FindDirectConversation(ctx context.Context, user1, user2 string) (*Conversation, error)
	ListConversationsForUser(ctx context.Context, userID, userRole string) ([]*Conversation, error)

	CreateMessage(ctx context.Context, m *Message) error
	GetMessageByID(ctx context.Context, id string) (*Message, error)
	ListMessages(ctx context.Context, conversationID string, beforeID string, limit int) ([]*Message, bool, error)
	CountUnread(ctx context.Context, conversationID, userID string) (int64, error)
	CountTotalUnread(ctx context.Context, userID, userRole string) (int64, error)
	MarkMessagesAsRead(ctx context.Context, conversationID, userID string) error
	UpdateMessageContent(ctx context.Context, messageID, content string) error
	SoftDeleteMessage(ctx context.Context, messageID string) error
	ToggleReaction(ctx context.Context, messageID, userID, emoji string) ([]MessageReaction, error)
}

type mongoRepository struct {
	conversations *mongo.Collection
	messages      *mongo.Collection
}

func NewRepository(db *database.Mongo) Repository {
	return &mongoRepository{
		conversations: db.Collection(conversationsCollection),
		messages:      db.Collection(messagesCollection),
	}
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	convIndexes := []mongo.IndexModel{
		{
			Keys: bson.D{
				{Key: "type", Value: 1},
				{Key: "participants", Value: 1},
			},
		},
		{
			Keys: bson.D{
				{Key: "allowed_roles", Value: 1},
			},
		},
		{
			Keys: bson.D{
				{Key: "updated_at", Value: -1},
			},
		},
	}
	if _, err := r.conversations.Indexes().CreateMany(ctx, convIndexes); err != nil {
		return err
	}

	msgIndexes := []mongo.IndexModel{
		{
			Keys: bson.D{
				{Key: "conversation_id", Value: 1},
				{Key: "created_at", Value: -1},
			},
		},
		{
			Keys: bson.D{
				{Key: "read_by", Value: 1},
			},
		},
	}
	_, err := r.messages.Indexes().CreateMany(ctx, msgIndexes)
	return err
}

func (r *mongoRepository) CreateConversation(ctx context.Context, c *Conversation) error {
	c.CreatedAt = time.Now().UTC()
	c.UpdatedAt = c.CreatedAt
	res, err := r.conversations.InsertOne(ctx, c)
	if err != nil {
		return err
	}
	if oid, ok := res.InsertedID.(primitive.ObjectID); ok {
		c.ID = oid.Hex()
	}
	return nil
}

func (r *mongoRepository) UpdateConversation(ctx context.Context, c *Conversation) error {
	oid, err := primitive.ObjectIDFromHex(c.ID)
	if err != nil {
		return errormap.ErrBadRequest
	}
	c.UpdatedAt = time.Now().UTC()

	update := bson.M{
		"$set": bson.M{
			"title":            c.Title,
			"topic":            c.Topic,
			"icon":             c.Icon,
			"allowed_roles":    c.AllowedRoles,
			"allowed_user_ids": c.AllowedUserIDs,
			"participants":     c.Participants,
			"is_read_only":     c.IsReadOnly,
			"last_message":     c.LastMessage,
			"updated_at":       c.UpdatedAt,
		},
	}
	res, err := r.conversations.UpdateOne(ctx, bson.M{"_id": oid}, update)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) DeleteConversation(ctx context.Context, id string) error {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errormap.ErrBadRequest
	}
	if _, err := r.messages.DeleteMany(ctx, bson.M{"conversation_id": id}); err != nil {
		return err
	}
	res, err := r.conversations.DeleteOne(ctx, bson.M{"_id": oid})
	if err != nil {
		return err
	}
	if res.DeletedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) GetConversationByID(ctx context.Context, id string) (*Conversation, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrBadRequest
	}
	var c Conversation
	if err := r.conversations.FindOne(ctx, bson.M{"_id": oid}).Decode(&c); err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return &c, nil
}

func (r *mongoRepository) FindDirectConversation(ctx context.Context, user1, user2 string) (*Conversation, error) {
	filter := bson.M{
		"type": ConvTypeDirect,
		"participants": bson.M{
			"$all": []string{user1, user2},
			"$size": 2,
		},
	}
	var c Conversation
	if err := r.conversations.FindOne(ctx, filter).Decode(&c); err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return &c, nil
}

func (r *mongoRepository) ListConversationsForUser(ctx context.Context, userID, userRole string) ([]*Conversation, error) {
	// A user can see:
	// 1. Direct chats where they are in participants
	// 2. Channels where allowed_roles contains their role OR allowed_roles is empty OR allowed_user_ids contains their userID OR participants contains their userID
	filter := bson.M{
		"$or": []bson.M{
			{
				"type":         ConvTypeDirect,
				"participants": userID,
			},
			{
				"type": ConvTypeChannel,
				"$or": []bson.M{
					{"allowed_roles": userRole},
					{"allowed_roles": bson.M{"$size": 0}},
					{"allowed_user_ids": userID},
					{"participants": userID},
				},
			},
		},
	}

	opts := options.Find().SetSort(bson.D{{Key: "updated_at", Value: -1}})
	cur, err := r.conversations.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	list := make([]*Conversation, 0)
	for cur.Next(ctx) {
		var c Conversation
		if err := cur.Decode(&c); err != nil {
			return nil, err
		}
		list = append(list, &c)
	}
	return list, cur.Err()
}

func (r *mongoRepository) CreateMessage(ctx context.Context, m *Message) error {
	m.CreatedAt = time.Now().UTC()
	m.UpdatedAt = m.CreatedAt
	if m.ReadBy == nil {
		m.ReadBy = []string{m.SenderID}
	}
	if m.DeliveredBy == nil {
		m.DeliveredBy = []string{m.SenderID}
	}
	res, err := r.messages.InsertOne(ctx, m)
	if err != nil {
		return err
	}
	if oid, ok := res.InsertedID.(primitive.ObjectID); ok {
		m.ID = oid.Hex()
	}

	// Also update last_message in conversation
	convOid, err := primitive.ObjectIDFromHex(m.ConversationID)
	if err == nil {
		lastMsg := &LastMessageInfo{
			ID:        m.ID,
			SenderID:  m.SenderID,
			Type:      m.Type,
			Content:   m.Content,
			CreatedAt: m.CreatedAt,
		}
		_, _ = r.conversations.UpdateOne(ctx, bson.M{"_id": convOid}, bson.M{
			"$set": bson.M{
				"last_message": lastMsg,
				"updated_at":   m.CreatedAt,
			},
		})
	}
	return nil
}

func (r *mongoRepository) GetMessageByID(ctx context.Context, id string) (*Message, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrBadRequest
	}
	var m Message
	if err := r.messages.FindOne(ctx, bson.M{"_id": oid}).Decode(&m); err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return &m, nil
}

func (r *mongoRepository) ListMessages(ctx context.Context, conversationID string, beforeID string, limit int) ([]*Message, bool, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}

	filter := bson.M{
		"conversation_id": conversationID,
	}

	if beforeID != "" {
		oid, err := primitive.ObjectIDFromHex(beforeID)
		if err == nil {
			filter["_id"] = bson.M{"$lt": oid}
		}
	}

	// Fetch limit + 1 to check hasMore
	opts := options.Find().
		SetSort(bson.D{{Key: "_id", Value: -1}}).
		SetLimit(int64(limit + 1))

	cur, err := r.messages.Find(ctx, filter, opts)
	if err != nil {
		return nil, false, err
	}
	defer cur.Close(ctx)

	items := make([]*Message, 0)
	for cur.Next(ctx) {
		var m Message
		if err := cur.Decode(&m); err != nil {
			return nil, false, err
		}
		items = append(items, &m)
	}
	if err := cur.Err(); err != nil {
		return nil, false, err
	}

	hasMore := len(items) > limit
	if hasMore {
		items = items[:limit]
	}

	// Reverse items so oldest first (chronological order for chat display)
	for i, j := 0, len(items)-1; i < j; i, j = i+1, j-1 {
		items[i], items[j] = items[j], items[i]
	}

	return items, hasMore, nil
}

func (r *mongoRepository) CountUnread(ctx context.Context, conversationID, userID string) (int64, error) {
	filter := bson.M{
		"conversation_id": conversationID,
		"sender_id":       bson.M{"$ne": userID},
		"read_by":         bson.M{"$ne": userID},
	}
	return r.messages.CountDocuments(ctx, filter)
}

func (r *mongoRepository) CountTotalUnread(ctx context.Context, userID, userRole string) (int64, error) {
	convs, err := r.ListConversationsForUser(ctx, userID, userRole)
	if err != nil || len(convs) == 0 {
		return 0, err
	}
	var convIDs []string
	for _, c := range convs {
		convIDs = append(convIDs, c.ID)
	}

	filter := bson.M{
		"conversation_id": bson.M{"$in": convIDs},
		"sender_id":       bson.M{"$ne": userID},
		"read_by":         bson.M{"$ne": userID},
	}
	return r.messages.CountDocuments(ctx, filter)
}

func (r *mongoRepository) MarkMessagesAsRead(ctx context.Context, conversationID, userID string) error {
	filter := bson.M{
		"conversation_id": conversationID,
		"read_by":         bson.M{"$ne": userID},
	}
	update := bson.M{
		"$addToSet": bson.M{
			"read_by":      userID,
			"delivered_by": userID,
		},
	}
	_, err := r.messages.UpdateMany(ctx, filter, update)
	return err
}

func (r *mongoRepository) UpdateMessageContent(ctx context.Context, messageID, content string) error {
	oid, err := primitive.ObjectIDFromHex(messageID)
	if err != nil {
		return errormap.ErrBadRequest
	}
	update := bson.M{
		"$set": bson.M{
			"content":    content,
			"is_edited":  true,
			"updated_at": time.Now().UTC(),
		},
	}
	res, err := r.messages.UpdateOne(ctx, bson.M{"_id": oid}, update)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) SoftDeleteMessage(ctx context.Context, messageID string) error {
	oid, err := primitive.ObjectIDFromHex(messageID)
	if err != nil {
		return errormap.ErrBadRequest
	}
	update := bson.M{
		"$set": bson.M{
			"is_deleted": true,
			"content":    "این پیام حذف شده است",
			"updated_at": time.Now().UTC(),
		},
	}
	res, err := r.messages.UpdateOne(ctx, bson.M{"_id": oid}, update)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) ToggleReaction(ctx context.Context, messageID, userID, emoji string) ([]MessageReaction, error) {
	m, err := r.GetMessageByID(ctx, messageID)
	if err != nil {
		return nil, err
	}

	alreadyHadSameEmoji := false

	// Each user can only have ONE reaction per message.
	// Filter out the user's ID from all existing reactions and check if they clicked the same emoji.
	var updatedReactions []MessageReaction
	for _, rx := range m.Reactions {
		var newUserIDs []string
		for _, u := range rx.UserIDs {
			if u == userID {
				if rx.Emoji == emoji {
					alreadyHadSameEmoji = true
				}
			} else {
				newUserIDs = append(newUserIDs, u)
			}
		}

		if len(newUserIDs) > 0 {
			rx.UserIDs = newUserIDs
			updatedReactions = append(updatedReactions, rx)
		}
	}

	// If user didn't already have this exact emoji, add them to it
	if !alreadyHadSameEmoji {
		found := false
		for i, rx := range updatedReactions {
			if rx.Emoji == emoji {
				updatedReactions[i].UserIDs = append(updatedReactions[i].UserIDs, userID)
				found = true
				break
			}
		}
		if !found {
			updatedReactions = append(updatedReactions, MessageReaction{
				Emoji:   emoji,
				UserIDs: []string{userID},
			})
		}
	}

	m.Reactions = updatedReactions

	oid, err := primitive.ObjectIDFromHex(messageID)
	if err != nil {
		return nil, errormap.ErrBadRequest
	}

	_, err = r.messages.UpdateOne(ctx, bson.M{"_id": oid}, bson.M{"$set": bson.M{"reactions": m.Reactions}})
	if err != nil {
		return nil, err
	}

	return m.Reactions, nil
}
