package auth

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
	sessionCollection       = "sessions"
	rotatedRefreshCollection = "rotated_refresh_tokens"
)

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	SaveSession(ctx context.Context, session *Session) error
	FindSessionByID(ctx context.Context, id string) (*Session, error)
	FindSessionByRefreshToken(ctx context.Context, refreshTokenHash string) (*Session, error)
	// ConsumeSessionByRefreshToken atomically deletes and returns the session for rotation.
	ConsumeSessionByRefreshToken(ctx context.Context, refreshTokenHash string) (*Session, error)
	ListSessionsByUserID(ctx context.Context, userID string) ([]*Session, error)
	DeleteSession(ctx context.Context, id string) error
	DeleteSessionsByUserID(ctx context.Context, userID string) error
	DeleteSessionsByFamilyID(ctx context.Context, familyID string) error
	TouchSession(ctx context.Context, id string, lastSeenAt time.Time, meta SessionMeta) error
	// EnforceMaxSessions deletes oldest active sessions so at most (max-1) remain (room for a new login).
	EnforceMaxSessions(ctx context.Context, userID string, max int) error
	// RecordRotatedRefresh stores a just-rotated refresh hash for reuse detection.
	RecordRotatedRefresh(ctx context.Context, refreshTokenHash, familyID, userID string, expiresAt time.Time) error
	// FindRotatedRefresh returns family/user if this hash was previously rotated (reuse).
	FindRotatedRefresh(ctx context.Context, refreshTokenHash string) (familyID, userID string, err error)
}

type mongoRepository struct {
	col     *mongo.Collection
	rotated *mongo.Collection
}

type sessionDoc struct {
	ID           primitive.ObjectID `bson:"_id,omitempty"`
	UserID       string             `bson:"userId"`
	FamilyID     string             `bson:"familyId,omitempty"`
	RefreshToken string             `bson:"refreshToken"`
	UserAgent    string             `bson:"userAgent,omitempty"`
	IP           string             `bson:"ip,omitempty"`
	ExpiresAt    time.Time          `bson:"expiresAt"`
	CreatedAt    time.Time          `bson:"createdAt"`
	LastSeenAt   time.Time          `bson:"lastSeenAt"`
}

type rotatedRefreshDoc struct {
	Hash      string    `bson:"_id"` // sha256 hex of refresh token
	FamilyID  string    `bson:"familyId"`
	UserID    string    `bson:"userId"`
	ExpiresAt time.Time `bson:"expiresAt"`
}

func NewRepository(db *database.Mongo) Repository {
	if db == nil {
		return &mongoRepository{}
	}
	return &mongoRepository{
		col:     db.Collection(sessionCollection),
		rotated: db.Collection(rotatedRefreshCollection),
	}
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	if r.col == nil {
		return nil
	}
	_, err := r.col.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "refreshToken", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys: bson.D{{Key: "userId", Value: 1}, {Key: "createdAt", Value: -1}},
		},
		{
			Keys: bson.D{{Key: "familyId", Value: 1}},
		},
		{
			Keys:    bson.D{{Key: "expiresAt", Value: 1}},
			Options: options.Index().SetExpireAfterSeconds(0),
		},
	})
	if err != nil {
		return err
	}
	if r.rotated == nil {
		return nil
	}
	_, err = r.rotated.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "expiresAt", Value: 1}},
			Options: options.Index().SetExpireAfterSeconds(0),
		},
		{
			Keys: bson.D{{Key: "familyId", Value: 1}},
		},
	})
	return err
}

func (r *mongoRepository) SaveSession(ctx context.Context, session *Session) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	now := time.Now().UTC()
	doc := sessionDoc{
		UserID:       session.UserID,
		FamilyID:     session.FamilyID,
		RefreshToken: session.RefreshToken,
		UserAgent:    session.UserAgent,
		IP:           session.IP,
		ExpiresAt:    session.ExpiresAt,
		CreatedAt:    session.CreatedAt,
		LastSeenAt:   session.LastSeenAt,
	}
	if session.ID != "" {
		oid, err := primitive.ObjectIDFromHex(session.ID)
		if err != nil {
			return errormap.ErrValidation
		}
		doc.ID = oid
	}
	if doc.CreatedAt.IsZero() {
		doc.CreatedAt = now
	}
	if doc.LastSeenAt.IsZero() {
		doc.LastSeenAt = doc.CreatedAt
	}
	res, err := r.col.InsertOne(ctx, doc)
	if err != nil {
		return err
	}
	if session.ID == "" {
		if oid, ok := res.InsertedID.(primitive.ObjectID); ok {
			session.ID = oid.Hex()
		}
	}
	return nil
}

