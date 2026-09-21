package sms

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// ProviderConfig holds sms.ir connection settings (API key is resolved per request).
type ProviderConfig struct {
	BaseURL string
	Timeout time.Duration
}

type Client interface {
	SendVerify(ctx context.Context, apiKey, mobile string, templateID int, params map[string]string) (*VerifyResult, error)
	GetCredit(ctx context.Context, apiKey string) (float64, error)
}

type httpClient struct {
	cfg        ProviderConfig
	httpClient *http.Client
}

type VerifyResult struct {
	MessageID      int64
	Cost           float64
	ProviderStatus int
	ProviderMsg    string
	RawBody        string
}

type apiEnvelope struct {
	Status  int             `json:"status"`
	Message string          `json:"message"`
	Data    json.RawMessage `json:"data"`
}

type verifyData struct {
	MessageID int64   `json:"messageId"`
	Cost      float64 `json:"cost"`
}

func NewClient(cfg ProviderConfig) Client {
	if cfg.BaseURL == "" {
		cfg.BaseURL = DefaultBaseURL
	}
	if cfg.Timeout <= 0 {
		cfg.Timeout = 20 * time.Second
	}
	return &httpClient{
		cfg: cfg,
		httpClient: &http.Client{
			Timeout: cfg.Timeout,
		},
	}
}

func (c *httpClient) SendVerify(ctx context.Context, apiKey, mobile string, templateID int, params map[string]string) (*VerifyResult, error) {
	if apiKey == "" {
		return nil, fmt.Errorf("SMS API key is not configured")
	}
	type param struct {
		Name  string `json:"name"`
		Value string `json:"value"`
	}
	list := make([]param, 0, len(params))
	for k, v := range params {
		list = append(list, param{Name: k, Value: TruncateParam(v, 25)})
	}
	body := map[string]any{
		"mobile":     mobile,
		"templateId": templateID,
		"parameters":  list,
	}
	raw, status, err := c.doJSON(ctx, apiKey, http.MethodPost, "/send/verify", body)
	if err != nil {
		return nil, err
	}
	var env apiEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return &VerifyResult{ProviderStatus: status, ProviderMsg: string(raw), RawBody: string(raw)}, fmt.Errorf("decode sms response: %w", err)
	}
	res := &VerifyResult{
		ProviderStatus: env.Status,
		ProviderMsg:    env.Message,
		RawBody:        string(raw),
	}
	if env.Status != 1 {
		return res, fmt.Errorf("sms.ir status %d: %s", env.Status, env.Message)
	}
	var data verifyData
	if len(env.Data) > 0 {
		_ = json.Unmarshal(env.Data, &data)
		res.MessageID = data.MessageID
		res.Cost = data.Cost
	}
	return res, nil
}

func (c *httpClient) GetCredit(ctx context.Context, apiKey string) (float64, error) {
	if apiKey == "" {
		return 0, fmt.Errorf("SMS API key is not configured")
	}
	raw, _, err := c.doJSON(ctx, apiKey, http.MethodGet, "/credit", nil)
	if err != nil {
		return 0, err
	}
	var env apiEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return 0, fmt.Errorf("decode credit response: %w", err)
	}
	if env.Status != 1 {
		return 0, fmt.Errorf("sms.ir status %d: %s", env.Status, env.Message)
	}
	var credit float64
	if err := json.Unmarshal(env.Data, &credit); err != nil {
		return 0, fmt.Errorf("decode credit data: %w", err)
	}
	return credit, nil
}

func (c *httpClient) doJSON(ctx context.Context, apiKey, method, path string, payload any) ([]byte, int, error) {
	var reader io.Reader
	if payload != nil {
		b, err := json.Marshal(payload)
		if err != nil {
			return nil, 0, err
		}
		reader = bytes.NewReader(b)
	}
	req, err := http.NewRequestWithContext(ctx, method, stringsTrimRightSlash(c.cfg.BaseURL)+path, reader)
	if err != nil {
		return nil, 0, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	req.Header.Set("x-api-key", apiKey)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, 0, err
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return nil, resp.StatusCode, err
	}
	if resp.StatusCode >= 400 {
		return raw, resp.StatusCode, fmt.Errorf("sms.ir HTTP %d: %s", resp.StatusCode, string(raw))
	}
	return raw, resp.StatusCode, nil
}

func stringsTrimRightSlash(s string) string {
	for len(s) > 0 && s[len(s)-1] == '/' {
		s = s[:len(s)-1]
	}
	return s
}
