package assistant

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

const DefaultAITimeout = 30 * time.Second

// TurnClient calls the AI sidecar for one assistant turn.
type TurnClient interface {
	Turn(ctx context.Context, req TurnRequest) (*TurnResponse, error)
}

type TurnRequest struct {
	Messages []TurnMessage    `json:"messages"`
	Tools    []ToolDefinition `json:"tools"`
	System   string           `json:"system,omitempty"`
}

type TurnMessage struct {
	Role       string           `json:"role"`
	Content    string           `json:"content,omitempty"`
	ToolCallID string           `json:"toolCallId,omitempty"`
	Name       string           `json:"name,omitempty"`
	ToolCalls  []StoredToolCall `json:"toolCalls,omitempty"`
}

type TurnResponse struct {
	Role      string           `json:"role"`
	Content   string           `json:"content"`
	ToolCalls []StoredToolCall `json:"toolCalls"`
	Model     string           `json:"model"`
	Engine    string           `json:"engine"`
}

type HTTPClient struct {
	baseURL    string
	httpClient *http.Client
}

func NewHTTPAIClient(baseURL string, timeout time.Duration) *HTTPClient {
	base := strings.TrimRight(strings.TrimSpace(baseURL), "/")
	if base == "" {
		return nil
	}
	if timeout <= 0 {
		timeout = DefaultAITimeout
	}
	return &HTTPClient{
		baseURL: base,
		httpClient: &http.Client{
			Timeout: timeout,
		},
	}
}

func (c *HTTPClient) SetAPIKeyResolver(fn func(context.Context) string) {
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

func (c *HTTPClient) Turn(ctx context.Context, req TurnRequest) (*TurnResponse, error) {
	if c == nil || c.baseURL == "" {
		return nil, fmt.Errorf("assistant ai client not configured")
	}
	body, err := json.Marshal(req)
	if err != nil {
		return nil, err
	}
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/v1/assistant/turn", bytes.NewReader(body))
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
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
	if resp.StatusCode >= 300 {
		return nil, fmt.Errorf("ai assistant HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	var parsed TurnResponse
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return nil, fmt.Errorf("ai assistant decode: %w", err)
	}
	return &parsed, nil
}
