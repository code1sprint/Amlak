package activitylog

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
	Insert(ctx context.Context, log *ActivityLog) error
	FindByID(ctx context.Context, id string) (*ActivityLog, error)
	List(ctx context.Context, q ListQuery) ([]*ActivityLog, int64, error)
	Stats(ctx context.Context) (*RetentionStats, error)
	OldestTimestamp(ctx context.Context) (*time.Time, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type activityLogDoc struct {
	OID         primitive.ObjectID     `bson:"_id,omitempty"`
	UserID      string                 `bson:"userId"`
	UserName    string                 `bson:"userName"`
	UserRole    string                 `bson:"userRole"`
	Action      string                 `bson:"action"`
	Module      string                 `bson:"module"`
	EntityType  string                 `bson:"entityType"`
	EntityID    string                 `bson:"entityId"`
	Route       string                 `bson:"route"`
	Method      string                 `bson:"method"`
	Description string                 `bson:"description"`
	Timestamp   time.Time              `bson:"timestamp"`
	Changes     []FieldChange          `bson:"changes,omitempty"`
	Metadata    map[string]any         `bson:"metadata,omitempty"`
}

func NewRepository(db *database.Mongo) Repository {
	if db == nil {
		return &mongoRepository{}
	}
	return &mongoRepository{col: db.Collection(CollectionName)}
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	if r.col == nil {
		return nil
	}
	ttlSeconds := int32(RetentionDays * 24 * 60 * 60)
	_, err := r.col.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys: bson.D{{Key: "timestamp", Value: 1}},
			Options: options.Index().
				SetExpireAfterSeconds(ttlSeconds).
				SetName("ttl_timestamp_31d"),
		},
		{Keys: bson.D{{Key: "userId", Value: 1}, {Key: "timestamp", Value: -1}}},
		{Keys: bson.D{{Key: "module", Value: 1}, {Key: "timestamp", Value: -1}}},
		{Keys: bson.D{{Key: "action", Value: 1}, {Key: "timestamp", Value: -1}}},
		{Keys: bson.D{{Key: "entityType", Value: 1}, {Key: "entityId", Value: 1}, {Key: "timestamp", Value: -1}}},
		{Keys: bson.D{{Key: "userRole", Value: 1}, {Key: "timestamp", Value: -1}}},
	})
	return err
}

func (r *mongoRepository) Insert(ctx context.Context, log *ActivityLog) error {
	if r.col == nil {
		return nil
	}
	doc := toDoc(log)
	res, err := r.col.InsertOne(ctx, doc)
	if err != nil {
		return err
	}
	if oid, ok := res.InsertedID.(primitive.ObjectID); ok {
		log.ID = oid.Hex()
	}
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*ActivityLog, error) {
	if r.col == nil {
		return nil, errormap.ErrNotFound
	}
	oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(id))
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc activityLogDoc
	if err := r.col.FindOne(ctx, bson.M{"_id": oid}).Decode(&doc); err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) List(ctx context.Context, q ListQuery) ([]*ActivityLog, int64, error) {
	if r.col == nil {
		return []*ActivityLog{}, 0, nil
	}
	filter := buildFilter(q)
	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}
	total, err := r.col.CountDocuments(ctx, filter)
	if err != nil {
		return nil, 0, err
	}
	opts := options.Find().
		SetSort(bson.D{{Key: "timestamp", Value: -1}}).
		SetSkip(int64((page - 1) * limit)).
		SetLimit(int64(limit))
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)

	items := make([]*ActivityLog, 0)
	for cur.Next(ctx) {
		var doc activityLogDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, 0, err
		}
		items = append(items, fromDoc(&doc))
	}
	return items, total, cur.Err()
}

