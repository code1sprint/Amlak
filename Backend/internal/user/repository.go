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
	BackfillPublicIDs(ctx context.Context) (int, error)
	BackfillShowOnWebsite(ctx context.Context) (int, error)
	ScrubPasswordPlain(ctx context.Context) (int, error)
	Create(ctx context.Context, u *User) error
	FindByID(ctx context.Context, id string) (*User, error)
	FindByEmail(ctx context.Context, email string) (*User, error)
	Update(ctx context.Context, u *User) error
	List(ctx context.Context, q ListUsersQuery) ([]*User, int64, error)
	ListPublicTeam(ctx context.Context) ([]*User, error)
	CountByRole(ctx context.Context, role string, activeOnly bool) (int64, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type userDoc struct {
	OID                 primitive.ObjectID `bson:"_id,omitempty"`
	PublicID            string             `bson:"publicId"`
	Name                string             `bson:"name"`
	Email               string             `bson:"email"`
	PasswordHash        string             `bson:"passwordHash"`
	PasswordPlain       string             `bson:"passwordPlain,omitempty"`
	Phone               string             `bson:"phone"`
	Role                string             `bson:"role"`
	Avatar              string             `bson:"avatar"`
	Department          string             `bson:"department"`
	IsActive            bool               `bson:"isActive"`
	ShowOnWebsite       bool               `bson:"showOnWebsite"`
	JobTitle            string             `bson:"jobTitle,omitempty"`
	Specialty           string             `bson:"specialty,omitempty"`
	Experience          string             `bson:"experience,omitempty"`
	Languages           []string           `bson:"languages,omitempty"`
	Accent              string             `bson:"accent,omitempty"`
	Rating              float64            `bson:"rating,omitempty"`
	Deals               int                `bson:"deals,omitempty"`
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
			Keys:    bson.D{{Key: "publicId", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys:    bson.D{{Key: "email", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{Keys: bson.D{{Key: "role", Value: 1}}},
		{Keys: bson.D{{Key: "isActive", Value: 1}}},
		{Keys: bson.D{{Key: "showOnWebsite", Value: 1}, {Key: "isActive", Value: 1}}},
	})
	return err
}

// BackfillShowOnWebsite marks active managers/consultants for the public team section
// when the field was never set (legacy documents).
func (r *mongoRepository) BackfillShowOnWebsite(ctx context.Context) (int, error) {
	if r.col == nil {
		return 0, nil
	}
	res, err := r.col.UpdateMany(ctx,
		bson.M{
			"isActive": true,
			"role":     bson.M{"$in": []string{RoleManager, RoleConsultant}},
			"$or": []bson.M{
				{"showOnWebsite": bson.M{"$exists": false}},
				{"showOnWebsite": nil},
			},
		},
		bson.M{"$set": bson.M{"showOnWebsite": true}},
	)
	if err != nil {
		return 0, err
	}
	return int(res.ModifiedCount), nil
}

func (r *mongoRepository) ScrubPasswordPlain(ctx context.Context) (int, error) {
	if r.col == nil {
		return 0, nil
	}
	res, err := r.col.UpdateMany(ctx,
		bson.M{
			"role":          RoleSuperAdmin,
			"passwordPlain": bson.M{"$exists": true, "$ne": ""},
		},
		bson.M{"$unset": bson.M{"passwordPlain": ""}},
	)
	if err != nil {
		return 0, err
	}
	return int(res.ModifiedCount), nil
}

// BackfillPublicIDs assigns publicId to legacy documents that lack one.
// Legacy docs keep their previous external id (_id hex) so existing API refs stay valid.
func (r *mongoRepository) BackfillPublicIDs(ctx context.Context) (int, error) {
	if r.col == nil {
		return 0, nil
	}
	filter := bson.M{
		"$or": []bson.M{
			{"publicId": bson.M{"$exists": false}},
			{"publicId": ""},
			{"publicId": nil},
		},
	}
	cur, err := r.col.Find(ctx, filter)
	if err != nil {
		return 0, err
	}
	defer cur.Close(ctx)

	updated := 0
	for cur.Next(ctx) {
		var doc userDoc
		if err := cur.Decode(&doc); err != nil {
			return updated, err
		}
		pid := doc.OID.Hex()
		if pid == "" || doc.OID.IsZero() {
			pid, err = NewPublicID()
			if err != nil {
				return updated, err
			}
		}
		res, err := r.col.UpdateOne(ctx,
			bson.M{"_id": doc.OID},
			bson.M{"$set": bson.M{"publicId": pid}},
		)
		if err != nil {
			return updated, err
		}
		if res.ModifiedCount > 0 {
			updated++
		}
	}
	return updated, cur.Err()
}

func (r *mongoRepository) Create(ctx context.Context, u *User) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	if strings.TrimSpace(u.ID) == "" {
		pid, err := NewPublicID()
		if err != nil {
			return err
		}
		u.ID = pid
	}
	doc := toDoc(u)
	if doc.OID.IsZero() {
		doc.OID = primitive.NewObjectID()
	}
	doc.PublicID = u.ID
	_, err := r.col.InsertOne(ctx, doc)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return errormap.ErrConflict
		}
		return err
	}
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*User, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, errormap.ErrNotFound
	}
	var doc userDoc
	err := r.col.FindOne(ctx, bson.M{"publicId": id}).Decode(&doc)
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
	publicID := strings.TrimSpace(u.ID)
	if publicID == "" {
		return errormap.ErrNotFound
	}
	var existing userDoc
	err := r.col.FindOne(ctx, bson.M{"publicId": publicID}).Decode(&existing)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return errormap.ErrNotFound
		}
		return err
	}
	u.UpdatedAt = time.Now().UTC()
	doc := toDoc(u)
	doc.OID = existing.OID
	doc.PublicID = publicID
	res, err := r.col.ReplaceOne(ctx, bson.M{"_id": existing.OID}, doc)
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

