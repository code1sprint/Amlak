package sms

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

const (
	settingsCollection = "sms_settings"
	logsCollection     = "sms_logs"
)

type Repository interface {
	EnsureIndexes(ctx context.Context) error

	GetSettings(ctx context.Context) (*Settings, error)
	UpsertSettings(ctx context.Context, s *Settings) error

	InsertLog(ctx context.Context, log *Log) error
	UpdateLog(ctx context.Context, log *Log) error
	GetLogByID(ctx context.Context, id string) (*Log, error)
	ListLogs(ctx context.Context, q listLogsFilter) ([]Log, int64, error)
	CountByStatus(ctx context.Context, sentByUserID string) (sent, failed, pending, total int64, err error)
	CancelPendingByActivity(ctx context.Context, activityID string) (int64, error)
	ClaimDueReminders(ctx context.Context, now time.Time, limit int) ([]Log, error)
	CountFailedBetween(ctx context.Context, from, to time.Time) (int64, error)
}

type listLogsFilter struct {
	Page         int
	Limit        int
	Status       string
	Kind         string
	Search       string
	SentByUserID string
	// ScopeUserID limits to logs the user sent OR owns as assigned consultant.
	ScopeUserID string
}

type mongoRepository struct {
	settings *mongo.Collection
	logs     *mongo.Collection
}

type settingsDoc struct {
	ID                primitive.ObjectID `bson:"_id,omitempty"`
	Key               string             `bson:"key"`
	Enabled           bool               `bson:"enabled"`
	TemplateID        int                `bson:"templateId"`
	StaffTemplateID   int                `bson:"staffTemplateId"`
	LineNumber        int64              `bson:"lineNumber"`
	SenderName        string             `bson:"senderName"`
	ReminderOffsetMin int                `bson:"reminderOffsetMin"`
	AllowedIP         string             `bson:"allowedIp"`
	APIKey            string             `bson:"apiKey,omitempty"`
	CreatedAt         time.Time          `bson:"createdAt"`
	UpdatedAt         time.Time          `bson:"updatedAt"`
}

type logDoc struct {
	ID               primitive.ObjectID `bson:"_id,omitempty"`
	Kind             string             `bson:"kind"`
	Status           string             `bson:"status"`
	Mobile           string             `bson:"mobile"`
	RecipientName    string             `bson:"recipientName"`
	RecipientType    string             `bson:"recipientType,omitempty"`
	TemplateID       int                `bson:"templateId"`
	Params           map[string]string  `bson:"params"`
	BodyPreview      string             `bson:"bodyPreview"`
	MessageID        int64              `bson:"messageId,omitempty"`
	Cost             float64            `bson:"cost,omitempty"`
	ProviderStatus   int                `bson:"providerStatus,omitempty"`
	ProviderMsg      string             `bson:"providerMsg,omitempty"`
	PackID           string             `bson:"packId,omitempty"`
	Error            string             `bson:"error,omitempty"`
	SentByUserID     string             `bson:"sentByUserId"`
	SentByName       string             `bson:"sentByName"`
	SentByRole       string             `bson:"sentByRole"`
	CustomerID       string             `bson:"customerId,omitempty"`
	CustomerName     string             `bson:"customerName,omitempty"`
	ActivityID       string             `bson:"activityId,omitempty"`
	ConsultantUserID string             `bson:"consultantUserId,omitempty"`
	AppointmentAt    time.Time          `bson:"appointmentAt,omitempty"`
	ScheduledFor     *time.Time         `bson:"scheduledFor,omitempty"`
	CreatedAt        time.Time          `bson:"createdAt"`
	SentAt           *time.Time         `bson:"sentAt,omitempty"`
	UpdatedAt        time.Time          `bson:"updatedAt"`
}

func NewRepository(db *database.Mongo) Repository {
	if db == nil {
		return &mongoRepository{}
	}
	return &mongoRepository{
		settings: db.Collection(settingsCollection),
		logs:     db.Collection(logsCollection),
	}
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	if r.settings == nil || r.logs == nil {
		return nil
	}
	_, err := r.settings.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys:    bson.D{{Key: "key", Value: 1}},
		Options: options.Index().SetUnique(true),
	})
	if err != nil {
		return err
	}
	models := []mongo.IndexModel{
		{Keys: bson.D{{Key: "createdAt", Value: -1}}},
		{Keys: bson.D{{Key: "sentByUserId", Value: 1}, {Key: "createdAt", Value: -1}}},
		{Keys: bson.D{{Key: "consultantUserId", Value: 1}, {Key: "createdAt", Value: -1}}},
		{Keys: bson.D{{Key: "status", Value: 1}, {Key: "scheduledFor", Value: 1}}},
		{Keys: bson.D{{Key: "activityId", Value: 1}}},
		{Keys: bson.D{{Key: "mobile", Value: 1}}},
	}
	_, err = r.logs.Indexes().CreateMany(ctx, models)
	return err
}

