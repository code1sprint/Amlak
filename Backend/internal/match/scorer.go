package match

import (
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/property"
)

const (
	EngineRulesV1 = "rules_v1"

	DefaultLimit               = 20
	MaxLimit                   = 50
	DefaultTolerancePct        = 15.0
	DefaultScanCap             = 200
	ScoreAreaExact             = 30
	ScoreBudgetExact           = 25
	ScoreBudgetSoft            = 10
	ScorePropertyType          = 20
	ScoreAreaRooms             = 15
	ScoreHasImages             = 5
	ScoreFreshness             = 5
	FreshnessFullWithinDays    = 14
	FreshnessPartialWithinDays = 60
)

// DealTypesForIntent maps lead intent to property deal types (hard filter).
func DealTypesForIntent(intent string) []string {
	switch strings.TrimSpace(intent) {
	case lead.IntentBuy:
		return []string{property.DealSale, property.DealPreSale}
	case lead.IntentRent:
		return []string{property.DealRent}
	default:
		return nil
	}
}

// ExpandPropertyTypes expands filter types (VILLA → HOUSE+VILLA).
func ExpandPropertyTypes(types []string) []string {
	seen := make(map[string]struct{})
	var out []string
	for _, t := range types {
		for _, x := range property.PropertyTypesForFilter(t) {
			if _, ok := seen[x]; ok {
				continue
			}
			seen[x] = struct{}{}
			out = append(out, x)
		}
	}
	return out
}

// propertyMatchesLeadTypes checks if a property satisfies the lead's property type filter,
// including expanding VILLA to HOUSE+VILLA, and expanding OLD_BUILDING to also match LAND
// with dilapidated building (or existingBuildingArea > 0 or condition DILAPIDATED) or HOUSE/VILLA in dilapidated condition.
func propertyMatchesLeadTypes(leadTypes []string, p *property.Property) bool {
	if len(leadTypes) == 0 {
		return true
	}
	if p == nil {
		return false
	}
	expanded := ExpandPropertyTypes(leadTypes)
	hasOldBuilding := false
	for _, t := range expanded {
		if t == p.PropertyType {
			return true
		}
		if t == property.TypeOldBuilding {
			hasOldBuilding = true
		}
	}
	if hasOldBuilding {
		// LAND with dilapidated building or building area > 0 or condition DILAPIDATED
		if p.PropertyType == property.TypeLand && (p.HasDilapidatedBuilding || p.ExistingBuildingArea > 0 || p.PropertyCondition == property.ConditionDilapidated) {
			return true
		}
		// HOUSE or VILLA with condition DILAPIDATED
		if (p.PropertyType == property.TypeHouse || p.PropertyType == property.TypeVilla) && p.PropertyCondition == property.ConditionDilapidated {
			return true
		}
	}
	return false
}

// normalizeArea folds Persian/Arabic letter variants, strips ZWNJ/tatweel,
// and collapses whitespace so «عالی قاپو» / «عالی‌قاپو» compare equal.
func normalizeArea(s string) string {
	s = strings.TrimSpace(s)
	if s == "" {
		return ""
	}
	var b strings.Builder
	b.Grow(len(s))
	prevSpace := false
	for _, r := range s {
		switch r {
		case 'ك':
			r = 'ک'
		case 'ي', 'ى':
			r = 'ی'
		case 'ة':
			r = 'ه'
		case '\u200c', '\u200d', '\u0640': // ZWNJ, ZWJ, tatweel
			continue
		case ' ', '\t', '\n', '\r':
			if prevSpace {
				continue
			}
			prevSpace = true
			b.WriteByte(' ')
			continue
		}
		prevSpace = false
		b.WriteRune(r)
	}
	return strings.TrimSpace(strings.ToLower(b.String()))
}

// areaMatchKey is a compact comparison key: no spaces, common prefixes stripped
// («شهرک کارشناسان» ↔ «کارشناسان»).
func areaMatchKey(s string) string {
	n := strings.ReplaceAll(normalizeArea(s), " ", "")
	if n == "" {
		return ""
	}
	for _, prefix := range []string{"شهرک", "محله", "کوی"} {
		p := strings.ReplaceAll(normalizeArea(prefix), " ", "")
		if p == "" || !strings.HasPrefix(n, p) {
			continue
		}
		rest := strings.TrimPrefix(n, p)
		if len([]rune(rest)) >= 3 {
			n = rest
			break
		}
	}
	return n
}

