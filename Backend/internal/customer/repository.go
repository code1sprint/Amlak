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
	BackfillPublicIDs(ctx context.Context) (int, error)
	Create(ctx context.Context, c *Customer) error
	FindByID(ctx context.Context, id string) (*Customer, error)
	FindByIDIncludingDeleted(ctx context.Context, id string) (*Customer, error)
	FindByMobile(ctx context.Context, mobile string) (*Customer, error)
	FindByNationalCode(ctx context.Context, nationalCode string) (*Customer, error)
	Update(ctx context.Context, c *Customer) error
	Delete(ctx context.Context, id string) error
	SoftDelete(ctx context.Context, id string, deletedBy, deletedByName, deletedByRole, statusAtDelete string) error
	ClearSoftDelete(ctx context.Context, id string) error
	MarkUserPurged(ctx context.Context, id string, at time.Time) error
	ListTrash(ctx context.Context, deletedBy string, page, limit int) ([]*Customer, int64, error)
	ListDeletionLog(ctx context.Context, excludeDeletedBy string, page, limit int) ([]*Customer, int64, error)
	AutoPurgeExpired(ctx context.Context, olderThan time.Time) (int64, error)
	List(ctx context.Context, q ListCustomersQuery) ([]*Customer, int64, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type customerDoc struct {
	OID                  primitive.ObjectID `bson:"_id,omitempty"`
	PublicID             string             `bson:"publicId"`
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
	MarketingOptOut      bool               `bson:"marketingOptOut"`
	CreatedAt            time.Time          `bson:"createdAt"`
	UpdatedAt            time.Time          `bson:"updatedAt"`

	DeletedAt      *time.Time `bson:"deletedAt,omitempty"`
	DeletedBy      string     `bson:"deletedBy,omitempty"`
	DeletedByName  string     `bson:"deletedByName,omitempty"`
	DeletedByRole  string     `bson:"deletedByRole,omitempty"`
	UserPurgedAt   *time.Time `bson:"userPurgedAt,omitempty"`
	StatusAtDelete string     `bson:"statusAtDelete,omitempty"`

	OriginalConsultantID   string     `bson:"originalConsultantId,omitempty"`
	OriginalConsultantName string     `bson:"originalConsultantName,omitempty"`
	OwnershipTransferredAt *time.Time `bson:"ownershipTransferredAt,omitempty"`
	OwnershipTransferredBy string     `bson:"ownershipTransferredBy,omitempty"`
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
		{Keys: bson.D{{Key: "deletedAt", Value: 1}}},
		{Keys: bson.D{{Key: "deletedBy", Value: 1}}},
		{Keys: bson.D{{Key: "userPurgedAt", Value: 1}}},
	})
	return err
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
		var doc customerDoc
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

func (r *mongoRepository) Create(ctx context.Context, c *Customer) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	if strings.TrimSpace(c.ID) == "" {
		pid, err := NewPublicID()
		if err != nil {
			return err
		}
		c.ID = pid
	}
	doc := toDoc(c)
	if doc.OID.IsZero() {
		doc.OID = primitive.NewObjectID()
	}
	doc.PublicID = c.ID
	_, err := r.col.InsertOne(ctx, doc)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return errormap.ErrConflict
		}
		return err
	}
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*Customer, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, errormap.ErrNotFound
	}
	var doc customerDoc
	err := r.col.FindOne(ctx, bson.M{"publicId": id, "deletedAt": nil}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) FindByIDIncludingDeleted(ctx context.Context, id string) (*Customer, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, errormap.ErrNotFound
	}
	var doc customerDoc
	err := r.col.FindOne(ctx, bson.M{"publicId": id}).Decode(&doc)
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
	err := r.col.FindOne(ctx, bson.M{"mobile": normalizeMobile(mobile), "deletedAt": nil}).Decode(&doc)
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
	err := r.col.FindOne(ctx, bson.M{"nationalCode": code, "deletedAt": nil}).Decode(&doc)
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
	publicID := strings.TrimSpace(c.ID)
	if publicID == "" {
		return errormap.ErrNotFound
	}
	var existing customerDoc
	err := r.col.FindOne(ctx, bson.M{"publicId": publicID}).Decode(&existing)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return errormap.ErrNotFound
		}
		return err
	}
	c.UpdatedAt = time.Now().UTC()
	doc := toDoc(c)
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

