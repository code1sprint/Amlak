package marketing

import (
	"context"
	"errors"
	"fmt"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/soheil/amlak/backend/pkg/database"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

const (
	CampaignsCollection      = "marketing_campaigns"
	RecipientsCollection     = "marketing_recipients"
	BatchesCollection        = "marketing_batches"
	TemplatesCollection      = "marketing_templates"
	LocalTemplatesCollection = "marketing_local_templates"
	DailySendLogsCollection  = "marketing_daily_send_logs"
	SettingsCollection       = "marketing_settings"
)

type Repository interface {
	EnsureIndexes(ctx context.Context) error

	// Campaigns
	CreateCampaign(ctx context.Context, c *Campaign) error
	UpdateCampaign(ctx context.Context, c *Campaign) error
	FindCampaignByID(ctx context.Context, id string) (*Campaign, error)
	ListCampaigns(ctx context.Context, q ListCampaignsQuery) ([]*Campaign, int64, error)
	CountCampaigns(ctx context.Context) (int64, error)

	// Recipients
	CreateRecipientsBulk(ctx context.Context, items []*CampaignRecipient) error
	UpdateRecipient(ctx context.Context, r *CampaignRecipient) error
	ListRecipients(ctx context.Context, campaignID string, q ListRecipientsQuery) ([]*CampaignRecipient, int64, error)
	FindEligibleRetryRecipients(ctx context.Context, campaignID string, requestedIDs []string) ([]*CampaignRecipient, error)
	FindAllRecipientsByCampaign(ctx context.Context, campaignID string) ([]*CampaignRecipient, error)
	UpdateRecipientDeliveryReport(ctx context.Context, messageID int64, deliveryState int, stateName string, cost float64, deliveredAt *time.Time) error

	// Batches
	CreateBatch(ctx context.Context, b *SendBatch) error
	UpdateBatch(ctx context.Context, b *SendBatch) error
	ListBatchesByCampaign(ctx context.Context, campaignID string) ([]*SendBatch, error)

	// Templates
	CreateTemplate(ctx context.Context, t *MessageTemplate) error
	UpdateTemplate(ctx context.Context, t *MessageTemplate) error
	DeleteTemplate(ctx context.Context, id string) error
	FindTemplateByID(ctx context.Context, id string) (*MessageTemplate, error)
	ListTemplates(ctx context.Context, search, usageType string) ([]*MessageTemplate, error)
	CountTemplates(ctx context.Context) (int64, error)

	// Local Templates (Mode B)
	CreateLocalTemplate(ctx context.Context, t *LocalTemplate) error
	UpdateLocalTemplate(ctx context.Context, t *LocalTemplate) error
	SoftDeleteLocalTemplate(ctx context.Context, id string) error
	FindLocalTemplateByID(ctx context.Context, id string) (*LocalTemplate, error)
	FindLocalTemplateBySeedKey(ctx context.Context, seedKey string) (*LocalTemplate, error)
	ListLocalTemplates(ctx context.Context, search, category string, includeInactive bool) ([]*LocalTemplate, error)

	// Daily Send Logs (Duplicate Protection)
	ReserveDailySend(ctx context.Context, entry *DailySendLog) (bool, error)
	MarkDailySendSent(ctx context.Context, id string, messageID int64) error
	MarkDailySendFailed(ctx context.Context, id string, errorCode int, errorMsg string) error
	CleanupStaleDailyPending(ctx context.Context, before time.Time) error
	FindDailySendStatusByMobiles(ctx context.Context, sendDate string, mobiles []string) (map[string]*DailySendLog, error)

	// Settings
	GetSettings(ctx context.Context) (*MarketingSettings, error)
	UpsertSettings(ctx context.Context, s *MarketingSettings) error

	// Metrics
	GetAggregatedStats(ctx context.Context) (sent int64, delivered int64, failed int64, err error)
}

type mongoRepository struct {
	campaignsCol      *mongo.Collection
	recipientsCol     *mongo.Collection
	batchesCol        *mongo.Collection
	templatesCol      *mongo.Collection
	localTemplatesCol *mongo.Collection
	dailySendLogsCol  *mongo.Collection
	settingsCol       *mongo.Collection
}

func NewRepository(db *database.Mongo) Repository {
	if db == nil {
		return &mongoRepository{}
	}
	return &mongoRepository{
		campaignsCol:      db.Collection(CampaignsCollection),
		recipientsCol:     db.Collection(RecipientsCollection),
		batchesCol:        db.Collection(BatchesCollection),
		templatesCol:      db.Collection(TemplatesCollection),
		localTemplatesCol: db.Collection(LocalTemplatesCollection),
		dailySendLogsCol:  db.Collection(DailySendLogsCollection),
		settingsCol:       db.Collection(SettingsCollection),
	}
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	if r.campaignsCol == nil {
		return nil
	}

	// Campaigns indexes
	_, err := r.campaignsCol.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "publicId", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys: bson.D{{Key: "createdAt", Value: -1}},
		},
		{
			Keys: bson.D{{Key: "status", Value: 1}},
		},
	})
	if err != nil {
		return fmt.Errorf("campaign indexes: %w", err)
	}

	// Recipients indexes
	_, err = r.recipientsCol.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "publicId", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys: bson.D{{Key: "campaignId", Value: 1}, {Key: "status", Value: 1}},
		},
		{
			Keys: bson.D{{Key: "campaignId", Value: 1}, {Key: "mobile", Value: 1}},
		},
		{
			Keys: bson.D{{Key: "messageId", Value: 1}},
		},
		{
			Keys: bson.D{{Key: "packId", Value: 1}},
		},
	})
	if err != nil {
		return fmt.Errorf("recipient indexes: %w", err)
	}

	// Batches indexes
	_, err = r.batchesCol.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "publicId", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys: bson.D{{Key: "campaignId", Value: 1}, {Key: "batchIndex", Value: 1}},
		},
		{
			Keys: bson.D{{Key: "packId", Value: 1}},
		},
	})
	if err != nil {
		return fmt.Errorf("batch indexes: %w", err)
	}

	// Templates indexes
	_, err = r.templatesCol.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "publicId", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys: bson.D{{Key: "title", Value: 1}},
		},
	})
	if err != nil {
		return fmt.Errorf("template indexes: %w", err)
	}

	// Local Templates indexes
	_, err = r.localTemplatesCol.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "publicId", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys:    bson.D{{Key: "seedKey", Value: 1}},
			Options: options.Index().SetUnique(true).SetSparse(true),
		},
		{
			Keys: bson.D{{Key: "deletedAt", Value: 1}, {Key: "isActive", Value: 1}, {Key: "category", Value: 1}},
		},
	})
	if err != nil {
		return fmt.Errorf("local template indexes: %w", err)
	}

	// Daily Send Logs indexes (race-safe DB-level unique lock for pending/sent per mobile per Tehran day)
	_, err = r.dailySendLogsCol.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "publicId", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys: bson.D{{Key: "mobile", Value: 1}, {Key: "sendDate", Value: 1}},
			Options: options.Index().SetUnique(true).SetPartialFilterExpression(bson.M{
				"status": bson.M{"$in": []string{DailySendStatusPending, DailySendStatusSent}},
			}),
		},
		{
			Keys: bson.D{{Key: "status", Value: 1}, {Key: "createdAt", Value: 1}},
		},
	})
	if err != nil {
		return fmt.Errorf("daily send log indexes: %w", err)
	}

	return nil
}

