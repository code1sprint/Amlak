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
	List(ctx context.Context, q property.ListPropertiesQuery) ([]*property.Property, int64, error)
	SyncPublishedProperties(ctx context.Context, publishedIDs []string) error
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

	if s.properties == nil {
		if f.Items == nil {
			f.Items = []FeaturedPropertyItem{}
		}
		return
	}

	consultantCache := make(map[string]string)
	items := make([]FeaturedPropertyItem, 0, len(f.Listings))
	for i, listing := range f.Listings {
		p, err := s.properties.FindByID(ctx, listing.PropertyID)
		if err != nil || !isPubliclyListable(p) {
			continue
		}
		item := propertyToFeaturedItem(p, listing, i)
		if item.ConsultantName == "" && strings.TrimSpace(p.ConsultantID) != "" && s.users != nil {
			cid := strings.TrimSpace(p.ConsultantID)
			if name, ok := consultantCache[cid]; ok {
				item.ConsultantName = name
			} else {
				if u, err := s.users.FindByID(ctx, cid); err == nil && u != nil {
					name := strings.TrimSpace(u.Name)
					consultantCache[cid] = name
					item.ConsultantName = name
				}
			}
		}
		items = append(items, item)
	}

	f.Items = items
}

func propertyToFeaturedItem(p *property.Property, listing FeaturedListing, index int) FeaturedPropertyItem {
	card := applyOverlay(publicDefaults(p), listing.Overlay, p.DealType)

	amenities := p.Amenities
	if amenities == nil {
		amenities = []string{}
	}
	images := card.Images
	if images == nil {
		images = []string{}
	}

	id := strings.TrimSpace(listing.PublicID)
	if id == "" {
		id = publicListingID(listing.PropertyID)
	}

	consultantName := strings.TrimSpace(listing.Overlay.ConsultantName)
	if consultantName == "" {
		consultantName = strings.TrimSpace(p.ConsultantName)
	}

	return FeaturedPropertyItem{
		ID:                 id,
		Title:              card.Title,
		Place:              card.Place,
		Type:               propertyTypeLabel(p.PropertyType),
		Status:             dealStatusLabel(p.DealType),
		Price:              card.Price,
		SubPrice:           card.SubPrice,
		Area:               card.Area,
		Rooms:              card.Rooms,
		Baths:              0,
		Img:                card.Img,
		Images:             images,
		Gallery:            card.Gallery,
		Accent:             featuredAccents[index%len(featuredAccents)],
		Featured:           true,
		ConsultantName:     consultantName,
		IsSold:             p.Status == property.StatusSold,
		IsRented:           p.Status == property.StatusRented,
		SoldAt:             p.SoldAt,
		City:               strings.TrimSpace(p.City),
		District:           strings.TrimSpace(p.District),
		Province:           strings.TrimSpace(p.Province),
		DealType:           strings.ToUpper(strings.TrimSpace(p.DealType)),
		PriceValue:         card.PriceValue,
		Parking:            p.Parking,
		Elevator:           p.Elevator,
		Warehouse:          p.Warehouse,
		HasGuard:           strings.TrimSpace(p.GuardName) != "",
		Amenities:          amenities,
		MasterRooms:        p.MasterRooms,
		Floor:              p.Floor,
		BuildingFloors:     p.BuildingFloors,
		BuildingAge:        buildingAgeLabel(p.BuildingAge),
		Usage:              usageLabel(p.UsageType),
		ParkingType:        parkingTypeLabel(p.ParkingType),
		ElevatorType:       elevatorTypeLabel(p.ElevatorType),
		ArchitectureStyle:  architectureStyleLabel(p.ArchitectureStyle),
		FacadeMaterial:     facadeMaterialLabel(p.FacadeMaterial),
		FlooringType:       flooringTypeLabel(p.FlooringType),
		CabinetType:        cabinetTypeLabel(p.CabinetType),
		PropertyCondition:  propertyConditionLabel(p.PropertyCondition),
		UnitPosition:       unitPositionLabel(p.UnitPosition),
		LandArea:           int(p.LandArea),
		VillaStructureType: villaStructureLabel(p.VillaStructureType),
		VillaPosition:      villaPositionLabel(p.VillaPosition),
		DeliveryStatus:     deliveryStatusLabel(p.DeliveryStatus),
		DeedStatuses:       deedStatusLabels(p.DeedStatuses),
		PriceNegotiable:    p.PriceNegotiable,
		PaymentCash:        p.PaymentCash,
		PaymentInstallment: p.PaymentInstallment,
		PaymentBarter:      p.PaymentBarter,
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
	case property.TypeHouse, property.TypeVilla:
		return "ویلا"
	case property.TypeOffice:
		return "اداری"
	case property.TypeShop:
		return "مغازه"
	case property.TypeLand:
		return "زمین"
	case property.TypeOldBuilding:
		return "کلنگی"
	case property.TypeCommercialResidential:
		return "تجاری مسکونی"
	case property.TypeWholeBuilding:
		return "یکجا"
	case property.TypeIndustrial:
		return "صنعتی"
	default:
		if strings.TrimSpace(t) == "" {
			return "ملک"
		}
		return t
	}
}

