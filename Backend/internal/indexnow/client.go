// Package indexnow notifies IndexNow-compatible engines when public URLs change.
// Google Search does not consume IndexNow; discovery for Google remains sitemap/crawl.
package indexnow

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"go.uber.org/zap"
)

const defaultEndpoint = "https://api.indexnow.org/indexnow"

// Client submits URL change notifications to IndexNow.
type Client struct {
	Key      string
	Origin   string // e.g. https://amlakepaliz.ir
	Endpoint string
	HTTP     *http.Client
	Log      *zap.Logger
}

type submitBody struct {
	Host        string   `json:"host"`
	Key         string   `json:"key"`
	KeyLocation string   `json:"keyLocation"`
	URLList     []string `json:"urlList"`
}

// Enabled reports whether submissions will be attempted.
func (c *Client) Enabled() bool {
	if c == nil {
		return false
	}
	return strings.TrimSpace(c.Key) != "" && strings.TrimSpace(c.Origin) != ""
}

// KeyLocation is the public verification file URL on the marketing host.
func (c *Client) KeyLocation() string {
	origin := strings.TrimRight(strings.TrimSpace(c.Origin), "/")
	key := strings.TrimSpace(c.Key)
	if origin == "" || key == "" {
		return ""
	}
	return origin + "/" + key + ".txt"
}

// Submit posts urlList to IndexNow. Empty/disabled clients are a no-op.
func (c *Client) Submit(ctx context.Context, urls []string) error {
	if !c.Enabled() {
		return nil
	}
	cleaned := uniqueSameHostURLs(c.Origin, urls)
	if len(cleaned) == 0 {
		return nil
	}

	host, err := hostFromOrigin(c.Origin)
	if err != nil {
		return err
	}

	endpoint := strings.TrimSpace(c.Endpoint)
	if endpoint == "" {
		endpoint = defaultEndpoint
	}

	body := submitBody{
		Host:        host,
		Key:         strings.TrimSpace(c.Key),
		KeyLocation: c.KeyLocation(),
		URLList:     cleaned,
	}
	raw, err := json.Marshal(body)
	if err != nil {
		return err
	}

	httpClient := c.HTTP
	if httpClient == nil {
		httpClient = &http.Client{Timeout: 12 * time.Second}
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(raw))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json; charset=utf-8")

	res, err := httpClient.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	respBody, _ := io.ReadAll(io.LimitReader(res.Body, 4096))

	// 200 = accepted, 202 = key verification pending (first submit).
	if res.StatusCode != http.StatusOK && res.StatusCode != http.StatusAccepted {
		return fmt.Errorf("indexnow status %d: %s", res.StatusCode, strings.TrimSpace(string(respBody)))
	}
	return nil
}

// SubmitAsync runs Submit in a background goroutine; never blocks the caller.
func (c *Client) SubmitAsync(urls []string) {
	if !c.Enabled() || len(urls) == 0 {
		return
	}
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
		defer cancel()
		if err := c.Submit(ctx, urls); err != nil && c.Log != nil {
			c.Log.Warn("indexnow submit failed", zap.Error(err), zap.Int("urls", len(urls)))
		} else if c.Log != nil {
			c.Log.Debug("indexnow submit ok", zap.Int("urls", len(urls)))
		}
	}()
}

func hostFromOrigin(origin string) (string, error) {
	u, err := url.Parse(strings.TrimSpace(origin))
	if err != nil || u.Host == "" {
		return "", fmt.Errorf("invalid PUBLIC_SITE_ORIGIN")
	}
	return u.Host, nil
}

func uniqueSameHostURLs(origin string, urls []string) []string {
	base, err := url.Parse(strings.TrimRight(strings.TrimSpace(origin), "/"))
	if err != nil || base.Host == "" {
		return nil
	}
	seen := map[string]struct{}{}
	out := make([]string, 0, len(urls))
	for _, raw := range urls {
		raw = strings.TrimSpace(raw)
		if raw == "" {
			continue
		}
		u, err := url.Parse(raw)
		if err != nil || u.Scheme == "" || u.Host == "" {
			continue
		}
		if !strings.EqualFold(u.Host, base.Host) {
			continue
		}
		canon := u.String()
		if _, ok := seen[canon]; ok {
			continue
		}
		seen[canon] = struct{}{}
		out = append(out, canon)
	}
	return out
}
