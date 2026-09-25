package notification

import (
	"context"
	"strconv"
	"sync"
	"time"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

type memRepo struct {
	mu      sync.Mutex
	seq     int
	inbox   map[string]*Notification
	prefs   map[string]*Preferences
	push    map[string]*PushSubscription
	manuals []manualSend
}

type manualSend struct {
	SenderID  string
	SendID    string
	CreatedAt time.Time
}

func newMemRepo() *memRepo {
	return &memRepo{
		inbox: map[string]*Notification{},
		prefs: map[string]*Preferences{},
		push:  map[string]*PushSubscription{},
	}
}

func (r *memRepo) nextID() string {
	r.seq++
	return "n" + strconv.Itoa(r.seq)
}

func (r *memRepo) EnsureIndexes(context.Context) error { return nil }

func (r *memRepo) UpsertByDedupe(_ context.Context, n *Notification) (created, skipped bool, err error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	for _, existing := range r.inbox {
		if existing.UserID == n.UserID && existing.DedupeKey == n.DedupeKey {
			if existing.ReadAt != nil {
				n.ID = existing.ID
				return false, true, nil
			}
			existing.Type = n.Type
			existing.Priority = n.Priority
			existing.Title = n.Title
			existing.Body = n.Body
			existing.EntityType = n.EntityType
			existing.EntityID = n.EntityID
			existing.Href = n.Href
			existing.ActorUserID = n.ActorUserID
			existing.InApp = n.InApp
			existing.Push = n.Push
			existing.Meta = n.Meta
			existing.CreatedAt = time.Now().UTC()
			n.ID = existing.ID
			n.CreatedAt = existing.CreatedAt
			return false, false, nil
		}
	}
	if n.ID == "" {
		n.ID = r.nextID()
	}
	cp := *n
	if n.Meta != nil {
		cp.Meta = map[string]any{}
		for k, v := range n.Meta {
			cp.Meta[k] = v
		}
	}
	r.inbox[n.ID] = &cp
	return true, false, nil
}

func (r *memRepo) ListByUser(_ context.Context, userID string, page, limit int, unreadOnly bool) ([]*Notification, int64, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var all []*Notification
	for _, n := range r.inbox {
		if n.UserID != userID {
			continue
		}
		if unreadOnly && n.ReadAt != nil {
			continue
		}
		cp := *n
		all = append(all, &cp)
	}
	// newest first
	for i := 0; i < len(all); i++ {
		for j := i + 1; j < len(all); j++ {
			if all[j].CreatedAt.After(all[i].CreatedAt) {
				all[i], all[j] = all[j], all[i]
			}
		}
	}
	total := int64(len(all))
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 20
	}
	start := (page - 1) * limit
	if start >= len(all) {
		return nil, total, nil
	}
	end := start + limit
	if end > len(all) {
		end = len(all)
	}
	return all[start:end], total, nil
}

func (r *memRepo) CountUnread(_ context.Context, userID string) (int64, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var n int64
	for _, item := range r.inbox {
		if item.UserID == userID && item.ReadAt == nil {
			n++
		}
	}
	return n, nil
}

func (r *memRepo) GetByID(_ context.Context, userID, id string) (*Notification, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	n, ok := r.inbox[id]
	if !ok || n.UserID != userID {
		return nil, errormap.ErrNotFound
	}
	cp := *n
	return &cp, nil
}

func (r *memRepo) MarkRead(_ context.Context, userID, id string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	n, ok := r.inbox[id]
	if !ok || n.UserID != userID {
		return errormap.ErrNotFound
	}
	if n.ReadAt == nil {
		now := time.Now().UTC()
		n.ReadAt = &now
	}
	return nil
}

func (r *memRepo) MarkAllRead(_ context.Context, userID string) (int64, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now().UTC()
	var n int64
	for _, item := range r.inbox {
		if item.UserID == userID && item.ReadAt == nil {
			t := now
			item.ReadAt = &t
			n++
		}
	}
	return n, nil
}

func (r *memRepo) MarkPushSent(_ context.Context, id string, at time.Time) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if n, ok := r.inbox[id]; ok {
		t := at.UTC()
		n.PushSentAt = &t
	}
	return nil
}

func (r *memRepo) GetPreferences(_ context.Context, userID string) (*Preferences, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	p, ok := r.prefs[userID]
	if !ok {
		return nil, errormap.ErrNotFound
	}
	cp := *p
	return &cp, nil
}

func (r *memRepo) UpsertPreferences(_ context.Context, p *Preferences) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	cp := *p
	if p.Types != nil {
		cp.Types = map[string]string{}
		for k, v := range p.Types {
			cp.Types[k] = v
		}
	}
	r.prefs[p.UserID] = &cp
	return nil
}

func (r *memRepo) UpsertPushSubscription(_ context.Context, s *PushSubscription) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if s.ID == "" {
		s.ID = r.nextID()
	}
	cp := *s
	r.push[s.UserID+"|"+s.Endpoint] = &cp
	return nil
}

func (r *memRepo) DeletePushSubscription(_ context.Context, userID, endpoint string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	delete(r.push, userID+"|"+endpoint)
	return nil
}

func (r *memRepo) ListPushSubscriptions(_ context.Context, userID string) ([]*PushSubscription, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var out []*PushSubscription
	for _, s := range r.push {
		if s.UserID == userID {
			cp := *s
			out = append(out, &cp)
		}
	}
	return out, nil
}

func (r *memRepo) CountManualSendsSince(_ context.Context, senderID string, since time.Time) (int64, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var n int64
	for _, s := range r.manuals {
		if s.SenderID == senderID && !s.CreatedAt.Before(since) {
			n++
		}
	}
	return n, nil
}

func (r *memRepo) InsertManualSend(_ context.Context, senderID, sendID string, at time.Time) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.manuals = append(r.manuals, manualSend{SenderID: senderID, SendID: sendID, CreatedAt: at.UTC()})
	return nil
}
