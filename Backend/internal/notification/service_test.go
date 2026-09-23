package notification

import (
	"context"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/pkg/requestctx"
)

func testSvc() (*service, *memRepo) {
	repo := newMemRepo()
	return NewService(repo, nil).(*service), repo
}

func TestEmitSkipsActor(t *testing.T) {
	svc, repo := testSvc()
	err := svc.Emit(context.Background(), Event{
		Type:        TypeLeadAssigned,
		Title:       "t",
		Body:        "b",
		DedupeKey:   "lead:1:assigned",
		ActorUserID: "u1",
		Recipients:  []string{"u1", "u2"},
	})
	if err != nil {
		t.Fatal(err)
	}
	if len(repo.inbox) != 1 {
		t.Fatalf("expected 1 inbox row, got %d", len(repo.inbox))
	}
	for _, n := range repo.inbox {
		if n.UserID != "u2" {
			t.Fatalf("notified %s, want u2", n.UserID)
		}
	}
}

func TestEmitDedupeUpsert(t *testing.T) {
	svc, repo := testSvc()
	ev := ActivityOverdueDigest("u2", 2, mustParse("2026-09-23T10:00:00Z"))
	if err := svc.Emit(context.Background(), ev); err != nil {
		t.Fatal(err)
	}
	ev.Body = "۳ پیگیری سررسید گذشته دارید."
	ev.Meta = map[string]any{"count": 3}
	if err := svc.Emit(context.Background(), ev); err != nil {
		t.Fatal(err)
	}
	if len(repo.inbox) != 1 {
		t.Fatalf("expected 1 row after upsert, got %d", len(repo.inbox))
	}
	for _, n := range repo.inbox {
		if n.Body != ev.Body {
			t.Fatalf("body not refreshed: %s", n.Body)
		}
	}
}

func TestEmitDoesNotNagAfterRead(t *testing.T) {
	svc, repo := testSvc()
	ctx := requestctx.WithUserID(context.Background(), "u2")
	ev := ActivitySoon("a1", "u2", "بازدید")
	if err := svc.Emit(ctx, ev); err != nil {
		t.Fatal(err)
	}
	var id string
	for _, n := range repo.inbox {
		id = n.ID
	}
	if _, err := svc.MarkRead(ctx, id); err != nil {
		t.Fatal(err)
	}
	if err := svc.Emit(ctx, ev); err != nil {
		t.Fatal(err)
	}
	if len(repo.inbox) != 1 {
		t.Fatalf("expected no new row after read, got %d", len(repo.inbox))
	}
	count, err := svc.UnreadCount(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if count.Count != 0 {
		t.Fatalf("expected 0 unread, got %d", count.Count)
	}
}

func TestEmitHonorsOffPreference(t *testing.T) {
	svc, repo := testSvc()
	pref := DefaultPreferences("u2")
	pref.Types[TypeLeadAssigned] = ChannelOff
	_ = repo.UpsertPreferences(context.Background(), pref)
	if err := svc.Emit(context.Background(), LeadAssigned("u1", "L1", "u2")); err != nil {
		t.Fatal(err)
	}
	if len(repo.inbox) != 0 {
		t.Fatalf("expected no inbox when channel off, got %d", len(repo.inbox))
	}
}

func TestListUnreadOnly(t *testing.T) {
	svc, repo := testSvc()
	ctx := requestctx.WithUserID(context.Background(), "u1")
	now := time.Now().UTC()
	readAt := now
	repo.inbox["read"] = &Notification{
		ID: "read", UserID: "u1", Title: "read", CreatedAt: now, ReadAt: &readAt,
	}
	repo.inbox["unread"] = &Notification{
		ID: "unread", UserID: "u1", Title: "unread", CreatedAt: now.Add(time.Second),
	}
	repo.inbox["other"] = &Notification{
		ID: "other", UserID: "u2", Title: "other", CreatedAt: now,
	}

	all, err := svc.List(ctx, ListQuery{Page: 1, Limit: 20})
	if err != nil {
		t.Fatal(err)
	}
	if len(all.Data) != 2 {
		t.Fatalf("expected 2 inbox rows, got %d", len(all.Data))
	}

	unread, err := svc.List(ctx, ListQuery{Page: 1, Limit: 20, Unread: true})
	if err != nil {
		t.Fatal(err)
	}
	if len(unread.Data) != 1 || unread.Data[0].Title != "unread" {
		t.Fatalf("unread filter: %+v", unread.Data)
	}
	if unread.Pagination.Total != 1 {
		t.Fatalf("unread total: %d", unread.Pagination.Total)
	}
}

func TestBypassQuietCatalog(t *testing.T) {
	if !BypassQuiet(TypeActivitySoon) || !BypassQuiet(TypeActivityOverdue) {
		t.Fatal("soon/overdue must bypass quiet hours")
	}
	if BypassQuiet(TypeLeadAssigned) {
		t.Fatal("assignment must not bypass quiet hours")
	}
}
