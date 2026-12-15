package activity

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

type AIClient interface {
	AnalyzeNote(ctx context.Context, req AIAnalyzeNoteRequest) (*AIAnalyzeNoteResponse, error)
	PrioritizeWorkbench(ctx context.Context, req AIWorkbenchPrioritizeRequest) (*AIWorkbenchPrioritizeResponse, error)
	PreCallBriefing(ctx context.Context, req AIPreCallBriefingRequest) (*AIPreCallBriefingResponse, error)
}

type HTTPAIClient struct {
	baseURL    string
	httpClient *http.Client
}

func NewHTTPAIClient(baseURL string, timeout time.Duration) *HTTPAIClient {
	base := strings.TrimRight(strings.TrimSpace(baseURL), "/")
	if base == "" {
		return nil
	}
	if timeout <= 0 {
		timeout = 30 * time.Second
	}
	return &HTTPAIClient{
		baseURL: base,
		httpClient: &http.Client{
			Timeout: timeout,
		},
	}
}

func (c *HTTPAIClient) SetAPIKeyResolver(fn func(context.Context) string) {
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

func (c *HTTPAIClient) AnalyzeNote(ctx context.Context, req AIAnalyzeNoteRequest) (*AIAnalyzeNoteResponse, error) {
	if c == nil || c.baseURL == "" {
		return nil, fmt.Errorf("ai client not configured")
	}
	body, err := json.Marshal(req)
	if err != nil {
		return nil, err
	}
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/v1/activity/analyze-note", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Accept", "application/json")
	resp, err := c.httpClient.Do(httpReq)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 300 {
		return nil, fmt.Errorf("ai activity analyze HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	var res AIAnalyzeNoteResponse
	if err := json.Unmarshal(raw, &res); err != nil {
		return nil, fmt.Errorf("ai activity analyze decode: %w", err)
	}
	return &res, nil
}



func (c *HTTPAIClient) PrioritizeWorkbench(ctx context.Context, req AIWorkbenchPrioritizeRequest) (*AIWorkbenchPrioritizeResponse, error) {
	if c == nil || c.baseURL == "" {
		return nil, fmt.Errorf("ai client not configured")
	}
	body, err := json.Marshal(req)
	if err != nil {
		return nil, err
	}
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/v1/activity/prioritize-workbench", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Accept", "application/json")
	resp, err := c.httpClient.Do(httpReq)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 300 {
		return nil, fmt.Errorf("ai workbench prioritize HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	var res AIWorkbenchPrioritizeResponse
	if err := json.Unmarshal(raw, &res); err != nil {
		return nil, fmt.Errorf("ai workbench prioritize decode: %w", err)
	}
	return &res, nil
}

func (c *HTTPAIClient) PreCallBriefing(ctx context.Context, req AIPreCallBriefingRequest) (*AIPreCallBriefingResponse, error) {
	if c == nil || c.baseURL == "" {
		return nil, fmt.Errorf("ai client not configured")
	}
	body, err := json.Marshal(req)
	if err != nil {
		return nil, err
	}
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/v1/activity/pre-call-briefing", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Accept", "application/json")
	resp, err := c.httpClient.Do(httpReq)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 300 {
		return nil, fmt.Errorf("ai pre-call briefing HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	var res AIPreCallBriefingResponse
	if err := json.Unmarshal(raw, &res); err != nil {
		return nil, fmt.Errorf("ai pre-call briefing decode: %w", err)
	}
	return &res, nil
}




