package assistant

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/database"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	CreateThread(ctx context.Context, t *Thread) error
	ListThreads(ctx context.Context, userID string, limit int) ([]*Thread, error)
	GetThread(ctx context.Context, userID, threadID string) (*Thread, error)
	TouchThread(ctx context.Context, userID, threadID, title string) error
	InsertMessage(ctx context.Context, m *Message) error
	ListMessages(ctx context.Context, userID, threadID string, limit int) ([]*Message, error)
	InsertAction(ctx context.Context, a *ActionProposal) error
	GetAction(ctx context.Context, userID, actionID string) (*ActionProposal, error)
	ListActionsByThread(ctx context.Context, userID, threadID string) ([]*ActionProposal, error)
	UpdateActionStatus(ctx context.Context, userID, actionID, fromStatus, toStatus, errMsg string, cite *Citation) (*ActionProposal, error)
}

type mongoRepository struct {
	threads  *mongo.Collection
	messages *mongo.Collection
	actions  *mongo.Collection
}

func NewRepository(db *database.Mongo) Repository {
	return &mongoRepository{
		threads:  db.Collection(threadsCollection),
		messages: db.Collection(messagesCollection),
		actions:  db.Collection(actionsCollection),
	}
}

type threadDoc struct {
	ID        primitive.ObjectID `bson:"_id,omitempty"`
	UserID    string             `bson:"userId"`
	Title     string             `bson:"title"`
	CreatedAt time.Time          `bson:"createdAt"`
	UpdatedAt time.Time          `bson:"updatedAt"`
}

type messageDoc struct {
	ID         primitive.ObjectID `bson:"_id,omitempty"`
	ThreadID   string             `bson:"threadId"`
	UserID     string             `bson:"userId"`
	Role       string             `bson:"role"`
	Content    string             `bson:"content"`
	ToolCallID string             `bson:"toolCallId,omitempty"`
	Name       string             `bson:"name,omitempty"`
	ToolCalls  []StoredToolCall   `bson:"toolCalls,omitempty"`
	Citations  []Citation         `bson:"citations,omitempty"`
	Model      string             `bson:"model,omitempty"`
	CreatedAt  time.Time          `bson:"createdAt"`
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	_, err := r.threads.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{{Key: "userId", Value: 1}, {Key: "updatedAt", Value: -1}}},
	})
	if err != nil {
		return err
	}
	_, err = r.messages.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{{Key: "threadId", Value: 1}, {Key: "createdAt", Value: 1}}},
		{Keys: bson.D{{Key: "userId", Value: 1}, {Key: "threadId", Value: 1}}},
	})
	if err != nil {
		return err
	}
	_, err = r.actions.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{{Key: "userId", Value: 1}, {Key: "threadId", Value: 1}, {Key: "createdAt", Value: 1}}},
	})
	return err
}

func (r *mongoRepository) CreateThread(ctx context.Context, t *Thread) error {
	now := time.Now().UTC()
	if t.CreatedAt.IsZero() {
		t.CreatedAt = now
	}
	if t.UpdatedAt.IsZero() {
		t.UpdatedAt = now
	}
	res, err := r.threads.InsertOne(ctx, threadDoc{
		UserID: t.UserID, Title: t.Title, CreatedAt: t.CreatedAt, UpdatedAt: t.UpdatedAt,
	})
	if err != nil {
		return err
	}
	oid, ok := res.InsertedID.(primitive.ObjectID)
	if !ok {
		return errormap.New(500, "assistant thread id", errormap.ErrInternal)
	}
	t.ID = oid.Hex()
	return nil
}

func (r *mongoRepository) ListThreads(ctx context.Context, userID string, limit int) ([]*Thread, error) {
	if limit < 1 {
		limit = 30
	}
	cur, err := r.threads.Find(ctx, bson.M{"userId": userID}, options.Find().
		SetSort(bson.D{{Key: "updatedAt", Value: -1}}).SetLimit(int64(limit)))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var out []*Thread
	for cur.Next(ctx) {
		var d threadDoc
		if err := cur.Decode(&d); err != nil {
			return nil, err
		}
		out = append(out, &Thread{
			ID: d.ID.Hex(), UserID: d.UserID, Title: d.Title,
			CreatedAt: d.CreatedAt, UpdatedAt: d.UpdatedAt,
		})
	}
	return out, cur.Err()
}

