package livelocation

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/soheil/amlak/backend/pkg/database"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	UpsertSettings(ctx context.Context, s Settings) error
	GetSettings(ctx context.Context, userID string) (*Settings, error)
	InsertHistory(ctx context.Context, p HistoryPoint) error
	LastHistory(ctx context.Context, userID string) (*HistoryPoint, error)
	ListHistory(ctx context.Context, userID string, from, to time.Time, limit int64) ([]HistoryPoint, error)
	OldestHistory(ctx context.Context, userID string) (*HistoryPoint, error)
	DeleteHistoryBefore(ctx context.Context, before time.Time, limit int64) (int64, error)
	HasAlert(ctx context.Context, userID string, daysBefore int, expireAt time.Time) (bool, error)
	InsertAlert(ctx context.Context, a RetentionAlert) error
	ListUserIDsWithHistory(ctx context.Context) ([]string, error)
}

type mongoRepository struct {
	history  *mongo.Collection
	settings *mongo.Collection
	alerts   *mongo.Collection
}

func NewRepository(db *database.Mongo) Repository {
	if db == nil {
		return &noopRepository{}
	}
	return &mongoRepository{
		history:  db.Collection(collectionHistory),
		settings: db.Collection(collectionSettings),
		alerts:   db.Collection(collectionAlerts),
	}
}

type historyDoc struct {
	ID        string    `bson:"_id"`
	UserID    string    `bson:"userId"`
	Lat       float64   `bson:"lat"`
	Lng       float64   `bson:"lng"`
	Accuracy  float64   `bson:"accuracy"`
	Timestamp time.Time `bson:"timestamp"`
	CreatedAt time.Time `bson:"createdAt"`
}

type settingsDoc struct {
	UserID    string    `bson:"_id"`
	Enabled   bool      `bson:"enabled"`
	UpdatedAt time.Time `bson:"updatedAt"`
}

type alertDoc struct {
	ID         string    `bson:"_id"`
	UserID     string    `bson:"userId"`
	DaysBefore int       `bson:"daysBefore"`
	ExpireAt   time.Time `bson:"expireAt"`
	SentAt     time.Time `bson:"sentAt"`
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	_, err := r.history.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{{Key: "userId", Value: 1}}},
		{Keys: bson.D{{Key: "timestamp", Value: 1}}},
		{Keys: bson.D{{Key: "userId", Value: 1}, {Key: "timestamp", Value: -1}}},
	})
	if err != nil {
		return err
	}
	_, err = r.alerts.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys: bson.D{
				{Key: "userId", Value: 1},
				{Key: "daysBefore", Value: 1},
				{Key: "expireAt", Value: 1},
			},
			Options: options.Index().SetUnique(true),
		},
	})
	return err
}

func (r *mongoRepository) UpsertSettings(ctx context.Context, s Settings) error {
	_, err := r.settings.UpdateOne(ctx,
		bson.M{"_id": s.UserID},
		bson.M{"$set": settingsDoc{UserID: s.UserID, Enabled: s.Enabled, UpdatedAt: s.UpdatedAt}},
		options.Update().SetUpsert(true),
	)
	return err
}

