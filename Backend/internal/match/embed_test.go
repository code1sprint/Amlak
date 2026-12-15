package match

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/property"
)

func TestCosineSimilarity_Identical(t *testing.T) {
	v := []float64{1, 0, 0}
	if got := CosineSimilarity(v, v); got < 0.999 {
		t.Fatalf("identical cosine=%v", got)
	}
}

func TestCosineSimilarity_Orthogonal(t *testing.T) {
	a := []float64{1, 0}
	b := []float64{0, 1}
	if got := CosineSimilarity(a, b); got > 1e-9 {
		t.Fatalf("orthogonal cosine=%v", got)
	}
}

func TestApplyEmbedBonus_ImprovesSemanticRank(t *testing.T) {
	baseScore := ScoreResult{Score: 40, Reasons: []string{"نوع آپارتمان"}}
	pUnrelated := &property.Property{
		ID: "p-unrelated", UpdatedAt: time.Now().UTC(),
		Embedding: []float64{0, 1, 0},
	}
	pSemantic := &property.Property{
		ID: "p-semantic", UpdatedAt: time.Now().UTC().Add(-time.Hour),
		Embedding: []float64{1, 0, 0},
	}
	rows := []scoredRow{
		{p: pUnrelated, res: baseScore},
		{p: pSemantic, res: baseScore},
	}
	leadVec := []float64{1, 0, 0}
	out, applied := ApplyEmbedBonus(rows, leadVec)
	if !applied {
		t.Fatal("expected bonus applied")
	}
	byID := map[string]int{}
	for _, r := range out {
		byID[r.p.ID] = r.res.Score
	}
	if byID["p-semantic"] <= byID["p-unrelated"] {
		t.Fatalf("semantic should outscore unrelated: %v", byID)
	}
}

func TestApplyEmbedBonus_DoesNotAdmitNewIDs(t *testing.T) {
	rows := []scoredRow{
		{p: &property.Property{ID: "a", Embedding: []float64{1, 0}}, res: ScoreResult{Score: 10}},
		{p: &property.Property{ID: "b", Embedding: []float64{0, 1}}, res: ScoreResult{Score: 10}},
	}
	out, _ := ApplyEmbedBonus(rows, []float64{1, 0})
	if len(out) != 2 || out[0].p.ID != "a" || out[1].p.ID != "b" {
		t.Fatalf("id set/order changed: %#v", out)
	}
}

func TestSuggest_EmbedBonusKeepsHardFilterIDSet(t *testing.T) {
	l, props := fixtureLeadAndProps()
	props[0].Embedding = []float64{1, 0, 0}
	props[0].PublicNotes = "نورگیر نوساز نزدیک مترو"
	props[1].Embedding = []float64{0.2, 0.8, 0}
	props[1].PublicNotes = "ساده"
	l.Notes = "نورگیر، نوساز، نزدیک مترو"

	svc := NewService(&memLeadRepo{l: l}, &memPropRepo{items: props}, allowAllPerms{})
	ConfigureEmbedder(svc, stubEmbedder{vec: []float64{1, 0, 0}})

	ctx := ctxWithUser("user-1", "CONSULTANT")
	off := false
	base, err := svc.Suggest(ctx, l.ID, SuggestRequest{IncludeAi: &off})
	if err != nil {
		t.Fatal(err)
	}
	if !base.Meta.EmbedBonusApplied {
		t.Fatal("expected embedBonusApplied")
	}
	for _, c := range base.Candidates {
		if c.PropertyID == "p-rent" {
			t.Fatal("RENT must not enter via embed bonus")
		}
	}
	ids := candidateIDSet(base.Candidates)
	if _, ok := ids["p-high"]; !ok {
		t.Fatal("hard-filter candidate missing")
	}
}

type stubEmbedder struct {
	vec []float64
}

func (s stubEmbedder) Embed(context.Context, []string) ([][]float64, string, error) {
	return [][]float64{append([]float64(nil), s.vec...)}, "stub-embed", nil
}

func TestBuildLeadEmbedText_IncludesNotes(t *testing.T) {
	l := &lead.Lead{Intent: lead.IntentBuy, Notes: "نزدیک مترو", PreferredAreas: []string{"ونک"}}
	text := BuildLeadEmbedText(l)
	if !strings.Contains(text, "مترو") || !strings.Contains(text, "ونک") {
		t.Fatalf("lead text: %q", text)
	}
}

