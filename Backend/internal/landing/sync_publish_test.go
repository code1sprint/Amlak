package landing

import (
	"context"
	"testing"

	"github.com/soheil/amlak/backend/internal/property"
)

type mockPropertyFinder struct {
	props        map[string]*property.Property
	syncedIDs    []string
	syncCallCount int
}

func (m *mockPropertyFinder) FindByID(ctx context.Context, id string) (*property.Property, error) {
	return m.props[id], nil
}

func (m *mockPropertyFinder) List(ctx context.Context, q property.ListPropertiesQuery) ([]*property.Property, int64, error) {
	out := make([]*property.Property, 0, len(m.props))
	for _, p := range m.props {
		out = append(out, p)
	}
	return out, int64(len(out)), nil
}

func (m *mockPropertyFinder) SyncPublishedProperties(ctx context.Context, publishedIDs []string) error {
	m.syncedIDs = publishedIDs
	m.syncCallCount++
	for id, p := range m.props {
		p.PublishToSite = false
		for _, pid := range publishedIDs {
			if id == pid {
				p.PublishToSite = true
				break
			}
		}
	}
	return nil
}

type mockLandingRepo struct {
	landing *Landing
}

func (m *mockLandingRepo) EnsureIndexes(ctx context.Context) error { return nil }
func (m *mockLandingRepo) Get(ctx context.Context) (*Landing, error) {
	if m.landing == nil {
		m.landing = DefaultPalizLanding()
	}
	return m.landing, nil
}
func (m *mockLandingRepo) Upsert(ctx context.Context, l *Landing) error {
	m.landing = l
	return nil
}

type mockSearchNotifier struct {
	calls [][]string
}

func (m *mockSearchNotifier) SubmitAsync(urls []string) {
	cp := append([]string(nil), urls...)
	m.calls = append(m.calls, cp)
}

func TestSyncPropertyPublish_NotifiesIndexNow(t *testing.T) {
	ctx := context.Background()
	repo := &mockLandingRepo{}
	props := &mockPropertyFinder{props: make(map[string]*property.Property)}
	svc := NewService(repo, nil, props, nil)
	n := &mockSearchNotifier{}
	svc.SetSearchNotifier(n)
	svc.SetPublicSiteOrigin("https://amlakepaliz.ir")

	if err := svc.SyncPropertyPublish(ctx, "p1", true); err != nil {
		t.Fatalf("publish: %v", err)
	}
	if len(n.calls) != 1 {
		t.Fatalf("expected 1 notify, got %d", len(n.calls))
	}
	wantListing := "https://amlakepaliz.ir/listings/" + publicListingID("p1")
	found := false
	for _, u := range n.calls[0] {
		if u == wantListing {
			found = true
		}
	}
	if !found {
		t.Fatalf("expected %s in %v", wantListing, n.calls[0])
	}

	l, _ := repo.Get(ctx)
	if l.UpdatedAt.IsZero() {
		t.Fatalf("expected UpdatedAt bumped on publish")
	}

	if err := svc.SyncPropertyPublish(ctx, "p1", false); err != nil {
		t.Fatalf("unpublish: %v", err)
	}
	if len(n.calls) != 2 {
		t.Fatalf("expected 2 notifies, got %d", len(n.calls))
	}
}

func TestSyncPropertyPublish_AddAndRemove(t *testing.T) {
	ctx := context.Background()
	repo := &mockLandingRepo{}
	props := &mockPropertyFinder{props: make(map[string]*property.Property)}
	svc := NewService(repo, nil, props, nil)

	// Add property "p1"
	err := svc.SyncPropertyPublish(ctx, "p1", true)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	l, _ := repo.Get(ctx)
	if len(l.Featured.Listings) != 1 || l.Featured.Listings[0].PropertyID != "p1" {
		t.Fatalf("expected p1 in listings, got %#v", l.Featured.Listings)
	}

	// Add property "p2"
	err = svc.SyncPropertyPublish(ctx, "p2", true)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	l, _ = repo.Get(ctx)
	if len(l.Featured.Listings) != 2 {
		t.Fatalf("expected 2 listings, got %d", len(l.Featured.Listings))
	}

	// Remove property "p1"
	err = svc.SyncPropertyPublish(ctx, "p1", false)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	l, _ = repo.Get(ctx)
	if len(l.Featured.Listings) != 1 || l.Featured.Listings[0].PropertyID != "p2" {
		t.Fatalf("expected only p2 in listings, got %#v", l.Featured.Listings)
	}

	// Remove property "p2"
	err = svc.SyncPropertyPublish(ctx, "p2", false)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	l, _ = repo.Get(ctx)
	if len(l.Featured.Listings) != 0 {
		t.Fatalf("expected 0 listings, got %d", len(l.Featured.Listings))
	}
}

func TestUpdateLanding_SyncsProperties(t *testing.T) {
	ctx := context.Background()
	repo := &mockLandingRepo{}
	props := &mockPropertyFinder{
		props: map[string]*property.Property{
			"p1": {ID: "p1", PublishToSite: true},
			"p2": {ID: "p2", PublishToSite: true},
			"p3": {ID: "p3", PublishToSite: true},
		},
	}
	svc := NewService(repo, nil, props, nil)

	// Update landing with only p1 and p3
	_, err := svc.Update(ctx, UpdateLandingRequest{
		Featured: &FeaturedContent{
			Listings: []FeaturedListing{
				{PropertyID: "p1"},
				{PropertyID: "p3"},
			},
		},
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if props.syncCallCount != 1 {
		t.Fatalf("expected 1 sync call, got %d", props.syncCallCount)
	}
	if !props.props["p1"].PublishToSite {
		t.Errorf("expected p1 to be published")
	}
	if props.props["p2"].PublishToSite {
		t.Errorf("expected p2 to be UNPUBLISHED")
	}
	if !props.props["p3"].PublishToSite {
		t.Errorf("expected p3 to be published")
	}
}

func TestResolveFeaturedItems_OnlyResolvesConfiguredListings(t *testing.T) {
	ctx := context.Background()
	repo := &mockLandingRepo{}
	props := &mockPropertyFinder{
		props: map[string]*property.Property{
			"p1": {ID: "p1", Title: "ملک ۱", Status: property.StatusAvailable, PublishToSite: true},
			"p2": {ID: "p2", Title: "ملک ۲", Status: property.StatusAvailable, PublishToSite: true}, // not in listings
			"p3": {ID: "p3", Title: "ملک ۳", Status: property.StatusAvailable, PublishToSite: true},
		},
	}
	svc := &service{repo: repo, properties: props}

	fc := &FeaturedContent{
		Listings: []FeaturedListing{
			{PropertyID: "p1"},
			{PropertyID: "p3"},
		},
	}

	svc.resolveFeaturedItems(ctx, fc)

	if len(fc.Items) != 2 {
		t.Fatalf("expected exactly 2 items, got %d", len(fc.Items))
	}
	if fc.Items[0].Title != "آپارتمان در" && fc.Items[0].Title != "ملک در" && fc.Items[0].Title == "" {
		t.Fatalf("expected non-empty title")
	}
}
