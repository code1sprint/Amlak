package landing

import (
	"context"
	"fmt"
	"strings"

	"github.com/soheil/amlak/backend/internal/property"
)

// PropertyFinder resolves CRM properties for featured landing cards.
type PropertyFinder interface {
	FindByID(ctx context.Context, id string) (*property.Property, error)
}

var featuredAccents = []string{
	"var(--chart-amber)",
	"var(--chart-blue)",
	"var(--chart-emerald)",
	"var(--chart-violet)",
	"var(--chart-rose)",
	"var(--chart-cyan)",
}

func (s *service) resolveFeaturedItems(ctx context.Context, f *FeaturedContent) {
	if f == nil {
		return
	}
	f.Listings = normalizeFeaturedListings(f.Listings, f.PropertyIDs)
	f.PropertyIDs = listingPropertyIDs(f.Listings)

	if s.properties == nil || len(f.Listings) == 0 {
		if f.Items == nil {
			f.Items = []FeaturedPropertyItem{}
		}
		return
	}

	items := make([]FeaturedPropertyItem, 0, len(f.Listings))
	for i, listing := range f.Listings {
		p, err := s.properties.FindByID(ctx, listing.PropertyID)
		if err != nil || !isPubliclyListable(p) {
			continue
		}
		items = append(items, propertyToFeaturedItem(p, listing, i))
	}
	f.Items = items
}

func propertyToFeaturedItem(p *property.Property, listing FeaturedListing, index int) FeaturedPropertyItem {
	card := applyOverlay(publicDefaults(p), listing.Overlay, p.DealType)

	amenities := p.Amenities
	if amenities == nil {
		amenities = []string{}
	}

	id := strings.TrimSpace(listing.PublicID)
	if id == "" {
		id = publicListingID(listing.PropertyID)
	}

	return FeaturedPropertyItem{
		ID:         id,
		Title:      card.Title,
		Place:      card.Place,
		Type:       propertyTypeLabel(p.PropertyType),
		Status:     dealStatusLabel(p.DealType),
		Price:      card.Price,
		SubPrice:   card.SubPrice,
		Area:       card.Area,
		Rooms:      card.Rooms,
		Baths:      0,
		Img:        card.Img,
		Gallery:    card.Gallery,
		Accent:     featuredAccents[index%len(featuredAccents)],
		Featured:   true,
		City:       strings.TrimSpace(p.City),
		District:   strings.TrimSpace(p.District),
		Province:   strings.TrimSpace(p.Province),
		DealType:   strings.ToUpper(strings.TrimSpace(p.DealType)),
		PriceValue: card.PriceValue,
		Parking:    p.Parking,
		Elevator:   p.Elevator,
		Warehouse:  p.Warehouse,
		HasGuard:   strings.TrimSpace(p.GuardName) != "",
		Amenities:  amenities,
	}
}

func dealStatusLabel(dealType string) string {
	switch strings.ToUpper(strings.TrimSpace(dealType)) {
	case property.DealRent:
		return "اجاره"
	case property.DealSale, property.DealPreSale, property.DealParticipation:
		return "فروش"
	default:
		return "فروش"
	}
}

func propertyTypeLabel(t string) string {
	switch strings.ToUpper(strings.TrimSpace(t)) {
	case property.TypeApartment:
		return "آپارتمان"
	case property.TypeHouse:
		return "خانه"
	case property.TypeVilla:
		return "ویلا"
	case property.TypeOffice:
		return "اداری"
	case property.TypeShop:
		return "مغازه"
	case property.TypeLand:
		return "زمین"
	default:
		if strings.TrimSpace(t) == "" {
			return "ملک"
		}
		return t
	}
}

func formatTomanAmount(v float64) string {
	if v <= 0 {
		return "۰ تومان"
	}
	n := int64(v + 0.5)
	s := fmt.Sprintf("%d", n)
	var b strings.Builder
	for i, r := range s {
		if i > 0 && (len(s)-i)%3 == 0 {
			b.WriteRune('٬')
		}
		b.WriteRune(r)
	}
	return toPersianDigits(b.String()) + " تومان"
}

func toPersianDigits(s string) string {
	var b strings.Builder
	for _, r := range s {
		if r >= '0' && r <= '9' {
			b.WriteRune('۰' + (r - '0'))
		} else {
			b.WriteRune(r)
		}
	}
	return b.String()
}
