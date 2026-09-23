package notification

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
	inboxCollection   = "notifications"
	prefsCollection   = "notification_preferences"
	pushCollection    = "notification_push_subscriptions"
	manualCollection  = "notification_manual_sends"
)

type Repository interface {
	EnsureIndexes(ctx context.Context) error

	UpsertByDedupe(ctx context.Context, n *Notification) (created, skipped bool, err error)
	ListByUser(ctx context.Context, userID string, page, limit int, unreadOnly bool) ([]*Notification, int64, error)
	CountUnread(ctx context.Context, userID string) (int64, error)
	MarkRead(ctx context.Context, userID, id string) error
	MarkAllRead(ctx context.Context, userID string) (int64, error)
	GetByID(ctx context.Context, userID, id string) (*Notification, error)
	MarkPushSent(ctx context.Context, id string, at time.Time) error

	GetPreferences(ctx context.Context, userID string) (*Preferences, error)
	UpsertPreferences(ctx context.Context, p *Preferences) error

	UpsertPushSubscription(ctx context.Context, s *PushSubscription) error
	DeletePushSubscription(ctx context.Context, userID, endpoint string) error
	ListPushSubscriptions(ctx context.Context, userID string) ([]*PushSubscription, error)

	CountManualSendsSince(ctx context.Context, senderID string, since time.Time) (int64, error)
	InsertManualSend(ctx context.Context, senderID, sendID string, at time.Time) error
}

type mongoRepository struct {
	inbox  *mongo.Collection
	prefs  *mongo.Collection
	push   *mongo.Collection
	manual *mongo.Collection
}

type notificationDoc struct {
	ID          primitive.ObjectID `bson:"_id,omitempty"`
	UserID      string             `bson:"userId"`
	Type        string             `bson:"type"`
	Priority    string             `bson:"priority"`
	Title       string             `bson:"title"`
	Body        string             `bson:"body"`
	EntityType  string             `bson:"entityType,omitempty"`
	EntityID    string             `bson:"entityId,omitempty"`
	Href        string             `bson:"href"`
	DedupeKey   string             `bson:"dedupeKey,omitempty"`
	ActorUserID string             `bson:"actorUserId,omitempty"`
	ReadAt      *time.Time         `bson:"readAt,omitempty"`
	SeenAt      *time.Time         `bson:"seenAt,omitempty"`
	CreatedAt   time.Time          `bson:"createdAt"`
	InApp       bool               `bson:"inApp"`
	Push        bool               `bson:"push"`
	PushSentAt  *time.Time         `bson:"pushSentAt,omitempty"`
	Meta        map[string]any     `bson:"meta,omitempty"`
}

type preferencesDoc struct {
	ID        primitive.ObjectID `bson:"_id,omitempty"`
	UserID    string             `bson:"userId"`
	Types     map[string]string  `bson:"types"`
	Quiet     quietHoursDoc      `bson:"quietHours"`
	CreatedAt time.Time          `bson:"createdAt"`
	UpdatedAt time.Time          `bson:"updatedAt"`
}

type quietHoursDoc struct {
	Enabled  bool   `bson:"enabled"`
	Timezone string `bson:"timezone"`
	Days     []int  `bson:"days"`
	Start    string `bson:"start"`
	End      string `bson:"end"`
}

type pushDoc struct {
	ID        primitive.ObjectID `bson:"_id,omitempty"`
	UserID    string             `bson:"userId"`
	Endpoint  string             `bson:"endpoint"`
	P256dh    string             `bson:"p256dh"`
	Auth      string             `bson:"auth"`
	UserAgent string             `bson:"userAgent,omitempty"`
	CreatedAt time.Time          `bson:"createdAt"`
	UpdatedAt time.Time          `bson:"updatedAt"`
}

