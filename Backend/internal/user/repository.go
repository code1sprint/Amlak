package user

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/database"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

const collectionName = "users"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	Create(ctx context.Context, u *User) error
	FindByID(ctx context.Context, id string) (*User, error)
	FindByEmail(ctx context.Context, email string) (*User, error)
	Update(ctx context.Context, u *User) error
	List(ctx context.Context, q ListUsersQuery) ([]*User, int64, error)
	CountByRole(ctx context.Context, role string, activeOnly bool) (int64, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type userDoc struct {
	ID                  primitive.ObjectID `bson:"_id,omitempty"`
	Name                string             `bson:"name"`
	Email               string             `bson:"email"`
	PasswordHash        string             `bson:"passwordHash"`
	Phone               string             `bson:"phone"`
	Role                string             `bson:"role"`
	Avatar              string             `bson:"avatar"`
	Department          string             `bson:"department"`
	IsActive            bool               `bson:"isActive"`
	TwoFactorEnabled    bool               `bson:"twoFactorEnabled"`
	SecurityEmailAlerts *bool              `bson:"securityEmailAlerts,omitempty"`
	CreatedAt           time.Time          `bson:"createdAt"`
	UpdatedAt           time.Time          `bson:"updatedAt"`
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
	_, err := r.col.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "email", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{Keys: bson.D{{Key: "role", Value: 1}}},
		{Keys: bson.D{{Key: "isActive", Value: 1}}},
	})
	return err
}

func (r *mongoRepository) Create(ctx context.Context, u *User) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	doc := toDoc(u)
	if doc.ID.IsZero() {
		doc.ID = primitive.NewObjectID()
	}
	_, err := r.col.InsertOne(ctx, doc)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return errormap.ErrConflict
		}
		return err
	}
	u.ID = doc.ID.Hex()
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*User, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc userDoc
	err = r.col.FindOne(ctx, bson.M{"_id": oid}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) FindByEmail(ctx context.Context, email string) (*User, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc userDoc
	err := r.col.FindOne(ctx, bson.M{"email": strings.ToLower(strings.TrimSpace(email))}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Update(ctx context.Context, u *User) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(u.ID)
	if err != nil {
		return errormap.ErrNotFound
	}
	u.UpdatedAt = time.Now().UTC()
	doc := toDoc(u)
	doc.ID = oid
	res, err := r.col.ReplaceOne(ctx, bson.M{"_id": oid}, doc)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return errormap.ErrConflict
		}
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) List(ctx context.Context, q ListUsersQuery) ([]*User, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}

	filter := bson.M{}
	if q.Search != "" {
		term := strings.TrimSpace(q.Search)
		filter["$or"] = []bson.M{
			{"name": bson.M{"$regex": term, "$options": "i"}},
			{"email": bson.M{"$regex": term, "$options": "i"}},
			{"phone": bson.M{"$regex": term, "$options": "i"}},
		}
	}
	if q.Role != "" {
		filter["role"] = q.Role
	}
	if q.IsActive != nil {
		filter["isActive"] = *q.IsActive
	}

	total, err := r.col.CountDocuments(ctx, filter)
	if err != nil {
		return nil, 0, err
	}

	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 10
	}
	if limit > 100 {
		limit = 100
	}
	skip := int64((page - 1) * limit)

	sortField := mapSortField(q.SortBy)
	sortDir := int32(1)
	if strings.EqualFold(q.SortOrder, "desc") {
		sortDir = -1
	}

	opts := options.Find().
		SetSkip(skip).
		SetLimit(int64(limit)).
		SetSort(bson.D{{Key: sortField, Value: sortDir}})

	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)

	var users []*User
	for cur.Next(ctx) {
		var doc userDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, 0, err
		}
		users = append(users, fromDoc(&doc))
	}
	if err := cur.Err(); err != nil {
		return nil, 0, err
	}
	return users, total, nil
}

func (r *mongoRepository) CountByRole(ctx context.Context, role string, activeOnly bool) (int64, error) {
	if r.col == nil {
		return 0, errormap.ErrInternal
	}
	filter := bson.M{"role": role}
	if activeOnly {
		filter["isActive"] = true
	}
	return r.col.CountDocuments(ctx, filter)
}

func mapSortField(sortBy string) string {
	switch sortBy {
	case "email":
		return "email"
	case "createdAt":
		return "createdAt"
	case "role":
		return "role"
	default:
		return "name"
	}
}

func toDoc(u *User) *userDoc {
	alerts := u.SecurityEmailAlerts
	doc := &userDoc{
		Name:                u.Name,
		Email:               strings.ToLower(strings.TrimSpace(u.Email)),
		PasswordHash:        u.PasswordHash,
		Phone:               u.Phone,
		Role:                u.Role,
		Avatar:              u.Avatar,
		Department:          u.Department,
		IsActive:            u.IsActive,
		TwoFactorEnabled:    u.TwoFactorEnabled,
		SecurityEmailAlerts: &alerts,
		CreatedAt:           u.CreatedAt,
		UpdatedAt:           u.UpdatedAt,
	}
	if u.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(u.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func fromDoc(doc *userDoc) *User {
	alerts := true
	if doc.SecurityEmailAlerts != nil {
		alerts = *doc.SecurityEmailAlerts
	}
	return &User{
		ID:                  doc.ID.Hex(),
		Name:                doc.Name,
		Email:               doc.Email,
		PasswordHash:        doc.PasswordHash,
		Phone:               doc.Phone,
		Role:                doc.Role,
		Avatar:              doc.Avatar,
		Department:          doc.Department,
		IsActive:            doc.IsActive,
		TwoFactorEnabled:    doc.TwoFactorEnabled,
		SecurityEmailAlerts: alerts,
		CreatedAt:           doc.CreatedAt,
		UpdatedAt:           doc.UpdatedAt,
	}
}