func (r *mongoRepository) CreateCampaign(ctx context.Context, c *Campaign) error {
	if r.campaignsCol == nil {
		return errormap.ErrInternal
	}
	if strings.TrimSpace(c.ID) == "" {
		c.ID = uuid.NewString()
	}
	now := time.Now().UTC()
	c.CreatedAt = now
	c.UpdatedAt = now

	_, err := r.campaignsCol.InsertOne(ctx, c)
	if err != nil {
		return fmt.Errorf("create campaign: %w", err)
	}
	return nil
}

func (r *mongoRepository) UpdateCampaign(ctx context.Context, c *Campaign) error {
	if r.campaignsCol == nil {
		return errormap.ErrInternal
	}
	c.UpdatedAt = time.Now().UTC()
	res, err := r.campaignsCol.ReplaceOne(ctx, bson.M{"publicId": c.ID}, c)
	if err != nil {
		return fmt.Errorf("update campaign: %w", err)
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) FindCampaignByID(ctx context.Context, id string) (*Campaign, error) {
	if r.campaignsCol == nil {
		return nil, errormap.ErrInternal
	}
	var c Campaign
	err := r.campaignsCol.FindOne(ctx, bson.M{"publicId": id}).Decode(&c)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return &c, nil
}

func (r *mongoRepository) ListCampaigns(ctx context.Context, q ListCampaignsQuery) ([]*Campaign, int64, error) {
	if r.campaignsCol == nil {
		return nil, 0, errormap.ErrInternal
	}

	filter := bson.M{}
	if s := strings.TrimSpace(q.Search); s != "" {
		filter["$or"] = []bson.M{
			{"title": bson.M{"$regex": primitive.Regex{Pattern: s, Options: "i"}}},
			{"messageText": bson.M{"$regex": primitive.Regex{Pattern: s, Options: "i"}}},
			{"lineNumber": bson.M{"$regex": primitive.Regex{Pattern: s, Options: "i"}}},
		}
	}
	if t := strings.TrimSpace(q.Type); t != "" && t != "ALL" {
		filter["type"] = t
	}
	if st := strings.TrimSpace(q.Status); st != "" && st != "ALL" {
		filter["status"] = st
	}

	total, err := r.campaignsCol.CountDocuments(ctx, filter)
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
	skip := int64((page - 1) * limit)

	sortOrder := -1
	if strings.ToLower(q.SortOrder) == "asc" {
		sortOrder = 1
	}
	sortField := "createdAt"
	switch q.SortBy {
	case "title":
		sortField = "title"
	case "status":
		sortField = "status"
	case "totalRecipients":
		sortField = "totalRecipients"
	}

	opts := options.Find().
		SetSort(bson.D{{Key: sortField, Value: sortOrder}}).
		SetSkip(skip).
		SetLimit(int64(limit))

	cur, err := r.campaignsCol.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)

	var items []*Campaign
	for cur.Next(ctx) {
		var c Campaign
		if err := cur.Decode(&c); err != nil {
			return nil, 0, err
		}
		items = append(items, &c)
	}

	return items, total, nil
}

