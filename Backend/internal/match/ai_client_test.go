package match

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestApplyAIExplain_PreservesIDSetAndReorders(t *testing.T) {
	base := []Candidate{
		{PropertyID: "a", Score: 90, Reasons: []string{"r-a"}},
		{PropertyID: "b", Score: 80, Reasons: []string{"r-b"}},
		{PropertyID: "c", Score: 70, Reasons: []string{"r-c"}},
	}
	ai := &AIExplainResult{
		Candidates: []aiExplainedCandidate{
			{PropertyID: "c", Reasons: []string{"ai-c"}, Cautions: []string{"لب مرز"}},
			{PropertyID: "EXTRA", Reasons: []string{"drop"}},
			{PropertyID: "a", Reasons: []string{"ai-a"}},
		},
	}
	out, ok := ApplyAIExplain(base, ai)
	if !ok {
		t.Fatal("expected apply ok")
	}
	if !sameIDSet(base, out) {
		t.Fatalf("id set changed: %#v", out)
	}
	if out[0].PropertyID != "c" || out[1].PropertyID != "a" || out[2].PropertyID != "b" {
		t.Fatalf("unexpected order: %#v", idsOf(out))
	}
	if out[0].Cautions[0] != "لب مرز" {
		t.Fatalf("cautions: %#v", out[0].Cautions)
	}
	if out[1].Reasons[0] != "ai-a" {
		t.Fatalf("reasons: %#v", out[1].Reasons)
	}
}

func TestApplyAIExplain_RejectsSizeMismatch(t *testing.T) {
	// Defensive: if Apply somehow dropped an ID without appending, return false.
	// Current impl always appends missing — this asserts set equality helper.
	base := []Candidate{{PropertyID: "a"}, {PropertyID: "b"}}
	other := []Candidate{{PropertyID: "a"}}
	if sameIDSet(base, other) {
		t.Fatal("different sizes must not be equal")
	}
}

func TestMergeAIExplain_EmptyAIKeepsFullSet(t *testing.T) {
	base := []Candidate{
		{PropertyID: "a", Score: 90, Reasons: []string{"r-a"}},
		{PropertyID: "b", Score: 80, Reasons: []string{"r-b"}},
	}
	out := MergeAIExplain(base, &AIExplainResult{Candidates: nil})
	if !sameIDSet(base, out) {
		t.Fatalf("empty AI shrunk set: %#v", idsOf(out))
	}
	if out[0].PropertyID != "a" || out[1].PropertyID != "b" {
		t.Fatalf("expected original order, got %v", idsOf(out))
	}
}

func TestMergeAIExplain_PartialAIKeepsMissingIDs(t *testing.T) {
	base := []Candidate{
		{PropertyID: "a", Score: 90, Reasons: []string{"r-a"}},
		{PropertyID: "b", Score: 80, Reasons: []string{"r-b"}},
		{PropertyID: "c", Score: 70, Reasons: []string{"r-c"}},
	}
	out := MergeAIExplain(base, &AIExplainResult{
		Candidates: []aiExplainedCandidate{
			{PropertyID: "b", Reasons: []string{"ai-b"}},
		},
	})
	if !sameIDSet(base, out) {
		t.Fatalf("partial AI shrunk set: %#v", idsOf(out))
	}
	if out[0].PropertyID != "b" || out[1].PropertyID != "a" || out[2].PropertyID != "c" {
		t.Fatalf("unexpected order: %v", idsOf(out))
	}
	if out[0].Reasons[0] != "ai-b" {
		t.Fatalf("reasons not applied: %#v", out[0].Reasons)
	}
}

func TestApplyAIExplain_EmptyResponseStillOk(t *testing.T) {
	base := []Candidate{{PropertyID: "a"}, {PropertyID: "b"}}
	out, ok := ApplyAIExplain(base, &AIExplainResult{})
	if !ok {
		t.Fatal("empty AI must still apply (full set preserved)")
	}
	if !sameIDSet(base, out) {
		t.Fatalf("id set changed: %v", idsOf(out))
	}
}

