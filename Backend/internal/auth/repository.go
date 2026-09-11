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

const sessionCollection = "sessions"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	SaveSession(ctx context.Context, session *Session) error
	FindSessionByRefreshToken(ctx context.Context, refreshTokenHash string) (*Session, error)
	DeleteSession(ctx context.Context, id string) error
}

type mongoRepository struct {
	col *mongo.Collection
}

type sessionDoc struct {
	ID           primitive.ObjectID `bson:"_id,omitempty"`
	UserID       string             `bson:"userId"`
	RefreshToken string             `bson:"refreshToken"`
	ExpiresAt    time.Time          `bson:"expiresAt"`
	CreatedAt    time.Time          `bson:"createdAt"`
}

func NewRepository(db *database.Mongo) Repository {
	if db == nil {
		return &mongoRepository{}
	}
	return &mongoRepository{col: db.Collection(sessionCollection)}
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
			Keys:    bson.D{{Key: "expiresAt", Value: 1}},
			Options: options.Index().SetExpireAfterSeconds(0),
		},
	})
	return err
}

func (r *mongoRepository) SaveSession(ctx context.Context, session *Session) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	doc := sessionDoc{
		UserID:       session.UserID,
		RefreshToken: session.RefreshToken,
		ExpiresAt:    session.ExpiresAt,
		CreatedAt:    session.CreatedAt,
	}
	if doc.CreatedAt.IsZero() {
		doc.CreatedAt = time.Now().UTC()
	}
	res, err := r.col.InsertOne(ctx, doc)
	if err != nil {
		return err
	}
	if oid, ok := res.InsertedID.(primitive.ObjectID); ok {
		session.ID = oid.Hex()
	}
	return nil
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
	return &Session{
		ID:           doc.ID.Hex(),
		UserID:       doc.UserID,
		RefreshToken: doc.RefreshToken,
		ExpiresAt:    doc.ExpiresAt,
		CreatedAt:    doc.CreatedAt,
	}, nil
}

func (r *mongoRepository) DeleteSession(ctx context.Context, id string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errormap.ErrNotFound
	}
	_, err = r.col.DeleteOne(ctx, bson.M{"_id": oid})
	return err
}