func (r *mongoRepository) CountCampaigns(ctx context.Context) (int64, error) {
	if r.campaignsCol == nil {
		return 0, nil
	}
	return r.campaignsCol.CountDocuments(ctx, bson.M{})
}

func (r *mongoRepository) CreateRecipientsBulk(ctx context.Context, items []*CampaignRecipient) error {
	if r.recipientsCol == nil || len(items) == 0 {
		return nil
	}
	docs := make([]any, len(items))
	now := time.Now().UTC()
	for i, item := range items {
		if strings.TrimSpace(item.ID) == "" {
			item.ID = uuid.NewString()
		}
		item.CreatedAt = now
		item.UpdatedAt = now
		docs[i] = item
	}
	_, err := r.recipientsCol.InsertMany(ctx, docs)
	if err != nil {
		return fmt.Errorf("bulk insert recipients: %w", err)
	}
	return nil
}

func (r *mongoRepository) UpdateRecipient(ctx context.Context, rec *CampaignRecipient) error {
	if r.recipientsCol == nil {
		return errormap.ErrInternal
	}
	rec.UpdatedAt = time.Now().UTC()
	res, err := r.recipientsCol.ReplaceOne(ctx, bson.M{"publicId": rec.ID}, rec)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) ListRecipients(ctx context.Context, campaignID string, q ListRecipientsQuery) ([]*CampaignRecipient, int64, error) {
	if r.recipientsCol == nil {
		return nil, 0, errormap.ErrInternal
	}

	filter := bson.M{"campaignId": campaignID}
	if s := strings.TrimSpace(q.Search); s != "" {
		filter["$or"] = []bson.M{
			{"customerName": bson.M{"$regex": primitive.Regex{Pattern: s, Options: "i"}}},
			{"mobile": bson.M{"$regex": primitive.Regex{Pattern: s, Options: "i"}}},
			{"messageText": bson.M{"$regex": primitive.Regex{Pattern: s, Options: "i"}}},
		}
	}
	if st := strings.TrimSpace(q.Status); st != "" && st != "ALL" {
		filter["status"] = st
	}

	total, err := r.recipientsCol.CountDocuments(ctx, filter)
	if err != nil {
		return nil, 0, err
	}

	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 50
	}
	skip := int64((page - 1) * limit)

	sortOrder := 1
	if strings.ToLower(q.SortOrder) == "desc" {
		sortOrder = -1
	}
	sortField := "customerName"
	switch q.SortBy {
	case "mobile":
		sortField = "mobile"
	case "status":
		sortField = "status"
	case "cost":
		sortField = "cost"
	case "sentAt":
		sortField = "sentAt"
	}

	opts := options.Find().
		SetSort(bson.D{{Key: sortField, Value: sortOrder}}).
		SetSkip(skip).
		SetLimit(int64(limit))

	cur, err := r.recipientsCol.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)

	var items []*CampaignRecipient
	for cur.Next(ctx) {
		var rec CampaignRecipient
		if err := cur.Decode(&rec); err != nil {
			return nil, 0, err
		}
		items = append(items, &rec)
	}

	return items, total, nil
}

