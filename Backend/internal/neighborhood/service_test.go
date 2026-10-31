package neighborhood

import (
	"context"
	"testing"
)

type mockRepo struct {
	items []*Neighborhood
}

func (m *mockRepo) EnsureIndexes(ctx context.Context) error {
	return nil
}

func (m *mockRepo) List(ctx context.Context, city string) ([]*Neighborhood, error) {
	return m.items, nil
}

func (m *mockRepo) CreateIfNotExist(ctx context.Context, name, city, createdBy string) (*Neighborhood, error) {
	n := &Neighborhood{
		ID:        "mock-id",
		Name:      name,
		City:      city,
		CreatedBy: createdBy,
	}
	m.items = append(m.items, n)
	return n, nil
}

func TestNeighborhoodService_AddAndList(t *testing.T) {
	repo := &mockRepo{}
	svc := NewService(repo)

	ctx := context.Background()
	added, err := svc.Add(ctx, "عطایی/نادری", "اردبیل", "user-1")
	if err != nil {
		t.Fatalf("Add failed: %v", err)
	}
	if len(added) != 2 || added[0] != "عطایی" || added[1] != "نادری" {
		t.Fatalf("expected [عطایی نادری], got %v", added)
	}

	list, err := svc.List(ctx, "اردبیل")
	if err != nil {
		t.Fatalf("List failed: %v", err)
	}
	if len(list) != 2 {
		t.Fatalf("expected 2 items, got %d", len(list))
	}
}
