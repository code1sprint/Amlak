package property

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/database"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

const collectionName = "properties"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	Create(ctx context.Context, p *Property) error
	FindByID(ctx context.Context, id string) (*Property, error)
	FindByCode(ctx context.Context, code string) (*Property, error)
	Update(ctx context.Context, p *Property) error
	List(ctx context.Context, q ListPropertiesQuery) ([]*Property, int64, error)
	Count(ctx context.Context) (int64, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type propertyDoc struct {
	ID              primitive.ObjectID `bson:"_id,omitempty"`
	Code            string             `bson:"code"`
	Title           string             `bson:"title"`
	Address         string             `bson:"address"`
	City            string             `bson:"city"`
	District        string             `bson:"district"`
	Area            float64            `bson:"area"`
	Price           float64            `bson:"price"`
	Mortgage        float64            `bson:"mortgage"`
	Rent            float64            `bson:"rent"`
	PropertyType    string             `bson:"propertyType"`
	Rooms           int                `bson:"rooms"`
	Floor           int                `bson:"floor"`
	Parking         bool               `bson:"parking"`
	Elevator        bool               `bson:"elevator"`
	Warehouse       bool               `bson:"warehouse"`
	Images          []string           `bson:"images"`
	Coordinates     Coordinates        `bson:"coordinates"`
	Status          string             `bson:"status"`
	OwnerCustomerID string             `bson:"ownerCustomerId"`
	ConsultantID    string             `bson:"consultantId"`
	Description     string             `bson:"description"`
	DealType        string             `bson:"dealType"`
	CreatedAt       time.Time          `bson:"createdAt"`
	UpdatedAt       time.Time          `bson:"updatedAt"`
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
			Keys:    bson.D{{Key: "code", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{Keys: bson.D{{Key: "status", Value: 1}}},
		{Keys: bson.D{{Key: "dealType", Value: 1}}},
		{Keys: bson.D{{Key: "propertyType", Value: 1}}},
		{Keys: bson.D{{Key: "ownerCustomerId", Value: 1}}},
		{Keys: bson.D{{Key: "consultantId", Value: 1}}},
		{Keys: bson.D{{Key: "createdAt", Value: -1}}},
	})
	return err
}

func (r *mongoRepository) Create(ctx context.Context, p *Property) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	doc := toDoc(p)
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
	p.ID = doc.ID.Hex()
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*Property, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc propertyDoc
	err = r.col.FindOne(ctx, bson.M{"_id": oid}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) FindByCode(ctx context.Context, code string) (*Property, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc propertyDoc
	err := r.col.FindOne(ctx, bson.M{"code": strings.TrimSpace(code)}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Update(ctx context.Context, p *Property) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(p.ID)
	if err != nil {
		return errormap.ErrNotFound
	}
	p.UpdatedAt = time.Now().UTC()
	doc := toDoc(p)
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

func (r *mongoRepository) Count(ctx context.Context) (int64, error) {
	if r.col == nil {
		return 0, errormap.ErrInternal
	}
	return r.col.CountDocuments(ctx, bson.M{})
}

func (r *mongoRepository) List(ctx context.Context, q ListPropertiesQuery) ([]*Property, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}
	filter := bson.M{}
	if q.Search != "" {
		term := strings.TrimSpace(q.Search)
		filter["$or"] = []bson.M{
			{"title": bson.M{"$regex": term, "$options": "i"}},
			{"code": bson.M{"$regex": term, "$options": "i"}},
			{"address": bson.M{"$regex": term, "$options": "i"}},
			{"city": bson.M{"$regex": term, "$options": "i"}},
			{"district": bson.M{"$regex": term, "$options": "i"}},
		}
	}
	if q.Status != "" {
		filter["status"] = q.Status
	}
	if q.DealType != "" {
		filter["dealType"] = q.DealType
	}
	if q.PropertyType != "" {
		filter["propertyType"] = q.PropertyType
	}
	if q.OwnerCustomerID != "" {
		filter["ownerCustomerId"] = q.OwnerCustomerID
	}
	if q.ConsultantID != "" {
		filter["consultantId"] = q.ConsultantID
	}
	if q.City != "" {
		filter["city"] = q.City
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

	sortField := "createdAt"
	switch q.SortBy {
	case "price":
		sortField = "price"
	case "title":
		sortField = "title"
	case "updatedAt":
		sortField = "updatedAt"
	}
	sortDir := int32(-1)
	if strings.EqualFold(q.SortOrder, "asc") {
		sortDir = 1
	}

	opts := options.Find().SetSkip(skip).SetLimit(int64(limit)).SetSort(bson.D{{Key: sortField, Value: sortDir}})
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)

	var items []*Property
	for cur.Next(ctx) {
		var doc propertyDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, 0, err
		}
		items = append(items, fromDoc(&doc))
	}
	return items, total, cur.Err()
}

func toDoc(p *Property) *propertyDoc {
	images := p.Images
	if images == nil {
		images = []string{}
	}
	doc := &propertyDoc{
		Code:            strings.TrimSpace(p.Code),
		Title:           strings.TrimSpace(p.Title),
		Address:         strings.TrimSpace(p.Address),
		City:            strings.TrimSpace(p.City),
		District:        strings.TrimSpace(p.District),
		Area:            p.Area,
		Price:           p.Price,
		Mortgage:        p.Mortgage,
		Rent:            p.Rent,
		PropertyType:    p.PropertyType,
		Rooms:           p.Rooms,
		Floor:           p.Floor,
		Parking:         p.Parking,
		Elevator:        p.Elevator,
		Warehouse:       p.Warehouse,
		Images:          images,
		Coordinates:     p.Coordinates,
		Status:          p.Status,
		OwnerCustomerID: strings.TrimSpace(p.OwnerCustomerID),
		ConsultantID:    strings.TrimSpace(p.ConsultantID),
		Description:     p.Description,
		DealType:        p.DealType,
		CreatedAt:       p.CreatedAt,
		UpdatedAt:       p.UpdatedAt,
	}
	if p.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(p.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func fromDoc(doc *propertyDoc) *Property {
	images := doc.Images
	if images == nil {
		images = []string{}
	}
	return &Property{
		ID:              doc.ID.Hex(),
		Code:            doc.Code,
		Title:           doc.Title,
		Address:         doc.Address,
		City:            doc.City,
		District:        doc.District,
		Area:            doc.Area,
		Price:           doc.Price,
		Mortgage:        doc.Mortgage,
		Rent:            doc.Rent,
		PropertyType:    doc.PropertyType,
		Rooms:           doc.Rooms,
		Floor:           doc.Floor,
		Parking:         doc.Parking,
		Elevator:        doc.Elevator,
		Warehouse:       doc.Warehouse,
		Images:          images,
		Coordinates:     doc.Coordinates,
		Status:          doc.Status,
		OwnerCustomerID: doc.OwnerCustomerID,
		ConsultantID:    doc.ConsultantID,
		Description:     doc.Description,
		DealType:        doc.DealType,
		CreatedAt:       doc.CreatedAt,
		UpdatedAt:       doc.UpdatedAt,
	}
}

func NextCode(n int64) string {
	return fmt.Sprintf("P-%04d", n+1)
}
