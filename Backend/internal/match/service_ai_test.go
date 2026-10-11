package match

import (
	"context"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/property"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type memLeadRepo struct {
	l *lead.Lead
}

func (m *memLeadRepo) FindByID(context.Context, string) (*lead.Lead, error) {
	return m.l, nil
}

type memPropRepo struct {
	items []*property.Property
}

func (m *memPropRepo) ListForMatch(context.Context, property.MatchCandidatesQuery) ([]*property.Property, error) {
	return m.items, nil
}

type allowAllPerms struct{}

func (allowAllPerms) HasPermission(context.Context, string, string, string) (bool, error) {
	return true, nil
}

func ctxWithUser(id, role string) context.Context {
	ctx := context.Background()
	ctx = requestctx.WithUserID(ctx, id)
	ctx = requestctx.WithUserRole(ctx, role)
	return ctx
}

func fixtureLeadAndProps() (*lead.Lead, []*property.Property) {
	budgetMin, budgetMax := 10e9, 15e9
	areaMin, areaMax := 90.0, 140.0
	rooms := 2
	l := &lead.Lead{
		ID:                   "lead-1",
		CustomerID:           "cust-1",
		Intent:               lead.IntentBuy,
		Stage:                lead.StageInterested,
		BudgetMin:            &budgetMin,
		BudgetMax:            &budgetMax,
		PropertyTypes:        []string{property.TypeApartment},
		PreferredAreas:       []string{"سعادت‌آباد"},
		AreaMin:              &areaMin,
		AreaMax:              &areaMax,
		RoomsMin:             &rooms,
		AssignedConsultantID: "user-1",
	}
	now := time.Date(2026, 10, 10, 0, 0, 0, 0, time.UTC)
	props := []*property.Property{
		{
			ID: "p-high", Code: "P-1", Title: "A", DealType: property.DealSale,
			Status: property.StatusAvailable, PropertyType: property.TypeApartment,
			Price: 12e9, District: "سعادت‌آباد", City: "تهران", Area: 120, Rooms: 3,
			Images: []string{"x"}, UpdatedAt: now,
		},
		{
			ID: "p-mid", Code: "P-2", Title: "B", DealType: property.DealSale,
			Status: property.StatusAvailable, PropertyType: property.TypeApartment,
			Price: 13e9, District: "سعادت‌آباد", City: "تهران", Area: 110, Rooms: 2,
			UpdatedAt: now.Add(-time.Hour),
		},
		{
			ID: "p-rent", Code: "P-3", Title: "RENT", DealType: property.DealRent,
			Status: property.StatusAvailable, PropertyType: property.TypeApartment,
			Rent: 50, District: "سعادت‌آباد", City: "تهران", Area: 100, Rooms: 2,
			UpdatedAt: now,
		},
	}
	return l, props
}

func TestSuggest_ABIncludeAiSameIDSet(t *testing.T) {
	l, props := fixtureLeadAndProps()
	svc := NewService(&memLeadRepo{l: l}, &memPropRepo{items: props}, allowAllPerms{})
	ConfigureAI(svc, &stubAI{reorder: []string{"p-mid", "p-high"}}, true)

	ctx := ctxWithUser("user-1", "CONSULTANT")
	off := false
	on := true
	base, err := svc.Suggest(ctx, l.ID, SuggestRequest{IncludeAi: &off})
	if err != nil {
		t.Fatal(err)
	}
	withAI, err := svc.Suggest(ctx, l.ID, SuggestRequest{IncludeAi: &on})
	if err != nil {
		t.Fatal(err)
	}
	if base.Meta.Engine != EngineRulesV1 {
		t.Fatalf("baseline engine: %s", base.Meta.Engine)
	}
	if withAI.Meta.Engine != EngineRulesV1LLM {
		t.Fatalf("ai engine: %s", withAI.Meta.Engine)
	}
	if !sameIDSet(base.Candidates, withAI.Candidates) {
		t.Fatalf("hard-filter id set changed\nbase=%v\nai=%v", idsOf(base.Candidates), idsOf(withAI.Candidates))
	}
	// Reorder should put p-mid first when AI succeeds.
	if withAI.Candidates[0].PropertyID != "p-mid" {
		t.Fatalf("expected AI reorder, got %v", idsOf(withAI.Candidates))
	}
	if withAI.Meta.AiLatencyMs == nil {
		t.Fatal("expected aiLatencyMs")
	}
	// Rent must never appear (hard filter).
	for _, c := range withAI.Candidates {
		if c.PropertyID == "p-rent" {
			t.Fatal("RENT leaked into BUY candidates")
		}
	}
}

