package security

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

const collectionName = "security_policy"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	Get(ctx context.Context) (*Policy, error)
	Upsert(ctx context.Context, p *Policy) error
}

type mongoRepository struct {
	col *mongo.Collection
}

type policyDoc struct {
	ID                        primitive.ObjectID `bson:"_id,omitempty"`
	Key                       string             `bson:"key"`
	PasswordMinLength         int                `bson:"passwordMinLength"`
	PasswordRequireNumber     bool               `bson:"passwordRequireNumber"`
	PasswordRequireLetter     bool               `bson:"passwordRequireLetter"`
	PasswordRequireSpecial    bool               `bson:"passwordRequireSpecial"`
	SessionIdleTimeoutMinutes int                `bson:"sessionIdleTimeoutMinutes"`
	SessionMaxAgeMinutes      int                `bson:"sessionMaxAgeMinutes"`
	MaxConcurrentSessions     int                `bson:"maxConcurrentSessions"`
	Require2FAGlobal          bool               `bson:"require2FAGlobal"`
	Require2FARoles           []string           `bson:"require2FARoles"`
	NotifyOnNewLogin          bool               `bson:"notifyOnNewLogin"`
	NotifyOnPasswordChange    bool               `bson:"notifyOnPasswordChange"`
	CreatedAt                 time.Time          `bson:"createdAt"`
	UpdatedAt                 time.Time          `bson:"updatedAt"`
}

func NewRepository(db *database.Mongo) Repository {
	if db == nil {
		return &mongoRepository{}
	}
	return &mongoRepository{col: db.Collection(collectionName)}
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	if r.col == nil {
		return nil
	}
	_, err := r.col.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys:    bson.D{{Key: "key", Value: 1}},
		Options: options.Index().SetUnique(true),
	})
	return err
}

func (r *mongoRepository) Get(ctx context.Context) (*Policy, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc policyDoc
	err := r.col.FindOne(ctx, bson.M{"key": SingletonKey}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Upsert(ctx context.Context, p *Policy) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	if p.Key == "" {
		p.Key = SingletonKey
	}
	doc := toDoc(p)
	filter := bson.M{"key": p.Key}
	opts := options.Update().SetUpsert(true)

	roles := doc.Require2FARoles
	if roles == nil {
		roles = []string{}
	}

	setDoc := bson.M{
		"key":                       doc.Key,
		"passwordMinLength":         doc.PasswordMinLength,
		"passwordRequireNumber":     doc.PasswordRequireNumber,
		"passwordRequireLetter":     doc.PasswordRequireLetter,
		"passwordRequireSpecial":    doc.PasswordRequireSpecial,
		"sessionIdleTimeoutMinutes": doc.SessionIdleTimeoutMinutes,
		"sessionMaxAgeMinutes":      doc.SessionMaxAgeMinutes,
		"maxConcurrentSessions":     doc.MaxConcurrentSessions,
		"require2FAGlobal":          doc.Require2FAGlobal,
		"require2FARoles":           roles,
		"notifyOnNewLogin":          doc.NotifyOnNewLogin,
		"notifyOnPasswordChange":    doc.NotifyOnPasswordChange,
		"updatedAt":                 doc.UpdatedAt,
	}
	update := bson.M{
		"$set": setDoc,
		"$setOnInsert": bson.M{
			"createdAt": doc.CreatedAt,
		},
	}

	res, err := r.col.UpdateOne(ctx, filter, update, opts)
	if err != nil {
		return err
	}

	if p.ID == "" {
		var saved policyDoc
		if err := r.col.FindOne(ctx, filter).Decode(&saved); err == nil {
			p.ID = saved.ID.Hex()
			p.CreatedAt = saved.CreatedAt
		} else if res.UpsertedID != nil {
			if oid, ok := res.UpsertedID.(primitive.ObjectID); ok {
				p.ID = oid.Hex()
			}
		}
	}
	return nil
}

func toDoc(p *Policy) *policyDoc {
	roles := p.Require2FARoles
	if roles == nil {
		roles = []string{}
	}
	doc := &policyDoc{
		Key:                       p.Key,
		PasswordMinLength:         p.PasswordMinLength,
		PasswordRequireNumber:     p.PasswordRequireNumber,
		PasswordRequireLetter:     p.PasswordRequireLetter,
		PasswordRequireSpecial:    p.PasswordRequireSpecial,
		SessionIdleTimeoutMinutes: p.SessionIdleTimeoutMinutes,
		SessionMaxAgeMinutes:      p.SessionMaxAgeMinutes,
		MaxConcurrentSessions:     p.MaxConcurrentSessions,
		Require2FAGlobal:          p.Require2FAGlobal,
		Require2FARoles:           roles,
		NotifyOnNewLogin:          p.NotifyOnNewLogin,
		NotifyOnPasswordChange:    p.NotifyOnPasswordChange,
		CreatedAt:                 p.CreatedAt,
		UpdatedAt:                 p.UpdatedAt,
	}
	if p.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(p.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func fromDoc(doc *policyDoc) *Policy {
	roles := doc.Require2FARoles
	if roles == nil {
		roles = []string{}
	}
	return &Policy{
		ID:                        doc.ID.Hex(),
		Key:                       doc.Key,
		PasswordMinLength:         doc.PasswordMinLength,
		PasswordRequireNumber:     doc.PasswordRequireNumber,
		PasswordRequireLetter:     doc.PasswordRequireLetter,
		PasswordRequireSpecial:    doc.PasswordRequireSpecial,
		SessionIdleTimeoutMinutes: doc.SessionIdleTimeoutMinutes,
		SessionMaxAgeMinutes:      doc.SessionMaxAgeMinutes,
		MaxConcurrentSessions:     doc.MaxConcurrentSessions,
		Require2FAGlobal:          doc.Require2FAGlobal,
		Require2FARoles:           roles,
		NotifyOnNewLogin:          doc.NotifyOnNewLogin,
		NotifyOnPasswordChange:    doc.NotifyOnPasswordChange,
		CreatedAt:                 doc.CreatedAt,
		UpdatedAt:                 doc.UpdatedAt,
	}
}