func NewRepository(db *database.Mongo) Repository {
	if db == nil {
		return &mongoRepository{}
	}
	return &mongoRepository{
		inbox:  db.Collection(inboxCollection),
		prefs:  db.Collection(prefsCollection),
		push:   db.Collection(pushCollection),
		manual: db.Collection(manualCollection),
	}
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	if r.inbox == nil {
		return nil
	}
	_, err := r.inbox.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{{Key: "userId", Value: 1}, {Key: "createdAt", Value: -1}}},
		{Keys: bson.D{{Key: "userId", Value: 1}, {Key: "readAt", Value: 1}}},
		{
			Keys: bson.D{{Key: "userId", Value: 1}, {Key: "dedupeKey", Value: 1}},
			Options: options.Index().SetUnique(true).SetSparse(true),
		},
	})
	if err != nil {
		return err
	}
	if r.prefs != nil {
		_, err = r.prefs.Indexes().CreateOne(ctx, mongo.IndexModel{
			Keys:    bson.D{{Key: "userId", Value: 1}},
			Options: options.Index().SetUnique(true),
		})
		if err != nil {
			return err
		}
	}
	if r.push != nil {
		_, err = r.push.Indexes().CreateMany(ctx, []mongo.IndexModel{
			{Keys: bson.D{{Key: "userId", Value: 1}}},
			{
				Keys:    bson.D{{Key: "userId", Value: 1}, {Key: "endpoint", Value: 1}},
				Options: options.Index().SetUnique(true),
			},
		})
		if err != nil {
			return err
		}
	}
	if r.manual != nil {
		_, err = r.manual.Indexes().CreateOne(ctx, mongo.IndexModel{
			Keys: bson.D{{Key: "senderId", Value: 1}, {Key: "createdAt", Value: -1}},
		})
	}
	return err
}

func (r *mongoRepository) UpsertByDedupe(ctx context.Context, n *Notification) (created, skipped bool, err error) {
	if r.inbox == nil {
		return false, false, errormap.ErrInternal
	}
	if n.DedupeKey == "" || n.UserID == "" {
		return false, false, errormap.ErrBadRequest
	}
	var existing notificationDoc
	err = r.inbox.FindOne(ctx, bson.M{"userId": n.UserID, "dedupeKey": n.DedupeKey}).Decode(&existing)
	if err != nil && !errors.Is(err, mongo.ErrNoDocuments) {
		return false, false, err
	}
	if err == nil {
		if existing.ReadAt != nil {
			n.ID = existing.ID.Hex()
			return false, true, nil
		}
		now := time.Now().UTC()
		n.CreatedAt = now
		_, err = r.inbox.UpdateByID(ctx, existing.ID, bson.M{"$set": bson.M{
			"type":        n.Type,
			"priority":    n.Priority,
			"title":       n.Title,
			"body":        n.Body,
			"entityType":  n.EntityType,
			"entityId":    n.EntityID,
			"href":        n.Href,
			"actorUserId": n.ActorUserID,
			"inApp":       n.InApp,
			"push":        n.Push,
			"meta":        n.Meta,
			"createdAt":   now,
		}})
		if err != nil {
			return false, false, err
		}
		n.ID = existing.ID.Hex()
		n.ReadAt = existing.ReadAt
		n.SeenAt = existing.SeenAt
		n.PushSentAt = existing.PushSentAt
		return false, false, nil
	}

	doc := toInboxDoc(n)
	res, err := r.inbox.InsertOne(ctx, doc)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return r.UpsertByDedupe(ctx, n)
		}
		return false, false, err
	}
	if oid, ok := res.InsertedID.(primitive.ObjectID); ok {
		n.ID = oid.Hex()
	}
	return true, false, nil
}

func (r *mongoRepository) ListByUser(ctx context.Context, userID string, page, limit int, unreadOnly bool) ([]*Notification, int64, error) {
	if r.inbox == nil {
		return nil, 0, errormap.ErrInternal
	}
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 50 {
		limit = 20
	}
	filter := bson.M{"userId": userID}
	if unreadOnly {
		filter["readAt"] = nil
	}
	total, err := r.inbox.CountDocuments(ctx, filter)
	if err != nil {
		return nil, 0, err
	}
	opts := options.Find().
		SetSort(bson.D{{Key: "createdAt", Value: -1}}).
		SetSkip(int64((page - 1) * limit)).
		SetLimit(int64(limit))
	cur, err := r.inbox.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)
	var out []*Notification
	for cur.Next(ctx) {
		var doc notificationDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, 0, err
		}
		out = append(out, fromInboxDoc(&doc))
	}
	return out, total, cur.Err()
}

func (r *mongoRepository) CountUnread(ctx context.Context, userID string) (int64, error) {
	if r.inbox == nil {
		return 0, errormap.ErrInternal
	}
	return r.inbox.CountDocuments(ctx, bson.M{"userId": userID, "readAt": nil})
}