func pickLabel(labels map[string]string, raw string) string {
	key := strings.ToUpper(strings.TrimSpace(raw))
	if key == "" {
		return ""
	}
	if v, ok := labels[key]; ok {
		return v
	}
	return strings.TrimSpace(raw)
}

func buildingAgeLabel(raw string) string {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return ""
	}
	if v, ok := buildingAgeLabels[strings.ToUpper(raw)]; ok {
		return v
	}
	return raw
}

func usageLabel(raw string) string        { return pickLabel(usageLabels, raw) }
func parkingTypeLabel(raw string) string  { return pickLabel(parkingTypeLabels, raw) }
func elevatorTypeLabel(raw string) string { return pickLabel(elevatorTypeLabels, raw) }
func architectureStyleLabel(raw string) string {
	return pickLabel(architectureStyleLabels, raw)
}
func facadeMaterialLabel(raw string) string    { return pickLabel(facadeMaterialLabels, raw) }
func flooringTypeLabel(raw string) string      { return pickLabel(flooringTypeLabels, raw) }
func cabinetTypeLabel(raw string) string       { return pickLabel(cabinetTypeLabels, raw) }
func propertyConditionLabel(raw string) string { return pickLabel(propertyConditionLabels, raw) }
func unitPositionLabel(raw string) string      { return pickLabel(unitPositionLabels, raw) }
func villaStructureLabel(raw string) string    { return pickLabel(villaStructureLabels, raw) }
func villaPositionLabel(raw string) string     { return pickLabel(villaPositionLabels, raw) }
func deliveryStatusLabel(raw string) string    { return pickLabel(deliveryStatusLabels, raw) }

func deedStatusLabels(values []string) []string {
	if len(values) == 0 {
		return nil
	}
	out := make([]string, 0, len(values))
	seen := map[string]struct{}{}
	for _, raw := range values {
		label := pickLabel(deedStatusLabelMap, raw)
		if label == "" {
			continue
		}
		if _, ok := seen[label]; ok {
			continue
		}
		seen[label] = struct{}{}
		out = append(out, label)
	}
	return out
}

var buildingAgeLabels = map[string]string{
	"NEW":      "نوساز",
	"UNDER_5":  "کمتر از ۵ سال",
	"UNDER_10": "۵ تا ۱۰ سال",
	"UNDER_15": "۱۰ تا ۱۵ سال",
	"UNDER_20": "۱۵ تا ۲۰ سال",
	"OVER_20":  "بیش از ۲۰ سال",
}

var usageLabels = map[string]string{
	"RESIDENTIAL":  "مسکونی",
	"COMMERCIAL":   "تجاری",
	"OFFICE":       "اداری",
	"MIXED":        "مختلط",
	"INDUSTRIAL":   "صنعتی",
	"AGRICULTURAL": "کشاورزی",
	"SERVICE":      "خدماتی",
	"GARDEN":       "باغی",
	"CONSTRUCTION": "ساختمانی",
	"TOURISM":      "گردشگری",
	"EDUCATIONAL":  "آموزشی",
	"MEDICAL":      "درمانی",
	"RELIGIOUS":    "مذهبی",
	"PARKING":      "پارکینگ",
	"WAREHOUSE":    "انبار",
}

var parkingTypeLabels = map[string]string{
	"NONE":       "بدون پارکینگ",
	"ONE":        "۱ پارکینگ",
	"TWO":        "۲ پارکینگ",
	"THREE_PLUS": "۳ پارکینگ و بیشتر",
	"SHARED":     "پارکینگ مشاع",
}