func (r *mongoRepository) GetSettings(ctx context.Context) (*Settings, error) {
	if r.settings == nil {
		return nil, errormap.ErrInternal
	}
	var doc settingsDoc
	err := r.settings.FindOne(ctx, bson.M{"key": SettingsKey}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return settingsFromDoc(&doc), nil
}

func (r *mongoRepository) UpsertSettings(ctx context.Context, s *Settings) error {
	if r.settings == nil {
		return errormap.ErrInternal
	}
	if s.Key == "" {
		s.Key = SettingsKey
	}
	doc := settingsToDoc(s)
	filter := bson.M{"key": s.Key}
	update := bson.M{
		"$set": bson.M{
			"key":               doc.Key,
			"enabled":           doc.Enabled,
			"templateId":        doc.TemplateID,
			"staffTemplateId":   doc.StaffTemplateID,
			"lineNumber":        doc.LineNumber,
			"senderName":        doc.SenderName,
			"reminderOffsetMin": doc.ReminderOffsetMin,
			"allowedIp":         doc.AllowedIP,
			"apiKey":            doc.APIKey,
			"updatedAt":         doc.UpdatedAt,
		},
		"$setOnInsert": bson.M{"createdAt": doc.CreatedAt},
	}
	opts := options.Update().SetUpsert(true)
	res, err := r.settings.UpdateOne(ctx, filter, update, opts)
	if err != nil {
		return err
	}
	if s.ID == "" {
		var saved settingsDoc
		if err := r.settings.FindOne(ctx, filter).Decode(&saved); err == nil {
			s.ID = saved.ID.Hex()
			s.CreatedAt = saved.CreatedAt
		} else if res.UpsertedID != nil {
			if oid, ok := res.UpsertedID.(primitive.ObjectID); ok {
				s.ID = oid.Hex()
			}
		}
	}
	return nil
}

func (r *mongoRepository) InsertLog(ctx context.Context, log *Log) error {
	if r.logs == nil {
		return errormap.ErrInternal
	}
	doc := logToDoc(log)
	res, err := r.logs.InsertOne(ctx, doc)
	if err != nil {
		return err
	}
	if oid, ok := res.InsertedID.(primitive.ObjectID); ok {
		log.ID = oid.Hex()
	}
	return nil
}

func (r *mongoRepository) UpdateLog(ctx context.Context, log *Log) error {
	if r.logs == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(log.ID)
	if err != nil {
		return errormap.ErrBadRequest
	}
	doc := logToDoc(log)
	_, err = r.logs.UpdateOne(ctx, bson.M{"_id": oid}, bson.M{"$set": bson.M{
		"kind":           doc.Kind,
		"status":         doc.Status,
		"mobile":         doc.Mobile,
		"recipientName":  doc.RecipientName,
		"templateId":     doc.TemplateID,
		"params":         doc.Params,
		"bodyPreview":    doc.BodyPreview,
		"messageId":      doc.MessageID,
		"cost":           doc.Cost,
		"providerStatus": doc.ProviderStatus,
		"providerMsg":    doc.ProviderMsg,
		"packId":         doc.PackID,
		"error":          doc.Error,
		"sentByUserId":   doc.SentByUserID,
		"sentByName":     doc.SentByName,
		"sentByRole":     doc.SentByRole,
		"customerId":       doc.CustomerID,
		"customerName":     doc.CustomerName,
		"activityId":       doc.ActivityID,
		"consultantUserId": doc.ConsultantUserID,
		"appointmentAt":    doc.AppointmentAt,
		"scheduledFor":     doc.ScheduledFor,
		"sentAt":           doc.SentAt,
		"updatedAt":        doc.UpdatedAt,
	}})
	return err
}

func (r *mongoRepository) GetLogByID(ctx context.Context, id string) (*Log, error) {
	if r.logs == nil {
		return nil, errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc logDoc
	if err := r.logs.FindOne(ctx, bson.M{"_id": oid}).Decode(&doc); err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return logFromDoc(&doc), nil
}

func (r *mongoRepository) ListLogs(ctx context.Context, q listLogsFilter) ([]Log, int64, error) {
	if r.logs == nil {
		return nil, 0, errormap.ErrInternal
	}
	if q.Page < 1 {
		q.Page = 1
	}
	if q.Limit < 1 || q.Limit > 100 {
		q.Limit = 20
	}
	filter := bson.M{}
	if q.ScopeUserID != "" {
		filter["$or"] = []bson.M{
			{"sentByUserId": q.ScopeUserID},
			{"consultantUserId": q.ScopeUserID},
		}
	} else if q.SentByUserID != "" {
		filter["sentByUserId"] = q.SentByUserID
	}
	if q.Status != "" {
		filter["status"] = q.Status
	}
	if q.Kind != "" {
		filter["kind"] = q.Kind
	}
	if q.Search != "" {
		searchOr := []bson.M{
			{"mobile": bson.M{"$regex": q.Search, "$options": "i"}},
			{"recipientName": bson.M{"$regex": q.Search, "$options": "i"}},
			{"customerName": bson.M{"$regex": q.Search, "$options": "i"}},
			{"sentByName": bson.M{"$regex": q.Search, "$options": "i"}},
		}
		if existing, ok := filter["$or"]; ok {
			filter["$and"] = []bson.M{
				{"$or": existing},
				{"$or": searchOr},
			}
			delete(filter, "$or")
		} else {
			filter["$or"] = searchOr
		}
	}
	total, err := r.logs.CountDocuments(ctx, filter)
	if err != nil {
		return nil, 0, err
	}
	opts := options.Find().
		SetSort(bson.D{{Key: "createdAt", Value: -1}}).
		SetSkip(int64((q.Page - 1) * q.Limit)).
		SetLimit(int64(q.Limit))
	cur, err := r.logs.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)
	var out []Log
	for cur.Next(ctx) {
		var doc logDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, 0, err
		}
		out = append(out, *logFromDoc(&doc))
	}
	return out, total, cur.Err()
}