func (r *mongoRepository) GetByID(ctx context.Context, userID, id string) (*Notification, error) {
	if r.inbox == nil {
		return nil, errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc notificationDoc
	err = r.inbox.FindOne(ctx, bson.M{"_id": oid, "userId": userID}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromInboxDoc(&doc), nil
}

func (r *mongoRepository) MarkRead(ctx context.Context, userID, id string) error {
	if r.inbox == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errormap.ErrNotFound
	}
	now := time.Now().UTC()
	res, err := r.inbox.UpdateOne(ctx, bson.M{
		"_id":    oid,
		"userId": userID,
		"readAt": nil,
	}, bson.M{"$set": bson.M{"readAt": now}})
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		// Already read or not owned — treat already-read as success if owned.
		var doc notificationDoc
		err = r.inbox.FindOne(ctx, bson.M{"_id": oid, "userId": userID}).Decode(&doc)
		if err != nil {
			if errors.Is(err, mongo.ErrNoDocuments) {
				return errormap.ErrNotFound
			}
			return err
		}
	}
	return nil
}

func (r *mongoRepository) MarkAllRead(ctx context.Context, userID string) (int64, error) {
	if r.inbox == nil {
		return 0, errormap.ErrInternal
	}
	now := time.Now().UTC()
	res, err := r.inbox.UpdateMany(ctx, bson.M{"userId": userID, "readAt": nil}, bson.M{"$set": bson.M{"readAt": now}})
	if err != nil {
		return 0, err
	}
	return res.ModifiedCount, nil
}

func (r *mongoRepository) MarkPushSent(ctx context.Context, id string, at time.Time) error {
	if r.inbox == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errormap.ErrNotFound
	}
	_, err = r.inbox.UpdateByID(ctx, oid, bson.M{"$set": bson.M{"pushSentAt": at.UTC()}})
	return err
}