var elevatorTypeLabels = map[string]string{
	"AUTOMATIC": "اتوماتیک",
	"HYDRAULIC": "فشاری",
	"TRACTION":  "کششی",
	"PANORAMIC": "پانوراما",
	"OTHER":     "سایر",
}

var architectureStyleLabels = map[string]string{
	"MODERN":     "مدرن",
	"CLASSIC":    "کلاسیک",
	"MINIMAL":    "مینیمال",
	"NEOCLASSIC": "نئوکلاسیک",
	"INDUSTRIAL": "صنعتی",
	"RAW":        "خام",
	"OTHER":      "سایر",
}

var facadeMaterialLabels = map[string]string{
	"STONE":         "سنگ",
	"BRICK":         "آجر",
	"FIRE_BRICK":    "آجر نسوز",
	"COMPOSITE":     "کامپوزیت",
	"CEMENT":        "سیمان",
	"WASHED_CEMENT": "سیمان شسته",
	"GLASS":         "شیشه",
	"CERAMIC":       "سرامیک",
	"THERMOWOOD":    "ترمووود",
	"ROMAN":         "رومی",
	"MODERN":        "مدرن",
	"CLASSIC":       "کلاسیک",
	"NEOCLASSIC":    "نئوکلاسیک",
	"TRADITIONAL":   "سنتی",
	"MINIMAL":       "مینیمال",
	"MIXED":         "ترکیبی",
}

var flooringTypeLabels = map[string]string{
	"CERAMIC":           "سرامیک",
	"PARQUET":           "پارکت",
	"READY_FOR_PARQUET": "آماده به پارکت",
	"STONE":             "سنگ",
	"LAMINATE":          "لمینت",
	"EPOXY":             "اپوکسی",
	"CARPET":            "موکت",
	"OTHER":             "سایر",
}

var cabinetTypeLabels = map[string]string{
	"MDF":        "ام‌دی‌اف",
	"WOOD":       "چوب",
	"HIGH_GLOSS": "هایگلاس",
	"METAL":      "فلزی",
	"ENZO":       "انزو",
	"NONE":       "ندارد",
}

var propertyConditionLabels = map[string]string{
	"EXCELLENT":          "عالی",
	"GOOD":               "خوب",
	"AVERAGE":            "متوسط",
	"NEEDS_RENOVATION":   "نیاز به بازسازی",
	"UNDER_CONSTRUCTION": "در حال ساخت",
	"RAW":                "خام",
	"FULL":               "فول",
	"SEMI_FULL":          "نیمه فول",
	"DILAPIDATED":        "کلنگی",
	"HABITABLE":          "قابل نشیمن",
	"NEWLY_BUILT":        "نوساز",
}

var unitPositionLabels = map[string]string{
	"NORTH":        "شمالی",
	"SOUTH":        "جنوبی",
	"EAST":         "شرقی",
	"WEST":         "غربی",
	"TWO_FRONT":    "دوکله",
	"CORNER":       "نبش",
	"THREE_CORNER": "سه نبش",
	"CENTER":       "میانی",
}

var villaStructureLabels = map[string]string{
	"INDEPENDENT":     "ویلایی مستقل",
	"TOWNHOUSE":       "شهرکی",
	"DUPLEX":          "دوبلکس",
	"TRIPLEX":         "تریبلکس",
	"APARTMENT_STYLE": "آپارتمانی",
}

var villaPositionLabels = map[string]string{
	"TWO_FRONT":    "دوکله",
	"CORNER":       "نبش",
	"TWO_CORNER":   "نبش",
	"THREE_CORNER": "سه نبش",
}

var deliveryStatusLabels = map[string]string{
	"IMMEDIATE":       "فوری / آماده تحویل",
	"WITHIN_1_MONTH":  "تا ۱ ماه",
	"WITHIN_3_MONTHS": "تا ۳ ماه",
	"WITHIN_6_MONTHS": "تا ۶ ماه",
	"OVER_6_MONTHS":   "بیش از ۶ ماه",
}

var deedStatusLabelMap = map[string]string{
	"SINGLE_SHEET":   "سند تک‌برگی",
	"FIVE_SHEET":     "سند منقوله‌دار",
	"ABSOLUTE":       "سند طلق (بدون ریشه)",
	"ENDOWMENT_ROOT": "سند اوقافی",
	"PROMISSORY":     "قولنامه‌ای",
	"JOINT":          "سند مشاع",
	"UNDER_TRANSFER": "در حال انتقال",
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