func TestSuggest_AIFailureFallsBackToRules(t *testing.T) {
	l, props := fixtureLeadAndProps()
	svc := NewService(&memLeadRepo{l: l}, &memPropRepo{items: props}, allowAllPerms{})
	ConfigureAI(svc, &stubAI{fail: true}, true)

	ctx := ctxWithUser("user-1", "CONSULTANT")
	on := true
	res, err := svc.Suggest(ctx, l.ID, SuggestRequest{IncludeAi: &on})
	if err != nil {
		t.Fatal(err)
	}
	if res.Meta.Engine != EngineRulesV1 {
		t.Fatalf("fallback engine want rules_v1 got %s", res.Meta.Engine)
	}
	if res.Meta.AiLatencyMs != nil {
		t.Fatal("fallback must not set aiLatencyMs")
	}
	if len(res.Candidates) == 0 {
		t.Fatal("expected M0 candidates on fallback")
	}
}

type partialAI struct{}

func (partialAI) Explain(_ context.Context, _ AILeadSummary, candidates []Candidate) (*AIExplainResult, error) {
	if len(candidates) == 0 {
		return &AIExplainResult{}, nil
	}
	// Intentionally return only the first ID — merge must keep the rest.
	return &AIExplainResult{
		Candidates: []aiExplainedCandidate{{
			PropertyID: candidates[0].PropertyID,
			Reasons:    []string{"partial"},
		}},
		Model: "partial-stub",
	}, nil
}

func TestSuggest_AIPartialResponseDoesNotDropCandidates(t *testing.T) {
	l, props := fixtureLeadAndProps()
	svc := NewService(&memLeadRepo{l: l}, &memPropRepo{items: props}, allowAllPerms{})
	ConfigureAI(svc, partialAI{}, true)

	ctx := ctxWithUser("user-1", "CONSULTANT")
	off, on := false, true
	base, err := svc.Suggest(ctx, l.ID, SuggestRequest{IncludeAi: &off})
	if err != nil {
		t.Fatal(err)
	}
	withAI, err := svc.Suggest(ctx, l.ID, SuggestRequest{IncludeAi: &on})
	if err != nil {
		t.Fatal(err)
	}
	if !sameIDSet(base.Candidates, withAI.Candidates) {
		t.Fatalf("partial AI dropped IDs\nbase=%v\nai=%v", idsOf(base.Candidates), idsOf(withAI.Candidates))
	}
	if len(withAI.Candidates) < len(base.Candidates) {
		t.Fatal("AI path must never return fewer candidates than rules")
	}
	if withAI.Meta.Engine != EngineRulesV1LLM {
		t.Fatalf("expected llm engine after successful merge, got %s", withAI.Meta.Engine)
	}
}

type emptyAI struct{}

func (emptyAI) Explain(context.Context, AILeadSummary, []Candidate) (*AIExplainResult, error) {
	return &AIExplainResult{Candidates: nil, Model: "empty"}, nil
}

func TestSuggest_EmptyAIResponseDoesNotReplaceWithEmpty(t *testing.T) {
	l, props := fixtureLeadAndProps()
	svc := NewService(&memLeadRepo{l: l}, &memPropRepo{items: props}, allowAllPerms{})
	ConfigureAI(svc, emptyAI{}, true)

	ctx := ctxWithUser("user-1", "CONSULTANT")
	on := true
	res, err := svc.Suggest(ctx, l.ID, SuggestRequest{IncludeAi: &on})
	if err != nil {
		t.Fatal(err)
	}
	if len(res.Candidates) == 0 {
		t.Fatal("empty AI must not wipe rules candidates")
	}
	if res.Meta.Returned != len(res.Candidates) {
		t.Fatalf("returned meta=%d len=%d", res.Meta.Returned, len(res.Candidates))
	}
}
