package landing

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/property"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

func sampleSaleProperty() *property.Property {
	return &property.Property{
		ID:              "prop-1",
		Title:           "آپارتمان ۱۵۰ متری پونک کوچه گلستان پلاک ۱۲",
		FullAddress:     "تهران، پونک، کوچه گلستان، پلاک ۱۲، واحد ۳",
		Address:         "کوچه گلستان پلاک ۱۲",
		Street:          "گلستان",
		Alley:           "گلستان",
		Plaque:          "۱۲",
		UnitNumber:      "۳",
		City:            "تهران",
		District:        "پونک",
		Province:        "تهران",
		PropertyType:    property.TypeApartment,
		DealType:        property.DealSale,
		Status:          property.StatusAvailable,
		Price:           12_350_000_000,
		Area:            127,
		Rooms:           2,
		Images:          []string{"/uploads/a.webp", "/uploads/b.webp"},
		CoverImageIndex: 1,
		GuardName:       "حسن",
		PublishToSite:   true,
	}
}

func TestDefaultPublicPlaceOmitsExactAddress(t *testing.T) {
	p := sampleSaleProperty()
	place := defaultPublicPlace(p)
	if place != "پونک، تهران" {
		t.Fatalf("place=%q", place)
	}
	for _, leak := range []string{"گلستان", "پلاک", "۱۲", "واحد"} {
		if strings.Contains(place, leak) {
			t.Fatalf("place leaked %q: %q", leak, place)
		}
	}
}

func TestDefaultPublicTitleIgnoresCRMTitle(t *testing.T) {
	p := sampleSaleProperty()
	title := defaultPublicTitle(p)
	if title != "آپارتمان در پونک" {
		t.Fatalf("title=%q", title)
	}
	if strings.Contains(title, "گلستان") || strings.Contains(title, "۱۵۰") {
		t.Fatalf("title leaked CRM details: %q", title)
	}
}

func TestRoundPublicArea(t *testing.T) {
	if got := roundPublicArea(127); got != 130 {
		t.Fatalf("127 → %d", got)
	}
	if got := roundPublicArea(82); got != 80 {
		t.Fatalf("82 → %d", got)
	}
	if got := roundPublicArea(4); got != 10 {
		t.Fatalf("4 → %d", got)
	}
	if got := roundPublicArea(0); got != 0 {
		t.Fatalf("0 → %d", got)
	}
}

func TestRoundPublicPrice(t *testing.T) {
	if got := roundPublicPrice(12_350_000_000, property.DealSale); got != 12_500_000_000 {
		t.Fatalf("sale price → %v", got)
	}
	if got := roundPublicPrice(24_600_000, property.DealRent); got != 25_000_000 {
		t.Fatalf("rent price → %v", got)
	}
}

func TestPropertyToFeaturedItemUsesPrivacyDefaults(t *testing.T) {
	p := sampleSaleProperty()
	item := propertyToFeaturedItem(p, FeaturedListing{PropertyID: p.ID}, 0)
	if item.ID == p.ID {
		t.Fatal("public card must not use CRM property id")
	}
	if !strings.HasPrefix(item.ID, publicListingIDPrefix) {
		t.Fatalf("id=%q", item.ID)
	}
	if item.Title == p.Title {
		t.Fatal("title should be sanitized")
	}
	if item.Place == p.FullAddress {
		t.Fatal("place should not be full address")
	}
	if item.Area != 130 {
		t.Fatalf("area=%d", item.Area)
	}
	if item.Rooms != 2 {
		t.Fatalf("rooms should stay exact, got %d", item.Rooms)
	}
	if !strings.Contains(item.Price, "حدود") {
		t.Fatalf("price should be approximate, got %q", item.Price)
	}
	if strings.Contains(item.Price, "۱۲۳۵۰") || strings.Contains(item.Price, "12,350") {
		t.Fatalf("exact price leaked: %q", item.Price)
	}
	if item.Img != "/uploads/b.webp" {
		t.Fatalf("cover img=%q", item.Img)
	}
	if item.Gallery != 2 || len(item.Images) != 2 {
		t.Fatalf("gallery should include all photos, got count=%d images=%v", item.Gallery, item.Images)
	}
	if item.Images[0] != "/uploads/b.webp" || item.Images[1] != "/uploads/a.webp" {
		t.Fatalf("cover should lead gallery: %v", item.Images)
	}
	if strings.Contains(item.Place, "گلستان") || strings.Contains(item.Title, "پلاک") {
		t.Fatalf("leaked address: title=%q place=%q", item.Title, item.Place)
	}
}

func TestOverlayOverridesDefaults(t *testing.T) {
	p := sampleSaleProperty()
	area := 140
	rooms := 3
	priceVal := 11_000_000_000.0
	listing := FeaturedListing{
		PropertyID: p.ID,
		Overlay: FeaturedListingOverlay{
			Title:        "واحد مناسب سرمایه‌گذاری",
			Place:        "شمال‌غرب تهران",
			PriceDisplay: "توافقی",
			PriceValue:   &priceVal,
			Area:         &area,
			Rooms:        &rooms,
			HideImages:   true,
		},
	}
	item := propertyToFeaturedItem(p, listing, 0)
	if item.Title != "واحد مناسب سرمایه‌گذاری" {
		t.Fatalf("title=%q", item.Title)
	}
	if item.Place != "شمال‌غرب تهران" {
		t.Fatalf("place=%q", item.Place)
	}
	if item.Price != "توافقی" {
		t.Fatalf("price=%q", item.Price)
	}
	if item.PriceValue != priceVal {
		t.Fatalf("priceValue=%v", item.PriceValue)
	}
	if item.Area != 140 || item.Rooms != 3 {
		t.Fatalf("area=%d rooms=%d", item.Area, item.Rooms)
	}
	if item.Img != "" || item.Gallery != 0 || len(item.Images) != 0 {
		t.Fatalf("images should be hidden: img=%q gallery=%d images=%v", item.Img, item.Gallery, item.Images)
	}
}

