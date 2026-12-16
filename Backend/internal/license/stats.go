package license

import (
	"context"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type MongoStatsProvider struct {
	db *mongo.Database
}

func NewMongoStatsProvider(db *mongo.Database) *MongoStatsProvider {
	return &MongoStatsProvider{db: db}
}

func (p *MongoStatsProvider) SuperAdminUserIDs(ctx context.Context) ([]string, error) {
	if p.db == nil {
		return nil, nil
	}
	cur, err := p.db.Collection("users").Find(
		ctx,
		bson.M{"role": "SUPER_ADMIN", "isActive": true},
		options.Find().SetProjection(bson.M{"publicId": 1}),
	)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var ids []string
	for cur.Next(ctx) {
		var row struct {
			PublicID string `bson:"publicId"`
		}
		if err := cur.Decode(&row); err == nil && row.PublicID != "" {
			ids = append(ids, row.PublicID)
		}
	}
	return ids, cur.Err()
}

func (p *MongoStatsProvider) Snapshot(ctx context.Context, periodStart, periodEnd time.Time) (PeriodStats, error) {
	var out PeriodStats
	if p.db == nil {
		return out, nil
	}

	activeUsers, _ := p.db.Collection("users").CountDocuments(ctx, bson.M{"isActive": true})
	propsCount, _ := p.db.Collection("properties").CountDocuments(ctx, bson.M{"deletedAt": bson.M{"$exists": false}})
	custCount, _ := p.db.Collection("customers").CountDocuments(ctx, bson.M{"deletedAt": bson.M{"$exists": false}})

	out.ActiveUsers = activeUsers
	out.MaxUsersObserved = activeUsers
	out.PropertiesCount = propsCount
	out.CustomersCount = custCount

	// Last staff activity timestamp
	var lastAct struct {
		CreatedAt time.Time `bson:"createdAt"`
	}
	if err := p.db.Collection("activity_logs").FindOne(
		ctx,
		bson.M{},
		options.FindOne().SetSort(bson.D{{Key: "createdAt", Value: -1}}).SetProjection(bson.M{"createdAt": 1}),
	).Decode(&lastAct); err == nil && !lastAct.CreatedAt.IsZero() {
		iso := lastAct.CreatedAt.UTC().Format(time.RFC3339)
		out.LastStaffActivityAt = &iso
	}

	// Period SMS segments: sms_logs (SENT) + marketing_recipients (ACCEPTED/DELIVERED/SENDING)
	timeRange := bson.M{"$gte": periodStart, "$lt": periodEnd}
	out.SMSSegmentsUsedPeriod += p.countSMSLogSegments(ctx, timeRange)
	out.SMSSegmentsUsedPeriod += p.countMarketingSegments(ctx, timeRange)

	// Period chatbot user messages
	chatCount, _ := p.db.Collection("assistant_messages").CountDocuments(ctx, bson.M{
		"role":      "user",
		"createdAt": timeRange,
	})
	out.ChatbotMessagesUsedPeriod = chatCount

	return out, nil
}

func (p *MongoStatsProvider) countSMSLogSegments(ctx context.Context, timeRange bson.M) int64 {
	cur, err := p.db.Collection("sms_logs").Find(
		ctx,
		bson.M{"status": "SENT", "createdAt": timeRange},
		options.Find().SetProjection(bson.M{"bodyPreview": 1}),
	)
	if err != nil {
		return 0
	}
	defer cur.Close(ctx)
	var total int64
	for cur.Next(ctx) {
		var row struct {
			BodyPreview string `bson:"bodyPreview"`
		}
		if err := cur.Decode(&row); err == nil {
			segs := CountSMSSegments(row.BodyPreview)
			if segs < 1 {
				segs = 1
			}
			total += int64(segs)
		}
	}
	return total
}

func (p *MongoStatsProvider) countMarketingSegments(ctx context.Context, timeRange bson.M) int64 {
	cur, err := p.db.Collection("marketing_recipients").Find(
		ctx,
		bson.M{
			"status":    bson.M{"$in": []string{"ACCEPTED", "DELIVERED", "SENDING", "UNDELIVERED"}},
			"createdAt": timeRange,
		},
		options.Find().SetProjection(bson.M{"messageText": 1}),
	)
	if err != nil {
		return 0
	}
	defer cur.Close(ctx)
	var total int64
	for cur.Next(ctx) {
		var row struct {
			MessageText string `bson:"messageText"`
		}
		if err := cur.Decode(&row); err == nil {
			segs := CountSMSSegments(row.MessageText)
			if segs < 1 {
				segs = 1
			}
			total += int64(segs)
		}
	}
	return total
}
