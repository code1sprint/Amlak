package customer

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

const collectionName = "customers"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	Create(ctx context.Context, c *Customer) error
	FindByID(ctx context.Context, id string) (*Customer, error)
	FindByMobile(ctx context.Context, mobile string) (*Customer, error)
	FindByNationalCode(ctx context.Context, nationalCode string) (*Customer, error)
	Update(ctx context.Context, c *Customer) error
	List(ctx context.Context, q ListCustomersQuery) ([]*Customer, int64, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type customerDoc struct {
	ID                   primitive.ObjectID `bson:"_id,omitempty"`
	Name                 string             `bson:"name"`
	Phone                string             `bson:"phone"`
	Mobile               string             `bson:"mobile"`
	Email                string             `bson:"email"`
	NationalCode         string             `bson:"nationalCode"`
	Roles                []string           `bson:"roles"`
	Notes                string             `bson:"notes"`
	AssignedConsultantID string             `bson:"assignedConsultantId"`
	Tags                 []string           `bson:"tags"`
	IsActive             bool               `bson:"isActive"`
	CreatedAt            time.Time          `bson:"createdAt"`
	UpdatedAt            time.Time          `bson:"updatedAt"`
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
			Keys:    bson.D{{Key: "mobile", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys: bson.D{{Key: "nationalCode", Value: 1}},
			Options: options.Index().
				SetUnique(true).
				SetPartialFilterExpression(bson.M{
					"nationalCode": bson.M{"$type": "string", "$gt": ""},
				}),
		},
		{Keys: bson.D{{Key: "roles", Value: 1}}},
		{Keys: bson.D{{Key: "assignedConsultantId", Value: 1}}},
		{Keys: bson.D{{Key: "isActive", Value: 1}}},
		{Keys: bson.D{{Key: "createdAt", Value: -1}}},
	})
	return err
}

func (r *mongoRepository) Create(ctx context.Context, c *Customer) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	doc := toDoc(c)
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
	c.ID = doc.ID.Hex()
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*Customer, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc customerDoc
	err = r.col.FindOne(ctx, bson.M{"_id": oid}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) FindByMobile(ctx context.Context, mobile string) (*Customer, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc customerDoc
	err := r.col.FindOne(ctx, bson.M{"mobile": normalizeMobile(mobile)}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) FindByNationalCode(ctx context.Context, nationalCode string) (*Customer, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	code := strings.TrimSpace(nationalCode)
	if code == "" {
		return nil, errormap.ErrNotFound
	}
	var doc customerDoc
	err := r.col.FindOne(ctx, bson.M{"nationalCode": code}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Update(ctx context.Context, c *Customer) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(c.ID)
	if err != nil {
		return errormap.ErrNotFound
	}
	c.UpdatedAt = time.Now().UTC()
	doc := toDoc(c)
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

func (r *mongoRepository) List(ctx context.Context, q ListCustomersQuery) ([]*Customer, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}

	filter := bson.M{}
	if q.Search != "" {
		term := strings.TrimSpace(q.Search)
		filter["$or"] = []bson.M{
			{"name": bson.M{"$regex": term, "$options": "i"}},
			{"mobile": bson.M{"$regex": term, "$options": "i"}},
			{"phone": bson.M{"$regex": term, "$options": "i"}},
			{"email": bson.M{"$regex": term, "$options": "i"}},
			{"nationalCode": bson.M{"$regex": term, "$options": "i"}},
		}
	}
	if q.Role != "" {
		filter["roles"] = q.Role
	}
	if q.AssignedConsultantID != "" {
		filter["assignedConsultantId"] = q.AssignedConsultantID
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

	var items []*Customer
	for cur.Next(ctx) {
		var doc customerDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, 0, err
		}
		items = append(items, fromDoc(&doc))
	}
	if err := cur.Err(); err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func mapSortField(sortBy string) string {
	switch sortBy {
	case "mobile":
		return "mobile"
	case "name":
		return "name"
	case "updatedAt":
		return "updatedAt"
	default:
		return "createdAt"
	}
}

func normalizeMobile(mobile string) string {
	return strings.TrimSpace(mobile)
}

func toDoc(c *Customer) *customerDoc {
	roles := c.Roles
	if roles == nil {
		roles = []string{}
	}
	tags := c.Tags
	if tags == nil {
		tags = []string{}
	}
	doc := &customerDoc{
		Name:                 strings.TrimSpace(c.Name),
		Phone:                strings.TrimSpace(c.Phone),
		Mobile:               normalizeMobile(c.Mobile),
		Email:                strings.ToLower(strings.TrimSpace(c.Email)),
		NationalCode:         strings.TrimSpace(c.NationalCode),
		Roles:                roles,
		Notes:                c.Notes,
		AssignedConsultantID: strings.TrimSpace(c.AssignedConsultantID),
		Tags:                 tags,
		IsActive:             c.IsActive,
		CreatedAt:            c.CreatedAt,
		UpdatedAt:            c.UpdatedAt,
	}
	if c.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(c.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func fromDoc(doc *customerDoc) *Customer {
	roles := doc.Roles
	if roles == nil {
		roles = []string{}
	}
	tags := doc.Tags
	if tags == nil {
		tags = []string{}
	}
	return &Customer{
		ID:                   doc.ID.Hex(),
		Name:                 doc.Name,
		Phone:                doc.Phone,
		Mobile:               doc.Mobile,
		Email:                doc.Email,
		NationalCode:         doc.NationalCode,
		Roles:                roles,
		Notes:                doc.Notes,
		AssignedConsultantID: doc.AssignedConsultantID,
		Tags:                 tags,
		IsActive:             doc.IsActive,
		CreatedAt:            doc.CreatedAt,
		UpdatedAt:            doc.UpdatedAt,
	}
}