// AreaMatches reports whether property district/city hits any preferred area.
// Uses normalized equality and prefix-stripped keys («کارشناسان» ↔ «شهرک کارشناسان»).
// Deliberately avoids substring contains (would conflate آزادی / آزادگان).
func AreaMatches(preferred []string, district, city string) bool {
	if len(preferred) == 0 {
		return false
	}
	dNorm := normalizeArea(district)
	cNorm := normalizeArea(city)
	dKey := areaMatchKey(district)
	cKey := areaMatchKey(city)
	for _, a := range preferred {
		n := normalizeArea(a)
		if n == "" {
			continue
		}
		aKey := areaMatchKey(a)
		if dNorm == n || cNorm == n {
			return true
		}
		if aKey != "" && (dKey == aKey || cKey == aKey) {
			return true
		}
	}
	return false
}

// applyTolerance expands a value by ±pct (pct as percent, e.g. 15).
func applyToleranceLow(v, pct float64) float64 {
	if pct < 0 {
		pct = 0
	}
	return v * (1 - pct/100)
}

func applyToleranceHigh(v, pct float64) float64 {
	if pct < 0 {
		pct = 0
	}
	return v * (1 + pct/100)
}

// BudgetBand returns exact and soft (tolerance) bands for BUY price.
// Soft band is used for hard filter; exact for scoring.
type BudgetBand struct {
	ExactMin *float64
	ExactMax *float64
	SoftMin  *float64
	SoftMax  *float64
}

func BuyBudgetBand(budgetMin, budgetMax *float64, tolerancePct float64) BudgetBand {
	var b BudgetBand
	b.ExactMin = budgetMin
	b.ExactMax = budgetMax
	if budgetMin != nil {
		v := applyToleranceLow(*budgetMin, tolerancePct)
		b.SoftMin = &v
	}
	if budgetMax != nil {
		v := applyToleranceHigh(*budgetMax, tolerancePct)
		b.SoftMax = &v
	}
	return b
}

// RentCeilingBand: hard filter uses +tolerance on ceilings.
type RentCeilingBand struct {
	ExactMortgageMax *float64
	ExactRentMax     *float64
	SoftMortgageMax  *float64
	SoftRentMax      *float64
}

func RentBudgetBand(mortgageMax, rentMax *float64, tolerancePct float64) RentCeilingBand {
	var b RentCeilingBand
	b.ExactMortgageMax = mortgageMax
	b.ExactRentMax = rentMax
	if mortgageMax != nil {
		v := applyToleranceHigh(*mortgageMax, tolerancePct)
		b.SoftMortgageMax = &v
	}
	if rentMax != nil {
		v := applyToleranceHigh(*rentMax, tolerancePct)
		b.SoftRentMax = &v
	}
	return b
}

// InRange reports whether v is within [min,max] when those bounds are set.
func InRange(v float64, min, max *float64) bool {
	if min != nil && v < *min {
		return false
	}
	if max != nil && v > *max {
		return false
	}
	return true
}

// ScoreInput is the lead-side criteria used for scoring a property.
type ScoreInput struct {
	Intent string
	PropertyTypes []string
	// PreferredAreas is the expanded list used for hard-filter area matching (M2 synonyms).
	PreferredAreas []string
	// PreferredAreasOriginal is the lead's raw preferredAreas (for exact vs synonym reasons).
	PreferredAreasOriginal []string
	BudgetMin              *float64
	BudgetMax              *float64
	MortgageMax            *float64
	RentMax                *float64
	AreaMin                *float64
	AreaMax                *float64
	RoomsMin               *int
	TolerancePct           float64
	Now                    time.Time
}

// ScoreResult is points + Persian reasons for one property.
type ScoreResult struct {
	Score   int
	Reasons []string
}

