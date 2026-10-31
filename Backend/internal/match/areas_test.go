package match

import (
	"strings"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/property"
)

func TestExpandPreferredAreas_SaadatabadIncludesShahrakGharb(t *testing.T) {
	idx := DefaultAreaSynonyms()
	got := ExpandPreferredAreas([]string{"سعادت‌آباد"}, idx)
	found := false
	for _, a := range got {
		if normalizeArea(a) == normalizeArea("شهرک غرب") || normalizeArea(a) == normalizeArea("شهرک‌غرب") {
			found = true
			break
		}
	}
	if !found {
		t.Fatalf("expected شهرک غرب in expand of سعادت‌آباد, got %v", got)
	}
	// Original preserved.
	if normalizeArea(got[0]) != normalizeArea("سعادت‌آباد") {
		t.Fatalf("original should come first: %v", got)
	}
}

func TestExpandPreferredAreas_UnknownPassthrough(t *testing.T) {
	got := ExpandPreferredAreas([]string{"محله‌ناموجود-xyz"}, DefaultAreaSynonyms())
	if len(got) != 1 || got[0] != "محله‌ناموجود-xyz" {
		t.Fatalf("unknown area should pass through: %v", got)
	}
}

func TestClassifyAreaMatch_ExactVsSynonym(t *testing.T) {
	orig := []string{"سعادت‌آباد"}
	exp := ExpandPreferredAreas(orig, DefaultAreaSynonyms())
	if ClassifyAreaMatch(orig, exp, "سعادت‌آباد", "تهران") != AreaMatchExact {
		t.Fatal("exact district")
	}
	if ClassifyAreaMatch(orig, exp, "شهرک غرب", "تهران") != AreaMatchSynonym {
		t.Fatal("synonym district")
	}
	if ClassifyAreaMatch(orig, exp, "پونک", "تهران") != AreaMatchNone {
		t.Fatal("unrelated must be none")
	}
}

func m2BuyInput(areas []string) ScoreInput {
	orig := normalizePreferredAreas(areas)
	exp := ExpandPreferredAreas(orig, DefaultAreaSynonyms())
	return ScoreInput{
		Intent:                 lead.IntentBuy,
		PropertyTypes:          []string{property.TypeApartment},
		PreferredAreas:         exp,
		PreferredAreasOriginal: orig,
		BudgetMin:              ptrF(10e9),
		BudgetMax:              ptrF(15e9),
		AreaMin:                ptrF(90),
		AreaMax:                ptrF(140),
		RoomsMin:               ptrI(2),
		TolerancePct:           15,
		Now:                    time.Date(2026, 10, 11, 12, 0, 0, 0, time.UTC),
	}
}

func m2SaleProp(district string, price float64) *property.Property {
	return &property.Property{
		ID:           "p-m2",
		Code:         "P-M2",
		Title:        "تست M2",
		DealType:     property.DealSale,
		Status:       property.StatusAvailable,
		PropertyType: property.TypeApartment,
		Price:        price,
		District:     district,
		City:         "تهران",
		Area:         120,
		Rooms:        3,
		Images:       []string{"i"},
		UpdatedAt:    time.Date(2026, 10, 5, 0, 0, 0, 0, time.UTC),
	}
}

func TestM2_SynonymRecall_ShahrakGharb(t *testing.T) {
	in := m2BuyInput([]string{"سعادت‌آباد"})
	p := m2SaleProp("شهرک غرب", 12e9)
	dealTypes := DealTypesForIntent(lead.IntentBuy)
	if !PassesHardFilter(in, p, []string{property.StatusAvailable}, dealTypes) {
		t.Fatal("synonym district must pass hard filter (recall)")
	}
	res := ScoreProperty(in, p)
	found := false
	for _, r := range res.Reasons {
		if r == "محله هم‌معنی" {
			found = true
		}
	}
	if !found {
		t.Fatalf("expected synonym reason, got %v", res.Reasons)
	}
}

func TestM2_UnrelatedDistrictExcluded(t *testing.T) {
	in := m2BuyInput([]string{"سعادت‌آباد"})
	p := m2SaleProp("پونک", 12e9)
	if PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("unrelated district must not pass just because synonyms exist elsewhere")
	}
}

func TestM2_SynonymMustNotLeakBudget(t *testing.T) {
	in := m2BuyInput([]string{"سعادت‌آباد"})
	p := m2SaleProp("شهرک غرب", 20e9) // beyond ±15% of 15e9
	if PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("budget hard filter must still reject over-budget synonym district")
	}
}

func TestM2_SynonymMustNotLeakIntent(t *testing.T) {
	in := m2BuyInput([]string{"سعادت‌آباد"})
	p := m2SaleProp("شهرک غرب", 12e9)
	p.DealType = property.DealRent
	p.Price = 0
	p.Rent = 40
	if PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Fatal("BUY must not accept RENT even in synonym district")
	}
}

func TestM2_SynonymRecallRateOnFixturePairs(t *testing.T) {
	// Golden synonym pairs from embedded dictionary (≥80% acceptance target).
	pairs := []struct {
		preferred string
		district  string
	}{
		{"سعادت‌آباد", "شهرک غرب"},
		{"شهرک غرب", "سعادت‌آباد"},
		{"پونک", "جنت‌آباد"},
		{"نیاوران", "فرمانیه"},
		{"ونک", "ملاصدرا"},
		{"انزلی", "بندر انزلی"},
	}
	hit := 0
	for _, pair := range pairs {
		in := m2BuyInput([]string{pair.preferred})
		p := m2SaleProp(pair.district, 12e9)
		if PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
			hit++
		}
	}
	rate := float64(hit) / float64(len(pairs))
	if rate < 0.80 {
		t.Fatalf("synonym recall %.0f%% < 80%% (%d/%d)", rate*100, hit, len(pairs))
	}
}