func TestAlternateCoverKeepsGallery(t *testing.T) {
	p := sampleSaleProperty()
	item := propertyToFeaturedItem(p, FeaturedListing{
		PropertyID: p.ID,
		Overlay:    FeaturedListingOverlay{Image: "/landing/alt.webp"},
	}, 0)
	if item.Img != "/landing/alt.webp" {
		t.Fatalf("img=%q", item.Img)
	}
	if item.Gallery != 3 || item.Images[0] != "/landing/alt.webp" {
		t.Fatalf("gallery=%d images=%v", item.Gallery, item.Images)
	}
}

func TestNormalizeListingsFromPropertyIDs(t *testing.T) {
	got := normalizeFeaturedListings(nil, []string{" a ", "a", "", "b"})
	if len(got) != 2 || got[0].PropertyID != "a" || got[1].PropertyID != "b" {
		t.Fatalf("got %+v", got)
	}
	if got[0].PublicID == "" || got[0].PublicID == "a" {
		t.Fatalf("public id=%q", got[0].PublicID)
	}
	if got[0].PublicID != publicListingID("a") {
		t.Fatalf("unstable public id: %q", got[0].PublicID)
	}
}

func TestMergeKeepsOverlayWhenClientSendsOnlyIDs(t *testing.T) {
	prev := []FeaturedListing{{
		PropertyID: "a",
		PublicID:   "lst_keep",
		Overlay:    FeaturedListingOverlay{Title: "عمومی"},
	}}
	got := mergeFeaturedListings(prev, nil, []string{"a", "b"})
	if len(got) != 2 {
		t.Fatalf("len=%d", len(got))
	}
	if got[0].Overlay.Title != "عمومی" || got[0].PublicID != "lst_keep" {
		t.Fatalf("overlay/public id lost: %+v", got[0])
	}
	if got[1].PropertyID != "b" || got[1].PublicID == "" {
		t.Fatalf("new listing: %+v", got[1])
	}
}

func TestIsPubliclyListable(t *testing.T) {
	p := sampleSaleProperty()
	if !isPubliclyListable(p) {
		t.Fatal("available should list")
	}
	p.Status = property.StatusSold
	sixDaysAgo := time.Now().Add(-6 * 24 * time.Hour)
	p.SoldAt = &sixDaysAgo
	if isPubliclyListable(p) {
		t.Fatal("sold over 5 days should not list")
	}
	twoDaysAgo := time.Now().Add(-2 * 24 * time.Hour)
	p.SoldAt = &twoDaysAgo
	if !isPubliclyListable(p) {
		t.Fatal("sold under 5 days should list")
	}
	p.Status = property.StatusDraft
	if isPubliclyListable(p) {
		t.Fatal("draft should not list")
	}
	p.Status = property.StatusReserved
	if !isPubliclyListable(p) {
		t.Fatal("reserved should still list")
	}
}

type mockUserFinder struct {
	users map[string]*user.User
}

func (m *mockUserFinder) FindByID(ctx context.Context, id string) (*user.User, error) {
	u, ok := m.users[id]
	if !ok {
		return nil, errormap.ErrNotFound
	}
	return u, nil
}

func TestPropertyToFeaturedItemConsultant(t *testing.T) {
	p := sampleSaleProperty()
	p.ConsultantName = "علی رضایی"

	// 1. Uses property's ConsultantName
	item := propertyToFeaturedItem(p, FeaturedListing{PropertyID: p.ID}, 0)
	if item.ConsultantName != "علی رضایی" {
		t.Fatalf("expected 'علی رضایی', got %q", item.ConsultantName)
	}

	// 2. Overlay overrides property's ConsultantName
	itemWithOverlay := propertyToFeaturedItem(p, FeaturedListing{
		PropertyID: p.ID,
		Overlay: FeaturedListingOverlay{
			ConsultantName: "مهندس حسینی",
		},
	}, 0)
	if itemWithOverlay.ConsultantName != "مهندس حسینی" {
		t.Fatalf("expected 'مهندس حسینی', got %q", itemWithOverlay.ConsultantName)
	}
}

func TestResolveFeaturedItemsResolvesConsultantFromUserFinder(t *testing.T) {
	ctx := context.Background()
	p := sampleSaleProperty()
	p.ConsultantName = "" // empty on property
	p.ConsultantID = "user-123"

	mockProps := &mockPropertyFinder{
		props: map[string]*property.Property{
			p.ID: p,
		},
	}
	mockUsers := &mockUserFinder{
		users: map[string]*user.User{
			"user-123": {
				ID:   "user-123",
				Name: "سارا احمدی",
			},
		},
	}

	s := &service{
		properties: mockProps,
		users:      mockUsers,
	}

	f := &FeaturedContent{
		Listings: []FeaturedListing{
			{PropertyID: p.ID},
		},
	}

	s.resolveFeaturedItems(ctx, f)
	if len(f.Items) != 1 {
		t.Fatalf("expected 1 item, got %d", len(f.Items))
	}
	if f.Items[0].ConsultantName != "سارا احمدی" {
		t.Fatalf("expected consultant name 'سارا احمدی', got %q", f.Items[0].ConsultantName)
	}
}
