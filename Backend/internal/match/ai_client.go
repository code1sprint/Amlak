package match

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

const (
	EngineRulesV1LLM = "rules_v1+llm"
	DefaultAITimeout = 5 * time.Second
)

// AIConfig controls optional sidecar calls (no OpenRouter key here).
type AIConfig struct {
	BaseURL string
	Enabled bool
	Timeout time.Duration
}

// AIExplainer calls the Python sidecar. Tests may inject a mock.
type AIExplainer interface {
	Explain(ctx context.Context, lead AILeadSummary, candidates []Candidate) (*AIExplainResult, error)
}

type AILeadSummary struct {
	LeadID         string   `json:"leadId"`
	Intent         string   `json:"intent"`
	PreferredAreas []string `json:"preferredAreas"`
	PropertyTypes  []string `json:"propertyTypes"`
	BudgetMin      *float64 `json:"budgetMin,omitempty"`
	BudgetMax      *float64 `json:"budgetMax,omitempty"`
	MortgageMax    *float64 `json:"mortgageMax,omitempty"`
	RentMax        *float64 `json:"rentMax,omitempty"`
	AreaMin        *float64 `json:"areaMin,omitempty"`
	AreaMax        *float64 `json:"areaMax,omitempty"`
	RoomsMin       *int     `json:"roomsMin,omitempty"`
	Notes          string   `json:"notes,omitempty"`
}

type aiExplainRequest struct {
	Lead       AILeadSummary `json:"lead"`
	Candidates []Candidate   `json:"candidates"`
}

type aiExplainedCandidate struct {
	PropertyID string   `json:"propertyId"`
	Reasons    []string `json:"reasons"`
	Cautions   []string `json:"cautions"`
}

type aiExplainResponse struct {
	Candidates []aiExplainedCandidate `json:"candidates"`
	Model      string                 `json:"model"`
	Engine     string                 `json:"engine"`
}

// AIExplainResult is the sidecar payload after a successful call.
type AIExplainResult struct {
	Candidates []aiExplainedCandidate
	Model      string
	Latency    time.Duration
}

// Client talks to the AI sidecar (explain + embeddings). Safe to pass as property.Embedder.
type Client struct {
	baseURL    string
	httpClient *http.Client
}

func NewHTTPAIClient(cfg AIConfig) *Client {
	base := strings.TrimRight(strings.TrimSpace(cfg.BaseURL), "/")
	if base == "" {
		return nil
	}
	timeout := cfg.Timeout
	if timeout <= 0 {
		timeout = DefaultAITimeout
	}
	return &Client{
		baseURL: base,
		httpClient: &http.Client{
			Timeout: timeout,
		},
	}
}

func (c *Client) SetAPIKeyResolver(fn func(context.Context) string) {
	if c == nil || c.httpClient == nil || fn == nil {
		return
	}
	base := c.httpClient.Transport
	if base == nil {
		base = http.DefaultTransport
	}
	c.httpClient.Transport = &apiKeyRoundTripper{base: base, resolve: fn}
}

type apiKeyRoundTripper struct {
	base    http.RoundTripper
	resolve func(context.Context) string
}

func (rt *apiKeyRoundTripper) RoundTrip(req *http.Request) (*http.Response, error) {
	if rt.resolve != nil {
		if key := strings.TrimSpace(rt.resolve(req.Context())); key != "" {
			cloned := req.Clone(req.Context())
			cloned.Header.Set("X-Avalai-Api-Key", key)
			return rt.base.RoundTrip(cloned)
		}
	}
	return rt.base.RoundTrip(req)
}

func (c *Client) Explain(ctx context.Context, lead AILeadSummary, candidates []Candidate) (*AIExplainResult, error) {
	if c == nil || c.baseURL == "" {
		return nil, fmt.Errorf("ai client not configured")
	}
	body, err := json.Marshal(aiExplainRequest{Lead: lead, Candidates: candidates})
	if err != nil {
		return nil, err
	}
	start := time.Now()
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/v1/match/explain", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 300 {
		return nil, fmt.Errorf("ai sidecar HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	var parsed aiExplainResponse
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return nil, fmt.Errorf("ai sidecar decode: %w", err)
	}
	return &AIExplainResult{
		Candidates: parsed.Candidates,
		Model:      parsed.Model,
		Latency:    time.Since(start),
	}, nil
}

type aiEmbedRequest struct {
	Texts []string `json:"texts"`
}

type aiEmbedResponse struct {
	Vectors [][]float64 `json:"vectors"`
	Model   string      `json:"model"`
}

type aiKPIBriefRequest struct {
	KPI    json.RawMessage `json:"kpi"`
	Locale string          `json:"locale"`
}

type aiKPIBriefResponse struct {
	Title  string `json:"title"`
	Body   string `json:"body"`
	Model  string `json:"model"`
	Engine string `json:"engine"`
}

