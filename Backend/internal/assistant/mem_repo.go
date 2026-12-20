package assistant

import (
	"context"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

type memRepo struct {
	mu       sync.Mutex
	seq      int
	threads  map[string]*Thread
	messages map[string]*Message
	actions  map[string]*ActionProposal
}

func newMemRepo() *memRepo {
	return &memRepo{
		threads:  map[string]*Thread{},
		messages: map[string]*Message{},
		actions:  map[string]*ActionProposal{},
	}
}

func (r *memRepo) nextID(prefix string) string {
	r.seq++
	return prefix + strconv.Itoa(r.seq)
}

func (r *memRepo) EnsureIndexes(context.Context) error { return nil }

func (r *memRepo) CreateThread(_ context.Context, t *Thread) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now().UTC()
	if t.CreatedAt.IsZero() {
		t.CreatedAt = now
	}
	if t.UpdatedAt.IsZero() {
		t.UpdatedAt = now
	}
	t.ID = r.nextID("t")
	cp := *t
	r.threads[t.ID] = &cp
	return nil
}

func (r *memRepo) ListThreads(_ context.Context, userID string, limit int) ([]*Thread, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var out []*Thread
	for _, t := range r.threads {
		if t.UserID == userID {
			cp := *t
			out = append(out, &cp)
		}
	}
	// newest first
	for i := 0; i < len(out); i++ {
		for j := i + 1; j < len(out); j++ {
			if out[j].UpdatedAt.After(out[i].UpdatedAt) {
				out[i], out[j] = out[j], out[i]
			}
		}
	}
	if limit > 0 && len(out) > limit {
		out = out[:limit]
	}
	return out, nil
}

func (r *memRepo) GetThread(_ context.Context, userID, threadID string) (*Thread, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	t, ok := r.threads[threadID]
	if !ok || t.UserID != userID {
		return nil, errormap.New(404, "thread not found", errormap.ErrNotFound)
	}
	cp := *t
	return &cp, nil
}

func (r *memRepo) TouchThread(_ context.Context, userID, threadID, title string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	t, ok := r.threads[threadID]
	if !ok || t.UserID != userID {
		return errormap.New(404, "thread not found", errormap.ErrNotFound)
	}
	t.UpdatedAt = time.Now().UTC()
	if strings.TrimSpace(title) != "" {
		t.Title = strings.TrimSpace(title)
	}
	return nil
}

func (r *memRepo) InsertMessage(_ context.Context, m *Message) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if m.CreatedAt.IsZero() {
		m.CreatedAt = time.Now().UTC()
	}
	m.ID = r.nextID("m")
	cp := *m
	if m.Citations != nil {
		cp.Citations = append([]Citation(nil), m.Citations...)
	}
	if m.ToolCalls != nil {
		cp.ToolCalls = append([]StoredToolCall(nil), m.ToolCalls...)
	}
	r.messages[m.ID] = &cp
	return nil
}

func (r *memRepo) ListMessages(_ context.Context, userID, threadID string, limit int) ([]*Message, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var out []*Message
	for _, m := range r.messages {
		if m.UserID == userID && m.ThreadID == threadID {
			cp := *m
			out = append(out, &cp)
		}
	}
	for i := 0; i < len(out); i++ {
		for j := i + 1; j < len(out); j++ {
			if out[j].CreatedAt.Before(out[i].CreatedAt) {
				out[i], out[j] = out[j], out[i]
			}
		}
	}
	if limit > 0 && len(out) > limit {
		out = out[:limit]
	}
	return out, nil
}

func (r *memRepo) InsertAction(_ context.Context, a *ActionProposal) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now().UTC()
	if a.CreatedAt.IsZero() {
		a.CreatedAt = now
	}
	if a.UpdatedAt.IsZero() {
		a.UpdatedAt = now
	}
	a.ID = r.nextID("a")
	cp := *a
	r.actions[a.ID] = &cp
	return nil
}

func (r *memRepo) GetAction(_ context.Context, userID, actionID string) (*ActionProposal, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	a, ok := r.actions[actionID]
	if !ok || a.UserID != userID {
		return nil, errormap.New(404, "action not found", errormap.ErrNotFound)
	}
	cp := *a
	return &cp, nil
}

func (r *memRepo) ListActionsByThread(_ context.Context, userID, threadID string) ([]*ActionProposal, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var out []*ActionProposal
	for _, a := range r.actions {
		if a.UserID == userID && a.ThreadID == threadID {
			cp := *a
			out = append(out, &cp)
		}
	}
	return out, nil
}

func (r *memRepo) UpdateActionStatus(_ context.Context, userID, actionID, fromStatus, toStatus, errMsg string, cite *Citation) (*ActionProposal, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	a, ok := r.actions[actionID]
	if !ok || a.UserID != userID {
		return nil, errormap.New(404, "action not found", errormap.ErrNotFound)
	}
	if a.Status != fromStatus {
		return nil, errormap.New(409, "action already "+a.Status, errormap.ErrConflict)
	}
	a.Status = toStatus
	a.Error = errMsg
	a.UpdatedAt = time.Now().UTC()
	if cite != nil {
		cpCite := *cite
		a.Citation = &cpCite
		if cite.EntityID != "" {
			a.EntityID = cite.EntityID
		}
	}
	cp := *a
	return &cp, nil
}
