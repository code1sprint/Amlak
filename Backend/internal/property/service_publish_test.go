package property

import (
	"context"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

type mockPropertyRepo struct {
	Repository
	props map[string]*Property
}

func (m *mockPropertyRepo) Create(ctx context.Context, p *Property) error {
	if m.props == nil {
		m.props = make(map[string]*Property)
	}
	m.props[p.ID] = p
	return nil
}

func (m *mockPropertyRepo) FindByID(ctx context.Context, id string) (*Property, error) {
	if p, ok := m.props[id]; ok {
		return p, nil
	}
	return nil, nil
}

func (m *mockPropertyRepo) Update(ctx context.Context, p *Property) error {
	m.props[p.ID] = p
	return nil
}

func (m *mockPropertyRepo) Delete(ctx context.Context, id string) error {
	delete(m.props, id)
	return nil
}

func (m *mockPropertyRepo) SoftDelete(ctx context.Context, id string, deletedBy, deletedByName, deletedByRole, statusAtDelete string) error {
	return nil
}

func (m *mockPropertyRepo) Restore(ctx context.Context, id string) error {
	return nil
}

func (m *mockPropertyRepo) HardDelete(ctx context.Context, id string) error {
	delete(m.props, id)
	return nil
}

func (m *mockPropertyRepo) AutoPurgeExpired(ctx context.Context, olderThan time.Time) (int64, error) {
	return 0, nil
}

func (m *mockPropertyRepo) List(ctx context.Context, q ListPropertiesQuery) ([]*Property, int64, error) {
	return nil, 0, nil
}

func (m *mockPropertyRepo) EnsureIndexes(ctx context.Context) error {
	return nil
}

func (m *mockPropertyRepo) CheckCodeExists(ctx context.Context, code, excludeID string) (bool, error) {
	return false, nil
}

func (m *mockPropertyRepo) FindByCode(ctx context.Context, code string) (*Property, error) {
	return nil, errormap.ErrNotFound
}

func (m *mockPropertyRepo) MaxCodeNumber(ctx context.Context) (int64, error) {
	return 1, nil
}

func (m *mockPropertyRepo) ConsultantIDsForOwner(ctx context.Context, ownerCustomerID string) ([]string, error) {
	return nil, nil
}

func (m *mockPropertyRepo) SyncPublishedProperties(ctx context.Context, publishedIDs []string) error {
	idMap := make(map[string]bool, len(publishedIDs))
	for _, id := range publishedIDs {
		idMap[id] = true
	}
	for id, p := range m.props {
		p.PublishToSite = idMap[id]
	}
	return nil
}

func (m *mockPropertyRepo) BackfillEmbeddings(ctx context.Context, batchSize int, fn func(p *Property) ([]float64, string, error)) (int, error) {
	return 0, nil
}

func TestCreateProperty_DefaultsPublishToSiteTrue(t *testing.T) {
	repo := &mockPropertyRepo{props: make(map[string]*Property)}
	svc := &service{repo: repo}

	req := CreatePropertyRequest{
		Title:              "آپارتمان نوساز",
		PropertyType:       TypeApartment,
		DealType:           DealSale,
		Rooms:              2,
		Area:               100,
		Floor:              1,
		Images:             []string{"https://example.com/1.jpg"},
		DeedStatuses:       []string{"SIX_DONG"},
		DeliveryStatus:     "READY",
		Price:              2000000000,
		PricePerMeter:      20000000,
		BuildingAge:        "1400",
		BuildingFloors:     4,
		UnitsPerFloor:      "2",
		UnitNumber:         "1",
		FullAddress:        "اردبیل، خیابان حافظ",
		Coordinates:        Coordinates{Lat: 38.2, Lng: 48.3},
		PaymentCash:        true,
		PriceNotes:         "نقد",
		ArchitectureStyle:  "MODERN",
		ParkingType:        "COVERED",
		FacadeMaterial:     "STONE",
		FlooringType:        "CERAMIC",
		CabinetType:        "MDF",
		PropertyCondition:  "EXCELLENT",
		UnitPosition:       "FRONT",
		Amenities:          []string{"BALCONY"},
		OwnerName:          "رضا رضایی",
		OwnerMobile:        "09123456789",
		IntroductionMethod: "ACQUAINTANCE",
		PublicNotes:        "توضیحات عمومی ملک",
		Province:           "اردبیل",
		City:               "اردبیل",
		District:           "حافظ",
		Street:             "خیابان حافظ",
		Alley:              "کوچه یک",
		Plaque:             "۱۰",
		UsageTypes:         []string{"RESIDENTIAL"},
	}

	resp, err := svc.Create(context.Background(), req)
	if err != nil {
		t.Fatalf("unexpected error creating property: %v, details: %#v", err, err)
	}
	if !resp.PublishToSite {
		t.Fatalf("expected created property PublishToSite to be true by default, got false")
	}
}

func TestUpdateStatus_SetsAndClearsSoldAt(t *testing.T) {
	repo := &mockPropertyRepo{props: make(map[string]*Property)}
	svc := &service{repo: repo}

	p := &Property{
		ID:            "prop_status_test",
		Title:         "ملک تستی",
		PropertyType:  TypeApartment,
		DealType:      DealSale,
		Status:        StatusAvailable,
		PublishToSite: true,
	}
	_ = repo.Create(context.Background(), p)

	// Transition to SOLD
	err := svc.SetStatusInternal(context.Background(), p.ID, StatusSold)
	if err != nil {
		t.Fatalf("unexpected error setting status: %v", err)
	}
	saved := repo.props[p.ID]
	if saved.Status != StatusSold {
		t.Fatalf("expected status SOLD, got %s", saved.Status)
	}
	if saved.SoldAt == nil {
		t.Fatalf("expected SoldAt to be populated on transition to SOLD")
	}
	if time.Since(*saved.SoldAt) > time.Minute {
		t.Fatalf("expected SoldAt to be recent, got %v", saved.SoldAt)
	}

	// Transition back to AVAILABLE
	err = svc.SetStatusInternal(context.Background(), p.ID, StatusAvailable)
	if err != nil {
		t.Fatalf("unexpected error resetting status: %v", err)
	}
	saved = repo.props[p.ID]
	if saved.Status != StatusAvailable {
		t.Fatalf("expected status AVAILABLE, got %s", saved.Status)
	}
	if saved.SoldAt != nil {
		t.Fatalf("expected SoldAt to be nil when returning to AVAILABLE, got %v", saved.SoldAt)
	}
}

type mockLandingSync struct {
	syncedID string
	syncedPub bool
	callCount int
}

func (m *mockLandingSync) SyncPropertyPublish(ctx context.Context, propertyID string, published bool) error {
	m.syncedID = propertyID
	m.syncedPub = published
	m.callCount++
	return nil
}

func TestTogglePublishToSite_SyncsLanding(t *testing.T) {
	repo := &mockPropertyRepo{props: make(map[string]*Property)}
	svc := &service{repo: repo}
	sync := &mockLandingSync{}
	svc.SetLandingSynchronizer(sync)

	p := &Property{
		ID:            "prop_landing_test",
		Title:         "ملک تستی",
		Status:        StatusAvailable,
		PublishToSite: false,
	}
	_ = repo.Create(context.Background(), p)

	// Toggle to true
	res, err := svc.TogglePublishToSite(context.Background(), p.ID, true)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !res.PublishToSite {
		t.Fatalf("expected response PublishToSite to be true")
	}
	if sync.callCount != 1 || sync.syncedID != p.ID || !sync.syncedPub {
		t.Fatalf("expected sync called with true, got count=%d, id=%s, pub=%v", sync.callCount, sync.syncedID, sync.syncedPub)
	}

	// Toggle to false
	res, err = svc.TogglePublishToSite(context.Background(), p.ID, false)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if res.PublishToSite {
		t.Fatalf("expected response PublishToSite to be false")
	}
	if sync.callCount != 2 || sync.syncedID != p.ID || sync.syncedPub {
		t.Fatalf("expected sync called with false, got count=%d, id=%s, pub=%v", sync.callCount, sync.syncedID, sync.syncedPub)
	}
}

