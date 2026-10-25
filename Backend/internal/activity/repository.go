package activity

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

const collectionName = "activities"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	Create(ctx context.Context, a *Activity) error
	FindByID(ctx context.Context, id string) (*Activity, error)
	Update(ctx context.Context, a *Activity) error
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, q ListActivitiesQuery) ([]*Activity, int64, error)
	ListSABusy(ctx context.Context, from, to time.Time, excludeID string) ([]*Activity, error)
	ListPendingOverdue(ctx context.Context, now time.Time, limit int) ([]*Activity, error)
	ListPendingSoon(ctx context.Context, from, to time.Time, limit int) ([]*Activity, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type activityDoc struct {
	ID                  primitive.ObjectID `bson:"_id,omitempty"`
	CustomerID          string             `bson:"customerId"`
	SecondaryCustomerID string             `bson:"secondaryCustomerId,omitempty"`
	SecondPartyRole     string             `bson:"secondPartyRole,omitempty"`
	LeadID              string             `bson:"leadId,omitempty"`
	PropertyID          string             `bson:"propertyId,omitempty"`
	DealID              string             `bson:"dealId,omitempty"`
	Type                string             `bson:"type"`
	Title               string             `bson:"title"`
	Description         string             `bson:"description"`
	Status              string             `bson:"status"`
	ScheduledAt         time.Time          `bson:"scheduledAt"`
	CompletedAt         *time.Time         `bson:"completedAt,omitempty"`
	ConsultantID        string             `bson:"consultantId"`
	RequireSuperAdmin   bool               `bson:"requireSuperAdmin"`
	DurationMin         int                `bson:"durationMin"`
	Outcome             string             `bson:"outcome,omitempty"`
	OutcomeNote         string             `bson:"outcomeNote,omitempty"`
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
		{Keys: bson.D{{Key: "customerId", Value: 1}}},
		{Keys: bson.D{{Key: "secondaryCustomerId", Value: 1}}},
		{Keys: bson.D{{Key: "leadId", Value: 1}}},
		{Keys: bson.D{{Key: "propertyId", Value: 1}}},
		{Keys: bson.D{{Key: "dealId", Value: 1}}},
		{Keys: bson.D{{Key: "consultantId", Value: 1}}},
		{Keys: bson.D{{Key: "status", Value: 1}}},
		{Keys: bson.D{{Key: "type", Value: 1}}},
		{Keys: bson.D{{Key: "scheduledAt", Value: 1}}},
		{Keys: bson.D{{Key: "requireSuperAdmin", Value: 1}, {Key: "scheduledAt", Value: 1}}},
		{Keys: bson.D{{Key: "createdAt", Value: -1}}},
		{Keys: bson.D{{Key: "status", Value: 1}, {Key: "completedAt", Value: 1}}},
		{Keys: bson.D{{Key: "type", Value: 1}, {Key: "status", Value: 1}, {Key: "completedAt", Value: 1}}},
	})
	return err
}

