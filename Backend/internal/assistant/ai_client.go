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

// AudioClient calls the AI sidecar for speech-to-text (STT) and text-to-speech (TTS).
type AudioClient interface {
	Transcribe(ctx context.Context, audioBase64 string, format string, prompt string) (string, error)
	Synthesize(ctx context.Context, text string, voice string) ([]byte, error)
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

func (c *HTTPClient) Transcribe(ctx context.Context, audioBase64 string, format string, prompt string) (string, error) {
	if c == nil || c.baseURL == "" {
		return "", fmt.Errorf("assistant ai client not configured")
	}
	payload := map[string]string{
		"audioBase64": audioBase64,
		"format":      format,
		"prompt":      prompt,
		"language":    "fa",
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return "", err
	}
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/v1/audio/transcribe", bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	resp, err := c.httpClient.Do(httpReq)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
	if resp.StatusCode >= 300 {
		return "", fmt.Errorf("ai transcribe HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	var res struct {
		Text  string `json:"text"`
		Model string `json:"model"`
	}
	if err := json.Unmarshal(raw, &res); err != nil {
		return "", fmt.Errorf("ai transcribe decode: %w", err)
	}
	return res.Text, nil
}

func (c *HTTPClient) Synthesize(ctx context.Context, text string, voice string) ([]byte, error) {
	if c == nil || c.baseURL == "" {
		return nil, fmt.Errorf("assistant ai client not configured")
	}
	payload := map[string]string{
		"text":           text,
		"voice":          voice,
		"responseFormat": "mp3",
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/v1/audio/speech", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Accept", "audio/mpeg")
	resp, err := c.httpClient.Do(httpReq)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 10<<20))
	if err != nil {
		return nil, err
	}
	if resp.StatusCode >= 300 {
		return nil, fmt.Errorf("ai speech HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(raw)))
	}
	return raw, nil
}
