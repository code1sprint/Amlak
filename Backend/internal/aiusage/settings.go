package aiusage

import (
	"context"
	"errors"
	"strings"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

const (
	SettingsKey        = "default"
	settingsCollection = "ai_settings"
)

// Settings stores the singleton AI service configuration in MongoDB.
type Settings struct {
	Key       string    `bson:"key"`
	APIKey    string    `bson:"apiKey,omitempty"`
	CreatedAt time.Time `bson:"createdAt"`
	UpdatedAt time.Time `bson:"updatedAt"`
}

// UpdateSettingsRequest updates the AI API key from the Super Admin panel.
type UpdateSettingsRequest struct {
	APIKey      *string `json:"apiKey" validate:"omitempty,max=256"`
	ClearAPIKey *bool   `json:"clearApiKey"`
}

// SettingsResponse is returned to Super Admin without exposing the full key.
type SettingsResponse struct {
	APIKeyConfigured bool   `json:"apiKeyConfigured"`
	APIKeyMasked     string `json:"apiKeyMasked,omitempty"`
	APIKeyFromPanel  bool   `json:"apiKeyFromPanel"`
}

// MaskAPIKey returns a display-safe form (•••• + last 4 chars).
func MaskAPIKey(key string) string {
	k := strings.TrimSpace(key)
	if k == "" {
		return ""
	}
	if len(k) <= 4 {
		return "••••"
	}
	return "••••" + k[len(k)-4:]
}

// SettingsRepository persists the singleton AI settings document.
type SettingsRepository interface {
	Get(ctx context.Context) (*Settings, error)
	Upsert(ctx context.Context, s *Settings) error
}

type mongoSettingsRepository struct {
	col *mongo.Collection
}

// NewMongoSettingsRepository creates a MongoDB-backed SettingsRepository.
func NewMongoSettingsRepository(db *mongo.Database) SettingsRepository {
	if db == nil {
		return nil
	}
	return &mongoSettingsRepository{col: db.Collection(settingsCollection)}
}

func (r *mongoSettingsRepository) Get(ctx context.Context) (*Settings, error) {
	var doc Settings
	err := r.col.FindOne(ctx, bson.M{"key": SettingsKey}).Decode(&doc)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &doc, nil
}

func (r *mongoSettingsRepository) Upsert(ctx context.Context, s *Settings) error {
	now := time.Now().UTC()
	if s.CreatedAt.IsZero() {
		s.CreatedAt = now
	}
	s.UpdatedAt = now
	s.Key = SettingsKey

	_, err := r.col.UpdateOne(
		ctx,
		bson.M{"key": SettingsKey},
		bson.M{
			"$set": bson.M{
				"key":       SettingsKey,
				"apiKey":    strings.TrimSpace(s.APIKey),
				"updatedAt": s.UpdatedAt,
			},
			"$setOnInsert": bson.M{
				"createdAt": s.CreatedAt,
			},
		},
		options.Update().SetUpsert(true),
	)
	return err
}