func (r *mongoRepository) FindEligibleRetryRecipients(ctx context.Context, campaignID string, requestedIDs []string) ([]*CampaignRecipient, error) {
	if r.recipientsCol == nil {
		return nil, errormap.ErrInternal
	}

	// Strictly only unaccepted / failed statuses are eligible
	filter := bson.M{
		"campaignId": campaignID,
		"status": bson.M{
			"$in": []string{
				RecipientStatusPending,
				RecipientStatusFailed,
				RecipientStatusTemporaryError,
			},
		},
	}

	if len(requestedIDs) > 0 {
		filter["publicId"] = bson.M{"$in": requestedIDs}
	}

	cur, err := r.recipientsCol.Find(ctx, filter)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var items []*CampaignRecipient
	for cur.Next(ctx) {
		var rec CampaignRecipient
		if err := cur.Decode(&rec); err != nil {
			return nil, err
		}
		items = append(items, &rec)
	}

	return items, nil
}

func (r *mongoRepository) FindAllRecipientsByCampaign(ctx context.Context, campaignID string) ([]*CampaignRecipient, error) {
	if r.recipientsCol == nil {
		return nil, errormap.ErrInternal
	}
	cur, err := r.recipientsCol.Find(ctx, bson.M{"campaignId": campaignID}, options.Find().SetSort(bson.D{{Key: "createdAt", Value: 1}}))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var items []*CampaignRecipient
	for cur.Next(ctx) {
		var rec CampaignRecipient
		if err := cur.Decode(&rec); err != nil {
			return nil, err
		}
		items = append(items, &rec)
	}
	return items, nil
}

func (r *mongoRepository) UpdateRecipientDeliveryReport(ctx context.Context, messageID int64, deliveryState int, stateName string, cost float64, deliveredAt *time.Time) error {
	if r.recipientsCol == nil || messageID <= 0 {
		return nil
	}

	update := bson.M{
		"$set": bson.M{
			"deliveryState":     deliveryState,
			"deliveryStateName": stateName,
			"cost":              cost,
			"updatedAt":         time.Now().UTC(),
		},
	}
	if deliveredAt != nil {
		update["$set"].(bson.M)["deliveredAt"] = deliveredAt
	}

	// Also reflect in status if delivered / undelivered / failed
	switch deliveryState {
	case DeliveryStateDeliveredToHandset:
		update["$set"].(bson.M)["status"] = RecipientStatusDelivered
	case DeliveryStateUndeliveredHandset, DeliveryStateUndeliveredTelecom:
		update["$set"].(bson.M)["status"] = RecipientStatusUndelivered
	case DeliveryStateFailed, DeliveryStateBlacklist:
		update["$set"].(bson.M)["status"] = RecipientStatusFailed
	}

	_, err := r.recipientsCol.UpdateMany(ctx, bson.M{"messageId": messageID}, update)
	return err
}

