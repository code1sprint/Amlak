package match

import (
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/property"
)

func ptrF(v float64) *float64 { return &v }
func ptrI(v int) *int         { return &v }

func TestDealTypesForIntent(t *testing.T) {
	buy := DealTypesForIntent(lead.IntentBuy)
	if len(buy) != 2 || buy[0] != property.DealSale || buy[1] != property.DealPreSale {
		t.Fatalf("BUY deal types: %v", buy)
	}
	rent := DealTypesForIntent(lead.IntentRent)
	if len(rent) != 1 || rent[0] != property.DealRent {
		t.Fatalf("RENT deal types: %v", rent)
	}
	if DealTypesForIntent("OTHER") != nil {
		t.Fatal("unknown intent should be nil")
	}
}

func almostEqual(a, b float64) bool {
	diff := a - b
	if diff < 0 {
		diff = -diff
	}
	return diff < 1e-9
}

func TestBuyBudgetTolerance(t *testing.T) {
	band := BuyBudgetBand(ptrF(100), ptrF(200), 15)
	if !almostEqual(*band.SoftMin, 85) {
		t.Fatalf("soft min want 85 got %v", *band.SoftMin)
	}
	if !almostEqual(*band.SoftMax, 230) {
		t.Fatalf("soft max want 230 got %v", *band.SoftMax)
	}
	if !InRange(100, band.ExactMin, band.ExactMax) {
		t.Fatal("100 should be exact")
	}
	if InRange(220, band.ExactMin, band.ExactMax) {
		t.Fatal("220 should not be exact")
	}
	if !InRange(220, band.SoftMin, band.SoftMax) {
		t.Fatal("220 should be soft")
	}
	if InRange(250, band.SoftMin, band.SoftMax) {
		t.Fatal("250 beyond soft")
	}
}

func TestRentBudgetTolerance(t *testing.T) {
	band := RentBudgetBand(ptrF(1000), ptrF(50), 15)
	if !almostEqual(*band.SoftMortgageMax, 1150) {
		t.Fatalf("soft mortgage want 1150 got %v", *band.SoftMortgageMax)
	}
	if !almostEqual(*band.SoftRentMax, 57.5) {
		t.Fatalf("soft rent want 57.5 got %v", *band.SoftRentMax)
	}
}

func TestAreaMatches(t *testing.T) {
	if !AreaMatches([]string{"  سعادت‌آباد "}, "سعادت‌آباد", "تهران") {
		t.Fatal("district should match")
	}
	if !AreaMatches([]string{"تهران"}, "نیاوران", "تهران") {
		t.Fatal("city should match")
	}
	if AreaMatches([]string{"پونک"}, "سعادت‌آباد", "تهران") {
		t.Fatal("unrelated area")
	}
}

func baseBuyInput() ScoreInput {
	return ScoreInput{
		Intent:         lead.IntentBuy,
		PropertyTypes:  []string{property.TypeApartment},
		PreferredAreas: []string{"سعادت‌آباد"},
		BudgetMin:      ptrF(10e9),
		BudgetMax:      ptrF(15e9),
		AreaMin:        ptrF(90),
		AreaMax:        ptrF(140),
		RoomsMin:       ptrI(2),
		TolerancePct:   15,
		Now:            time.Date(2026, 10, 11, 12, 0, 0, 0, time.UTC),
	}
}

func baseSaleProp() *property.Property {
	return &property.Property{
		ID:           "p1",
		Code:         "P-0001",
		Title:        "آپارتمان تست",
		DealType:     property.DealSale,
		Status:       property.StatusAvailable,
		PropertyType: property.TypeApartment,
		Price:        12e9,
		District:     "سعادت‌آباد",
		City:         "تهران",
		Area:         120,
		Rooms:        3,
		Images:       []string{"img1"},
		UpdatedAt:    time.Date(2026, 10, 5, 0, 0, 0, 0, time.UTC),
	}
}

func TestPassesHardFilter_BuySalePositive(t *testing.T) {
	in := baseBuyInput()
	p := baseSaleProp()
	if !PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("expected BUY↔SALE to pass")
	}
}

func TestPassesHardFilter_BuyRejectsRent(t *testing.T) {
	in := baseBuyInput()
	p := baseSaleProp()
	p.DealType = property.DealRent
	p.Price = 0
	p.Rent = 50
	if PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("BUY must not accept RENT")
	}
}

func TestPassesHardFilter_BudgetBeyondTolerance(t *testing.T) {
	in := baseBuyInput()
	p := baseSaleProp()
	p.Price = 20e9 // beyond 15e9 * 1.15 = 17.25e9
	if PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("price beyond ±15% must fail")
	}
}

func TestPassesHardFilter_BuyRejectsZeroPrice(t *testing.T) {
	// Max-only budget previously treated price=0 as inside the band.
	in := ScoreInput{
		Intent:         lead.IntentBuy,
		PropertyTypes:  []string{property.TypeApartment},
		BudgetMax:      ptrF(1e9),
		TolerancePct:   15,
		Now:            time.Date(2026, 10, 11, 12, 0, 0, 0, time.UTC),
	}
	p := baseSaleProp()
	p.Price = 0
	p.District = "شهرک غرب"
	statuses := []string{property.StatusAvailable}
	deals := DealTypesForIntent(lead.IntentBuy)
	if PassesHardFilter(in, p, statuses, deals) {
		t.Fatal("BUY must reject SALE with price=0 even when only budgetMax is set")
	}
	if got := HardFilterRejectReason(in, p, statuses, deals); got != HardRejectBudget {
		t.Fatalf("reject reason want budget got %q", got)
	}
	// Still rejected when no budget criteria at all.
	in.BudgetMax = nil
	if PassesHardFilter(in, p, statuses, deals) {
		t.Fatal("BUY must reject price=0 even without budget bounds")
	}
}

