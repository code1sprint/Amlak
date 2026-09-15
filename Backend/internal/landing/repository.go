package landing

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

const collectionName = "landing"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	Get(ctx context.Context) (*Landing, error)
	Upsert(ctx context.Context, l *Landing) error
}

type mongoRepository struct {
	col *mongo.Collection
}

type landingDoc struct {
	ID           primitive.ObjectID   `bson:"_id,omitempty"`
	Key          string               `bson:"key"`
	SEO          SEO                  `bson:"seo"`
	NavLinks     []NavLink            `bson:"navLinks"`
	Visibility   SectionVisibility    `bson:"visibility"`
	Hero         HeroContent          `bson:"hero"`
	TrustedBy    TrustedByContent     `bson:"trustedBy"`
	SmartSearch  SmartSearchContent   `bson:"smartSearch"`
	Featured     FeaturedContent      `bson:"featured"`
	Map          MapContent           `bson:"map"`
	Categories   CategoriesContent    `bson:"categories"`
	Why          WhyContent           `bson:"why"`
	Workflow     WorkflowContent      `bson:"workflow"`
	Analytics    AnalyticsContent     `bson:"analytics"`
	Testimonials TestimonialsContent  `bson:"testimonials"`
	Agents       AgentsContent        `bson:"agents"`
	Mobile       MobileContent        `bson:"mobile"`
	Blog         BlogContent          `bson:"blog"`
	FAQ          FAQContent           `bson:"faq"`
	CTA          CTAContent           `bson:"cta"`
	Footer       FooterContent        `bson:"footer"`
	CreatedAt    time.Time            `bson:"createdAt"`
	UpdatedAt    time.Time            `bson:"updatedAt"`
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

func (r *mongoRepository) Get(ctx context.Context) (*Landing, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc landingDoc
	err := r.col.FindOne(ctx, bson.M{"key": SingletonKey}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Upsert(ctx context.Context, l *Landing) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	if l.Key == "" {
		l.Key = SingletonKey
	}
	doc := toDoc(l)
	filter := bson.M{"key": l.Key}
	opts := options.Update().SetUpsert(true)

	setDoc := bson.M{
		"key":          doc.Key,
		"seo":          doc.SEO,
		"navLinks":     doc.NavLinks,
		"visibility":   doc.Visibility,
		"hero":         doc.Hero,
		"trustedBy":    doc.TrustedBy,
		"smartSearch":  doc.SmartSearch,
		"featured":     doc.Featured,
		"map":          doc.Map,
		"categories":   doc.Categories,
		"why":          doc.Why,
		"workflow":     doc.Workflow,
		"analytics":    doc.Analytics,
		"testimonials": doc.Testimonials,
		"agents":       doc.Agents,
		"mobile":       doc.Mobile,
		"blog":         doc.Blog,
		"faq":          doc.FAQ,
		"cta":          doc.CTA,
		"footer":       doc.Footer,
		"updatedAt":    doc.UpdatedAt,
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

	if l.ID == "" {
		var saved landingDoc
		if err := r.col.FindOne(ctx, filter).Decode(&saved); err == nil {
			l.ID = saved.ID.Hex()
			l.CreatedAt = saved.CreatedAt
		} else if res.UpsertedID != nil {
			if oid, ok := res.UpsertedID.(primitive.ObjectID); ok {
				l.ID = oid.Hex()
			}
		}
	}
	return nil
}

func toDoc(l *Landing) *landingDoc {
	doc := &landingDoc{
		Key:          l.Key,
		SEO:          l.SEO,
		NavLinks:     l.NavLinks,
		Visibility:   l.Visibility,
		Hero:         l.Hero,
		TrustedBy:    l.TrustedBy,
		SmartSearch:  l.SmartSearch,
		Featured:     l.Featured,
		Map:          l.Map,
		Categories:   l.Categories,
		Why:          l.Why,
		Workflow:     l.Workflow,
		Analytics:    l.Analytics,
		Testimonials: l.Testimonials,
		Agents:       l.Agents,
		Mobile:       l.Mobile,
		Blog:         l.Blog,
		FAQ:          l.FAQ,
		CTA:          l.CTA,
		Footer:       l.Footer,
		CreatedAt:    l.CreatedAt,
		UpdatedAt:    l.UpdatedAt,
	}
	if l.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(l.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func fromDoc(doc *landingDoc) *Landing {
	return &Landing{
		ID:           doc.ID.Hex(),
		Key:          doc.Key,
		SEO:          doc.SEO,
		NavLinks:     doc.NavLinks,
		Visibility:   doc.Visibility,
		Hero:         doc.Hero,
		TrustedBy:    doc.TrustedBy,
		SmartSearch:  doc.SmartSearch,
		Featured:     doc.Featured,
		Map:          doc.Map,
		Categories:   doc.Categories,
		Why:          doc.Why,
		Workflow:     doc.Workflow,
		Analytics:    doc.Analytics,
		Testimonials: doc.Testimonials,
		Agents:       doc.Agents,
		Mobile:       doc.Mobile,
		Blog:         doc.Blog,
		FAQ:          doc.FAQ,
		CTA:          doc.CTA,
		Footer:       doc.Footer,
		CreatedAt:    doc.CreatedAt,
		UpdatedAt:    doc.UpdatedAt,
	}
}