func (r *mongoRepository) GetThread(ctx context.Context, userID, threadID string) (*Thread, error) {
	oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(threadID))
	if err != nil {
		return nil, errormap.New(404, "thread not found", errormap.ErrNotFound)
	}
	var d threadDoc
	err = r.threads.FindOne(ctx, bson.M{"_id": oid, "userId": userID}).Decode(&d)
	if err == mongo.ErrNoDocuments {
		return nil, errormap.New(404, "thread not found", errormap.ErrNotFound)
	}
	if err != nil {
		return nil, err
	}
	return &Thread{
		ID: d.ID.Hex(), UserID: d.UserID, Title: d.Title,
		CreatedAt: d.CreatedAt, UpdatedAt: d.UpdatedAt,
	}, nil
}

func (r *mongoRepository) TouchThread(ctx context.Context, userID, threadID, title string) error {
	oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(threadID))
	if err != nil {
		return errormap.New(404, "thread not found", errormap.ErrNotFound)
	}
	set := bson.M{"updatedAt": time.Now().UTC()}
	if strings.TrimSpace(title) != "" {
		set["title"] = strings.TrimSpace(title)
	}
	res, err := r.threads.UpdateOne(ctx, bson.M{"_id": oid, "userId": userID}, bson.M{"$set": set})
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.New(404, "thread not found", errormap.ErrNotFound)
	}
	return nil
}

func (r *mongoRepository) InsertMessage(ctx context.Context, m *Message) error {
	if m.CreatedAt.IsZero() {
		m.CreatedAt = time.Now().UTC()
	}
	res, err := r.messages.InsertOne(ctx, messageDoc{
		ThreadID: m.ThreadID, UserID: m.UserID, Role: m.Role, Content: m.Content,
		ToolCallID: m.ToolCallID, Name: m.Name, ToolCalls: m.ToolCalls,
		Citations: m.Citations, Model: m.Model, CreatedAt: m.CreatedAt,
	})
	if err != nil {
		return err
	}
	oid, ok := res.InsertedID.(primitive.ObjectID)
	if !ok {
		return errormap.New(500, "assistant message id", errormap.ErrInternal)
	}
	m.ID = oid.Hex()
	return nil
}

func (r *mongoRepository) ListMessages(ctx context.Context, userID, threadID string, limit int) ([]*Message, error) {
	if limit < 1 {
		limit = MaxHistoryMsgs
	}
	cur, err := r.messages.Find(ctx, bson.M{"userId": userID, "threadId": threadID}, options.Find().
		SetSort(bson.D{{Key: "createdAt", Value: 1}}).SetLimit(int64(limit)))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var out []*Message
	for cur.Next(ctx) {
		var d messageDoc
		if err := cur.Decode(&d); err != nil {
			return nil, err
		}
		out = append(out, &Message{
			ID: d.ID.Hex(), ThreadID: d.ThreadID, UserID: d.UserID, Role: d.Role,
			Content: d.Content, ToolCallID: d.ToolCallID, Name: d.Name,
			ToolCalls: d.ToolCalls, Citations: d.Citations, Model: d.Model, CreatedAt: d.CreatedAt,
		})
	}
	return out, cur.Err()
}

type actionDoc struct {
	ID         primitive.ObjectID `bson:"_id,omitempty"`
	ThreadID   string             `bson:"threadId"`
	MessageID  string             `bson:"messageId"`
	UserID     string             `bson:"userId"`
	ToolName   string             `bson:"toolName"`
	Operation  string             `bson:"operation"`
	EntityType string             `bson:"entityType"`
	EntityID   string             `bson:"entityId,omitempty"`
	Title      string             `bson:"title"`
	Summary    string             `bson:"summary"`
	Fields     []ActionField      `bson:"fields,omitempty"`
	Payload    map[string]any     `bson:"payload,omitempty"`
	Status     string             `bson:"status"`
	Error      string             `bson:"error,omitempty"`
	Citation   *Citation          `bson:"citation,omitempty"`
	CreatedAt  time.Time          `bson:"createdAt"`
	UpdatedAt  time.Time          `bson:"updatedAt"`
}

