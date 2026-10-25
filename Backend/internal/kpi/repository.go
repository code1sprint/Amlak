package kpi

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activity"
	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/property"
	"github.com/soheil/amlak/backend/pkg/database"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

const (
	colActivities = "activities"
	colProperties = "properties"
	colDeals      = "deals"
	colLeads      = "leads"
)

type cohortLead struct {
	ID                      string
	CreatedAt               time.Time
	FirstEffectiveContactAt *time.Time
	FirstVisitAt            *time.Time
	ConvertedDealID         string
	KPIEstimated            bool
	StageHistory            []lead.StageHistoryEntry
}

type closedDealCycle struct {
	CreatedAt time.Time
	AgreedAt  *time.Time
	ClosedAt  time.Time
}

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	Backfill(ctx context.Context) error
	CountActivities(ctx context.Context, from, to time.Time, consultantID string, byConsultant bool) ([]TypeCount, []ConsultantTypeCount, error)
	CountProperties(ctx context.Context, from, to time.Time, consultantID string, byConsultant bool) (int64, []ConsultantCount, error)
	ClosedDeals(ctx context.Context, from, to time.Time, consultantID string, byConsultant bool) (map[string]DealTypeKPI, []ConsultantDealKPI, error)
	ListCohortLeads(ctx context.Context, from, to time.Time, consultantID string) ([]cohortLead, error)
	ClosedDemandDealIDs(ctx context.Context, ids []string) (map[string]struct{}, error)
	ClosedDealCloseTimes(ctx context.Context, ids []string) (map[string]time.Time, error)
	ListClosedDealCycles(ctx context.Context, from, to time.Time, consultantID string) ([]closedDealCycle, error)
	CountFollowUpOnTime(ctx context.Context, from, to time.Time, consultantID string) (onTime, sample, excluded int64, err error)
}

type mongoRepository struct {
	db *database.Mongo
}

func NewRepository(db *database.Mongo) Repository {
	return &mongoRepository{db: db}
}

func (r *mongoRepository) col(name string) *mongo.Collection {
	if r.db == nil {
		return nil
	}
	return r.db.Collection(name)
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	return nil
}

func timeBoundFilter(from, to time.Time) bson.M {
	m := bson.M{"$lte": to}
	if !from.IsZero() {
		m["$gte"] = from
	}
	return m
}

func (r *mongoRepository) CountActivities(ctx context.Context, from, to time.Time, consultantID string, byConsultant bool) ([]TypeCount, []ConsultantTypeCount, error) {
	col := r.col(colActivities)
	if col == nil {
		return nil, nil, errormap.ErrInternal
	}
	filter := bson.M{
		"status":      activity.StatusCompleted,
		"completedAt": timeBoundFilter(from, to),
	}
	if consultantID != "" {
		filter["consultantId"] = consultantID
	}

	cur, err := col.Aggregate(ctx, mongo.Pipeline{
		{{Key: "$match", Value: filter}},
		{{Key: "$group", Value: bson.M{"_id": "$type", "count": bson.M{"$sum": 1}}}},
	})
	if err != nil {
		return nil, nil, err
	}
	defer cur.Close(ctx)

	var byType []TypeCount
	for cur.Next(ctx) {
		var row struct {
			ID    string `bson:"_id"`
			Count int64  `bson:"count"`
		}
		if err := cur.Decode(&row); err != nil {
			return nil, nil, err
		}
		byType = append(byType, TypeCount{Type: row.ID, Count: row.Count})
	}
	if err := cur.Err(); err != nil {
		return nil, nil, err
	}

	var byCons []ConsultantTypeCount
	if byConsultant {
		c2, err := col.Aggregate(ctx, mongo.Pipeline{
			{{Key: "$match", Value: filter}},
			{{Key: "$group", Value: bson.M{
				"_id":   bson.M{"consultantId": "$consultantId", "type": "$type"},
				"count": bson.M{"$sum": 1},
			}}},
		})
		if err != nil {
			return nil, nil, err
		}
		defer c2.Close(ctx)
		for c2.Next(ctx) {
			var row struct {
				ID struct {
					ConsultantID string `bson:"consultantId"`
					Type         string `bson:"type"`
				} `bson:"_id"`
				Count int64 `bson:"count"`
			}
			if err := c2.Decode(&row); err != nil {
				return nil, nil, err
			}
			byCons = append(byCons, ConsultantTypeCount{
				ConsultantID: row.ID.ConsultantID,
				Type:         row.ID.Type,
				Count:        row.Count,
			})
		}
		if err := c2.Err(); err != nil {
			return nil, nil, err
		}
	}
	return byType, byCons, nil
}