func TestShouldCallAI(t *testing.T) {
	tr, fa := true, false
	cases := []struct {
		cfg, env bool
		inc      *bool
		want     bool
	}{
		{false, true, &tr, false},
		{true, false, &tr, true},
		{true, true, &fa, false},
		{true, true, nil, true},
		{true, false, nil, false},
	}
	for i, c := range cases {
		if got := shouldCallAI(c.cfg, c.env, c.inc); got != c.want {
			t.Fatalf("case %d: got %v want %v", i, got, c.want)
		}
	}
}

type stubAI struct {
	delay   time.Duration
	fail    bool
	reorder []string
}

func (s *stubAI) Explain(ctx context.Context, _ AILeadSummary, candidates []Candidate) (*AIExplainResult, error) {
	if s.delay > 0 {
		select {
		case <-time.After(s.delay):
		case <-ctx.Done():
			return nil, ctx.Err()
		}
	}
	if s.fail {
		return nil, context.DeadlineExceeded
	}
	start := time.Now()
	rows := make([]aiExplainedCandidate, 0, len(candidates))
	order := s.reorder
	if len(order) == 0 {
		for _, c := range candidates {
			order = append(order, c.PropertyID)
		}
	}
	for _, id := range order {
		rows = append(rows, aiExplainedCandidate{
			PropertyID: id,
			Reasons:    []string{"ai"},
			Cautions:   []string{"احتیاط"},
		})
	}
	return &AIExplainResult{Candidates: rows, Model: "stub", Latency: time.Since(start)}, nil
}

func TestHTTPClient_TimeoutFallbackPath(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		time.Sleep(200 * time.Millisecond)
		_ = json.NewEncoder(w).Encode(aiExplainResponse{Candidates: nil})
	}))
	defer srv.Close()

	client := NewHTTPAIClient(AIConfig{BaseURL: srv.URL, Timeout: 50 * time.Millisecond})
	_, err := client.Explain(context.Background(), AILeadSummary{LeadID: "l1"}, []Candidate{{PropertyID: "p1"}})
	if err == nil {
		t.Fatal("expected timeout error")
	}
}

func TestHTTPClient_Success(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_ = json.NewEncoder(w).Encode(aiExplainResponse{
			Candidates: []aiExplainedCandidate{{PropertyID: "p1", Reasons: []string{"خوب"}}},
			Model:      "test-model",
		})
	}))
	defer srv.Close()

	client := NewHTTPAIClient(AIConfig{BaseURL: srv.URL, Timeout: time.Second})
	res, err := client.Explain(context.Background(), AILeadSummary{LeadID: "l1"}, []Candidate{{PropertyID: "p1"}})
	if err != nil {
		t.Fatal(err)
	}
	if res.Model != "test-model" || len(res.Candidates) != 1 {
		t.Fatalf("unexpected: %#v", res)
	}
}

func TestHTTPClient_KPIBrief(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v1/kpi/brief" {
			t.Fatalf("path %s", r.URL.Path)
		}
		_ = json.NewEncoder(w).Encode(aiKPIBriefResponse{
			Title:  "بریف",
			Body:   "متن مدیریتی",
			Model:  "test-model",
			Engine: "llm_v1",
		})
	}))
	defer srv.Close()

	client := NewHTTPAIClient(AIConfig{BaseURL: srv.URL, Timeout: time.Second})
	title, body, model, err := client.KPIBrief(context.Background(), []byte(`{"scope":"org"}`))
	if err != nil {
		t.Fatal(err)
	}
	if title != "بریف" || body != "متن مدیریتی" || model != "test-model" {
		t.Fatalf("got %q %q %q", title, body, model)
	}
}

func idsOf(cs []Candidate) []string {
	out := make([]string, len(cs))
	for i, c := range cs {
		out[i] = c.PropertyID
	}
	return out
}