func (r *mongoRepository) CreateBatch(ctx context.Context, b *SendBatch) error {
	if r.batchesCol == nil {
		return errormap.ErrInternal
	}
	if strings.TrimSpace(b.ID) == "" {
		b.ID = uuid.NewString()
	}
	b.CreatedAt = time.Now().UTC()
	_, err := r.batchesCol.InsertOne(ctx, b)
	return err
}

func (r *mongoRepository) UpdateBatch(ctx context.Context, b *SendBatch) error {
	if r.batchesCol == nil {
		return errormap.ErrInternal
	}
	_, err := r.batchesCol.ReplaceOne(ctx, bson.M{"publicId": b.ID}, b)
	return err
}

func (r *mongoRepository) ListBatchesByCampaign(ctx context.Context, campaignID string) ([]*SendBatch, error) {
	if r.batchesCol == nil {
		return nil, errormap.ErrInternal
	}
	cur, err := r.batchesCol.Find(ctx, bson.M{"campaignId": campaignID}, options.Find().SetSort(bson.D{{Key: "batchIndex", Value: 1}}))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var items []*SendBatch
	for cur.Next(ctx) {
		var b SendBatch
		if err := cur.Decode(&b); err != nil {
			return nil, err
		}
		items = append(items, &b)
	}
	return items, nil
}

func (r *mongoRepository) CreateTemplate(ctx context.Context, t *MessageTemplate) error {
	if r.templatesCol == nil {
		return errormap.ErrInternal
	}
	if strings.TrimSpace(t.ID) == "" {
		t.ID = uuid.NewString()
	}
	now := time.Now().UTC()
	t.CreatedAt = now
	t.UpdatedAt = now
	_, err := r.templatesCol.InsertOne(ctx, t)
	return err
}

func (r *mongoRepository) UpdateTemplate(ctx context.Context, t *MessageTemplate) error {
	if r.templatesCol == nil {
		return errormap.ErrInternal
	}
	t.UpdatedAt = time.Now().UTC()
	res, err := r.templatesCol.ReplaceOne(ctx, bson.M{"publicId": t.ID}, t)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) DeleteTemplate(ctx context.Context, id string) error {
	if r.templatesCol == nil {
		return errormap.ErrInternal
	}
	res, err := r.templatesCol.DeleteOne(ctx, bson.M{"publicId": id})
	if err != nil {
		return err
	}
	if res.DeletedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) FindTemplateByID(ctx context.Context, id string) (*MessageTemplate, error) {
	if r.templatesCol == nil {
		return nil, errormap.ErrInternal
	}
	var t MessageTemplate
	err := r.templatesCol.FindOne(ctx, bson.M{"publicId": id}).Decode(&t)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return &t, nil
}

func (r *mongoRepository) ListTemplates(ctx context.Context, search, usageType string) ([]*MessageTemplate, error) {
	if r.templatesCol == nil {
		return nil, errormap.ErrInternal
	}
	filter := bson.M{}
	if s := strings.TrimSpace(search); s != "" {
		filter["$or"] = []bson.M{
			{"title": bson.M{"$regex": primitive.Regex{Pattern: s, Options: "i"}}},
			{"text": bson.M{"$regex": primitive.Regex{Pattern: s, Options: "i"}}},
		}
	}
	if u := strings.TrimSpace(usageType); u != "" && u != "ALL" {
		filter["usageType"] = u
	}

	cur, err := r.templatesCol.Find(ctx, filter, options.Find().SetSort(bson.D{{Key: "createdAt", Value: -1}}))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var items []*MessageTemplate
	for cur.Next(ctx) {
		var t MessageTemplate
		if err := cur.Decode(&t); err != nil {
			return nil, err
		}
		items = append(items, &t)
	}
	return items, nil
}

func (r *mongoRepository) CountTemplates(ctx context.Context) (int64, error) {
	if r.templatesCol == nil {
		return 0, nil
	}
	return r.templatesCol.CountDocuments(ctx, bson.M{})
}

