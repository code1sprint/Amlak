package livelocation

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
	"github.com/soheil/amlak/backend/pkg/database"
)

type PresenceStore interface {
	Set(ctx context.Context, p Presence, ttl time.Duration) error
	Get(ctx context.Context, userID string) (*Presence, error)
	GetMany(ctx context.Context, userIDs []string) (map[string]*Presence, error)
	Delete(ctx context.Context, userID string) error
	SetPref(ctx context.Context, userID string, enabled bool) error
	GetPref(ctx context.Context, userID string) (enabled bool, found bool, err error)
}

type redisPresenceStore struct {
	client *redis.Client
}

func NewPresenceStore(rdb *database.Redis) PresenceStore {
	if rdb == nil || rdb.Client == nil {
		return &memoryPresenceStore{
			data:  make(map[string]Presence),
			prefs: make(map[string]bool),
		}
	}
	return &redisPresenceStore{client: rdb.Client}
}

func presenceKey(userID string) string { return redisPresenceKeyPrefix + userID }
func prefKey(userID string) string     { return redisPrefKeyPrefix + userID }

func (s *redisPresenceStore) Set(ctx context.Context, p Presence, ttl time.Duration) error {
	b, err := json.Marshal(p)
	if err != nil {
		return err
	}
	if ttl <= 0 {
		ttl = 5 * time.Minute
	}
	return s.client.Set(ctx, presenceKey(p.UserID), b, ttl).Err()
}

func (s *redisPresenceStore) Get(ctx context.Context, userID string) (*Presence, error) {
	raw, err := s.client.Get(ctx, presenceKey(userID)).Bytes()
	if err == redis.Nil {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var p Presence
	if err := json.Unmarshal(raw, &p); err != nil {
		return nil, err
	}
	return &p, nil
}

func (s *redisPresenceStore) GetMany(ctx context.Context, userIDs []string) (map[string]*Presence, error) {
	out := make(map[string]*Presence, len(userIDs))
	if len(userIDs) == 0 {
		return out, nil
	}
	keys := make([]string, len(userIDs))
	for i, id := range userIDs {
		keys[i] = presenceKey(id)
	}
	vals, err := s.client.MGet(ctx, keys...).Result()
	if err != nil {
		return nil, err
	}
	for i, v := range vals {
		if v == nil {
			continue
		}
		str, ok := v.(string)
		if !ok {
			continue
		}
		var p Presence
		if err := json.Unmarshal([]byte(str), &p); err != nil {
			continue
		}
		out[userIDs[i]] = &p
	}
	return out, nil
}

func (s *redisPresenceStore) Delete(ctx context.Context, userID string) error {
	return s.client.Del(ctx, presenceKey(userID)).Err()
}

func (s *redisPresenceStore) SetPref(ctx context.Context, userID string, enabled bool) error {
	return s.client.Set(ctx, prefKey(userID), fmt.Sprintf("%t", enabled), 0).Err()
}

func (s *redisPresenceStore) GetPref(ctx context.Context, userID string) (bool, bool, error) {
	raw, err := s.client.Get(ctx, prefKey(userID)).Result()
	if err == redis.Nil {
		return false, false, nil
	}
	if err != nil {
		return false, false, err
	}
	return raw == "true", true, nil
}

// memoryPresenceStore is used when Redis is unavailable (dev/tests).
type memoryPresenceStore struct {
	data  map[string]Presence
	prefs map[string]bool
}

func (s *memoryPresenceStore) Set(_ context.Context, p Presence, _ time.Duration) error {
	s.data[p.UserID] = p
	return nil
}

func (s *memoryPresenceStore) Get(_ context.Context, userID string) (*Presence, error) {
	p, ok := s.data[userID]
	if !ok {
		return nil, nil
	}
	cp := p
	return &cp, nil
}

func (s *memoryPresenceStore) GetMany(_ context.Context, userIDs []string) (map[string]*Presence, error) {
	out := make(map[string]*Presence, len(userIDs))
	for _, id := range userIDs {
		if p, ok := s.data[id]; ok {
			cp := p
			out[id] = &cp
		}
	}
	return out, nil
}

func (s *memoryPresenceStore) Delete(_ context.Context, userID string) error {
	delete(s.data, userID)
	return nil
}

func (s *memoryPresenceStore) SetPref(_ context.Context, userID string, enabled bool) error {
	s.prefs[userID] = enabled
	return nil
}

func (s *memoryPresenceStore) GetPref(_ context.Context, userID string) (bool, bool, error) {
	v, ok := s.prefs[userID]
	return v, ok, nil
}