func (r *mongoRepository) SoftDelete(ctx context.Context, id string, deletedBy, deletedByName, deletedByRole, statusAtDelete string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return errormap.ErrNotFound
	}
	now := time.Now().UTC()
	res, err := r.col.UpdateOne(ctx,
		bson.M{"publicId": id, "deletedAt": nil},
		bson.M{"$set": bson.M{
			"deletedAt":      now,
			"deletedBy":      deletedBy,
			"deletedByName":  deletedByName,
			"deletedByRole":  deletedByRole,
			"statusAtDelete": statusAtDelete,
			"userPurgedAt":   nil,
			"updatedAt":      now,
		}},
	)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) ClearSoftDelete(ctx context.Context, id string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return errormap.ErrNotFound
	}
	now := time.Now().UTC()
	res, err := r.col.UpdateOne(ctx,
		bson.M{"publicId": id},
		bson.M{
			"$unset": bson.M{
				"deletedAt":      "",
				"deletedBy":      "",
				"deletedByName":  "",
				"deletedByRole":  "",
				"userPurgedAt":   "",
				"statusAtDelete": "",
			},
			"$set": bson.M{"updatedAt": now},
		},
	)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) MarkUserPurged(ctx context.Context, id string, at time.Time) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return errormap.ErrNotFound
	}
	res, err := r.col.UpdateOne(ctx,
		bson.M{"publicId": id, "deletedAt": bson.M{"$ne": nil}, "userPurgedAt": nil},
		bson.M{"$set": bson.M{"userPurgedAt": at.UTC(), "updatedAt": at.UTC()}},
	)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) ListTrash(ctx context.Context, deletedBy string, page, limit int) ([]*Customer, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}
	filter := bson.M{
		"deletedAt":    bson.M{"$ne": nil},
		"deletedBy":    deletedBy,
		"userPurgedAt": nil,
	}
	return r.listFiltered(ctx, filter, page, limit, "deletedAt")
}

func (r *mongoRepository) ListDeletionLog(ctx context.Context, excludeDeletedBy string, page, limit int) ([]*Customer, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}
	filter := bson.M{
		"deletedAt": bson.M{"$ne": nil},
		"deletedBy": bson.M{"$ne": excludeDeletedBy},
	}
	return r.listFiltered(ctx, filter, page, limit, "deletedAt")
}

func (r *mongoRepository) AutoPurgeExpired(ctx context.Context, olderThan time.Time) (int64, error) {
	if r.col == nil {
		return 0, nil
	}
	res, err := r.col.UpdateMany(ctx,
		bson.M{
			"deletedAt":     bson.M{"$ne": nil, "$lte": olderThan},
			"userPurgedAt":  nil,
			"deletedByRole": bson.M{"$ne": "SUPER_ADMIN"},
		},
		bson.M{"$set": bson.M{"userPurgedAt": time.Now().UTC()}},
	)
	if err != nil {
		return 0, err
	}
	return res.ModifiedCount, nil
}

func (r *mongoRepository) listFiltered(ctx context.Context, filter bson.M, page, limit int, sortField string) ([]*Customer, int64, error) {
	total, err := r.col.CountDocuments(ctx, filter)
	if err != nil {
		return nil, 0, err
	}
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 10
	}
	if limit > 100 {
		limit = 100
	}
	skip := int64((page - 1) * limit)
	opts := options.Find().SetSkip(skip).SetLimit(int64(limit)).SetSort(bson.D{{Key: sortField, Value: -1}})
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
	return items, total, cur.Err()
}

func (r *mongoRepository) Delete(ctx context.Context, id string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return errormap.ErrNotFound
	}
	res, err := r.col.DeleteOne(ctx, bson.M{"publicId": id})
	if err != nil {
		return err
	}
	if res.DeletedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) List(ctx context.Context, q ListCustomersQuery) ([]*Customer, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}

	filter := bson.M{"deletedAt": nil}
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
	return &customerDoc{
		PublicID:             strings.TrimSpace(c.ID),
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
		MarketingOptOut:      c.MarketingOptOut,
		CreatedAt:            c.CreatedAt,
		UpdatedAt:            c.UpdatedAt,
		DeletedAt:            c.DeletedAt,
		DeletedBy:            c.DeletedBy,
		DeletedByName:        c.DeletedByName,
		DeletedByRole:        c.DeletedByRole,
		UserPurgedAt:         c.UserPurgedAt,
		StatusAtDelete:       c.StatusAtDelete,
		OriginalConsultantID:   c.OriginalConsultantID,
		OriginalConsultantName: c.OriginalConsultantName,
		OwnershipTransferredAt: c.OwnershipTransferredAt,
		OwnershipTransferredBy: c.OwnershipTransferredBy,
	}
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
		ID:                   doc.PublicID,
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
		MarketingOptOut:      doc.MarketingOptOut,
		CreatedAt:            doc.CreatedAt,
		UpdatedAt:            doc.UpdatedAt,
		DeletedAt:            doc.DeletedAt,
		DeletedBy:            doc.DeletedBy,
		DeletedByName:        doc.DeletedByName,
		DeletedByRole:        doc.DeletedByRole,
		UserPurgedAt:         doc.UserPurgedAt,
		StatusAtDelete:       doc.StatusAtDelete,
		OriginalConsultantID:   doc.OriginalConsultantID,
		OriginalConsultantName: doc.OriginalConsultantName,
		OwnershipTransferredAt: doc.OwnershipTransferredAt,
		OwnershipTransferredBy: doc.OwnershipTransferredBy,
	}
}
