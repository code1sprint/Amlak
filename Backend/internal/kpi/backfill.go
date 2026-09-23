package kpi

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activity"
	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/lead"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// Backfill is idempotent: only fills missing first* / convertedDealId /
// empty stageHistory and marks those leads kpiEstimated.
func (r *mongoRepository) Backfill(ctx context.Context) error {
	if r.db == nil {
		return nil
	}
	now := time.Now().UTC()
	if err := r.backfillEffectiveContacts(ctx, now); err != nil {
		return err
	}
	if err := r.backfillVisits(ctx, now); err != nil {
		return err
	}
	if err := r.backfillConvertedDeals(ctx, now); err != nil {
		return err
	}
	return r.backfillStageHistory(ctx, now)
}

func (r *mongoRepository) backfillEffectiveContacts(ctx context.Context, now time.Time) error {
	col := r.col(colActivities)
	if col == nil {
		return nil
	}
	cur, err := col.Aggregate(ctx, mongo.Pipeline{
		{{Key: "$match", Value: bson.M{
			"status":      activity.StatusCompleted,
			"type":        bson.M{"$in": []string{activity.TypeCall, activity.TypeMeeting}},
			"outcome":     bson.M{"$in": []string{activity.OutcomeConnected, activity.OutcomeInterested}},
			"leadId":      bson.M{"$exists": true, "$nin": bson.A{"", nil}},
			"completedAt": bson.M{"$exists": true, "$ne": nil},
		}}},
		{{Key: "$group", Value: bson.M{
			"_id": "$leadId",
			"at":  bson.M{"$min": "$completedAt"},
		}}},
	})
	if err != nil {
		return err
	}
	defer cur.Close(ctx)
	return r.applyFirstTimeBackfill(ctx, cur, "firstEffectiveContactAt", now)
}

func (r *mongoRepository) backfillVisits(ctx context.Context, now time.Time) error {
	col := r.col(colActivities)
	if col == nil {
		return nil
	}
	cur, err := col.Aggregate(ctx, mongo.Pipeline{
		{{Key: "$match", Value: bson.M{
			"status":      activity.StatusCompleted,
			"type":        activity.TypeVisit,
			"outcome":     activity.OutcomeVisitDone,
			"leadId":      bson.M{"$exists": true, "$nin": bson.A{"", nil}},
			"completedAt": bson.M{"$exists": true, "$ne": nil},
		}}},
		{{Key: "$group", Value: bson.M{
			"_id": "$leadId",
			"at":  bson.M{"$min": "$completedAt"},
		}}},
	})
	if err != nil {
		return err
	}
	defer cur.Close(ctx)
	return r.applyFirstTimeBackfill(ctx, cur, "firstVisitAt", now)
}

func (r *mongoRepository) applyFirstTimeBackfill(ctx context.Context, cur *mongo.Cursor, field string, now time.Time) error {
	leads := r.col(colLeads)
	if leads == nil {
		return nil
	}
	var models []mongo.WriteModel
	for cur.Next(ctx) {
		var row struct {
			ID string    `bson:"_id"`
			At time.Time `bson:"at"`
		}
		if err := cur.Decode(&row); err != nil {
			return err
		}
		oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(row.ID))
		if err != nil || row.At.IsZero() {
			continue
		}
		filter := bson.M{
			"_id": oid,
			"$or": []bson.M{
				{field: bson.M{"$exists": false}},
				{field: nil},
			},
		}
		update := bson.M{"$set": bson.M{
			field:          row.At.UTC(),
			"kpiEstimated": true,
			"backfilledAt": now,
			"updatedAt":    now,
		}}
		models = append(models, mongo.NewUpdateOneModel().SetFilter(filter).SetUpdate(update))
		if len(models) >= 200 {
			if _, err := leads.BulkWrite(ctx, models, options.BulkWrite().SetOrdered(false)); err != nil {
				return err
			}
			models = models[:0]
		}
	}
	if err := cur.Err(); err != nil {
		return err
	}
	if len(models) == 0 {
		return nil
	}
	_, err := leads.BulkWrite(ctx, models, options.BulkWrite().SetOrdered(false))
	return err
}