func (r *mongoRepository) FindSessionByID(ctx context.Context, id string) (*Session, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc sessionDoc
	err = r.col.FindOne(ctx, bson.M{"_id": oid}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return docToSession(&doc), nil
}

func (r *mongoRepository) FindSessionByRefreshToken(ctx context.Context, refreshTokenHash string) (*Session, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc sessionDoc
	err := r.col.FindOne(ctx, bson.M{"refreshToken": refreshTokenHash}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return docToSession(&doc), nil
}

func (r *mongoRepository) ConsumeSessionByRefreshToken(ctx context.Context, refreshTokenHash string) (*Session, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc sessionDoc
	err := r.col.FindOneAndDelete(ctx, bson.M{"refreshToken": refreshTokenHash}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return docToSession(&doc), nil
}

func (r *mongoRepository) ListSessionsByUserID(ctx context.Context, userID string) ([]*Session, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	now := time.Now().UTC()
	cur, err := r.col.Find(ctx, bson.M{
		"userId": userID,
		"expiresAt": bson.M{"$gt": now},
	}, options.Find().SetSort(bson.D{{Key: "lastSeenAt", Value: -1}, {Key: "createdAt", Value: -1}}))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	out := make([]*Session, 0)
	for cur.Next(ctx) {
		var doc sessionDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		out = append(out, docToSession(&doc))
	}
	return out, cur.Err()
}

func (r *mongoRepository) DeleteSession(ctx context.Context, id string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errormap.ErrNotFound
	}
	res, err := r.col.DeleteOne(ctx, bson.M{"_id": oid})
	if err != nil {
		return err
	}
	if res.DeletedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) DeleteSessionsByUserID(ctx context.Context, userID string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	_, err := r.col.DeleteMany(ctx, bson.M{"userId": userID})
	return err
}

func (r *mongoRepository) DeleteSessionsByFamilyID(ctx context.Context, familyID string) error {
	if r.col == nil || familyID == "" {
		return errormap.ErrInternal
	}
	_, err := r.col.DeleteMany(ctx, bson.M{"familyId": familyID})
	return err
}

func (r *mongoRepository) RecordRotatedRefresh(ctx context.Context, refreshTokenHash, familyID, userID string, expiresAt time.Time) error {
	if r.rotated == nil || refreshTokenHash == "" {
		return nil
	}
	_, err := r.rotated.UpdateOne(ctx,
		bson.M{"_id": refreshTokenHash},
		bson.M{"$set": rotatedRefreshDoc{
			Hash:      refreshTokenHash,
			FamilyID:  familyID,
			UserID:    userID,
			ExpiresAt: expiresAt,
		}},
		options.Update().SetUpsert(true),
	)
	return err
}

func (r *mongoRepository) FindRotatedRefresh(ctx context.Context, refreshTokenHash string) (familyID, userID string, err error) {
	if r.rotated == nil {
		return "", "", errormap.ErrNotFound
	}
	var doc rotatedRefreshDoc
	err = r.rotated.FindOne(ctx, bson.M{"_id": refreshTokenHash}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return "", "", errormap.ErrNotFound
		}
		return "", "", err
	}
	return doc.FamilyID, doc.UserID, nil
}

func (r *mongoRepository) TouchSession(ctx context.Context, id string, lastSeenAt time.Time, meta SessionMeta) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errormap.ErrNotFound
	}
	set := bson.M{"lastSeenAt": lastSeenAt}
	if meta.UserAgent != "" {
		set["userAgent"] = meta.UserAgent
	}
	if meta.IP != "" {
		set["ip"] = meta.IP
	}
	_, err = r.col.UpdateOne(ctx, bson.M{"_id": oid}, bson.M{"$set": set})
	return err
}

func (r *mongoRepository) EnforceMaxSessions(ctx context.Context, userID string, max int) error {
	if r.col == nil || max <= 0 {
		return nil
	}
	sessions, err := r.ListSessionsByUserID(ctx, userID)
	if err != nil {
		return err
	}
	// Keep at most max-1 so the upcoming login fits under the cap.
	overflow := len(sessions) - (max - 1)
	if overflow <= 0 {
		return nil
	}
	// List is sorted by lastSeenAt desc — delete from the end (oldest).
	for i := len(sessions) - 1; i >= 0 && overflow > 0; i-- {
		if err := r.DeleteSession(ctx, sessions[i].ID); err != nil && err != errormap.ErrNotFound {
			return err
		}
		overflow--
	}
	return nil
}

func docToSession(doc *sessionDoc) *Session {
	lastSeen := doc.LastSeenAt
	if lastSeen.IsZero() {
		lastSeen = doc.CreatedAt
	}
	familyID := doc.FamilyID
	if familyID == "" {
		// Legacy sessions created before family tracking: treat session id as family.
		familyID = doc.ID.Hex()
	}
	return &Session{
		ID:           doc.ID.Hex(),
		UserID:       doc.UserID,
		FamilyID:     familyID,
		RefreshToken: doc.RefreshToken,
		UserAgent:    doc.UserAgent,
		IP:           doc.IP,
		ExpiresAt:    doc.ExpiresAt,
		CreatedAt:    doc.CreatedAt,
		LastSeenAt:   lastSeen,
	}
}
