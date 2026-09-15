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
	ids := make([]string, 0, len(f.PropertyIDs))
	seen := map[string]struct{}{}
	for _, id := range f.PropertyIDs {
		id = strings.TrimSpace(id)
		if id == "" {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		ids = append(ids, id)
	}
	f.PropertyIDs = ids

	if s.properties == nil || len(ids) == 0 {
		if f.Items == nil {
			f.Items = []FeaturedPropertyItem{}
		}
		return
	}

	items := make([]FeaturedPropertyItem, 0, len(ids))
	for i, id := range ids {
		p, err := s.properties.FindByID(ctx, id)
		if err != nil || p == nil {
			continue
		}
		items = append(items, propertyToFeaturedItem(p, i))
	}
	f.Items = items
}

func propertyToFeaturedItem(p *property.Property, index int) FeaturedPropertyItem {
	place := strings.TrimSpace(p.FullAddress)
	if place == "" {
		parts := make([]string, 0, 3)
		for _, part := range []string{p.District, p.Suburb, p.City} {
			part = strings.TrimSpace(part)
			if part != "" {
				parts = append(parts, part)
			}
		}
		if len(parts) == 0 && strings.TrimSpace(p.Address) != "" {
			place = strings.TrimSpace(p.Address)
		} else {
			place = strings.Join(parts, "، ")
		}
	}

	img := ""
	if len(p.Images) > 0 {
		idx := p.CoverImageIndex
		if idx < 0 || idx >= len(p.Images) {
			idx = 0
		}
		img = p.Images[idx]
	}

	price, sub := formatPropertyPrice(p)
	amenities := p.Amenities
	if amenities == nil {
		amenities = []string{}
	}
	return FeaturedPropertyItem{
		ID:         p.ID,
		Title:      strings.TrimSpace(p.Title),
		Place:      place,
		Type:       propertyTypeLabel(p.PropertyType),
		Status:     dealStatusLabel(p.DealType),
		Price:      price,
		SubPrice:   sub,
		Area:       int(p.Area),
		Rooms:      p.Rooms,
		Baths:      0,
		Img:        img,
		Gallery:    len(p.Images),
		Accent:     featuredAccents[index%len(featuredAccents)],
		Featured:   true,
		City:       strings.TrimSpace(p.City),
		District:   strings.TrimSpace(p.District),
		Province:   strings.TrimSpace(p.Province),
		DealType:   strings.ToUpper(strings.TrimSpace(p.DealType)),
		PriceValue: primaryPriceValue(p),
		Parking:    p.Parking,
		Elevator:   p.Elevator,
		Warehouse:  p.Warehouse,
		HasGuard:   strings.TrimSpace(p.GuardName) != "",
		Amenities:  amenities,
	}
}

func primaryPriceValue(p *property.Property) float64 {
	switch strings.ToUpper(strings.TrimSpace(p.DealType)) {
	case property.DealRent:
		if p.Rent > 0 {
			return p.Rent
		}
		return p.Mortgage
	default:
		return p.Price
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

func formatPropertyPrice(p *property.Property) (price string, sub string) {
	switch strings.ToUpper(strings.TrimSpace(p.DealType)) {
	case property.DealRent:
		if p.Rent > 0 {
			price = fmt.Sprintf("%s ماهانه", formatTomanAmount(p.Rent))
		} else {
			price = "اجاره توافقی"
		}
		if p.Mortgage > 0 {
			sub = fmt.Sprintf("رهن %s", formatTomanAmount(p.Mortgage))
		}
		return price, sub
	default:
		if p.Price > 0 {
			return formatTomanAmount(p.Price), ""
		}
		return "قیمت توافقی", ""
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