func (r *mongoRepository) backfillConvertedDeals(ctx context.Context, now time.Time) error {
	col := r.col(colDeals)
	leads := r.col(colLeads)
	if col == nil || leads == nil {
		return nil
	}
	cur, err := col.Aggregate(ctx, mongo.Pipeline{
		{{Key: "$match", Value: bson.M{
			"status":    deal.StatusClosed,
			"deletedAt": nil,
			"type":      bson.M{"$in": []string{deal.TypeSale, deal.TypePreSale, deal.TypeRent}},
			"leadId":    bson.M{"$exists": true, "$nin": bson.A{"", nil}},
		}}},
		{{Key: "$sort", Value: bson.D{{Key: "closedAt", Value: 1}, {Key: "_id", Value: 1}}}},
		{{Key: "$group", Value: bson.M{
			"_id":    "$leadId",
			"dealId": bson.M{"$first": bson.M{"$toString": "$_id"}},
		}}},
	})
	if err != nil {
		return err
	}
	defer cur.Close(ctx)

	var models []mongo.WriteModel
	for cur.Next(ctx) {
		var row struct {
			ID     string `bson:"_id"`
			DealID string `bson:"dealId"`
		}
		if err := cur.Decode(&row); err != nil {
			return err
		}
		oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(row.ID))
		if err != nil || strings.TrimSpace(row.DealID) == "" {
			continue
		}
		filter := bson.M{
			"_id": oid,
			"$or": []bson.M{
				{"convertedDealId": bson.M{"$exists": false}},
				{"convertedDealId": ""},
				{"convertedDealId": nil},
			},
		}
		update := bson.M{"$set": bson.M{
			"convertedDealId": row.DealID,
			"kpiEstimated":    true,
			"backfilledAt":    now,
			"updatedAt":       now,
		}}
		models = append(models, mongo.NewUpdateOneModel().SetFilter(filter).SetUpdate(update))
		if len(models) >= 200 {
			if _, err := leads.BulkWrite(ctx, models, options.BulkWrite().SetOrdered(false)); err != nil {
				return err
			}
			models = models[:0]
		}
	}
	if err := cur.Err(); err != nil {
		return err
	}
	if len(models) == 0 {
		return nil
	}
	_, err = leads.BulkWrite(ctx, models, options.BulkWrite().SetOrdered(false))
	return err
}

type stageHistoryDoc struct {
	Stage     string    `bson:"stage"`
	EnteredAt time.Time `bson:"enteredAt"`
	ChangedBy string    `bson:"changedBy,omitempty"`
	Estimated bool      `bson:"estimated,omitempty"`
}

// backfillStageHistory is idempotent: only fills empty/missing stageHistory.
// Live history is never wiped. Synthesized rows are estimated.
func (r *mongoRepository) backfillStageHistory(ctx context.Context, now time.Time) error {
	leads := r.col(colLeads)
	if leads == nil {
		return nil
	}
	filter := bson.M{
		"$or": []bson.M{
			{"stageHistory": bson.M{"$exists": false}},
			{"stageHistory": nil},
			{"stageHistory": bson.A{}},
		},
	}
	cur, err := leads.Find(ctx, filter, options.Find().SetProjection(bson.M{
		"stage":          1,
		"createdAt":      1,
		"stageChangedAt": 1,
	}))
	if err != nil {
		return err
	}
	defer cur.Close(ctx)

	var models []mongo.WriteModel
	for cur.Next(ctx) {
		var doc struct {
			ID             primitive.ObjectID `bson:"_id"`
			Stage          string             `bson:"stage"`
			CreatedAt      time.Time          `bson:"createdAt"`
			StageChangedAt *time.Time         `bson:"stageChangedAt,omitempty"`
		}
		if err := cur.Decode(&doc); err != nil {
			return err
		}
		if doc.CreatedAt.IsZero() {
			continue
		}
		entries := lead.IncompleteStageHistory(doc.Stage, doc.CreatedAt, doc.StageChangedAt)
		hist := make([]stageHistoryDoc, 0, len(entries))
		for _, e := range entries {
			hist = append(hist, stageHistoryDoc{
				Stage:     e.Stage,
				EnteredAt: e.EnteredAt,
				ChangedBy: e.ChangedBy,
				Estimated: e.Estimated,
			})
		}
		update := bson.M{"$set": bson.M{
			"stageHistory": hist,
			"kpiEstimated": true,
			"backfilledAt": now,
			"updatedAt":    now,
		}}
		models = append(models, mongo.NewUpdateOneModel().SetFilter(bson.M{
			"_id": doc.ID,
			"$or": []bson.M{
				{"stageHistory": bson.M{"$exists": false}},
				{"stageHistory": nil},
				{"stageHistory": bson.A{}},
			},
		}).SetUpdate(update))
		if len(models) >= 200 {
			if _, err := leads.BulkWrite(ctx, models, options.BulkWrite().SetOrdered(false)); err != nil {
				return err
			}
			models = models[:0]
		}
	}
	if err := cur.Err(); err != nil {
		return err
	}
	if len(models) == 0 {
		return nil
	}
	_, err = leads.BulkWrite(ctx, models, options.BulkWrite().SetOrdered(false))
	return err
}