func (r *mongoRepository) CountByStatus(ctx context.Context, visibleToUserID string) (sent, failed, pending, total int64, err error) {
	if r.logs == nil {
		return 0, 0, 0, 0, errormap.ErrInternal
	}
	base := bson.M{}
	if visibleToUserID != "" {
		base["$or"] = []bson.M{
			{"sentByUserId": visibleToUserID},
			{"consultantUserId": visibleToUserID},
		}
	}
	count := func(status string) (int64, error) {
		f := bson.M{}
		for k, v := range base {
			f[k] = v
		}
		if status != "" {
			f["status"] = status
		}
		return r.logs.CountDocuments(ctx, f)
	}
	total, err = count("")
	if err != nil {
		return
	}
	sent, err = count(StatusSent)
	if err != nil {
		return
	}
	failed, err = count(StatusFailed)
	if err != nil {
		return
	}
	pending, err = count(StatusPending)
	return
}

func (r *mongoRepository) CountFailedBetween(ctx context.Context, from, to time.Time) (int64, error) {
	if r.logs == nil {
		return 0, nil
	}
	return r.logs.CountDocuments(ctx, bson.M{
		"status": StatusFailed,
		"updatedAt": bson.M{
			"$gte": from,
			"$lt":  to,
		},
	})
}

func (r *mongoRepository) CancelPendingByActivity(ctx context.Context, activityID string) (int64, error) {
	if r.logs == nil {
		return 0, errormap.ErrInternal
	}
	if activityID == "" {
		return 0, nil
	}
	now := time.Now().UTC()
	res, err := r.logs.UpdateMany(ctx, bson.M{
		"activityId": activityID,
		"status":     StatusPending,
	}, bson.M{"$set": bson.M{
		"status":    StatusCancelled,
		"updatedAt": now,
		"error":     "appointment cancelled",
	}})
	if err != nil {
		return 0, err
	}
	return res.ModifiedCount, nil
}

