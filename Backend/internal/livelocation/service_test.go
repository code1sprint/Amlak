package livelocation

import (
	"context"
	"net/http"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type fakeUsers struct {
	users []*user.UserResponse
}

func (f *fakeUsers) ListActive(context.Context) ([]*user.UserResponse, error) {
	return f.users, nil
}

func (f *fakeUsers) GetByID(_ context.Context, id string) (*user.UserResponse, error) {
	for _, u := range f.users {
		if u.ID == id {
			return u, nil
		}
	}
	return nil, errormap.ErrNotFound
}

func newTestService(users *fakeUsers) Service {
	return NewService(NewRepository(nil), NewPresenceStore(nil), users, ConfigSnapshot{
		UpdateIntervalSec:  30,
		StaleAfter:         90 * time.Second,
		OfflineAfter:       3 * time.Minute,
		RedisTTL:           5 * time.Minute,
		SampleMinInterval:  2 * time.Minute,
		SampleMinDistanceM: 50,
		RetentionMonths:    3,
		HistoryMaxPoints:   100,
	})
}

func TestCanManageLiveLocation(t *testing.T) {
	if !CanManageLiveLocation(user.RoleSuperAdmin) {
		t.Fatal("SUPER_ADMIN should manage")
	}
	for _, role := range []string{user.RoleManager, user.RoleConsultant, user.RoleAssistant} {
		if CanManageLiveLocation(role) {
			t.Fatalf("%s must not manage live location dashboard", role)
		}
	}
}

func TestValidateUpdate(t *testing.T) {
	now := time.Now().UTC()
	ok := UpdatePayload{Lat: 38.25, Lng: 48.29, Accuracy: 12, Timestamp: now.UnixMilli()}
	if err := ValidateUpdate(ok, now); err != nil {
		t.Fatal(err)
	}
	cases := []UpdatePayload{
		{Lat: 91, Lng: 0, Accuracy: 1, Timestamp: now.UnixMilli()},
		{Lat: 0, Lng: 181, Accuracy: 1, Timestamp: now.UnixMilli()},
		{Lat: 0, Lng: 0, Accuracy: -1, Timestamp: now.UnixMilli()},
		{Lat: 0, Lng: 0, Accuracy: 1, Timestamp: 0},
		{Lat: 0, Lng: 0, Accuracy: 1, Timestamp: now.Add(10 * time.Minute).UnixMilli()},
	}
	for i, c := range cases {
		if err := ValidateUpdate(c, now); err == nil {
			t.Fatalf("case %d expected validation error", i)
		}
	}
}

func TestDeriveStatus(t *testing.T) {
	now := time.Now().UTC()
	stale := 90 * time.Second
	offline := 3 * time.Minute
	if DeriveStatus(false, now, now, stale, offline) != StatusDisabled {
		t.Fatal("expected DISABLED")
	}
	if DeriveStatus(true, now.Add(-30*time.Second), now, stale, offline) != StatusLive {
		t.Fatal("expected LIVE")
	}
	if DeriveStatus(true, now.Add(-2*time.Minute), now, stale, offline) != StatusStale {
		t.Fatal("expected STALE")
	}
	if DeriveStatus(true, now.Add(-10*time.Minute), now, stale, offline) != StatusOffline {
		t.Fatal("expected OFFLINE")
	}
}

func TestShouldSample(t *testing.T) {
	base := &HistoryPoint{Lat: 38.0, Lng: 48.0, Timestamp: time.Now().UTC()}
	if !ShouldSample(nil, 38, 48, time.Now().UTC(), 2*time.Minute, 50) {
		t.Fatal("first point must sample")
	}
	if ShouldSample(base, 38.0001, 48.0001, base.Timestamp.Add(30*time.Second), 2*time.Minute, 50) {
		t.Fatal("nearby recent update should not sample")
	}
	if !ShouldSample(base, 38.0, 48.0, base.Timestamp.Add(3*time.Minute), 2*time.Minute, 50) {
		t.Fatal("time threshold should sample")
	}
	// ~1km north
	if !ShouldSample(base, 38.009, 48.0, base.Timestamp.Add(10*time.Second), 2*time.Minute, 50) {
		t.Fatal("distance threshold should sample")
	}
}

func TestEnableDisableAndIngestAuthZ(t *testing.T) {
	users := &fakeUsers{users: []*user.UserResponse{
		{ID: "u1", Name: "علی", Role: user.RoleConsultant, Phone: "0912"},
		{ID: "sa", Name: "مدیر", Role: user.RoleSuperAdmin},
	}}
	svc := newTestService(users)

	ctx := requestctx.WithUserID(context.Background(), "u1")
	ctx = requestctx.WithUserRole(ctx, user.RoleConsultant)

	st, err := svc.SetEnabled(ctx, true)
	if err != nil || !st.Enabled {
		t.Fatalf("enable failed: %v %#v", err, st)
	}

	now := time.Now().UTC()
	pres, err := svc.IngestUpdate(ctx, "u1", UpdatePayload{
		Lat: 38.25, Lng: 48.3, Accuracy: 10, Timestamp: now.UnixMilli(),
	})
	if err != nil || pres == nil {
		t.Fatalf("ingest: %v", err)
	}

	// Manager list forbidden for consultant
	_, listErr := svc.ListStaff(ctx, "", "")
	if listErr == nil {
		t.Fatal("consultant must not list staff")
	}
	appErr, ok := listErr.(*errormap.AppError)
	if !ok || appErr.Code != http.StatusForbidden {
		t.Fatalf("expected forbidden, got %v", listErr)
	}

	mgrCtx := requestctx.WithUserID(context.Background(), "sa")
	mgrCtx = requestctx.WithUserRole(mgrCtx, user.RoleSuperAdmin)
	list, err := svc.ListStaff(mgrCtx, "", "")
	if err != nil {
		t.Fatal(err)
	}
	if list.Counts.Total != 2 {
		t.Fatalf("expected 2 staff, got %d", list.Counts.Total)
	}

	_, err = svc.SetEnabled(ctx, false)
	if err != nil {
		t.Fatal(err)
	}
	_, err = svc.IngestUpdate(ctx, "u1", UpdatePayload{
		Lat: 38.25, Lng: 48.3, Accuracy: 10, Timestamp: now.UnixMilli(),
	})
	if err == nil {
		t.Fatal("disabled user must not ingest")
	}
}

func TestHistoryRetentionWindow(t *testing.T) {
	users := &fakeUsers{users: []*user.UserResponse{{ID: "sa", Role: user.RoleSuperAdmin}}}
	svc := newTestService(users)
	mgrCtx := requestctx.WithUserID(context.Background(), "sa")
	mgrCtx = requestctx.WithUserRole(mgrCtx, user.RoleSuperAdmin)

	tooOld := time.Now().UTC().AddDate(0, -6, 0)
	_, err := svc.GetHistory(mgrCtx, HistoryQuery{
		UserID: "u1",
		Preset: "custom",
		From:   tooOld,
		To:     time.Now().UTC(),
	})
	if err == nil {
		t.Fatal("expected retention window error")
	}
}

func TestDownsample(t *testing.T) {
	points := make([]HistoryPoint, 0, 200)
	for i := 0; i < 200; i++ {
		points = append(points, HistoryPoint{Lat: float64(i), Lng: float64(i), Timestamp: time.Unix(int64(i), 0)})
	}
	out, did := DownsampleHistory(points, 50)
	if !did || len(out) != 50 {
		t.Fatalf("downsample failed: %d %v", len(out), did)
	}
	if out[0].Lat != 0 || out[len(out)-1].Lat != 199 {
		t.Fatal("endpoints must be preserved")
	}
}