func (r *mongoRepository) Create(ctx context.Context, a *Activity) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	doc := toDoc(a)
	if doc.ID.IsZero() {
		doc.ID = primitive.NewObjectID()
	}
	_, err := r.col.InsertOne(ctx, doc)
	if err != nil {
		return err
	}
	a.ID = doc.ID.Hex()
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*Activity, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc activityDoc
	err = r.col.FindOne(ctx, bson.M{"_id": oid}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Update(ctx context.Context, a *Activity) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(a.ID)
	if err != nil {
		return errormap.ErrNotFound
	}
	a.UpdatedAt = time.Now().UTC()
	doc := toDoc(a)
	doc.ID = oid
	res, err := r.col.ReplaceOne(ctx, bson.M{"_id": oid}, doc)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) Delete(ctx context.Context, id string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errormap.ErrNotFound
	}
	res, err := r.col.DeleteOne(ctx, bson.M{"_id": oid})
	if err != nil {
		return err
	}
	if res.DeletedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) List(ctx context.Context, q ListActivitiesQuery) ([]*Activity, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}
	filter := bson.M{}
	var andClauses []bson.M

	if q.CustomerID != "" {
		andClauses = append(andClauses, bson.M{
			"$or": []bson.M{
				{"customerId": q.CustomerID},
				{"secondaryCustomerId": q.CustomerID},
			},
		})
	} else if q.SecondaryCustomerID != "" {
		filter["secondaryCustomerId"] = q.SecondaryCustomerID
	}

	if q.LeadID != "" {
		filter["leadId"] = q.LeadID
	}
	if q.PropertyID != "" {
		filter["propertyId"] = q.PropertyID
	}
	if q.DealID != "" {
		filter["dealId"] = q.DealID
	}
	if q.ConsultantID != "" {
		filter["consultantId"] = q.ConsultantID
	}
	if q.Type != "" {
		filter["type"] = q.Type
	}
	if q.Status != "" {
		filter["status"] = q.Status
	}
	if q.Search != "" {
		re := primitive.Regex{Pattern: escapeRegex(q.Search), Options: "i"}
		andClauses = append(andClauses, bson.M{
			"$or": []bson.M{
				{"title": re},
				{"description": re},
			},
		})
	}
	if len(andClauses) > 0 {
		filter["$and"] = andClauses
	}

	rangeFilter := bson.M{}
	if t, err := time.Parse(time.RFC3339, strings.TrimSpace(q.From)); err == nil {
		rangeFilter["$gte"] = t.UTC()
	}
	if t, err := time.Parse(time.RFC3339, strings.TrimSpace(q.To)); err == nil {
		rangeFilter["$lte"] = t.UTC()
	}
	if len(rangeFilter) > 0 {
		filter["scheduledAt"] = rangeFilter
	}

	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 20
	}
	if limit > 1000 {
		limit = 1000
	}

	total, err := r.col.CountDocuments(ctx, filter)
	if err != nil {
		return nil, 0, err
	}

	sortField := "scheduledAt"
	switch q.SortBy {
	case "createdAt", "updatedAt", "scheduledAt", "title", "type", "status":
		sortField = q.SortBy
	}
	sortDir := int32(-1)
	if strings.EqualFold(q.SortOrder, "asc") {
		sortDir = 1
	}

	opts := options.Find().
		SetSort(bson.D{{Key: sortField, Value: sortDir}}).
		SetSkip(int64((page - 1) * limit)).
		SetLimit(int64(limit))

	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)

	var out []*Activity
	for cur.Next(ctx) {
		var doc activityDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, 0, err
		}
		out = append(out, fromDoc(&doc))
	}
	if err := cur.Err(); err != nil {
		return nil, 0, err
	}
	return out, total, nil
}

// ListSABusy returns pending SA-mandatory activities whose busy window may overlap [from,to).
func (r *mongoRepository) ListSABusy(ctx context.Context, from, to time.Time, excludeID string) ([]*Activity, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	// A block may start before `from` and still overlap; max duration is 480m.
	lookback := from.Add(-8 * time.Hour)
	filter := bson.M{
		"requireSuperAdmin": true,
		"status":            StatusPending,
		"scheduledAt": bson.M{
			"$gte": lookback,
			"$lt":  to,
		},
	}
	if excludeID != "" {
		if oid, err := primitive.ObjectIDFromHex(excludeID); err == nil {
			filter["_id"] = bson.M{"$ne": oid}
		}
	}
	opts := options.Find().SetSort(bson.D{{Key: "scheduledAt", Value: 1}})
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var out []*Activity
	for cur.Next(ctx) {
		var doc activityDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		a := fromDoc(&doc)
		// Keep only those that actually overlap [from, to).
		if a.BusyEnd().After(from) && a.ScheduledAt.Before(to) {
			out = append(out, a)
		}
	}
	return out, cur.Err()
}

