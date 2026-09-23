package lead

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

const collectionName = "leads"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	Create(ctx context.Context, l *Lead) error
	FindByID(ctx context.Context, id string) (*Lead, error)
	Update(ctx context.Context, l *Lead) error
	List(ctx context.Context, q ListLeadsQuery) ([]*Lead, int64, error)
	SetFirstEffectiveContactIfEmpty(ctx context.Context, id string, at time.Time) error
	SetFirstVisitIfEmpty(ctx context.Context, id string, at time.Time) error
	SetConvertedDealIfEmpty(ctx context.Context, id, dealID string) error
	ListNewWithoutFirstContact(ctx context.Context, limit int) ([]*Lead, error)
	CountLostBetween(ctx context.Context, from, to time.Time) (int64, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type leadDoc struct {
	ID                      primitive.ObjectID `bson:"_id,omitempty"`
	CustomerID              string             `bson:"customerId"`
	Intent                  string             `bson:"intent"`
	Stage                   string             `bson:"stage"`
	Source                  string             `bson:"source"`
	BudgetMin               *float64           `bson:"budgetMin,omitempty"`
	BudgetMax               *float64           `bson:"budgetMax,omitempty"`
	MortgageMax             *float64           `bson:"mortgageMax,omitempty"`
	RentMax                 *float64           `bson:"rentMax,omitempty"`
	PropertyTypes           []string           `bson:"propertyTypes"`
	PreferredAreas          []string           `bson:"preferredAreas"`
	AreaMin                 *float64           `bson:"areaMin,omitempty"`
	AreaMax                 *float64           `bson:"areaMax,omitempty"`
	RoomsMin                *int               `bson:"roomsMin,omitempty"`
	Notes                   string             `bson:"notes"`
	AssignedConsultantID    string             `bson:"assignedConsultantId"`
	MatchedPropertyIDs      []string           `bson:"matchedPropertyIds"`
	NextContactAt           *time.Time         `bson:"nextContactAt,omitempty"`
	CreatedAt               time.Time          `bson:"createdAt"`
	UpdatedAt               time.Time          `bson:"updatedAt"`
	ClosedAt                *time.Time         `bson:"closedAt,omitempty"`
	FirstEffectiveContactAt *time.Time         `bson:"firstEffectiveContactAt,omitempty"`
	FirstVisitAt            *time.Time         `bson:"firstVisitAt,omitempty"`
	ConvertedDealID         string             `bson:"convertedDealId,omitempty"`
	StageChangedAt          *time.Time         `bson:"stageChangedAt,omitempty"`
	KPIEstimated            bool               `bson:"kpiEstimated,omitempty"`
	BackfilledAt            *time.Time         `bson:"backfilledAt,omitempty"`
	StageHistory            []stageHistoryDoc  `bson:"stageHistory,omitempty"`
}

type stageHistoryDoc struct {
	Stage     string    `bson:"stage"`
	EnteredAt time.Time `bson:"enteredAt"`
	ChangedBy string    `bson:"changedBy,omitempty"`
	Estimated bool      `bson:"estimated,omitempty"`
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
		{Keys: bson.D{{Key: "stage", Value: 1}}},
		{Keys: bson.D{{Key: "intent", Value: 1}}},
		{Keys: bson.D{{Key: "assignedConsultantId", Value: 1}}},
		{Keys: bson.D{{Key: "nextContactAt", Value: 1}}},
		{Keys: bson.D{{Key: "updatedAt", Value: -1}}},
		{Keys: bson.D{{Key: "createdAt", Value: -1}}},
		{Keys: bson.D{{Key: "assignedConsultantId", Value: 1}, {Key: "createdAt", Value: -1}}},
		{Keys: bson.D{{Key: "firstEffectiveContactAt", Value: 1}}},
		{Keys: bson.D{{Key: "firstVisitAt", Value: 1}}},
		{Keys: bson.D{{Key: "convertedDealId", Value: 1}}},
		{Keys: bson.D{{Key: "kpiEstimated", Value: 1}}},
	})
	return err
}

