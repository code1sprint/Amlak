package license

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"
)

var ErrInstanceSuspended = errors.New("instance suspended on control plane")

type HeartbeatPayload struct {
	ActiveUsers               int64   `json:"activeUsers"`
	MaxUsersObserved          int64   `json:"maxUsersObserved"`
	PropertiesCount           int64   `json:"propertiesCount"`
	CustomersCount            int64   `json:"customersCount"`
	SMSSegmentsUsedPeriod     int64   `json:"smsSegmentsUsedPeriod"`
	ChatbotMessagesUsedPeriod int64   `json:"chatbotMessagesUsedPeriod"`
	LastStaffActivityAt       *string `json:"lastStaffActivityAt,omitempty"`
	CRMVersion                string  `json:"crmVersion"`
	Health                    string  `json:"health"`
	TenantID                  string  `json:"tenantId"`
	PeriodHint                string  `json:"periodHint,omitempty"`
}

type ControlClient interface {
	FetchLicense(ctx context.Context) (string, error)
	SendHeartbeat(ctx context.Context, payload HeartbeatPayload) error
}

type httpControlClient struct {
	baseURL     string
	instanceID  string
	instanceKey string
	httpClient  *http.Client
}

func NewControlClient(baseURL, instanceID, instanceKey string) ControlClient {
	return &httpControlClient{
		baseURL:     strings.TrimRight(strings.TrimSpace(baseURL), "/"),
		instanceID:  strings.TrimSpace(instanceID),
		instanceKey: strings.TrimSpace(instanceKey),
		httpClient:  &http.Client{Timeout: 10 * time.Second},
	}
}

func SignHeartbeat(instanceKey, timestamp string, rawBody []byte) string {
	mac := hmac.New(sha256.New, []byte(instanceKey))
	mac.Write([]byte(timestamp + "."))
	mac.Write(rawBody)
	return hex.EncodeToString(mac.Sum(nil))
}

type controlErrorBody struct {
	OK      bool   `json:"ok"`
	Code    string `json:"code"`
	Message string `json:"message"`
}

type licenseResponse struct {
	OK    bool   `json:"ok"`
	Token string `json:"token"`
	Code  string `json:"code"`
}

func (c *httpControlClient) FetchLicense(ctx context.Context) (string, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.baseURL+"/api/v1/control/license", nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("X-Instance-Id", c.instanceID)
	req.Header.Set("Authorization", "Bearer "+c.instanceKey)
	req.Header.Set("Accept", "application/json")

	res, err := c.httpClient.Do(req)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()

	body, err := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if err != nil {
		return "", err
	}

	if res.StatusCode == http.StatusForbidden {
		var errBody controlErrorBody
		_ = json.Unmarshal(body, &errBody)
		if errBody.Code == "INSTANCE_SUSPENDED" {
			return "", ErrInstanceSuspended
		}
		return "", fmt.Errorf("control plane 403: %s", errBody.Code)
	}
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return "", fmt.Errorf("control plane status %d: %s", res.StatusCode, strings.TrimSpace(string(body)))
	}

	var out licenseResponse
	if err := json.Unmarshal(body, &out); err != nil {
		return "", fmt.Errorf("decode license response: %w", err)
	}
	if !out.OK || strings.TrimSpace(out.Token) == "" {
		return "", fmt.Errorf("control plane returned empty token (code=%s)", out.Code)
	}
	return out.Token, nil
}

func (c *httpControlClient) SendHeartbeat(ctx context.Context, payload HeartbeatPayload) error {
	rawBody, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	ts := strconv.FormatInt(time.Now().Unix(), 10)
	sig := SignHeartbeat(c.instanceKey, ts, rawBody)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/api/v1/control/heartbeat", bytes.NewReader(rawBody))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Instance-Id", c.instanceID)
	req.Header.Set("Authorization", "Bearer "+c.instanceKey)
	req.Header.Set("X-Timestamp", ts)
	req.Header.Set("X-Signature", sig)

	res, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()

	if res.StatusCode < 200 || res.StatusCode >= 300 {
		b, _ := io.ReadAll(io.LimitReader(res.Body, 64<<10))
		return fmt.Errorf("heartbeat status %d: %s", res.StatusCode, strings.TrimSpace(string(b)))
	}
	return nil
}