func (r *mongoRepository) CountProperties(ctx context.Context, from, to time.Time, consultantID string, byConsultant bool) (int64, []ConsultantCount, error) {
	col := r.col(colProperties)
	if col == nil {
		return 0, nil, errormap.ErrInternal
	}
	filter := bson.M{
		"deletedAt": nil,
		"status":    bson.M{"$ne": property.StatusDraft},
		"createdAt": timeBoundFilter(from, to),
	}
	if consultantID != "" {
		filter["consultantId"] = consultantID
	}
	total, err := col.CountDocuments(ctx, filter)
	if err != nil {
		return 0, nil, err
	}
	if !byConsultant {
		return total, nil, nil
	}
	cur, err := col.Aggregate(ctx, mongo.Pipeline{
		{{Key: "$match", Value: filter}},
		{{Key: "$group", Value: bson.M{"_id": "$consultantId", "count": bson.M{"$sum": 1}}}},
	})
	if err != nil {
		return 0, nil, err
	}
	defer cur.Close(ctx)
	var rows []ConsultantCount
	for cur.Next(ctx) {
		var row struct {
			ID    string `bson:"_id"`
			Count int64  `bson:"count"`
		}
		if err := cur.Decode(&row); err != nil {
			return 0, nil, err
		}
		rows = append(rows, ConsultantCount{ConsultantID: row.ID, Count: row.Count})
	}
	return total, rows, cur.Err()
}

func (r *mongoRepository) ClosedDeals(ctx context.Context, from, to time.Time, consultantID string, byConsultant bool) (map[string]DealTypeKPI, []ConsultantDealKPI, error) {
	col := r.col(colDeals)
	if col == nil {
		return nil, nil, errormap.ErrInternal
	}
	filter := bson.M{
		"status":    deal.StatusClosed,
		"deletedAt": nil,
		"closedAt":  timeBoundFilter(from, to),
	}
	if consultantID != "" {
		filter["primaryConsultantId"] = consultantID
	}

	cur, err := col.Aggregate(ctx, mongo.Pipeline{
		{{Key: "$match", Value: filter}},
		{{Key: "$group", Value: bson.M{
			"_id":    "$type",
			"count":  bson.M{"$sum": 1},
			"volume": bson.M{"$sum": deal.VolumeRialBSON()},
		}}},
	})
	if err != nil {
		return nil, nil, err
	}
	defer cur.Close(ctx)

	byType := map[string]DealTypeKPI{}
	for cur.Next(ctx) {
		var row struct {
			ID     string  `bson:"_id"`
			Count  int64   `bson:"count"`
			Volume float64 `bson:"volume"`
		}
		if err := cur.Decode(&row); err != nil {
			return nil, nil, err
		}
		byType[row.ID] = DealTypeKPI{Count: row.Count, VolumeRial: row.Volume}
	}
	if err := cur.Err(); err != nil {
		return nil, nil, err
	}

	var byCons []ConsultantDealKPI
	if byConsultant {
		c2, err := col.Aggregate(ctx, mongo.Pipeline{
			{{Key: "$match", Value: filter}},
			{{Key: "$group", Value: bson.M{
				"_id": bson.M{
					"consultantId": "$primaryConsultantId",
					"type":         "$type",
				},
				"count":  bson.M{"$sum": 1},
				"volume": bson.M{"$sum": deal.VolumeRialBSON()},
			}}},
		})
		if err != nil {
			return nil, nil, err
		}
		defer c2.Close(ctx)
		for c2.Next(ctx) {
			var row struct {
				ID struct {
					ConsultantID string `bson:"consultantId"`
					Type         string `bson:"type"`
				} `bson:"_id"`
				Count  int64   `bson:"count"`
				Volume float64 `bson:"volume"`
			}
			if err := c2.Decode(&row); err != nil {
				return nil, nil, err
			}
			byCons = append(byCons, ConsultantDealKPI{
				ConsultantID: row.ID.ConsultantID,
				Type:         row.ID.Type,
				Count:        row.Count,
				VolumeRial:   row.Volume,
			})
		}
		if err := c2.Err(); err != nil {
			return nil, nil, err
		}
	}
	return byType, byCons, nil
}

