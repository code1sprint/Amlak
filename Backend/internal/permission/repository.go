package permission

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

const collectionName = "role_permissions"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	List(ctx context.Context) ([]*Permission, error)
	ListByRole(ctx context.Context, role string) ([]*Permission, error)
	FindByRoleModule(ctx context.Context, role, module string) (*Permission, error)
	Upsert(ctx context.Context, p *Permission) error
	ReplaceRole(ctx context.Context, role string, items []*Permission) error
	Count(ctx context.Context) (int64, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type permissionDoc struct {
	ID        primitive.ObjectID `bson:"_id,omitempty"`
	Role      string             `bson:"role"`
	Module    string             `bson:"module"`
	Actions   []string           `bson:"actions"`
	UpdatedAt time.Time          `bson:"updatedAt"`
	UpdatedBy string             `bson:"updatedBy,omitempty"`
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
		Keys:    bson.D{{Key: "role", Value: 1}, {Key: "module", Value: 1}},
		Options: options.Index().SetUnique(true),
	})
	return err
}

func (r *mongoRepository) Count(ctx context.Context) (int64, error) {
	if r.col == nil {
		return 0, errormap.ErrInternal
	}
	return r.col.CountDocuments(ctx, bson.M{})
}

func (r *mongoRepository) List(ctx context.Context) ([]*Permission, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	opts := options.Find().SetSort(bson.D{{Key: "role", Value: 1}, {Key: "module", Value: 1}})
	cur, err := r.col.Find(ctx, bson.M{}, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	return decodePermissions(ctx, cur)
}

func (r *mongoRepository) ListByRole(ctx context.Context, role string) ([]*Permission, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	opts := options.Find().SetSort(bson.D{{Key: "module", Value: 1}})
	cur, err := r.col.Find(ctx, bson.M{"role": role}, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	return decodePermissions(ctx, cur)
}

func (r *mongoRepository) FindByRoleModule(ctx context.Context, role, module string) (*Permission, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc permissionDoc
	err := r.col.FindOne(ctx, bson.M{"role": role, "module": module}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Upsert(ctx context.Context, p *Permission) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	p.UpdatedAt = time.Now().UTC()
	filter := bson.M{"role": p.Role, "module": p.Module}
	update := bson.M{
		"$set": bson.M{
			"actions":   p.Actions,
			"updatedAt": p.UpdatedAt,
			"updatedBy": p.UpdatedBy,
		},
		"$setOnInsert": bson.M{
			"role":   p.Role,
			"module": p.Module,
		},
	}
	opts := options.FindOneAndUpdate().SetUpsert(true).SetReturnDocument(options.After)
	var doc permissionDoc
	err := r.col.FindOneAndUpdate(ctx, filter, update, opts).Decode(&doc)
	if err != nil {
		return err
	}
	*p = *fromDoc(&doc)
	return nil
}

func (r *mongoRepository) ReplaceRole(ctx context.Context, role string, items []*Permission) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	if _, err := r.col.DeleteMany(ctx, bson.M{"role": role}); err != nil {
		return err
	}
	if len(items) == 0 {
		return nil
	}
	docs := make([]any, 0, len(items))
	now := time.Now().UTC()
	for _, item := range items {
		item.UpdatedAt = now
		docs = append(docs, toDoc(item))
	}
	_, err := r.col.InsertMany(ctx, docs)
	return err
}

func decodePermissions(ctx context.Context, cur *mongo.Cursor) ([]*Permission, error) {
	var out []*Permission
	for cur.Next(ctx) {
		var doc permissionDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		out = append(out, fromDoc(&doc))
	}
	return out, cur.Err()
}

func toDoc(p *Permission) *permissionDoc {
	doc := &permissionDoc{
		Role:      p.Role,
		Module:    p.Module,
		Actions:   CloneActions(p.Actions),
		UpdatedAt: p.UpdatedAt,
		UpdatedBy: p.UpdatedBy,
	}
	if p.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(p.ID); err == nil {
			doc.ID = oid
		}
	}
	if doc.Actions == nil {
		doc.Actions = []string{}
	}
	return doc
}

func fromDoc(doc *permissionDoc) *Permission {
	actions := CloneActions(doc.Actions)
	return &Permission{
		ID:        doc.ID.Hex(),
		Role:      doc.Role,
		Module:    doc.Module,
		Actions:   actions,
		UpdatedAt: doc.UpdatedAt,
		UpdatedBy: doc.UpdatedBy,
	}
}