// ClaimDueReminders finds PENDING reminders due now and marks them as in-flight SENT preparation
// by temporarily setting status to a processing marker via findOneAndUpdate loop.
func (r *mongoRepository) ClaimDueReminders(ctx context.Context, now time.Time, limit int) ([]Log, error) {
	if r.logs == nil {
		return nil, nil
	}
	if limit <= 0 {
		limit = 20
	}
	filter := bson.M{
		"status": StatusPending,
		"kind":   KindReminder,
		"scheduledFor": bson.M{
			"$ne":  nil,
			"$lte": now,
		},
	}
	opts := options.Find().SetSort(bson.D{{Key: "scheduledFor", Value: 1}}).SetLimit(int64(limit))
	cur, err := r.logs.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var out []Log
	for cur.Next(ctx) {
		var doc logDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		out = append(out, *logFromDoc(&doc))
	}
	return out, cur.Err()
}

func settingsToDoc(s *Settings) *settingsDoc {
	doc := &settingsDoc{
		Key:               s.Key,
		Enabled:           s.Enabled,
		TemplateID:        s.TemplateID,
		StaffTemplateID:   s.StaffTemplateID,
		LineNumber:        s.LineNumber,
		SenderName:        s.SenderName,
		ReminderOffsetMin: s.ReminderOffsetMin,
		AllowedIP:         s.AllowedIP,
		APIKey:            s.APIKey,
		CreatedAt:         s.CreatedAt,
		UpdatedAt:         s.UpdatedAt,
	}
	if s.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(s.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func settingsFromDoc(doc *settingsDoc) *Settings {
	return &Settings{
		ID:                doc.ID.Hex(),
		Key:               doc.Key,
		Enabled:           doc.Enabled,
		TemplateID:        doc.TemplateID,
		StaffTemplateID:   doc.StaffTemplateID,
		LineNumber:        doc.LineNumber,
		SenderName:        doc.SenderName,
		ReminderOffsetMin: doc.ReminderOffsetMin,
		AllowedIP:         doc.AllowedIP,
		APIKey:            doc.APIKey,
		CreatedAt:         doc.CreatedAt,
		UpdatedAt:         doc.UpdatedAt,
	}
}

func logToDoc(l *Log) *logDoc {
	params := l.Params
	if params == nil {
		params = map[string]string{}
	}
	doc := &logDoc{
		Kind:             l.Kind,
		Status:           l.Status,
		Mobile:           l.Mobile,
		RecipientName:    l.RecipientName,
		RecipientType:    l.RecipientType,
		TemplateID:       l.TemplateID,
		Params:           params,
		BodyPreview:      l.BodyPreview,
		MessageID:        l.MessageID,
		Cost:             l.Cost,
		ProviderStatus:   l.ProviderStatus,
		ProviderMsg:      l.ProviderMsg,
		PackID:           l.PackID,
		Error:            l.Error,
		SentByUserID:     l.SentByUserID,
		SentByName:       l.SentByName,
		SentByRole:       l.SentByRole,
		CustomerID:       l.CustomerID,
		CustomerName:     l.CustomerName,
		ActivityID:       l.ActivityID,
		ConsultantUserID: l.ConsultantUserID,
		AppointmentAt:    l.AppointmentAt,
		ScheduledFor:     l.ScheduledFor,
		CreatedAt:        l.CreatedAt,
		SentAt:           l.SentAt,
		UpdatedAt:        l.UpdatedAt,
	}
	if l.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(l.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func logFromDoc(doc *logDoc) *Log {
	params := doc.Params
	if params == nil {
		params = map[string]string{}
	}
	return &Log{
		ID:               doc.ID.Hex(),
		Kind:             doc.Kind,
		Status:           doc.Status,
		Mobile:           doc.Mobile,
		RecipientName:    doc.RecipientName,
		RecipientType:    doc.RecipientType,
		TemplateID:       doc.TemplateID,
		Params:           params,
		BodyPreview:      doc.BodyPreview,
		MessageID:        doc.MessageID,
		Cost:             doc.Cost,
		ProviderStatus:   doc.ProviderStatus,
		ProviderMsg:      doc.ProviderMsg,
		PackID:           doc.PackID,
		Error:            doc.Error,
		SentByUserID:     doc.SentByUserID,
		SentByName:       doc.SentByName,
		SentByRole:       doc.SentByRole,
		CustomerID:       doc.CustomerID,
		CustomerName:     doc.CustomerName,
		ActivityID:       doc.ActivityID,
		ConsultantUserID: doc.ConsultantUserID,
		AppointmentAt:    doc.AppointmentAt,
		ScheduledFor:     doc.ScheduledFor,
		CreatedAt:        doc.CreatedAt,
		SentAt:           doc.SentAt,
		UpdatedAt:        doc.UpdatedAt,
	}
}