func (r *mongoRepository) ListCohortLeads(ctx context.Context, from, to time.Time, consultantID string) ([]cohortLead, error) {
	col := r.col(colLeads)
	if col == nil {
		return nil, errormap.ErrInternal
	}
	filter := bson.M{"createdAt": timeBoundFilter(from, to)}
	if consultantID != "" {
		filter["assignedConsultantId"] = consultantID
	}
	opts := options.Find().SetProjection(bson.M{
		"createdAt":               1,
		"firstEffectiveContactAt": 1,
		"firstVisitAt":            1,
		"convertedDealId":         1,
		"kpiEstimated":            1,
		"stageHistory":            1,
	})
	cur, err := col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var out []cohortLead
	for cur.Next(ctx) {
		var doc struct {
			ID                      primitive.ObjectID `bson:"_id"`
			CreatedAt               time.Time          `bson:"createdAt"`
			FirstEffectiveContactAt *time.Time         `bson:"firstEffectiveContactAt,omitempty"`
			FirstVisitAt            *time.Time         `bson:"firstVisitAt,omitempty"`
			ConvertedDealID         string             `bson:"convertedDealId,omitempty"`
			KPIEstimated            bool               `bson:"kpiEstimated,omitempty"`
			StageHistory            []stageHistoryDoc  `bson:"stageHistory,omitempty"`
		}
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		out = append(out, cohortLead{
			ID:                      doc.ID.Hex(),
			CreatedAt:               doc.CreatedAt,
			FirstEffectiveContactAt: doc.FirstEffectiveContactAt,
			FirstVisitAt:            doc.FirstVisitAt,
			ConvertedDealID:         doc.ConvertedDealID,
			KPIEstimated:            doc.KPIEstimated,
			StageHistory:            historyFromDocs(doc.StageHistory),
		})
	}
	return out, cur.Err()
}

func historyFromDocs(docs []stageHistoryDoc) []lead.StageHistoryEntry {
	if len(docs) == 0 {
		return nil
	}
	out := make([]lead.StageHistoryEntry, 0, len(docs))
	for _, d := range docs {
		out = append(out, lead.StageHistoryEntry{
			Stage:     d.Stage,
			EnteredAt: d.EnteredAt,
			ChangedBy: d.ChangedBy,
			Estimated: d.Estimated,
		})
	}
	return out
}

func (r *mongoRepository) ClosedDemandDealIDs(ctx context.Context, ids []string) (map[string]struct{}, error) {
	out := map[string]struct{}{}
	if len(ids) == 0 {
		return out, nil
	}
	col := r.col(colDeals)
	if col == nil {
		return nil, errormap.ErrInternal
	}
	oids := make([]primitive.ObjectID, 0, len(ids))
	for _, id := range ids {
		id = strings.TrimSpace(id)
		if oid, err := primitive.ObjectIDFromHex(id); err == nil {
			oids = append(oids, oid)
		}
	}
	if len(oids) == 0 {
		return out, nil
	}
	filter := bson.M{
		"_id":       bson.M{"$in": oids},
		"status":    deal.StatusClosed,
		"deletedAt": nil,
		"type":      bson.M{"$in": []string{deal.TypeSale, deal.TypePreSale, deal.TypeRent}},
	}
	cur, err := col.Find(ctx, filter, options.Find().SetProjection(bson.M{"_id": 1}))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	for cur.Next(ctx) {
		var doc struct {
			ID primitive.ObjectID `bson:"_id"`
		}
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		out[doc.ID.Hex()] = struct{}{}
	}
	return out, cur.Err()
}

