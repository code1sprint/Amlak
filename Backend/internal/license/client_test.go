package license

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestFetchLicense_Success(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/api/v1/control/license" {
			t.Fatalf("unexpected path: %s", r.URL.Path)
		}
		if r.Header.Get("X-Instance-Id") != "inst_1" {
			t.Fatalf("missing X-Instance-Id: %q", r.Header.Get("X-Instance-Id"))
		}
		if r.Header.Get("Authorization") != "Bearer key_123" {
			t.Fatalf("missing Bearer auth: %q", r.Header.Get("Authorization"))
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"ok":true,"token":"jwt-abc"}`))
	}))
	defer srv.Close()

	client := NewControlClient(srv.URL, "inst_1", "key_123")
	tok, err := client.FetchLicense(context.Background())
	if err != nil {
		t.Fatalf("FetchLicense failed: %v", err)
	}
	if tok != "jwt-abc" {
		t.Fatalf("got %q, want jwt-abc", tok)
	}
}

func TestFetchLicense_Suspended403(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusForbidden)
		_, _ = w.Write([]byte(`{"ok":false,"code":"INSTANCE_SUSPENDED","message":"suspended"}`))
	}))
	defer srv.Close()

	client := NewControlClient(srv.URL, "inst_1", "key_123")
	_, err := client.FetchLicense(context.Background())
	if !errors.Is(err, ErrInstanceSuspended) {
		t.Fatalf("got err %v, want ErrInstanceSuspended", err)
	}
}

func TestSendHeartbeat_HMACSignature(t *testing.T) {
	var gotTS, gotSig string
	var gotBody []byte
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/api/v1/control/heartbeat" {
			t.Fatalf("unexpected path: %s", r.URL.Path)
		}
		gotTS = r.Header.Get("X-Timestamp")
		gotSig = r.Header.Get("X-Signature")
		gotBody, _ = io.ReadAll(r.Body)
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"ok":true}`))
	}))
	defer srv.Close()

	client := NewControlClient(srv.URL, "inst_1", "my-secret-key")
	lastAct := "2026-12-16T12:00:00Z"
	err := client.SendHeartbeat(context.Background(), HeartbeatPayload{
		ActiveUsers:               4,
		MaxUsersObserved:          5,
		PropertiesCount:           120,
		CustomersCount:            80,
		SMSSegmentsUsedPeriod:     450,
		ChatbotMessagesUsedPeriod: 20,
		LastStaffActivityAt:       &lastAct,
		CRMVersion:                "1.0.0",
		Health:                    "ok",
		TenantID:                  "tenant_1",
	})
	if err != nil {
		t.Fatalf("SendHeartbeat failed: %v", err)
	}

	mac := hmac.New(sha256.New, []byte("my-secret-key"))
	mac.Write([]byte(gotTS + "." + string(gotBody)))
	expectedSig := hex.EncodeToString(mac.Sum(nil))
	if gotSig != expectedSig {
		t.Fatalf("signature mismatch: got %s, want %s", gotSig, expectedSig)
	}

	var parsed HeartbeatPayload
	if err := json.Unmarshal(gotBody, &parsed); err != nil {
		t.Fatalf("invalid JSON body: %v", err)
	}
	if parsed.TenantID != "tenant_1" || parsed.SMSSegmentsUsedPeriod != 450 {
		t.Fatalf("unexpected parsed payload: %+v", parsed)
	}
}
