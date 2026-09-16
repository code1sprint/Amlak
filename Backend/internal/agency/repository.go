package agency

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

const collectionName = "agency"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	Get(ctx context.Context) (*Agency, error)
	Upsert(ctx context.Context, a *Agency) error
}

type mongoRepository struct {
	col *mongo.Collection
}

type agencyDoc struct {
	ID              primitive.ObjectID `bson:"_id,omitempty"`
	Key             string             `bson:"key"`
	Name            string             `bson:"name"`
	ShortName       string             `bson:"shortName"`
	EnglishName     string             `bson:"englishName"`
	Suffix          string             `bson:"suffix"`
	Tagline         string             `bson:"tagline"`
	LogoLightURL    string             `bson:"logoLightUrl"`
	LogoDarkURL     string             `bson:"logoDarkUrl"`
	FaviconURL      string             `bson:"faviconUrl"`
	FaviconAppleURL string             `bson:"faviconAppleUrl"`
	PrimaryColor    string             `bson:"primaryColor"`
	Phone           string             `bson:"phone"`
	Mobile          string             `bson:"mobile"`
	WhatsApp        string             `bson:"whatsapp"`
	Email           string             `bson:"email"`
	SupportEmail    string             `bson:"supportEmail"`
	Address         string             `bson:"address"`
	Website         string             `bson:"website"`
	Instagram       string             `bson:"instagram"`
	Telegram        string             `bson:"telegram"`
	LinkedIn        string             `bson:"linkedin"`
	WelcomeMessage  string             `bson:"welcomeMessage"`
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
	_, err := r.col.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys:    bson.D{{Key: "key", Value: 1}},
		Options: options.Index().SetUnique(true),
	})
	return err
}

func (r *mongoRepository) Get(ctx context.Context) (*Agency, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc agencyDoc
	err := r.col.FindOne(ctx, bson.M{"key": SingletonKey}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Upsert(ctx context.Context, a *Agency) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	if a.Key == "" {
		a.Key = SingletonKey
	}
	doc := toDoc(a)
	filter := bson.M{"key": a.Key}
	opts := options.Update().SetUpsert(true)

	setDoc := bson.M{
		"key":             doc.Key,
		"name":            doc.Name,
		"shortName":       doc.ShortName,
		"englishName":     doc.EnglishName,
		"suffix":          doc.Suffix,
		"tagline":         doc.Tagline,
		"logoLightUrl":    doc.LogoLightURL,
		"logoDarkUrl":     doc.LogoDarkURL,
		"faviconUrl":      doc.FaviconURL,
		"faviconAppleUrl": doc.FaviconAppleURL,
		"primaryColor":    doc.PrimaryColor,
		"phone":           doc.Phone,
		"mobile":          doc.Mobile,
		"whatsapp":        doc.WhatsApp,
		"email":           doc.Email,
		"supportEmail":    doc.SupportEmail,
		"address":         doc.Address,
		"website":         doc.Website,
		"instagram":       doc.Instagram,
		"telegram":        doc.Telegram,
		"linkedin":        doc.LinkedIn,
		"welcomeMessage":  doc.WelcomeMessage,
		"updatedAt":       doc.UpdatedAt,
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

	if a.ID == "" {
		var saved agencyDoc
		if err := r.col.FindOne(ctx, filter).Decode(&saved); err == nil {
			a.ID = saved.ID.Hex()
			a.CreatedAt = saved.CreatedAt
		} else if res.UpsertedID != nil {
			if oid, ok := res.UpsertedID.(primitive.ObjectID); ok {
				a.ID = oid.Hex()
			}
		}
	}
	return nil
}

func toDoc(a *Agency) *agencyDoc {
	doc := &agencyDoc{
		Key:             a.Key,
		Name:            a.Name,
		ShortName:       a.ShortName,
		EnglishName:     a.EnglishName,
		Suffix:          a.Suffix,
		Tagline:         a.Tagline,
		LogoLightURL:    a.LogoLightURL,
		LogoDarkURL:     a.LogoDarkURL,
		FaviconURL:      a.FaviconURL,
		FaviconAppleURL: a.FaviconAppleURL,
		PrimaryColor:    a.PrimaryColor,
		Phone:           a.Phone,
		Mobile:          a.Mobile,
		WhatsApp:        a.WhatsApp,
		Email:           a.Email,
		SupportEmail:    a.SupportEmail,
		Address:         a.Address,
		Website:         a.Website,
		Instagram:       a.Instagram,
		Telegram:        a.Telegram,
		LinkedIn:        a.LinkedIn,
		WelcomeMessage:  a.WelcomeMessage,
		CreatedAt:       a.CreatedAt,
		UpdatedAt:       a.UpdatedAt,
	}
	if a.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(a.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func fromDoc(doc *agencyDoc) *Agency {
	return &Agency{
		ID:              doc.ID.Hex(),
		Key:             doc.Key,
		Name:            doc.Name,
		ShortName:       doc.ShortName,
		EnglishName:     doc.EnglishName,
		Suffix:          doc.Suffix,
		Tagline:         doc.Tagline,
		LogoLightURL:    doc.LogoLightURL,
		LogoDarkURL:     doc.LogoDarkURL,
		FaviconURL:      doc.FaviconURL,
		FaviconAppleURL: doc.FaviconAppleURL,
		PrimaryColor:    doc.PrimaryColor,
		Phone:           doc.Phone,
		Mobile:          doc.Mobile,
		WhatsApp:        doc.WhatsApp,
		Email:           doc.Email,
		SupportEmail:    doc.SupportEmail,
		Address:         doc.Address,
		Website:         doc.Website,
		Instagram:       doc.Instagram,
		Telegram:        doc.Telegram,
		LinkedIn:        doc.LinkedIn,
		WelcomeMessage:  doc.WelcomeMessage,
		CreatedAt:       doc.CreatedAt,
		UpdatedAt:       doc.UpdatedAt,
	}
}
