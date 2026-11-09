package landing

import (
	"crypto/sha256"
	"encoding/hex"
	"math"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/property"
)

const publicListingIDPrefix = "lst_"

type publicCard struct {
	Title      string
	Place      string
	Price      string
	SubPrice   string
	PriceValue float64
	Area       int
	Rooms      int
	Img        string
	Images     []string
	Gallery    int
}

func normalizeFeaturedListings(listings []FeaturedListing, propertyIDs []string) []FeaturedListing {
	src := listings
	if len(src) == 0 {
		src = make([]FeaturedListing, 0, len(propertyIDs))
		for _, id := range propertyIDs {
			src = append(src, FeaturedListing{PropertyID: id})
		}
	}
	out := make([]FeaturedListing, 0, len(src))
	seen := map[string]struct{}{}
	for _, l := range src {
		id := strings.TrimSpace(l.PropertyID)
		if id == "" {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		l.PropertyID = id
		l.PublicID = strings.TrimSpace(l.PublicID)
		if l.PublicID == "" {
			l.PublicID = publicListingID(id)
		}
		l.Overlay = sanitizeOverlay(l.Overlay)
		out = append(out, l)
	}
	return out
}

func listingPropertyIDs(listings []FeaturedListing) []string {
	ids := make([]string, 0, len(listings))
	for _, l := range listings {
		ids = append(ids, l.PropertyID)
	}
	return ids
}

func publicListingID(propertyID string) string {
	sum := sha256.Sum256([]byte("amlak-landing:" + strings.TrimSpace(propertyID)))
	return publicListingIDPrefix + hex.EncodeToString(sum[:])[:12]
}

func sanitizeOverlay(o FeaturedListingOverlay) FeaturedListingOverlay {
	o.Title = strings.TrimSpace(o.Title)
	o.Place = strings.TrimSpace(o.Place)
	o.PriceDisplay = strings.TrimSpace(o.PriceDisplay)
	o.SubPrice = strings.TrimSpace(o.SubPrice)
	o.Image = strings.TrimSpace(o.Image)
	o.ConsultantName = strings.TrimSpace(o.ConsultantName)
	if o.Area != nil && *o.Area < 0 {
		o.Area = nil
	}
	if o.Rooms != nil && *o.Rooms < 0 {
		o.Rooms = nil
	}
	if o.PriceValue != nil && *o.PriceValue < 0 {
		o.PriceValue = nil
	}
	return o
}

func isPubliclyListable(p *property.Property) bool {
	if p == nil || !p.PublishToSite {
		return false
	}
	switch p.Status {
	case property.StatusArchived, property.StatusDraft:
		return false
	case property.StatusSold, property.StatusRented:
		refTime := p.SoldAt
		if refTime == nil && !p.UpdatedAt.IsZero() {
			refTime = &p.UpdatedAt
		}
		if refTime == nil || refTime.IsZero() {
			return false
		}
		return time.Since(*refTime) <= 5*24*time.Hour
	default:
		return true
	}
}

func defaultPublicPlace(p *property.Property) string {
	parts := make([]string, 0, 2)
	if d := strings.TrimSpace(p.District); d != "" {
		parts = append(parts, d)
	}
	if c := strings.TrimSpace(p.City); c != "" {
		parts = append(parts, c)
	}
	if len(parts) > 0 {
		return strings.Join(parts, "، ")
	}
	if prov := strings.TrimSpace(p.Province); prov != "" {
		return prov
	}
	return "موقعیت اعلام‌نشده"
}

func defaultPublicTitle(p *property.Property) string {
	typ := propertyTypeLabel(p.PropertyType)
	loc := strings.TrimSpace(p.District)
	if loc == "" {
		loc = strings.TrimSpace(p.City)
	}
	if loc == "" {
		return typ
	}
	return typ + " در " + loc
}

func roundPublicArea(area float64) int {
	if area <= 0 {
		return 0
	}
	n := int(math.Round(area/10.0) * 10)
	if n < 10 {
		return 10
	}
	return n
}

func roundPublicPrice(value float64, dealType string) float64 {
	if value <= 0 {
		return 0
	}
	var step float64
	if strings.EqualFold(strings.TrimSpace(dealType), property.DealRent) {
		if value >= 50_000_000 {
			step = 5_000_000
		} else {
			step = 1_000_000
		}
	} else if value >= 1_000_000_000 {
		step = 500_000_000
	} else {
		step = 50_000_000
	}
	return math.Round(value/step) * step
}

func defaultPublicPrice(p *property.Property) (price, sub string, value float64) {
	switch strings.ToUpper(strings.TrimSpace(p.DealType)) {
	case property.DealRent:
		rent := roundPublicPrice(p.Rent, property.DealRent)
		mort := roundPublicPrice(p.Mortgage, property.DealRent)
		if rent > 0 {
			price = "حدود " + formatTomanAmount(rent) + " ماهانه"
			value = rent
		} else {
			price = "اجاره توافقی"
			value = mort
		}
		if mort > 0 {
			sub = "رهن حدود " + formatTomanAmount(mort)
			if rent <= 0 {
				value = mort
			}
		}
		return price, sub, value
	default:
		v := roundPublicPrice(p.Price, p.DealType)
		if v > 0 {
			return "حدود " + formatTomanAmount(v), "", v
		}
		return "قیمت توافقی", "", 0
	}
}

func coverImage(p *property.Property) string {
	if p == nil || len(p.Images) == 0 {
		return ""
	}
	idx := p.CoverImageIndex
	if idx < 0 || idx >= len(p.Images) {
		idx = 0
	}
	return strings.TrimSpace(p.Images[idx])
}

// publicImages returns the full CRM gallery with the cover first.
// Exact address / owner data is never included — only media URLs.
func publicImages(p *property.Property) []string {
	if p == nil || len(p.Images) == 0 {
		return nil
	}
	cover := coverImage(p)
	out := make([]string, 0, len(p.Images))
	seen := map[string]struct{}{}
	if cover != "" {
		out = append(out, cover)
		seen[cover] = struct{}{}
	}
	for _, raw := range p.Images {
		img := strings.TrimSpace(raw)
		if img == "" {
			continue
		}
		if _, ok := seen[img]; ok {
			continue
		}
		seen[img] = struct{}{}
		out = append(out, img)
	}
	return out
}

func withCoverFirst(cover string, rest []string) []string {
	cover = strings.TrimSpace(cover)
	out := make([]string, 0, len(rest)+1)
	seen := map[string]struct{}{}
	if cover != "" {
		out = append(out, cover)
		seen[cover] = struct{}{}
	}
	for _, raw := range rest {
		img := strings.TrimSpace(raw)
		if img == "" {
			continue
		}
		if _, ok := seen[img]; ok {
			continue
		}
		seen[img] = struct{}{}
		out = append(out, img)
	}
	return out
}

func publicDefaults(p *property.Property) publicCard {
	price, sub, value := defaultPublicPrice(p)
	images := publicImages(p)
	img := ""
	if len(images) > 0 {
		img = images[0]
	}
	return publicCard{
		Title:      defaultPublicTitle(p),
		Place:      defaultPublicPlace(p),
		Price:      price,
		SubPrice:   sub,
		PriceValue: value,
		Area:       roundPublicArea(p.Area),
		Rooms:      p.Rooms,
		Img:        img,
		Images:     images,
		Gallery:    len(images),
	}
}

func applyOverlay(base publicCard, o FeaturedListingOverlay, dealType string) publicCard {
	if o.Title != "" {
		base.Title = o.Title
	}
	if o.Place != "" {
		base.Place = o.Place
	}
	if o.PriceValue != nil {
		base.PriceValue = *o.PriceValue
		if o.PriceDisplay == "" {
			if strings.EqualFold(strings.TrimSpace(dealType), property.DealRent) {
				if base.PriceValue > 0 {
					base.Price = "حدود " + formatTomanAmount(base.PriceValue) + " ماهانه"
				} else {
					base.Price = "اجاره توافقی"
				}
			} else if base.PriceValue > 0 {
				base.Price = "حدود " + formatTomanAmount(base.PriceValue)
			} else {
				base.Price = "قیمت توافقی"
			}
		}
	}
	if o.PriceDisplay != "" {
		base.Price = o.PriceDisplay
	}
	if o.SubPrice != "" {
		base.SubPrice = o.SubPrice
	}
	if o.Area != nil {
		base.Area = *o.Area
	}
	if o.Rooms != nil {
		base.Rooms = *o.Rooms
	}
	if o.HideImages {
		base.Img = ""
		base.Images = nil
		base.Gallery = 0
	} else if o.Image != "" {
		// Alternate cover replaces the lead photo; the rest of the gallery stays.
		base.Images = withCoverFirst(o.Image, base.Images)
		base.Img = o.Image
		base.Gallery = len(base.Images)
	}
	return base
}

func mergeFeaturedListings(prev, incoming []FeaturedListing, propertyIDs []string) []FeaturedListing {
	prevByID := make(map[string]FeaturedListing, len(prev))
	for _, l := range prev {
		id := strings.TrimSpace(l.PropertyID)
		if id == "" {
			continue
		}
		prevByID[id] = l
	}
	src := incoming
	if len(src) == 0 {
		src = make([]FeaturedListing, 0, len(propertyIDs))
		for _, id := range propertyIDs {
			id = strings.TrimSpace(id)
			if id == "" {
				continue
			}
			if existing, ok := prevByID[id]; ok {
				src = append(src, existing)
			} else {
				src = append(src, FeaturedListing{PropertyID: id})
			}
		}
	} else {
		for i, l := range src {
			id := strings.TrimSpace(l.PropertyID)
			if l.PublicID == "" {
				if existing, ok := prevByID[id]; ok && strings.TrimSpace(existing.PublicID) != "" {
					src[i].PublicID = existing.PublicID
				}
			}
		}
	}
	return normalizeFeaturedListings(src, nil)
}