func (r *mongoRepository) ListPublicTeam(ctx context.Context) ([]*User, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	filter := bson.M{
		"isActive":      true,
		"showOnWebsite": true,
	}
	opts := options.Find().SetSort(bson.D{{Key: "name", Value: 1}}).SetLimit(100)
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var users []*User
	for cur.Next(ctx) {
		var doc userDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		users = append(users, fromDoc(&doc))
	}
	if err := cur.Err(); err != nil {
		return nil, err
	}
	return users, nil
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
	langs := u.Languages
	if langs == nil {
		langs = []string{}
	}
	return &userDoc{
		PublicID:            strings.TrimSpace(u.ID),
		Name:                u.Name,
		Email:               strings.ToLower(strings.TrimSpace(u.Email)),
		PasswordHash:        u.PasswordHash,
		PasswordPlain:       u.PasswordPlain,
		Phone:               u.Phone,
		Role:                u.Role,
		Avatar:              u.Avatar,
		Department:          u.Department,
		IsActive:            u.IsActive,
		ShowOnWebsite:       u.ShowOnWebsite,
		JobTitle:            u.JobTitle,
		Specialty:           u.Specialty,
		Experience:          u.Experience,
		Languages:           langs,
		Accent:              u.Accent,
		Rating:              u.Rating,
		Deals:               u.Deals,
		TwoFactorEnabled:    u.TwoFactorEnabled,
		SecurityEmailAlerts: &alerts,
		CreatedAt:           u.CreatedAt,
		UpdatedAt:           u.UpdatedAt,
	}
}

func fromDoc(doc *userDoc) *User {
	alerts := true
	if doc.SecurityEmailAlerts != nil {
		alerts = *doc.SecurityEmailAlerts
	}
	langs := doc.Languages
	if langs == nil {
		langs = []string{}
	}
	return &User{
		ID:                  doc.PublicID,
		Name:                doc.Name,
		Email:               doc.Email,
		PasswordHash:        doc.PasswordHash,
		PasswordPlain:       doc.PasswordPlain,
		Phone:               doc.Phone,
		Role:                doc.Role,
		Avatar:              doc.Avatar,
		Department:          doc.Department,
		IsActive:            doc.IsActive,
		ShowOnWebsite:       doc.ShowOnWebsite,
		JobTitle:            doc.JobTitle,
		Specialty:           doc.Specialty,
		Experience:          doc.Experience,
		Languages:           langs,
		Accent:              doc.Accent,
		Rating:              doc.Rating,
		Deals:               doc.Deals,
		TwoFactorEnabled:    doc.TwoFactorEnabled,
		SecurityEmailAlerts: alerts,
		CreatedAt:           doc.CreatedAt,
		UpdatedAt:           doc.UpdatedAt,
	}
}
