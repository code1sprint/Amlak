package notification

import (
	"context"
	"errors"
	"testing"

	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type fakeStaff struct {
	users map[string]StaffMember
}

func (f fakeStaff) GetByID(_ context.Context, id string) (*StaffMember, error) {
	u, ok := f.users[id]
	if !ok {
		return nil, errormap.ErrNotFound
	}
	cp := u
	return &cp, nil
}

func (f fakeStaff) ListActiveByRole(_ context.Context, role string) ([]StaffMember, error) {
	var out []StaffMember
	for _, u := range f.users {
		if u.Active && u.Role == role {
			out = append(out, u)
		}
	}
	return out, nil
}

func managerCtx() context.Context {
	ctx := requestctx.WithUserID(context.Background(), "mgr")
	return requestctx.WithUserRole(ctx, "MANAGER")
}

func sampleStaff() fakeStaff {
	return fakeStaff{users: map[string]StaffMember{
		"mgr": {ID: "mgr", Role: "MANAGER", Active: true},
		"c1":  {ID: "c1", Role: "CONSULTANT", Active: true},
		"c2":  {ID: "c2", Role: "CONSULTANT", Active: true},
		"off": {ID: "off", Role: "CONSULTANT", Active: false},
	}}
}

func TestSendManualRejectsConsultant(t *testing.T) {
	svc, _ := testSvc()
	svc.SetStaff(sampleStaff())
	ctx := requestctx.WithUserID(context.Background(), "c1")
	ctx = requestctx.WithUserRole(ctx, "CONSULTANT")
	_, err := svc.SendManual(ctx, SendManualRequest{
		RecipientUserIDs: []string{"c2"},
		Title:            "عنوان",
		Body:             "متن کوتاه",
	})
	if err == nil {
		t.Fatal("expected forbidden")
	}
	var app *errormap.AppError
	if !errors.As(err, &app) || app.Code != 403 {
		t.Fatalf("want 403, got %v", err)
	}
}

func TestSendManualAllActiveExcludesActor(t *testing.T) {
	svc, repo := testSvc()
	svc.SetStaff(sampleStaff())
	res, err := svc.SendManual(managerCtx(), SendManualRequest{
		AllActive: true,
		Title:     "عنوان",
		Body:      "متن کوتاه",
	})
	if err != nil {
		t.Fatal(err)
	}
	if res.Sent != 2 {
		t.Fatalf("sent=%d want 2 (c1,c2; actor and inactive dropped)", res.Sent)
	}
	if len(repo.inbox) != 2 {
		t.Fatalf("inbox=%d want 2", len(repo.inbox))
	}
	for _, n := range repo.inbox {
		if n.UserID == "mgr" {
			t.Fatal("actor notified")
		}
		if n.UserID == "off" {
			t.Fatal("inactive notified")
		}
	}
}

func TestSendManualAllActiveRejectsConsultant(t *testing.T) {
	svc, _ := testSvc()
	svc.SetStaff(sampleStaff())
	ctx := requestctx.WithUserID(context.Background(), "c1")
	ctx = requestctx.WithUserRole(ctx, "CONSULTANT")
	_, err := svc.SendManual(ctx, SendManualRequest{
		AllActive: true,
		Title:     "عنوان",
		Body:      "متن کوتاه",
	})
	if err == nil {
		t.Fatal("expected forbidden")
	}
	var app *errormap.AppError
	if !errors.As(err, &app) || app.Code != 403 {
		t.Fatalf("want 403, got %v", err)
	}
}

func TestSendManualRejectsEmptyAudience(t *testing.T) {
	svc, _ := testSvc()
	svc.SetStaff(sampleStaff())
	_, err := svc.SendManual(managerCtx(), SendManualRequest{Title: "عنوان", Body: "متن کوتاه"})
	if err == nil {
		t.Fatal("expected validation error")
	}
}

func TestSendManualExcludesActor(t *testing.T) {
	svc, repo := testSvc()
	svc.SetStaff(sampleStaff())
	res, err := svc.SendManual(managerCtx(), SendManualRequest{
		RecipientUserIDs: []string{"mgr", "c1", "off"},
		Title:            "عنوان",
		Body:             "متن کوتاه",
		Href:             "/leads/abc",
	})
	if err != nil {
		t.Fatal(err)
	}
	if res.Sent != 1 {
		t.Fatalf("sent=%d want 1 (actor and inactive dropped)", res.Sent)
	}
	if len(repo.inbox) != 1 {
		t.Fatalf("inbox=%d want 1", len(repo.inbox))
	}
	for _, n := range repo.inbox {
		if n.UserID == "mgr" {
			t.Fatal("actor notified")
		}
		if n.Type != TypeManagerManual {
			t.Fatalf("type %s", n.Type)
		}
		if n.Title != "عنوان" || n.Body != "متن کوتاه" {
			t.Fatalf("copy mismatch title=%q body=%q", n.Title, n.Body)
		}
	}
}

func TestSendManualRejectsFourthSameTehranDay(t *testing.T) {
	svc, _ := testSvc()
	svc.SetStaff(sampleStaff())
	ctx := managerCtx()
	req := SendManualRequest{
		RecipientUserIDs: []string{"c1"},
		Title:            "عنوان",
		Body:             "متن کوتاه",
	}
	for i := 0; i < 3; i++ {
		if _, err := svc.SendManual(ctx, req); err != nil {
			t.Fatalf("send %d: %v", i+1, err)
		}
	}
	_, err := svc.SendManual(ctx, req)
	if err == nil {
		t.Fatal("expected 4th send to fail")
	}
	var app *errormap.AppError
	if !errors.As(err, &app) || app.Code != 429 {
		t.Fatalf("want 429, got %v", err)
	}
}