func (r *mongoRepository) GetPreferences(ctx context.Context, userID string) (*Preferences, error) {
	if r.prefs == nil {
		return nil, errormap.ErrInternal
	}
	var doc preferencesDoc
	err := r.prefs.FindOne(ctx, bson.M{"userId": userID}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromPrefsDoc(&doc), nil
}

func (r *mongoRepository) UpsertPreferences(ctx context.Context, p *Preferences) error {
	if r.prefs == nil {
		return errormap.ErrInternal
	}
	doc := toPrefsDoc(p)
	_, err := r.prefs.UpdateOne(ctx, bson.M{"userId": p.UserID}, bson.M{
		"$set": bson.M{
			"userId":      doc.UserID,
			"types":       doc.Types,
			"quietHours":  doc.Quiet,
			"updatedAt":   doc.UpdatedAt,
		},
		"$setOnInsert": bson.M{"createdAt": doc.CreatedAt},
	}, options.Update().SetUpsert(true))
	return err
}

func (r *mongoRepository) UpsertPushSubscription(ctx context.Context, s *PushSubscription) error {
	if r.push == nil {
		return errormap.ErrInternal
	}
	now := time.Now().UTC()
	if s.CreatedAt.IsZero() {
		s.CreatedAt = now
	}
	s.UpdatedAt = now
	res, err := r.push.UpdateOne(ctx, bson.M{"userId": s.UserID, "endpoint": s.Endpoint}, bson.M{
		"$set": bson.M{
			"p256dh":    s.P256dh,
			"auth":      s.Auth,
			"userAgent": s.UserAgent,
			"updatedAt": now,
		},
		"$setOnInsert": bson.M{"createdAt": s.CreatedAt, "userId": s.UserID, "endpoint": s.Endpoint},
	}, options.Update().SetUpsert(true))
	if err != nil {
		return err
	}
	if s.ID == "" {
		var saved pushDoc
		if err := r.push.FindOne(ctx, bson.M{"userId": s.UserID, "endpoint": s.Endpoint}).Decode(&saved); err == nil {
			s.ID = saved.ID.Hex()
			s.CreatedAt = saved.CreatedAt
		} else if res.UpsertedID != nil {
			if oid, ok := res.UpsertedID.(primitive.ObjectID); ok {
				s.ID = oid.Hex()
			}
		}
	}
	return nil
}

func (r *mongoRepository) DeletePushSubscription(ctx context.Context, userID, endpoint string) error {
	if r.push == nil {
		return errormap.ErrInternal
	}
	_, err := r.push.DeleteOne(ctx, bson.M{"userId": userID, "endpoint": endpoint})
	return err
}

func (r *mongoRepository) ListPushSubscriptions(ctx context.Context, userID string) ([]*PushSubscription, error) {
	if r.push == nil {
		return nil, nil
	}
	cur, err := r.push.Find(ctx, bson.M{"userId": userID})
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var out []*PushSubscription
	for cur.Next(ctx) {
		var doc pushDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		out = append(out, fromPushDoc(&doc))
	}
	return out, cur.Err()
}

func toInboxDoc(n *Notification) *notificationDoc {
	doc := &notificationDoc{
		UserID:      n.UserID,
		Type:        n.Type,
		Priority:    n.Priority,
		Title:       n.Title,
		Body:        n.Body,
		EntityType:  n.EntityType,
		EntityID:    n.EntityID,
		Href:        n.Href,
		DedupeKey:   n.DedupeKey,
		ActorUserID: n.ActorUserID,
		ReadAt:      n.ReadAt,
		SeenAt:      n.SeenAt,
		CreatedAt:   n.CreatedAt,
		InApp:       n.InApp,
		Push:        n.Push,
		PushSentAt:  n.PushSentAt,
		Meta:        n.Meta,
	}
	if n.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(n.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func fromInboxDoc(doc *notificationDoc) *Notification {
	return &Notification{
		ID:          doc.ID.Hex(),
		UserID:      doc.UserID,
		Type:        doc.Type,
		Priority:    doc.Priority,
		Title:       doc.Title,
		Body:        doc.Body,
		EntityType:  doc.EntityType,
		EntityID:    doc.EntityID,
		Href:        doc.Href,
		DedupeKey:   doc.DedupeKey,
		ActorUserID: doc.ActorUserID,
		ReadAt:      doc.ReadAt,
		SeenAt:      doc.SeenAt,
		CreatedAt:   doc.CreatedAt,
		InApp:       doc.InApp,
		Push:        doc.Push,
		PushSentAt:  doc.PushSentAt,
		Meta:        doc.Meta,
	}
}

func toPrefsDoc(p *Preferences) *preferencesDoc {
	days := p.Quiet.Days
	if days == nil {
		days = []int{}
	}
	types := p.Types
	if types == nil {
		types = map[string]string{}
	}
	return &preferencesDoc{
		UserID: p.UserID,
		Types:  types,
		Quiet: quietHoursDoc{
			Enabled:  p.Quiet.Enabled,
			Timezone: p.Quiet.Timezone,
			Days:     days,
			Start:    p.Quiet.Start,
			End:      p.Quiet.End,
		},
		CreatedAt: p.CreatedAt,
		UpdatedAt: p.UpdatedAt,
	}
}

func fromPrefsDoc(doc *preferencesDoc) *Preferences {
	days := doc.Quiet.Days
	if days == nil {
		days = []int{}
	}
	types := doc.Types
	if types == nil {
		types = map[string]string{}
	}
	return &Preferences{
		UserID: doc.UserID,
		Types:  types,
		Quiet: QuietHours{
			Enabled:  doc.Quiet.Enabled,
			Timezone: doc.Quiet.Timezone,
			Days:     days,
			Start:    doc.Quiet.Start,
			End:      doc.Quiet.End,
		},
		CreatedAt: doc.CreatedAt,
		UpdatedAt: doc.UpdatedAt,
	}
}

func fromPushDoc(doc *pushDoc) *PushSubscription {
	return &PushSubscription{
		ID:        doc.ID.Hex(),
		UserID:    doc.UserID,
		Endpoint:  doc.Endpoint,
		P256dh:    doc.P256dh,
		Auth:      doc.Auth,
		UserAgent: doc.UserAgent,
		CreatedAt: doc.CreatedAt,
		UpdatedAt: doc.UpdatedAt,
	}
}

func (r *mongoRepository) CountManualSendsSince(ctx context.Context, senderID string, since time.Time) (int64, error) {
	if r.manual == nil {
		return 0, nil
	}
	return r.manual.CountDocuments(ctx, bson.M{
		"senderId":  senderID,
		"createdAt": bson.M{"$gte": since},
	})
}

func (r *mongoRepository) InsertManualSend(ctx context.Context, senderID, sendID string, at time.Time) error {
	if r.manual == nil {
		return errormap.ErrInternal
	}
	_, err := r.manual.InsertOne(ctx, bson.M{
		"senderId":  senderID,
		"sendId":    sendID,
		"createdAt": at,
	})
	return err
}