func (r *mongoRepository) GetSettings(ctx context.Context, userID string) (*Settings, error) {
	var doc settingsDoc
	err := r.settings.FindOne(ctx, bson.M{"_id": userID}).Decode(&doc)
	if err == mongo.ErrNoDocuments {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &Settings{UserID: doc.UserID, Enabled: doc.Enabled, UpdatedAt: doc.UpdatedAt}, nil
}

func (r *mongoRepository) InsertHistory(ctx context.Context, p HistoryPoint) error {
	if p.ID == "" {
		p.ID = uuid.NewString()
	}
	if p.CreatedAt.IsZero() {
		p.CreatedAt = time.Now().UTC()
	}
	_, err := r.history.InsertOne(ctx, historyDoc{
		ID: p.ID, UserID: p.UserID, Lat: p.Lat, Lng: p.Lng,
		Accuracy: p.Accuracy, Timestamp: p.Timestamp.UTC(), CreatedAt: p.CreatedAt.UTC(),
	})
	return err
}

func (r *mongoRepository) LastHistory(ctx context.Context, userID string) (*HistoryPoint, error) {
	opts := options.FindOne().SetSort(bson.D{{Key: "timestamp", Value: -1}})
	var doc historyDoc
	err := r.history.FindOne(ctx, bson.M{"userId": userID}, opts).Decode(&doc)
	if err == mongo.ErrNoDocuments {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return historyFromDoc(doc), nil
}

func (r *mongoRepository) ListHistory(ctx context.Context, userID string, from, to time.Time, limit int64) ([]HistoryPoint, error) {
	filter := bson.M{
		"userId": userID,
		"timestamp": bson.M{
			"$gte": from.UTC(),
			"$lte": to.UTC(),
		},
	}
	opts := options.Find().SetSort(bson.D{{Key: "timestamp", Value: 1}})
	if limit > 0 {
		opts.SetLimit(limit)
	}
	cur, err := r.history.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var out []HistoryPoint
	for cur.Next(ctx) {
		var doc historyDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		out = append(out, *historyFromDoc(doc))
	}
	return out, cur.Err()
}

func (r *mongoRepository) OldestHistory(ctx context.Context, userID string) (*HistoryPoint, error) {
	opts := options.FindOne().SetSort(bson.D{{Key: "timestamp", Value: 1}})
	var doc historyDoc
	err := r.history.FindOne(ctx, bson.M{"userId": userID}, opts).Decode(&doc)
	if err == mongo.ErrNoDocuments {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return historyFromDoc(doc), nil
}

func (r *mongoRepository) DeleteHistoryBefore(ctx context.Context, before time.Time, limit int64) (int64, error) {
	if limit <= 0 {
		limit = 1000
	}
	opts := options.Find().SetSort(bson.D{{Key: "timestamp", Value: 1}}).SetLimit(limit).SetProjection(bson.M{"_id": 1})
	cur, err := r.history.Find(ctx, bson.M{"timestamp": bson.M{"$lt": before.UTC()}}, opts)
	if err != nil {
		return 0, err
	}
	defer cur.Close(ctx)
	ids := make([]string, 0, limit)
	for cur.Next(ctx) {
		var doc struct {
			ID string `bson:"_id"`
		}
		if err := cur.Decode(&doc); err != nil {
			return 0, err
		}
		ids = append(ids, doc.ID)
	}
	if len(ids) == 0 {
		return 0, nil
	}
	res, err := r.history.DeleteMany(ctx, bson.M{"_id": bson.M{"$in": ids}})
	if err != nil {
		return 0, err
	}
	return res.DeletedCount, nil
}

func (r *mongoRepository) HasAlert(ctx context.Context, userID string, daysBefore int, expireAt time.Time) (bool, error) {
	err := r.alerts.FindOne(ctx, bson.M{
		"userId":     userID,
		"daysBefore": daysBefore,
		"expireAt":   expireAt.UTC(),
	}).Err()
	if err == mongo.ErrNoDocuments {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return true, nil
}

func (r *mongoRepository) InsertAlert(ctx context.Context, a RetentionAlert) error {
	if a.ID == "" {
		a.ID = uuid.NewString()
	}
	_, err := r.alerts.InsertOne(ctx, alertDoc{
		ID: a.ID, UserID: a.UserID, DaysBefore: a.DaysBefore,
		ExpireAt: a.ExpireAt.UTC(), SentAt: a.SentAt.UTC(),
	})
	return err
}

func (r *mongoRepository) ListUserIDsWithHistory(ctx context.Context) ([]string, error) {
	vals, err := r.history.Distinct(ctx, "userId", bson.M{})
	if err != nil {
		return nil, err
	}
	out := make([]string, 0, len(vals))
	for _, v := range vals {
		if s, ok := v.(string); ok && s != "" {
			out = append(out, s)
		}
	}
	return out, nil
}

func historyFromDoc(doc historyDoc) *HistoryPoint {
	return &HistoryPoint{
		ID: doc.ID, UserID: doc.UserID, Lat: doc.Lat, Lng: doc.Lng,
		Accuracy: doc.Accuracy, Timestamp: doc.Timestamp, CreatedAt: doc.CreatedAt,
	}
}

type noopRepository struct{}

func (n *noopRepository) EnsureIndexes(context.Context) error { return nil }
func (n *noopRepository) UpsertSettings(context.Context, Settings) error {
	return nil
}
func (n *noopRepository) GetSettings(context.Context, string) (*Settings, error) {
	return nil, nil
}
func (n *noopRepository) InsertHistory(context.Context, HistoryPoint) error { return nil }
func (n *noopRepository) LastHistory(context.Context, string) (*HistoryPoint, error) {
	return nil, nil
}
func (n *noopRepository) ListHistory(context.Context, string, time.Time, time.Time, int64) ([]HistoryPoint, error) {
	return nil, nil
}
func (n *noopRepository) OldestHistory(context.Context, string) (*HistoryPoint, error) {
	return nil, nil
}
func (n *noopRepository) DeleteHistoryBefore(context.Context, time.Time, int64) (int64, error) {
	return 0, nil
}
func (n *noopRepository) HasAlert(context.Context, string, int, time.Time) (bool, error) {
	return false, nil
}
func (n *noopRepository) InsertAlert(context.Context, RetentionAlert) error { return nil }
func (n *noopRepository) ListUserIDsWithHistory(context.Context) ([]string, error) {
	return nil, nil
}
