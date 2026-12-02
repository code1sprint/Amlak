package indexnow

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestSubmit_DisabledNoOp(t *testing.T) {
	c := &Client{}
	if err := c.Submit(context.Background(), []string{"https://amlakepaliz.ir/listings"}); err != nil {
		t.Fatalf("expected nil, got %v", err)
	}
}

func TestSubmit_PostsBody(t *testing.T) {
	var got submitBody
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			t.Fatalf("method %s", r.Method)
		}
		raw, _ := io.ReadAll(r.Body)
		if err := json.Unmarshal(raw, &got); err != nil {
			t.Fatalf("decode: %v", err)
		}
		w.WriteHeader(http.StatusOK)
	}))
	defer srv.Close()

	c := &Client{
		Key:      "test-key-12345678",
		Origin:   "https://amlakepaliz.ir",
		Endpoint: srv.URL,
		HTTP:     srv.Client(),
	}
	err := c.Submit(context.Background(), []string{
		"https://amlakepaliz.ir/listings/lst_abc",
		"https://other.example/x",
		"https://amlakepaliz.ir/listings",
		"https://amlakepaliz.ir/listings/lst_abc",
	})
	if err != nil {
		t.Fatalf("submit: %v", err)
	}
	if got.Host != "amlakepaliz.ir" {
		t.Fatalf("host=%q", got.Host)
	}
	if got.Key != "test-key-12345678" {
		t.Fatalf("key=%q", got.Key)
	}
	if got.KeyLocation != "https://amlakepaliz.ir/test-key-12345678.txt" {
		t.Fatalf("keyLocation=%q", got.KeyLocation)
	}
	if len(got.URLList) != 2 {
		t.Fatalf("urlList=%v", got.URLList)
	}
}

func TestSubmit_Accepts202(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusAccepted)
	}))
	defer srv.Close()

	c := &Client{
		Key:      "test-key-12345678",
		Origin:   "https://amlakepaliz.ir",
		Endpoint: srv.URL,
		HTTP:     srv.Client(),
	}
	if err := c.Submit(context.Background(), []string{"https://amlakepaliz.ir/listings"}); err != nil {
		t.Fatalf("submit: %v", err)
	}
}