// ScoreProperty computes M0 rule score (0–100).
func ScoreProperty(in ScoreInput, p *property.Property) ScoreResult {
	if p == nil {
		return ScoreResult{}
	}
	var score int
	var reasons []string

	orig := in.PreferredAreasOriginal
	if len(orig) == 0 {
		orig = in.PreferredAreas
	}
	switch ClassifyAreaMatch(orig, in.PreferredAreas, p.District, p.City) {
	case AreaMatchExact:
		score += ScoreAreaExact
		reasons = append(reasons, "محله مطابق")
	case AreaMatchSynonym:
		score += ScoreAreaExact
		reasons = append(reasons, "محله هم‌معنی")
	}

	switch in.Intent {
	case lead.IntentBuy:
		buy := BuyBudgetBand(in.BudgetMin, in.BudgetMax, in.TolerancePct)
		hasBudget := in.BudgetMin != nil || in.BudgetMax != nil
		if hasBudget {
			if InRange(p.Price, buy.ExactMin, buy.ExactMax) {
				score += ScoreBudgetExact
				reasons = append(reasons, "بودجه داخل بازه")
			} else if InRange(p.Price, buy.SoftMin, buy.SoftMax) {
				score += ScoreBudgetSoft
				reasons = append(reasons, "بودجه نزدیک بازه")
			}
		}
	case lead.IntentRent:
		rent := RentBudgetBand(in.MortgageMax, in.RentMax, in.TolerancePct)
		hasCeil := in.MortgageMax != nil || in.RentMax != nil
		if hasCeil {
			mortgageOKExact := in.MortgageMax == nil || p.Mortgage <= *rent.ExactMortgageMax
			rentOKExact := in.RentMax == nil || p.Rent <= *rent.ExactRentMax
			mortgageOKSoft := in.MortgageMax == nil || p.Mortgage <= *rent.SoftMortgageMax
			rentOKSoft := in.RentMax == nil || p.Rent <= *rent.SoftRentMax
			if mortgageOKExact && rentOKExact {
				score += ScoreBudgetExact
				reasons = append(reasons, "رهن/اجاره داخل سقف")
			} else if mortgageOKSoft && rentOKSoft {
				score += ScoreBudgetSoft
				reasons = append(reasons, "رهن/اجاره نزدیک سقف")
			}
		}
	}

	if len(in.PropertyTypes) == 0 {
		score += ScorePropertyType
	} else {
		expanded := ExpandPropertyTypes(in.PropertyTypes)
		matchedExact := false
		for _, t := range expanded {
			if t == p.PropertyType {
				score += ScorePropertyType
				reasons = append(reasons, propertyTypeReason(p.PropertyType))
				matchedExact = true
				break
			}
		}
		if !matchedExact && propertyMatchesLeadTypes(in.PropertyTypes, p) {
			score += ScorePropertyType
			if p.PropertyType == property.TypeLand {
				reasons = append(reasons, "زمین کلنگی مطابق")
			} else {
				reasons = append(reasons, "بنای کلنگی مطابق")
			}
		}
	}

	areaRoomsOK := true
	hasAreaRooms := in.AreaMin != nil || in.AreaMax != nil || (in.RoomsMin != nil && property.PropertySupportsRooms(p.PropertyType))
	if in.AreaMin != nil && p.Area < *in.AreaMin {
		areaRoomsOK = false
	}
	if in.AreaMax != nil && p.Area > *in.AreaMax {
		areaRoomsOK = false
	}
	if in.RoomsMin != nil && property.PropertySupportsRooms(p.PropertyType) && p.Rooms < *in.RoomsMin {
		areaRoomsOK = false
	}
	if hasAreaRooms && areaRoomsOK {
		score += ScoreAreaRooms
		if property.PropertySupportsRooms(p.PropertyType) {
			reasons = append(reasons, "متراژ/خواب مناسب")
		} else {
			reasons = append(reasons, "متراژ مناسب")
		}
	} else if !hasAreaRooms {
		// No criterion: partial credit so bare leads still rank by other signals.
		score += ScoreAreaRooms / 3
	}

	if len(p.Images) > 0 {
		score += ScoreHasImages
		reasons = append(reasons, "دارای تصویر")
	}

	score += freshnessScore(p.UpdatedAt, in.Now)
	if freshnessScore(p.UpdatedAt, in.Now) == ScoreFreshness {
		reasons = append(reasons, "به‌روزرسانی اخیر")
	}

	if score > 100 {
		score = 100
	}
	return ScoreResult{Score: score, Reasons: reasons}
}

func propertyTypeReason(t string) string {
	switch t {
	case property.TypeApartment:
		return "نوع آپارتمان"
	case property.TypeHouse:
		return "نوع ویلایی"
	case property.TypeVilla:
		return "نوع ویلایی"
	case property.TypeOffice:
		return "نوع دفتر"
	case property.TypeShop:
		return "نوع مغازه"
	case property.TypeLand:
		return "نوع زمین"
	case property.TypeOldBuilding:
		return "نوع کلنگی"
	case property.TypeCommercialResidential:
		return "نوع تجاری مسکونی"
	case property.TypeWholeBuilding:
		return "نوع یکجا"
	case property.TypeIndustrial:
		return "نوع صنعتی"
	default:
		return "نوع ملک مطابق"
	}
}

func freshnessScore(updatedAt, now time.Time) int {
	if updatedAt.IsZero() || now.IsZero() {
		return 0
	}
	days := now.Sub(updatedAt).Hours() / 24
	if days < 0 {
		days = 0
	}
	switch {
	case days <= FreshnessFullWithinDays:
		return ScoreFreshness
	case days <= FreshnessPartialWithinDays:
		return ScoreFreshness / 2
	default:
		return 0
	}
}