func (r *mongoRepository) ListPendingOverdue(ctx context.Context, now time.Time, limit int) ([]*Activity, error) {
	if r.col == nil {
		return nil, nil
	}
	if limit <= 0 || limit > 1000 {
		limit = 500
	}
	filter := bson.M{
		"status":      StatusPending,
		"scheduledAt": bson.M{"$lt": now.UTC()},
	}
	opts := options.Find().SetSort(bson.D{{Key: "scheduledAt", Value: 1}}).SetLimit(int64(limit))
	return r.findActivities(ctx, filter, opts)
}

func (r *mongoRepository) ListPendingSoon(ctx context.Context, from, to time.Time, limit int) ([]*Activity, error) {
	if r.col == nil {
		return nil, nil
	}
	if limit <= 0 || limit > 1000 {
		limit = 500
	}
	filter := bson.M{
		"status": StatusPending,
		"scheduledAt": bson.M{
			"$gt":  from.UTC(),
			"$lte": to.UTC(),
		},
	}
	opts := options.Find().SetSort(bson.D{{Key: "scheduledAt", Value: 1}}).SetLimit(int64(limit))
	return r.findActivities(ctx, filter, opts)
}

func (r *mongoRepository) findActivities(ctx context.Context, filter bson.M, opts *options.FindOptions) ([]*Activity, error) {
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var out []*Activity
	for cur.Next(ctx) {
		var doc activityDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		out = append(out, fromDoc(&doc))
	}
	return out, cur.Err()
}

func toDoc(a *Activity) *activityDoc {
	oid, _ := primitive.ObjectIDFromHex(a.ID)
	return &activityDoc{
		ID:                  oid,
		CustomerID:          a.CustomerID,
		SecondaryCustomerID: a.SecondaryCustomerID,
		SecondPartyRole:     a.SecondPartyRole,
		LeadID:              a.LeadID,
		PropertyID:          a.PropertyID,
		DealID:              a.DealID,
		Type:                a.Type,
		Title:               a.Title,
		Description:         a.Description,
		Status:              a.Status,
		ScheduledAt:         a.ScheduledAt.UTC(),
		CompletedAt:         a.CompletedAt,
		ConsultantID:        a.ConsultantID,
		RequireSuperAdmin:   a.RequireSuperAdmin,
		DurationMin:         a.DurationMin,
		Outcome:             a.Outcome,
		OutcomeNote:         a.OutcomeNote,
		CreatedAt:           a.CreatedAt.UTC(),
		UpdatedAt:           a.UpdatedAt.UTC(),
	}
}

func fromDoc(doc *activityDoc) *Activity {
	return &Activity{
		ID:                  doc.ID.Hex(),
		CustomerID:          doc.CustomerID,
		SecondaryCustomerID: doc.SecondaryCustomerID,
		SecondPartyRole:     doc.SecondPartyRole,
		LeadID:              doc.LeadID,
		PropertyID:          doc.PropertyID,
		DealID:              doc.DealID,
		Type:                doc.Type,
		Title:               doc.Title,
		Description:         doc.Description,
		Status:              doc.Status,
		ScheduledAt:         doc.ScheduledAt,
		CompletedAt:         doc.CompletedAt,
		ConsultantID:        doc.ConsultantID,
		RequireSuperAdmin:   doc.RequireSuperAdmin,
		DurationMin:         doc.DurationMin,
		Outcome:             doc.Outcome,
		OutcomeNote:         doc.OutcomeNote,
		CreatedAt:           doc.CreatedAt,
		UpdatedAt:           doc.UpdatedAt,
	}
}

func escapeRegex(s string) string {
	replacer := strings.NewReplacer(
		`\`, `\\`, `.`, `\.`, `+`, `\+`, `*`, `\*`, `?`, `\?`,
		`(`, `\(`, `)`, `\)`, `[`, `\[`, `]`, `\]`, `{`, `\{`, `}`, `\}`,
		`^`, `\^`, `$`, `\$`, `|`, `\|`,
	)
	return replacer.Replace(s)
}
