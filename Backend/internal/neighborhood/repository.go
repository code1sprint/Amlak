package neighborhood

import (
	"context"
	"strings"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"

	"github.com/soheil/amlak/backend/pkg/database"
)

const CollectionName = "neighborhoods"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	List(ctx context.Context, city string) ([]*Neighborhood, error)
	CreateIfNotExist(ctx context.Context, name, city, createdBy string) (*Neighborhood, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

func NewRepository(db *database.Mongo) Repository {
	if db == nil {
		return &mongoRepository{}
	}
	return &mongoRepository{col: db.Database.Collection(CollectionName)}
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	if r.col == nil {
		return nil
	}
	_, err := r.col.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys: bson.D{
			{Key: "city", Value: 1},
			{Key: "name", Value: 1},
		},
		Options: options.Index().SetUnique(true),
	})
	return err
}

func (r *mongoRepository) List(ctx context.Context, city string) ([]*Neighborhood, error) {
	if r.col == nil {
		return nil, nil
	}
	filter := bson.M{}
	city = strings.TrimSpace(city)
	if city != "" {
		filter["city"] = city
	}

	opts := options.Find().SetSort(bson.D{{Key: "name", Value: 1}})
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var items []*Neighborhood
	for cur.Next(ctx) {
		var doc neighborhoodDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		items = append(items, &Neighborhood{
			ID:        doc.ID.Hex(),
			Name:      doc.Name,
			City:      doc.City,
			CreatedBy: doc.CreatedBy,
			CreatedAt: doc.CreatedAt,
		})
	}
	return items, cur.Err()
}

func (r *mongoRepository) CreateIfNotExist(ctx context.Context, name, city, createdBy string) (*Neighborhood, error) {
	if r.col == nil {
		return &Neighborhood{
			ID:        primitive.NewObjectID().Hex(),
			Name:      name,
			City:      city,
			CreatedBy: createdBy,
			CreatedAt: time.Now().UTC(),
		}, nil
	}
	name = strings.TrimSpace(name)
	city = strings.TrimSpace(city)
	if city == "" {
		city = "اردبیل"
	}

	now := time.Now().UTC()
	filter := bson.M{"city": city, "name": name}
	update := bson.M{
		"$setOnInsert": bson.M{
			"name":      name,
			"city":      city,
			"createdBy": createdBy,
			"createdAt": now,
		},
	}
	opts := options.FindOneAndUpdate().SetUpsert(true).SetReturnDocument(options.After)
	var doc neighborhoodDoc
	err := r.col.FindOneAndUpdate(ctx, filter, update, opts).Decode(&doc)
	if err != nil {
		return nil, err
	}
	return &Neighborhood{
		ID:        doc.ID.Hex(),
		Name:      doc.Name,
		City:      doc.City,
		CreatedBy: doc.CreatedBy,
		CreatedAt: doc.CreatedAt,
	}, nil
}