func actionFromDoc(d actionDoc) *ActionProposal {
	return &ActionProposal{
		ID:         d.ID.Hex(),
		ThreadID:   d.ThreadID,
		MessageID:  d.MessageID,
		UserID:     d.UserID,
		ToolName:   d.ToolName,
		Operation:  d.Operation,
		EntityType: d.EntityType,
		EntityID:   d.EntityID,
		Title:      d.Title,
		Summary:    d.Summary,
		Fields:     d.Fields,
		Payload:    d.Payload,
		Status:     d.Status,
		Error:      d.Error,
		Citation:   d.Citation,
		CreatedAt:  d.CreatedAt,
		UpdatedAt:  d.UpdatedAt,
	}
}

func (r *mongoRepository) InsertAction(ctx context.Context, a *ActionProposal) error {
	now := time.Now().UTC()
	if a.CreatedAt.IsZero() {
		a.CreatedAt = now
	}
	if a.UpdatedAt.IsZero() {
		a.UpdatedAt = now
	}
	res, err := r.actions.InsertOne(ctx, actionDoc{
		ThreadID: a.ThreadID, MessageID: a.MessageID, UserID: a.UserID,
		ToolName: a.ToolName, Operation: a.Operation, EntityType: a.EntityType, EntityID: a.EntityID,
		Title: a.Title, Summary: a.Summary, Fields: a.Fields, Payload: a.Payload,
		Status: a.Status, Error: a.Error, Citation: a.Citation,
		CreatedAt: a.CreatedAt, UpdatedAt: a.UpdatedAt,
	})
	if err != nil {
		return err
	}
	oid, ok := res.InsertedID.(primitive.ObjectID)
	if !ok {
		return errormap.New(500, "assistant action id", errormap.ErrInternal)
	}
	a.ID = oid.Hex()
	return nil
}

func (r *mongoRepository) GetAction(ctx context.Context, userID, actionID string) (*ActionProposal, error) {
	oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(actionID))
	if err != nil {
		return nil, errormap.New(404, "action not found", errormap.ErrNotFound)
	}
	var d actionDoc
	err = r.actions.FindOne(ctx, bson.M{"_id": oid, "userId": userID}).Decode(&d)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, errormap.New(404, "action not found", errormap.ErrNotFound)
		}
		return nil, err
	}
	return actionFromDoc(d), nil
}

func (r *mongoRepository) ListActionsByThread(ctx context.Context, userID, threadID string) ([]*ActionProposal, error) {
	cur, err := r.actions.Find(ctx, bson.M{"userId": userID, "threadId": threadID}, options.Find().
		SetSort(bson.D{{Key: "createdAt", Value: 1}}))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var out []*ActionProposal
	for cur.Next(ctx) {
		var d actionDoc
		if err := cur.Decode(&d); err != nil {
			return nil, err
		}
		out = append(out, actionFromDoc(d))
	}
	return out, cur.Err()
}

func (r *mongoRepository) UpdateActionStatus(ctx context.Context, userID, actionID, fromStatus, toStatus, errMsg string, cite *Citation) (*ActionProposal, error) {
	oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(actionID))
	if err != nil {
		return nil, errormap.New(404, "action not found", errormap.ErrNotFound)
	}
	set := bson.M{
		"status":    toStatus,
		"error":     errMsg,
		"updatedAt": time.Now().UTC(),
	}
	if cite != nil {
		set["citation"] = cite
		if cite.EntityID != "" {
			set["entityId"] = cite.EntityID
		}
	}
	var d actionDoc
	err = r.actions.FindOneAndUpdate(
		ctx,
		bson.M{"_id": oid, "userId": userID, "status": fromStatus},
		bson.M{"$set": set},
		options.FindOneAndUpdate().SetReturnDocument(options.After),
	).Decode(&d)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			existing, getErr := r.GetAction(ctx, userID, actionID)
			if getErr != nil {
				return nil, getErr
			}
			return nil, errormap.New(409, "action already "+existing.Status, errormap.ErrConflict)
		}
		return nil, err
	}
	return actionFromDoc(d), nil
}