func TestParseAreaSynonyms_InvalidJSON(t *testing.T) {
	if _, err := ParseAreaSynonyms([]byte(`{`)); err == nil {
		t.Fatal("expected parse error")
	}
}

func TestAreaMatches_ArdabilNamingVariants(t *testing.T) {
	cases := []struct {
		preferred string
		district  string
	}{
		{"کارشناسان", "شهرک کارشناسان"},
		{"شهرک کارشناسان", "کارشناسان"},
		{"عالی قاپو", "عالی‌قاپو"},
		{"عالی‌قاپو", "عالی قاپو"},
		{"عالیقاپو", "عالی‌قاپو"},
	}
	for _, tc := range cases {
		if !AreaMatches([]string{tc.preferred}, tc.district, "اردبیل") {
			t.Fatalf("expected match preferred=%q district=%q", tc.preferred, tc.district)
		}
	}
	if AreaMatches([]string{"کارشناسان"}, "شهرک آزادی", "اردبیل") {
		t.Fatal("unrelated Ardabil district must not match")
	}
	// Prefix collision: آزادی must not equal آزادگان.
	if AreaMatches([]string{"آزادی"}, "شهرک آزادگان", "اردبیل") {
		t.Fatal("آزادی must not match آزادگان")
	}
}

func TestM2_ArdabilSynonymAndHardFilter(t *testing.T) {
	in := m2BuyInput([]string{"کارشناسان", "عالی قاپو"})
	// Scale budget to Ardabil seed prices (~3–5.5e9).
	in.BudgetMin = ptrF(2e9)
	in.BudgetMax = ptrF(5e9)
	in.AreaMin = ptrF(70)
	in.AreaMax = ptrF(140)
	in.RoomsMin = ptrI(2)

	for _, district := range []string{"شهرک کارشناسان", "عالی‌قاپو"} {
		p := m2SaleProp(district, 4e9)
		p.City = "اردبیل"
		if !PassesHardFilter(in, p, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
			t.Fatalf("expected %q to pass hard filter", district)
		}
	}
}

func TestExpandAreaQueryLabels_IncludesPrefixAndZWNJ(t *testing.T) {
	got := ExpandAreaQueryLabels([]string{"کارشناسان", "عالی قاپو"})
	has := func(want string) bool {
		for _, g := range got {
			if normalizeArea(g) == normalizeArea(want) || g == want {
				return true
			}
		}
		return false
	}
	if !has("شهرک کارشناسان") && !has("شهرککارشناسان") {
		// core + prefix form
		foundPrefix := false
		for _, g := range got {
			if strings.Contains(areaMatchKey(g), "کارشناس") && strings.Contains(g, "شهرک") {
				foundPrefix = true
				break
			}
		}
		if !foundPrefix {
			t.Fatalf("expected شهرک prefix variant, got %v", got)
		}
	}
	foundZWNJ := false
	for _, g := range got {
		if strings.Contains(g, "\u200c") {
			foundZWNJ = true
			break
		}
	}
	if !foundZWNJ {
		t.Fatalf("expected ZWNJ variant for عالی قاپو, got %v", got)
	}
}

func TestCountHardFilterRejects_RoomsDominant(t *testing.T) {
	in := m2BuyInput([]string{"شهرک کارشناسان"})
	in.BudgetMin = ptrF(2e9)
	in.BudgetMax = ptrF(5.5e9)
	in.AreaMin = ptrF(70)
	in.AreaMax = ptrF(130)
	in.RoomsMin = ptrI(4)

	props := []*property.Property{
		m2SaleProp("شهرک کارشناسان", 3.3e9), // rooms 3 from helper
		m2SaleProp("شهرک کارشناسان", 4.8e9),
	}
	props[0].Rooms = 2
	props[0].Area = 110
	props[0].City = "اردبیل"
	props[1].Rooms = 3
	props[1].Area = 120
	props[1].City = "اردبیل"

	counts := CountHardFilterRejects(in, props, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy))
	if counts.Rooms < 2 {
		t.Fatalf("expected rooms rejects, got %+v", counts)
	}
}

func TestCompoundDelimitedAreas_Match(t *testing.T) {
	// A lead with compound delimited string like "حافظ،رضوان،شهرک آزادی"
	rawAreas := []string{"حافظ،رضوان،شهرک آزادی"}
	scoreIn := m2BuyInput(rawAreas)

	p1 := m2SaleProp("رضوان", 12e9)
	p2 := m2SaleProp("حافظ", 13e9)
	p3 := m2SaleProp("شهرک آزادی", 14e9)
	p4 := m2SaleProp("پونک", 12e9)

	if !PassesHardFilter(scoreIn, p1, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Errorf("p1 in رضوان should pass for compound area input")
	}
	if !PassesHardFilter(scoreIn, p2, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Errorf("p2 in حافظ should pass for compound area input")
	}
	if !PassesHardFilter(scoreIn, p3, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Errorf("p3 in شهرک آزادی should pass for compound area input")
	}
	if PassesHardFilter(scoreIn, p4, []string{property.StatusAvailable}, DealTypesForIntent(lead.IntentBuy)) {
		t.Errorf("p4 in پونک should fail")
	}
}