func (r *mongoRepository) ClosedDealCloseTimes(ctx context.Context, ids []string) (map[string]time.Time, error) {
	out := map[string]time.Time{}
	if len(ids) == 0 {
		return out, nil
	}
	col := r.col(colDeals)
	if col == nil {
		return nil, errormap.ErrInternal
	}
	oids := make([]primitive.ObjectID, 0, len(ids))
	for _, id := range ids {
		id = strings.TrimSpace(id)
		if oid, err := primitive.ObjectIDFromHex(id); err == nil {
			oids = append(oids, oid)
		}
	}
	if len(oids) == 0 {
		return out, nil
	}
	filter := bson.M{
		"_id":       bson.M{"$in": oids},
		"status":    deal.StatusClosed,
		"deletedAt": nil,
		"closedAt":  bson.M{"$exists": true, "$ne": nil},
	}
	cur, err := col.Find(ctx, filter, options.Find().SetProjection(bson.M{"_id": 1, "closedAt": 1}))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	for cur.Next(ctx) {
		var doc struct {
			ID       primitive.ObjectID `bson:"_id"`
			ClosedAt time.Time          `bson:"closedAt"`
		}
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		if !doc.ClosedAt.IsZero() {
			out[doc.ID.Hex()] = doc.ClosedAt
		}
	}
	return out, cur.Err()
}

func (r *mongoRepository) ListClosedDealCycles(ctx context.Context, from, to time.Time, consultantID string) ([]closedDealCycle, error) {
	col := r.col(colDeals)
	if col == nil {
		return nil, errormap.ErrInternal
	}
	filter := bson.M{
		"status":    deal.StatusClosed,
		"deletedAt": nil,
		"closedAt":  timeBoundFilter(from, to),
	}
	if consultantID != "" {
		filter["primaryConsultantId"] = consultantID
	}
	cur, err := col.Find(ctx, filter, options.Find().SetProjection(bson.M{
		"createdAt": 1,
		"agreedAt":  1,
		"closedAt":  1,
	}))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var out []closedDealCycle
	for cur.Next(ctx) {
		var doc struct {
			CreatedAt time.Time  `bson:"createdAt"`
			AgreedAt  *time.Time `bson:"agreedAt,omitempty"`
			ClosedAt  time.Time  `bson:"closedAt"`
		}
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		if doc.ClosedAt.IsZero() {
			continue
		}
		out = append(out, closedDealCycle{
			CreatedAt: doc.CreatedAt,
			AgreedAt:  doc.AgreedAt,
			ClosedAt:  doc.ClosedAt,
		})
	}
	return out, cur.Err()
}

func followUpOnTimeTypes() []string {
	return []string{activity.TypeCall, activity.TypeMeeting, activity.TypeVisit, activity.TypeReminder}
}

func (r *mongoRepository) CountFollowUpOnTime(ctx context.Context, from, to time.Time, consultantID string) (onTime, sample, excluded int64, err error) {
	col := r.col(colActivities)
	if col == nil {
		return 0, 0, 0, errormap.ErrInternal
	}
	base := bson.M{
		"status": activity.StatusCompleted,
		"type":   bson.M{"$in": followUpOnTimeTypes()},
	}
	if consultantID != "" {
		base["consultantId"] = consultantID
	}

	sampleFilter := bson.M{}
	for k, v := range base {
		sampleFilter[k] = v
	}
	sampleFilter["completedAt"] = timeBoundFilter(from, to)

	sample, err = col.CountDocuments(ctx, sampleFilter)
	if err != nil {
		return 0, 0, 0, err
	}

	onTimeFilter := bson.M{}
	for k, v := range sampleFilter {
		onTimeFilter[k] = v
	}
	onTimeFilter["$expr"] = bson.M{"$lte": bson.A{"$completedAt", "$scheduledAt"}}
	onTime, err = col.CountDocuments(ctx, onTimeFilter)
	if err != nil {
		return 0, 0, 0, err
	}

	excludedFilter := bson.M{}
	for k, v := range base {
		excludedFilter[k] = v
	}
	excludedFilter["scheduledAt"] = timeBoundFilter(from, to)
	excludedFilter["$or"] = []bson.M{
		{"completedAt": bson.M{"$exists": false}},
		{"completedAt": nil},
	}
	excluded, err = col.CountDocuments(ctx, excludedFilter)
	if err != nil {
		return 0, 0, 0, err
	}
	return onTime, sample, excluded, nil
}