func (r *mongoRepository) GetSettings(ctx context.Context) (*MarketingSettings, error) {
	if r.settingsCol == nil {
		return nil, errormap.ErrInternal
	}
	var s MarketingSettings
	err := r.settingsCol.FindOne(ctx, bson.M{}).Decode(&s)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return &s, nil
}

func (r *mongoRepository) UpsertSettings(ctx context.Context, s *MarketingSettings) error {
	if r.settingsCol == nil {
		return errormap.ErrInternal
	}
	s.UpdatedAt = time.Now().UTC()
	opts := options.Update().SetUpsert(true)
	_, err := r.settingsCol.UpdateOne(ctx, bson.M{}, bson.M{"$set": s}, opts)
	return err
}

func (r *mongoRepository) GetAggregatedStats(ctx context.Context) (sent int64, delivered int64, failed int64, err error) {
	if r.recipientsCol == nil {
		return 0, 0, 0, nil
	}

	// Count sent (anything accepted, delivered, or undelivered)
	sent, err = r.recipientsCol.CountDocuments(ctx, bson.M{
		"status": bson.M{"$in": []string{
			RecipientStatusAccepted,
			RecipientStatusDelivered,
			RecipientStatusUndelivered,
		}},
	})
	if err != nil {
		return 0, 0, 0, err
	}

	// Count delivered
	delivered, err = r.recipientsCol.CountDocuments(ctx, bson.M{
		"status": RecipientStatusDelivered,
	})
	if err != nil {
		return 0, 0, 0, err
	}

	// Count failed
	failed, err = r.recipientsCol.CountDocuments(ctx, bson.M{
		"status": RecipientStatusFailed,
	})
	if err != nil {
		return 0, 0, 0, err
	}

	return sent, delivered, failed, nil
}


// --- Local Templates (Mode B) ---

func (r *mongoRepository) CreateLocalTemplate(ctx context.Context, t *LocalTemplate) error {
	if r.localTemplatesCol == nil {
		return errormap.ErrInternal
	}
	if strings.TrimSpace(t.ID) == "" {
		t.ID = uuid.NewString()
	}
	now := time.Now().UTC()
	if t.CreatedAt.IsZero() {
		t.CreatedAt = now
	}
	t.UpdatedAt = now
	_, err := r.localTemplatesCol.InsertOne(ctx, t)
	return err
}

func (r *mongoRepository) UpdateLocalTemplate(ctx context.Context, t *LocalTemplate) error {
	if r.localTemplatesCol == nil {
		return errormap.ErrInternal
	}
	t.UpdatedAt = time.Now().UTC()
	res, err := r.localTemplatesCol.ReplaceOne(ctx, bson.M{
		"publicId":  t.ID,
		"deletedAt": bson.M{"$exists": false},
	}, t)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) SoftDeleteLocalTemplate(ctx context.Context, id string) error {
	if r.localTemplatesCol == nil {
		return errormap.ErrInternal
	}
	now := time.Now().UTC()
	res, err := r.localTemplatesCol.UpdateOne(ctx, bson.M{
		"publicId":  id,
		"deletedAt": bson.M{"$exists": false},
	}, bson.M{
		"$set": bson.M{
			"deletedAt": now,
			"isActive":  false,
			"updatedAt": now,
		},
	})
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) FindLocalTemplateByID(ctx context.Context, id string) (*LocalTemplate, error) {
	if r.localTemplatesCol == nil {
		return nil, errormap.ErrInternal
	}
	var t LocalTemplate
	err := r.localTemplatesCol.FindOne(ctx, bson.M{
		"publicId":  id,
		"deletedAt": bson.M{"$exists": false},
	}).Decode(&t)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return &t, nil
}

func (r *mongoRepository) FindLocalTemplateBySeedKey(ctx context.Context, seedKey string) (*LocalTemplate, error) {
	if r.localTemplatesCol == nil {
		return nil, errormap.ErrInternal
	}
	var t LocalTemplate
	err := r.localTemplatesCol.FindOne(ctx, bson.M{"seedKey": seedKey}).Decode(&t)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return &t, nil
}

