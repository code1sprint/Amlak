package aiusage

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

type SummaryQuery struct {
	HoursAgo  int
	StartDate string
	EndDate   string
	GroupBy   string
	Refresh   bool
}

type TransactionsQuery struct {
	HoursAgo   int
	StartDate  string
	EndDate    string
	Page       int
	PageSize   int
	Model      string
	StatusCode int
	Refresh    bool
}

type Client struct {
	baseURL    string
	httpClient *http.Client
}

func NewClient(baseURL string, timeout time.Duration) *Client {
	base := strings.TrimRight(strings.TrimSpace(baseURL), "/")
	if base == "" {
		return nil
	}
	if timeout <= 0 {
		timeout = 20 * time.Second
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

func (c *Client) GetCredit(ctx context.Context, refresh bool) (json.RawMessage, error) {
	if c == nil || c.baseURL == "" {
		return nil, fmt.Errorf("ai client not configured")
	}
	endpoint := fmt.Sprintf("%s/v1/usage/credit?refresh=%t", c.baseURL, refresh)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, fmt.Errorf("create req: %w", err)
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("ai sidecar get credit: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("read response: %w", err)
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("ai sidecar status %d: %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}

	return json.RawMessage(body), nil
}

func (c *Client) GetSummary(ctx context.Context, q SummaryQuery) (json.RawMessage, error) {
	if c == nil || c.baseURL == "" {
		return nil, fmt.Errorf("ai client not configured")
	}

	params := url.Values{}
	if q.GroupBy != "" {
		params.Set("group_by", q.GroupBy)
	}
	if q.StartDate != "" && q.EndDate != "" {
		params.Set("start_date", q.StartDate)
		params.Set("end_date", q.EndDate)
	} else if q.HoursAgo > 0 {
		params.Set("hours_ago", strconv.Itoa(q.HoursAgo))
	}
	if q.Refresh {
		params.Set("refresh", "true")
	}

	endpoint := fmt.Sprintf("%s/v1/usage/summary?%s", c.baseURL, params.Encode())
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, fmt.Errorf("create req: %w", err)
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("ai sidecar get summary: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("read response: %w", err)
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("ai sidecar status %d: %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}

	return json.RawMessage(body), nil
}

func (c *Client) GetTransactions(ctx context.Context, q TransactionsQuery) (json.RawMessage, error) {
	if c == nil || c.baseURL == "" {
		return nil, fmt.Errorf("ai client not configured")
	}

	params := url.Values{}
	if q.Page <= 0 {
		q.Page = 1
	}
	if q.PageSize <= 0 {
		q.PageSize = 50
	}
	params.Set("page", strconv.Itoa(q.Page))
	params.Set("page_size", strconv.Itoa(q.PageSize))

	if q.StartDate != "" && q.EndDate != "" {
		params.Set("start_date", q.StartDate)
		params.Set("end_date", q.EndDate)
	} else if q.HoursAgo > 0 {
		params.Set("hours_ago", strconv.Itoa(q.HoursAgo))
	}

	if q.Model != "" {
		params.Set("model", q.Model)
	}
	if q.StatusCode > 0 {
		params.Set("status_code", strconv.Itoa(q.StatusCode))
	}
	if q.Refresh {
		params.Set("refresh", "true")
	}

	endpoint := fmt.Sprintf("%s/v1/usage/transactions?%s", c.baseURL, params.Encode())
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, fmt.Errorf("create req: %w", err)
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("ai sidecar get tx: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("read response: %w", err)
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("ai sidecar status %d: %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}

	return json.RawMessage(body), nil
}