func TestPassesHardFilter_BudgetWithinSoft(t *testing.T) {
	in := baseBuyInput()
	p := baseSaleProp()
	p.Price = 16.5e9 // outside exact max 15e9, inside soft 17.25e9
	if !PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("soft budget should pass hard filter")
	}
	res := ScoreProperty(in, p)
	if res.Score < ScoreBudgetSoft {
		t.Fatalf("expected soft budget points, score=%d reasons=%v", res.Score, res.Reasons)
	}
	found := false
	for _, r := range res.Reasons {
		if r == "بودجه نزدیک بازه" {
			found = true
		}
	}
	if !found {
		t.Fatalf("expected soft budget reason, got %v", res.Reasons)
	}
}

func TestScoreProperty_ExactBudget(t *testing.T) {
	in := baseBuyInput()
	p := baseSaleProp()
	res := ScoreProperty(in, p)
	hasExact := false
	for _, r := range res.Reasons {
		if r == "بودجه داخل بازه" {
			hasExact = true
		}
	}
	if !hasExact {
		t.Fatalf("expected exact budget reason, got %v score=%d", res.Reasons, res.Score)
	}
	if res.Score < 80 {
		t.Fatalf("strong match should score high, got %d", res.Score)
	}
}

func TestPassesHardFilter_PreferredAreasOR(t *testing.T) {
	in := baseBuyInput()
	in.PreferredAreas = []string{"پونک", "نیاوران"}
	p := baseSaleProp()
	p.District = "نیاوران"
	if !PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("one of preferred areas should match")
	}
}

func TestPassesHardFilter_RoomsMin(t *testing.T) {
	in := baseBuyInput()
	p := baseSaleProp()
	p.Rooms = 1
	if PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("rooms below min should fail")
	}
}

func TestPassesHardFilter_AreaMin(t *testing.T) {
	in := baseBuyInput()
	p := baseSaleProp()
	p.Area = 50
	if PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("area below min should fail")
	}
}

func TestPassesHardFilter_SoldExcluded(t *testing.T) {
	in := baseBuyInput()
	p := baseSaleProp()
	p.Status = property.StatusSold
	if PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("SOLD must be excluded by default")
	}
}

func TestScoreProperty_BareLeadLowerScore(t *testing.T) {
	in := ScoreInput{
		Intent:       lead.IntentBuy,
		TolerancePct: 15,
		Now:          time.Date(2026, 10, 11, 12, 0, 0, 0, time.UTC),
	}
	p := baseSaleProp()
	p.Images = nil
	p.UpdatedAt = time.Date(2020, 1, 1, 0, 0, 0, 0, time.UTC)
	res := ScoreProperty(in, p)
	strong := ScoreProperty(baseBuyInput(), baseSaleProp())
	if res.Score >= strong.Score {
		t.Fatalf("bare lead score %d should be below strong %d", res.Score, strong.Score)
	}
}

func TestExpandPropertyTypes_VillaIncludesHouse(t *testing.T) {
	got := ExpandPropertyTypes([]string{property.TypeVilla})
	hasHouse, hasVilla := false, false
	for _, tpe := range got {
		if tpe == property.TypeHouse {
			hasHouse = true
		}
		if tpe == property.TypeVilla {
			hasVilla = true
		}
	}
	if !hasHouse || !hasVilla {
		t.Fatalf("VILLA expand: %v", got)
	}
}

func TestCollectNearMisses_TypeDominant(t *testing.T) {
	in := ScoreInput{
		Intent:         lead.IntentBuy,
		PropertyTypes:  []string{property.TypeShop},
		PreferredAreas: []string{"شهرک کارشناسان"},
		BudgetMin:      ptrF(2e9),
		BudgetMax:      ptrF(8e9),
		AreaMin:        ptrF(90),
		AreaMax:        ptrF(150),
		RoomsMin:       ptrI(2),
		TolerancePct:   15,
		Now:            time.Date(2026, 10, 11, 12, 0, 0, 0, time.UTC),
	}
	apt := baseSaleProp()
	apt.ID = "apt1"
	apt.Code = "P-NEAR"
	apt.District = "شهرک کارشناسان"
	apt.PropertyType = property.TypeApartment
	apt.Price = 4e9
	apt.Area = 110
	apt.Rooms = 2

	shop := baseSaleProp()
	shop.ID = "shop1"
	shop.Code = "P-SHOP"
	shop.District = "شهرک کارشناسان"
	shop.PropertyType = property.TypeShop
	shop.Price = 4e9

	statuses := []string{property.StatusAvailable}
	deals := DealTypesForIntent(lead.IntentBuy)
	pool := []*property.Property{apt, shop}
	counts := CountHardFilterRejects(in, pool, statuses, deals)
	if counts.Type < 1 {
		t.Fatalf("expected type rejects, got %+v", counts)
	}
	near := collectNearMisses(in, pool, statuses, deals, counts, true)
	if len(near) != 1 || near[0].Code != "P-NEAR" || near[0].RejectReason != "type" {
		t.Fatalf("near misses: %+v", near)
	}
}