func (r *mongoRepository) Stats(ctx context.Context) (*RetentionStats, error) {
	if r.col == nil {
		return &RetentionStats{RetentionDays: RetentionDays, WarningDays: WarningDays}, nil
	}
	total, err := r.col.CountDocuments(ctx, bson.M{})
	if err != nil {
		return nil, err
	}
	oldest, err := r.OldestTimestamp(ctx)
	if err != nil {
		return nil, err
	}
	stats := &RetentionStats{
		Total:         total,
		RetentionDays: RetentionDays,
		WarningDays:   WarningDays,
	}
	if oldest != nil {
		stats.OldestTimestamp = oldest
		expiresAt := oldest.Add(time.Duration(RetentionDays) * 24 * time.Hour)
		stats.EstimatedDeletionAt = &expiresAt
		remaining := time.Until(expiresAt)
		daysLeft := int(remaining.Hours() / 24)
		if daysLeft < 0 {
			daysLeft = 0
		}
		stats.DaysUntilDeletion = &daysLeft
		stats.ShowWarning = remaining <= time.Duration(WarningDays)*24*time.Hour
		warnCutoff := time.Now().UTC().Add(-time.Duration(RetentionDays-WarningDays) * 24 * time.Hour)
		approaching, err := r.col.CountDocuments(ctx, bson.M{"timestamp": bson.M{"$lte": warnCutoff}})
		if err != nil {
			return nil, err
		}
		stats.ApproachingExpiration = approaching
	}
	return stats, nil
}

func (r *mongoRepository) OldestTimestamp(ctx context.Context) (*time.Time, error) {
	if r.col == nil {
		return nil, nil
	}
	opts := options.FindOne().SetSort(bson.D{{Key: "timestamp", Value: 1}})
	var doc activityLogDoc
	err := r.col.FindOne(ctx, bson.M{}, opts).Decode(&doc)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, nil
		}
		return nil, err
	}
	ts := doc.Timestamp.UTC()
	return &ts, nil
}

func buildFilter(q ListQuery) bson.M {
	filter := bson.M{}
	if q.UserID != "" {
		filter["userId"] = q.UserID
	}
	if q.UserRole != "" {
		filter["userRole"] = q.UserRole
	}
	if q.Module != "" {
		filter["module"] = q.Module
	}
	if q.Action != "" {
		filter["action"] = q.Action
	}
	if q.EntityType != "" {
		filter["entityType"] = q.EntityType
	}
	if q.EntityID != "" {
		filter["entityId"] = q.EntityID
	}
	if q.Route != "" {
		filter["route"] = q.Route
	}
	if q.From != nil || q.To != nil {
		ts := bson.M{}
		if q.From != nil {
			ts["$gte"] = q.From.UTC()
		}
		if q.To != nil {
			ts["$lte"] = q.To.UTC()
		}
		filter["timestamp"] = ts
	}
	search := strings.TrimSpace(q.Search)
	if search != "" {
		filter["$or"] = []bson.M{
			{"userName": bson.M{"$regex": search, "$options": "i"}},
			{"description": bson.M{"$regex": search, "$options": "i"}},
			{"entityId": bson.M{"$regex": search, "$options": "i"}},
			{"route": bson.M{"$regex": search, "$options": "i"}},
		}
	}
	return filter
}

func toDoc(log *ActivityLog) *activityLogDoc {
	doc := &activityLogDoc{
		UserID:      log.UserID,
		UserName:    log.UserName,
		UserRole:    log.UserRole,
		Action:      log.Action,
		Module:      log.Module,
		EntityType:  log.EntityType,
		EntityID:    log.EntityID,
		Route:       log.Route,
		Method:      log.Method,
		Description: log.Description,
		Timestamp:   log.Timestamp.UTC(),
		Changes:     log.Changes,
		Metadata:    log.Metadata,
	}
	if log.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(log.ID); err == nil {
			doc.OID = oid
		}
	}
	return doc
}

func fromDoc(doc *activityLogDoc) *ActivityLog {
	id := ""
	if !doc.OID.IsZero() {
		id = doc.OID.Hex()
	}
	return &ActivityLog{
		ID:          id,
		UserID:      doc.UserID,
		UserName:    doc.UserName,
		UserRole:    doc.UserRole,
		Action:      doc.Action,
		Module:      doc.Module,
		EntityType:  doc.EntityType,
		EntityID:    doc.EntityID,
		Route:       doc.Route,
		Method:      doc.Method,
		Description: doc.Description,
		Timestamp:   doc.Timestamp.UTC(),
		Changes:     doc.Changes,
		Metadata:    doc.Metadata,
	}
}