// KPIBrief calls POST /v1/kpi/brief on the AI sidecar.
func (c *Client) KPIBrief(ctx context.Context, kpiJSON []byte) (title, body, model string, err error) {
	if c == nil || c.baseURL == "" {
		return "", "", "", fmt.Errorf("ai client not configured")
	}
	if len(kpiJSON) == 0 {
		return "", "", "", fmt.Errorf("empty kpi payload")
	}
	if !json.Valid(kpiJSON) {
		return "", "", "", fmt.Errorf("kpi payload is not JSON")
	}
	payload, err := json.Marshal(aiKPIBriefRequest{KPI: json.RawMessage(kpiJSON), Locale: "fa"})
	if err != nil {
		return "", "", "", err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/v1/kpi/brief", bytes.NewReader(payload))
	if err != nil {
		return "", "", "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	resp, err := c.httpClient.Do(req)
	if err != nil {
		return "", "", "", err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 300 {
		return "", "", "", fmt.Errorf("ai kpi brief HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	var parsed aiKPIBriefResponse
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return "", "", "", fmt.Errorf("ai kpi brief decode: %w", err)
	}
	if strings.TrimSpace(parsed.Body) == "" {
		return "", "", "", fmt.Errorf("ai kpi brief empty body")
	}
	return parsed.Title, parsed.Body, parsed.Model, nil
}

// Embed implements property.Embedder via POST /v1/embed.
func (c *Client) Embed(ctx context.Context, texts []string) ([][]float64, string, error) {
	if c == nil || c.baseURL == "" {
		return nil, "", fmt.Errorf("ai client not configured")
	}
	if len(texts) == 0 {
		return nil, "", nil
	}
	body, err := json.Marshal(aiEmbedRequest{Texts: texts})
	if err != nil {
		return nil, "", err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/v1/embed", bytes.NewReader(body))
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, "", err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 8<<20))
	if resp.StatusCode >= 300 {
		return nil, "", fmt.Errorf("ai embed HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	var parsed aiEmbedResponse
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return nil, "", fmt.Errorf("ai embed decode: %w", err)
	}
	if len(parsed.Vectors) != len(texts) {
		return nil, "", fmt.Errorf("ai embed length mismatch: got %d want %d", len(parsed.Vectors), len(texts))
	}
	return parsed.Vectors, parsed.Model, nil
}

// ApplyAIExplain reorders/annotates candidates strictly within the hard-filtered set.
// Returns (candidates, true) when AI data was applied without shrinking the ID set;
// otherwise the input unchanged and false.
func ApplyAIExplain(base []Candidate, ai *AIExplainResult) ([]Candidate, bool) {
	if ai == nil || len(base) == 0 {
		return base, false
	}
	merged := MergeAIExplain(base, ai)
	if !sameIDSet(base, merged) {
		return base, false
	}
	return merged, true
}

// MergeAIExplain applies AI order/reasons/cautions but never drops hard-filter IDs.
// Unknown AI IDs are ignored; missing IDs are appended in original rules order.
// Empty or partial AI payloads still return the full base set.
func MergeAIExplain(base []Candidate, ai *AIExplainResult) []Candidate {
	if len(base) == 0 {
		return base
	}
	if ai == nil {
		return append([]Candidate(nil), base...)
	}
	byID := make(map[string]Candidate, len(base))
	for _, c := range base {
		byID[c.PropertyID] = c
	}
	seen := make(map[string]struct{}, len(base))
	out := make([]Candidate, 0, len(base))
	for _, row := range ai.Candidates {
		pid := strings.TrimSpace(row.PropertyID)
		src, ok := byID[pid]
		if !ok {
			continue // never admit IDs outside hard filter
		}
		if _, dup := seen[pid]; dup {
			continue
		}
		seen[pid] = struct{}{}
		if len(row.Reasons) > 0 {
			src.Reasons = append([]string(nil), row.Reasons...)
		}
		if len(row.Cautions) > 0 {
			src.Cautions = append([]string(nil), row.Cautions...)
		}
		out = append(out, src)
	}
	// Preserve any missing hard-filter candidates in original order.
	for _, c := range base {
		if _, ok := seen[c.PropertyID]; ok {
			continue
		}
		out = append(out, c)
	}
	return out
}

func candidateIDSet(candidates []Candidate) map[string]struct{} {
	out := make(map[string]struct{}, len(candidates))
	for _, c := range candidates {
		out[c.PropertyID] = struct{}{}
	}
	return out
}

func sameIDSet(a, b []Candidate) bool {
	if len(a) != len(b) {
		return false
	}
	sa, sb := candidateIDSet(a), candidateIDSet(b)
	if len(sa) != len(sb) {
		return false
	}
	for id := range sa {
		if _, ok := sb[id]; !ok {
			return false
		}
	}
	return true
}