func (r *mongoRepository) Create(ctx context.Context, l *Lead) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	doc := toDoc(l)
	if doc.ID.IsZero() {
		doc.ID = primitive.NewObjectID()
	}
	_, err := r.col.InsertOne(ctx, doc)
	if err != nil {
		return err
	}
	l.ID = doc.ID.Hex()
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*Lead, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc leadDoc
	err = r.col.FindOne(ctx, bson.M{"_id": oid}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Update(ctx context.Context, l *Lead) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(l.ID)
	if err != nil {
		return errormap.ErrNotFound
	}
	l.UpdatedAt = time.Now().UTC()
	doc := toDoc(l)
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

func (r *mongoRepository) List(ctx context.Context, q ListLeadsQuery) ([]*Lead, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}

	filter := bson.M{}
	if q.Search != "" {
		term := strings.TrimSpace(q.Search)
		filter["$or"] = []bson.M{
			{"notes": bson.M{"$regex": term, "$options": "i"}},
			{"preferredAreas": bson.M{"$regex": term, "$options": "i"}},
			{"source": bson.M{"$regex": term, "$options": "i"}},
		}
	}
	if q.Intent != "" {
		filter["intent"] = q.Intent
	}
	if q.Stage != "" {
		filter["stage"] = q.Stage
	}
	if q.CustomerID != "" {
		filter["customerId"] = q.CustomerID
	}
	if q.AssignedConsultantID != "" {
		filter["assignedConsultantId"] = q.AssignedConsultantID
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

	sortField := "updatedAt"
	switch q.SortBy {
	case "createdAt":
		sortField = "createdAt"
	case "stage":
		sortField = "stage"
	}
	sortDir := int32(-1)
	if strings.EqualFold(q.SortOrder, "asc") {
		sortDir = 1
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

	var items []*Lead
	for cur.Next(ctx) {
		var doc leadDoc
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

func toDoc(l *Lead) *leadDoc {
	propertyTypes := l.PropertyTypes
	if propertyTypes == nil {
		propertyTypes = []string{}
	}
	preferredAreas := l.PreferredAreas
	if preferredAreas == nil {
		preferredAreas = []string{}
	}
	matched := l.MatchedPropertyIDs
	if matched == nil {
		matched = []string{}
	}
	doc := &leadDoc{
		CustomerID:              strings.TrimSpace(l.CustomerID),
		Intent:                  l.Intent,
		Stage:                   l.Stage,
		Source:                  strings.TrimSpace(l.Source),
		BudgetMin:               l.BudgetMin,
		BudgetMax:               l.BudgetMax,
		MortgageMax:             l.MortgageMax,
		RentMax:                 l.RentMax,
		PropertyTypes:           propertyTypes,
		PreferredAreas:          preferredAreas,
		AreaMin:                 l.AreaMin,
		AreaMax:                 l.AreaMax,
		RoomsMin:                l.RoomsMin,
		Notes:                   l.Notes,
		AssignedConsultantID:    strings.TrimSpace(l.AssignedConsultantID),
		MatchedPropertyIDs:      matched,
		NextContactAt:           l.NextContactAt,
		CreatedAt:               l.CreatedAt,
		UpdatedAt:               l.UpdatedAt,
		ClosedAt:                l.ClosedAt,
		FirstEffectiveContactAt: l.FirstEffectiveContactAt,
		FirstVisitAt:            l.FirstVisitAt,
		ConvertedDealID:         strings.TrimSpace(l.ConvertedDealID),
		StageChangedAt:          l.StageChangedAt,
		KPIEstimated:            l.KPIEstimated,
		BackfilledAt:            l.BackfilledAt,
		StageHistory:            toHistoryDocs(l.StageHistory),
	}
	if l.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(l.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func fromDoc(doc *leadDoc) *Lead {
	propertyTypes := doc.PropertyTypes
	if propertyTypes == nil {
		propertyTypes = []string{}
	}
	preferredAreas := doc.PreferredAreas
	if preferredAreas == nil {
		preferredAreas = []string{}
	}
	matched := doc.MatchedPropertyIDs
	if matched == nil {
		matched = []string{}
	}
	return &Lead{
		ID:                      doc.ID.Hex(),
		CustomerID:              doc.CustomerID,
		Intent:                  doc.Intent,
		Stage:                   doc.Stage,
		Source:                  doc.Source,
		BudgetMin:               doc.BudgetMin,
		BudgetMax:               doc.BudgetMax,
		MortgageMax:             doc.MortgageMax,
		RentMax:                 doc.RentMax,
		PropertyTypes:           propertyTypes,
		PreferredAreas:          preferredAreas,
		AreaMin:                 doc.AreaMin,
		AreaMax:                 doc.AreaMax,
		RoomsMin:                doc.RoomsMin,
		Notes:                   doc.Notes,
		AssignedConsultantID:    doc.AssignedConsultantID,
		MatchedPropertyIDs:      matched,
		NextContactAt:           doc.NextContactAt,
		CreatedAt:               doc.CreatedAt,
		UpdatedAt:               doc.UpdatedAt,
		ClosedAt:                doc.ClosedAt,
		FirstEffectiveContactAt: doc.FirstEffectiveContactAt,
		FirstVisitAt:            doc.FirstVisitAt,
		ConvertedDealID:         doc.ConvertedDealID,
		StageChangedAt:          doc.StageChangedAt,
		KPIEstimated:            doc.KPIEstimated,
		BackfilledAt:            doc.BackfilledAt,
		StageHistory:            fromHistoryDocs(doc.StageHistory),
	}
}

func toHistoryDocs(entries []StageHistoryEntry) []stageHistoryDoc {
	if len(entries) == 0 {
		return nil
	}
	out := make([]stageHistoryDoc, 0, len(entries))
	for _, e := range entries {
		out = append(out, stageHistoryDoc{
			Stage:     e.Stage,
			EnteredAt: e.EnteredAt,
			ChangedBy: e.ChangedBy,
			Estimated: e.Estimated,
		})
	}
	return out
}

func fromHistoryDocs(docs []stageHistoryDoc) []StageHistoryEntry {
	if len(docs) == 0 {
		return nil
	}
	out := make([]StageHistoryEntry, 0, len(docs))
	for _, d := range docs {
		out = append(out, StageHistoryEntry{
			Stage:     d.Stage,
			EnteredAt: d.EnteredAt,
			ChangedBy: d.ChangedBy,
			Estimated: d.Estimated,
		})
	}
	return out
}

func (r *mongoRepository) ListNewWithoutFirstContact(ctx context.Context, limit int) ([]*Lead, error) {
	if r.col == nil {
		return nil, nil
	}
	if limit <= 0 || limit > 1000 {
		limit = 500
	}
	filter := bson.M{
		"stage": bson.M{"$in": []string{StageNew, StageContacted}},
		"$or": []bson.M{
			{"firstEffectiveContactAt": bson.M{"$exists": false}},
			{"firstEffectiveContactAt": nil},
		},
	}
	opts := options.Find().SetSort(bson.D{{Key: "createdAt", Value: 1}}).SetLimit(int64(limit))
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var items []*Lead
	for cur.Next(ctx) {
		var doc leadDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		items = append(items, fromDoc(&doc))
	}
	return items, cur.Err()
}

func (r *mongoRepository) CountLostBetween(ctx context.Context, from, to time.Time) (int64, error) {
	if r.col == nil {
		return 0, nil
	}
	filter := bson.M{
		"stage": StageLost,
		"closedAt": bson.M{
			"$gte": from,
			"$lt":  to,
		},
	}
	return r.col.CountDocuments(ctx, filter)
}

func (r *mongoRepository) SetFirstEffectiveContactIfEmpty(ctx context.Context, id string, at time.Time) error {
	return r.setTimeIfEmpty(ctx, id, "firstEffectiveContactAt", at)
}

func (r *mongoRepository) SetFirstVisitIfEmpty(ctx context.Context, id string, at time.Time) error {
	return r.setTimeIfEmpty(ctx, id, "firstVisitAt", at)
}

func (r *mongoRepository) SetConvertedDealIfEmpty(ctx context.Context, id, dealID string) error {
	if r.col == nil {
		return nil
	}
	dealID = strings.TrimSpace(dealID)
	if dealID == "" {
		return nil
	}
	oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(id))
	if err != nil {
		return nil
	}
	filter := bson.M{
		"_id": oid,
		"$or": []bson.M{
			{"convertedDealId": bson.M{"$exists": false}},
			{"convertedDealId": ""},
			{"convertedDealId": nil},
		},
	}
	_, err = r.col.UpdateOne(ctx, filter, bson.M{"$set": bson.M{
		"convertedDealId": dealID,
		"updatedAt":       time.Now().UTC(),
	}})
	return err
}

func (r *mongoRepository) setTimeIfEmpty(ctx context.Context, id, field string, at time.Time) error {
	if r.col == nil {
		return nil
	}
	oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(id))
	if err != nil {
		return nil
	}
	if at.IsZero() {
		return nil
	}
	filter := bson.M{
		"_id": oid,
		"$or": []bson.M{
			{field: bson.M{"$exists": false}},
			{field: nil},
		},
	}
	_, err = r.col.UpdateOne(ctx, filter, bson.M{"$set": bson.M{
		field:       at.UTC(),
		"updatedAt": time.Now().UTC(),
	}})
	return err
}