func TestBuildLeadEmbedText_PersianLabels(t *testing.T) {
	rooms := 2
	minArea := 100.0
	maxArea := 200.0
	l := &lead.Lead{
		Intent:         lead.IntentBuy,
		PreferredAreas: []string{"حافظ", "کارشناسان"},
		PropertyTypes:  []string{property.TypeOldBuilding, property.TypeVilla, property.TypeCommercialResidential, property.TypeIndustrial},
		RoomsMin:       &rooms,
		AreaMin:        &minArea,
		AreaMax:        &maxArea,
		Notes:          "سند تک برگ",
	}
	text := BuildLeadEmbedText(l)
	for _, want := range []string{"خرید", "حافظ", "کارشناسان", "کلنگی", "ویلایی", "تجاری مسکونی", "صنعتی", "حداقل 2 خواب", "متراژ 100 تا 200", "سند تک برگ"} {
		if !strings.Contains(text, want) {
			t.Fatalf("expected text to contain %q, got: %s", want, text)
		}
	}
	// Verify raw English tokens are not in embed text
	for _, forbidden := range []string{"BUY", "OLD_BUILDING", "VILLA", "COMMERCIAL_RESIDENTIAL", "INDUSTRIAL"} {
		if strings.Contains(text, forbidden) {
			t.Fatalf("expected text NOT to contain raw English %q, got: %s", forbidden, text)
		}
	}
}

type failEmbedder struct{}

func (failEmbedder) Embed(context.Context, []string) ([][]float64, string, error) {
	return nil, "", context.DeadlineExceeded
}

func TestSuggest_EmbedFlakeSameReturnedIDSet(t *testing.T) {
	// Many equal-score hard-filter hits; limit=2. Embed success must not change which IDs
	// make the cut versus embed failure (truncate happens before embed bonus).
	budgetMin, budgetMax := 10e9, 15e9
	l := &lead.Lead{
		ID: "lead-embed-flake", CustomerID: "c1", Intent: lead.IntentBuy,
		Stage: lead.StageInterested, BudgetMin: &budgetMin, BudgetMax: &budgetMax,
		PropertyTypes: []string{property.TypeApartment}, PreferredAreas: []string{"سعادت‌آباد"},
		AssignedConsultantID: "user-1",
	}
	now := time.Date(2026, 10, 10, 0, 0, 0, 0, time.UTC)
	var props []*property.Property
	for i := 0; i < 5; i++ {
		id := string(rune('a' + i))
		props = append(props, &property.Property{
			ID: "p-" + id, Code: "P-" + id, Title: id,
			DealType: property.DealSale, Status: property.StatusAvailable,
			PropertyType: property.TypeApartment, Price: 12e9,
			District: "سعادت‌آباد", City: "تهران", Area: 100, Rooms: 2,
			UpdatedAt: now.Add(-time.Duration(i) * time.Hour),
			Embedding: []float64{float64(i), 1, 0},
		})
	}
	limit := 2
	off := false
	ctx := ctxWithUser("user-1", "CONSULTANT")

	svcFail := NewService(&memLeadRepo{l: l}, &memPropRepo{items: props}, allowAllPerms{})
	ConfigureEmbedder(svcFail, failEmbedder{})
	failRes, err := svcFail.Suggest(ctx, l.ID, SuggestRequest{Limit: &limit, IncludeAi: &off})
	if err != nil {
		t.Fatal(err)
	}

	svcOK := NewService(&memLeadRepo{l: l}, &memPropRepo{items: props}, allowAllPerms{})
	ConfigureEmbedder(svcOK, stubEmbedder{vec: []float64{4, 1, 0}})
	okRes, err := svcOK.Suggest(ctx, l.ID, SuggestRequest{Limit: &limit, IncludeAi: &off})
	if err != nil {
		t.Fatal(err)
	}
	if !sameIDSet(failRes.Candidates, okRes.Candidates) {
		t.Fatalf("embed flake changed returned IDs\nfail=%v\nok=%v",
			idsOf(failRes.Candidates), idsOf(okRes.Candidates))
	}
	if failRes.Meta.EmbedBonusApplied {
		t.Fatal("fail embedder must not set embedBonusApplied")
	}
	if !okRes.Meta.EmbedBonusApplied {
		t.Fatal("ok embedder should apply bonus within top-N")
	}
}
