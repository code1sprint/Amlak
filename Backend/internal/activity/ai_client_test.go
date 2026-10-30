package activity

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestHTTPAIClient_AnalyzeNote_Success(t *testing.T) {
	expectedOutcome := "INTERESTED"
	expectedNote := "مشتری واحد را پسندید و تقاضای بازدید حضوری دارد."
	expectedStage := "INTERESTED"

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			t.Fatalf("expected POST, got %s", r.Method)
		}
		if r.URL.Path != "/v1/activity/analyze-note" {
			t.Fatalf("expected /v1/activity/analyze-note, got %s", r.URL.Path)
		}

		var req AIAnalyzeNoteRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		if req.RawNote == "" {
			http.Error(w, "empty note", http.StatusBadRequest)
			return
		}

		resp := AIAnalyzeNoteResponse{
			Outcome:            expectedOutcome,
			OutcomeNote:        expectedNote,
			SuggestedLeadStage: &expectedStage,
			NextActivity: &AINextActivitySuggestion{
				ShouldSchedule: true,
				Type:           "VISIT",
				Title:          "بازدید حضوری با مشتری",
				SuggestedDays:  2,
			},
			Model:  "test-llm",
			Engine: "activity_outcome_v1",
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(resp)
	}))
	defer srv.Close()

	client := NewHTTPAIClient(srv.URL, 5*time.Second)
	res, err := client.AnalyzeNote(context.Background(), AIAnalyzeNoteRequest{
		ActivityType: "CALL",
		RawNote:      "مشتری خیلی واحد رو پسندید و گفت پس فردا بریم بازدید.",
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if res.Outcome != expectedOutcome {
		t.Errorf("expected outcome %s, got %s", expectedOutcome, res.Outcome)
	}
	if res.OutcomeNote != expectedNote {
		t.Errorf("expected note %s, got %s", expectedNote, res.OutcomeNote)
	}
	if res.NextActivity == nil || !res.NextActivity.ShouldSchedule {
		t.Errorf("expected next activity to be scheduled")
	}
	if res.NextActivity.Type != "VISIT" {
		t.Errorf("expected VISIT, got %s", res.NextActivity.Type)
	}
}

func TestService_AnalyzeNote_NotConfigured(t *testing.T) {
	svc := NewService(nil, nil, nil)
	_, err := svc.AnalyzeNote(context.Background(), AIAnalyzeNoteRequest{
		ActivityType: "CALL",
		RawNote:      "تست",
	})
	if err == nil {
		t.Fatal("expected error when AI client is nil")
	}
}

func TestService_AnalyzeNote_EmptyNote(t *testing.T) {
	svc := NewService(nil, nil, nil)
	svc.SetAIClient(NewHTTPAIClient("http://127.0.0.1:9999", time.Second))
	_, err := svc.AnalyzeNote(context.Background(), AIAnalyzeNoteRequest{
		ActivityType: "CALL",
		RawNote:      "   ",
	})
	if err == nil {
		t.Fatal("expected validation error for empty note")
	}
}