func (r *mongoRepository) ListLocalTemplates(ctx context.Context, search, category string, includeInactive bool) ([]*LocalTemplate, error) {
	if r.localTemplatesCol == nil {
		return nil, errormap.ErrInternal
	}
	filter := bson.M{
		"deletedAt": bson.M{"$exists": false},
	}
	if !includeInactive {
		filter["isActive"] = true
	}
	if category != "" {
		filter["category"] = category
	}
	if search != "" {
		escaped := regexp.QuoteMeta(search)
		filter["$or"] = []bson.M{
			{"title": primitive.Regex{Pattern: escaped, Options: "i"}},
			{"body": primitive.Regex{Pattern: escaped, Options: "i"}},
		}
	}

	cur, err := r.localTemplatesCol.Find(ctx, filter, options.Find().SetSort(bson.D{
		{Key: "category", Value: 1},
		{Key: "createdAt", Value: -1},
	}))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	items := make([]*LocalTemplate, 0)
	for cur.Next(ctx) {
		var t LocalTemplate
		if err := cur.Decode(&t); err != nil {
			return nil, err
		}
		items = append(items, &t)
	}
	return items, nil
}

// --- Daily Send Logs (Duplicate Protection) ---

func (r *mongoRepository) ReserveDailySend(ctx context.Context, entry *DailySendLog) (bool, error) {
	if r.dailySendLogsCol == nil {
		return false, errormap.ErrInternal
	}
	if strings.TrimSpace(entry.ID) == "" {
		entry.ID = uuid.NewString()
	}
	now := time.Now().UTC()
	entry.Status = DailySendStatusPending
	entry.CreatedAt = now
	entry.UpdatedAt = now

	_, err := r.dailySendLogsCol.InsertOne(ctx, entry)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return false, nil
		}
		return false, err
	}
	return true, nil
}

func (r *mongoRepository) MarkDailySendSent(ctx context.Context, id string, messageID int64) error {
	if r.dailySendLogsCol == nil {
		return errormap.ErrInternal
	}
	_, err := r.dailySendLogsCol.UpdateOne(ctx, bson.M{"publicId": id}, bson.M{
		"$set": bson.M{
			"status":    DailySendStatusSent,
			"messageId": messageID,
			"updatedAt": time.Now().UTC(),
		},
	})
	return err
}

func (r *mongoRepository) MarkDailySendFailed(ctx context.Context, id string, errorCode int, errorMsg string) error {
	if r.dailySendLogsCol == nil {
		return errormap.ErrInternal
	}
	_, err := r.dailySendLogsCol.UpdateOne(ctx, bson.M{"publicId": id}, bson.M{
		"$set": bson.M{
			"status":       DailySendStatusFailed,
			"errorCode":    errorCode,
			"errorMessage": errorMsg,
			"updatedAt":    time.Now().UTC(),
		},
	})
	return err
}

func (r *mongoRepository) CleanupStaleDailyPending(ctx context.Context, before time.Time) error {
	if r.dailySendLogsCol == nil {
		return nil
	}
	_, err := r.dailySendLogsCol.UpdateMany(ctx, bson.M{
		"status":    DailySendStatusPending,
		"createdAt": bson.M{"$lt": before},
	}, bson.M{
		"$set": bson.M{
			"status":       DailySendStatusFailed,
			"errorMessage": "زمان انتظار ارسال منقضی شد",
			"updatedAt":    time.Now().UTC(),
		},
	})
	return err
}

func (r *mongoRepository) FindDailySendStatusByMobiles(ctx context.Context, sendDate string, mobiles []string) (map[string]*DailySendLog, error) {
	result := make(map[string]*DailySendLog)
	if r.dailySendLogsCol == nil || len(mobiles) == 0 {
		return result, nil
	}

	cur, err := r.dailySendLogsCol.Find(ctx, bson.M{
		"sendDate": sendDate,
		"mobile":   bson.M{"$in": mobiles},
		"status":   bson.M{"$in": []string{DailySendStatusPending, DailySendStatusSent}},
	})
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	for cur.Next(ctx) {
		var entry DailySendLog
		if err := cur.Decode(&entry); err != nil {
			return nil, err
		}
		copyEntry := entry
		result[entry.Mobile] = &copyEntry
	}
	return result, nil
}
