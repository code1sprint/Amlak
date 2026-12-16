package license

import (
	"context"
	"sync"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

const StateCollection = "license_state"
const stateDocID = "singleton"

type PersistedState struct {
	ID            string    `bson:"_id"`
	Token         string    `bson:"token"`
	Suspended     bool      `bson:"suspended"`
	LastSyncedAt  time.Time `bson:"lastSyncedAt"`
	LastError     string    `bson:"lastError,omitempty"`
	AlertSentKeys []string  `bson:"alertSentKeys,omitempty"`
	UpdatedAt     time.Time `bson:"updatedAt"`
}

type Repository interface {
	Get(ctx context.Context) (*PersistedState, error)
	Save(ctx context.Context, st *PersistedState) error
	MarkAlertSent(ctx context.Context, key string) (bool, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

func NewMongoRepository(db *mongo.Database) Repository {
	return &mongoRepository{col: db.Collection(StateCollection)}
}

func (r *mongoRepository) Get(ctx context.Context) (*PersistedState, error) {
	var st PersistedState
	err := r.col.FindOne(ctx, bson.M{"_id": stateDocID}).Decode(&st)
	if err == mongo.ErrNoDocuments {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &st, nil
}

func (r *mongoRepository) Save(ctx context.Context, st *PersistedState) error {
	if st == nil {
		return nil
	}
	st.ID = stateDocID
	st.UpdatedAt = time.Now().UTC()
	_, err := r.col.UpdateOne(
		ctx,
		bson.M{"_id": stateDocID},
		bson.M{"$set": bson.M{
			"token":        st.Token,
			"suspended":    st.Suspended,
			"lastSyncedAt": st.LastSyncedAt,
			"lastError":    st.LastError,
			"updatedAt":    st.UpdatedAt,
		}},
		options.Update().SetUpsert(true),
	)
	return err
}

func (r *mongoRepository) MarkAlertSent(ctx context.Context, key string) (bool, error) {
	res, err := r.col.UpdateOne(
		ctx,
		bson.M{"_id": stateDocID, "alertSentKeys": bson.M{"$ne": key}},
		bson.M{
			"$addToSet": bson.M{"alertSentKeys": key},
			"$set":      bson.M{"updatedAt": time.Now().UTC()},
		},
		options.Update().SetUpsert(true),
	)
	if err != nil {
		return false, err
	}
	return res.ModifiedCount > 0 || res.UpsertedCount > 0, nil
}

type memoryRepository struct {
	mu    sync.Mutex
	state *PersistedState
	keys  map[string]struct{}
}

func NewMemoryRepository() Repository {
	return &memoryRepository{keys: make(map[string]struct{})}
}

func (r *memoryRepository) Get(ctx context.Context) (*PersistedState, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.state == nil {
		return nil, nil
	}
	cp := *r.state
	return &cp, nil
}

func (r *memoryRepository) Save(ctx context.Context, st *PersistedState) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if st == nil {
		return nil
	}
	cp := *st
	r.state = &cp
	return nil
}

func (r *memoryRepository) MarkAlertSent(ctx context.Context, key string) (bool, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if _, ok := r.keys[key]; ok {
		return false, nil
	}
	r.keys[key] = struct{}{}
	return true, nil
}