// HardRejectReason is the first hard-filter criterion that excludes a property.
type HardRejectReason string

const (
	HardRejectNone       HardRejectReason = ""
	HardRejectStatus     HardRejectReason = "status"
	HardRejectDealType   HardRejectReason = "dealType"
	HardRejectType       HardRejectReason = "type"
	HardRejectSize       HardRejectReason = "size"
	HardRejectRooms      HardRejectReason = "rooms"
	HardRejectArea       HardRejectReason = "area"
	HardRejectBudget     HardRejectReason = "budget"
)

// RejectCounts tallies first-failure reasons over a diagnostic candidate pool.
type RejectCounts struct {
	Examined int `json:"examined"`
	Area     int `json:"area,omitempty"`
	Budget   int `json:"budget,omitempty"`
	Type     int `json:"type,omitempty"`
	Rooms    int `json:"rooms,omitempty"`
	Size     int `json:"size,omitempty"`
	Status   int `json:"status,omitempty"`
	DealType int `json:"dealType,omitempty"`
}

// HardFilterRejectReason returns the first failing hard-filter criterion, or empty if OK.
func HardFilterRejectReason(in ScoreInput, p *property.Property, statuses []string, dealTypes []string) HardRejectReason {
	if p == nil {
		return HardRejectStatus
	}
	statusOK := false
	for _, s := range statuses {
		if p.Status == s {
			statusOK = true
			break
		}
	}
	if !statusOK {
		return HardRejectStatus
	}
	dealOK := false
	for _, d := range dealTypes {
		if p.DealType == d {
			dealOK = true
			break
		}
		if d == property.DealPreSale && p.ListingMode == property.ListingModePreSale {
			dealOK = true
			break
		}
	}
	if !dealOK {
		return HardRejectDealType
	}
	if len(in.PropertyTypes) > 0 && !propertyMatchesLeadTypes(in.PropertyTypes, p) {
		return HardRejectType
	}
	// District/city before size/rooms so empty-state tallies reflect geography first.
	if len(in.PreferredAreas) > 0 && !AreaMatches(in.PreferredAreas, p.District, p.City) {
		return HardRejectArea
	}
	switch in.Intent {
	case lead.IntentBuy:
		// Zero / missing SALE price must never pass a BUY budget band (max-only
		// filters treat 0 as "inside" otherwise). No "price on request" flag yet.
		if p.Price <= 0 {
			return HardRejectBudget
		}
		buy := BuyBudgetBand(in.BudgetMin, in.BudgetMax, in.TolerancePct)
		if (in.BudgetMin != nil || in.BudgetMax != nil) && !InRange(p.Price, buy.SoftMin, buy.SoftMax) {
			return HardRejectBudget
		}
	case lead.IntentRent:
		rent := RentBudgetBand(in.MortgageMax, in.RentMax, in.TolerancePct)
		if in.MortgageMax != nil && p.Mortgage > *rent.SoftMortgageMax {
			return HardRejectBudget
		}
		if in.RentMax != nil && p.Rent > *rent.SoftRentMax {
			return HardRejectBudget
		}
	}
	if in.AreaMin != nil && p.Area < *in.AreaMin {
		return HardRejectSize
	}
	if in.AreaMax != nil && p.Area > *in.AreaMax {
		return HardRejectSize
	}
	if in.RoomsMin != nil && property.PropertySupportsRooms(p.PropertyType) && p.Rooms < *in.RoomsMin {
		return HardRejectRooms
	}
	return HardRejectNone
}

// PassesHardFilter re-checks soft bands in memory (defense in depth after Mongo).
func PassesHardFilter(in ScoreInput, p *property.Property, statuses []string, dealTypes []string) bool {
	return HardFilterRejectReason(in, p, statuses, dealTypes) == HardRejectNone
}

// CountHardFilterRejects tallies first-failure reasons (skips properties that pass).
func CountHardFilterRejects(in ScoreInput, items []*property.Property, statuses []string, dealTypes []string) RejectCounts {
	var c RejectCounts
	for _, p := range items {
		c.Examined++
		switch HardFilterRejectReason(in, p, statuses, dealTypes) {
		case HardRejectNone:
			// pass
		case HardRejectArea:
			c.Area++
		case HardRejectBudget:
			c.Budget++
		case HardRejectType:
			c.Type++
		case HardRejectRooms:
			c.Rooms++
		case HardRejectSize:
			c.Size++
		case HardRejectStatus:
			c.Status++
		case HardRejectDealType:
			c.DealType++
		}
	}
	return c
}
