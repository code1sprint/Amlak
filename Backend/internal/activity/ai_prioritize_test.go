package activity

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestHTTPAIClient_PrioritizeWorkbench_Success(t *testing.T) {
	expectedSummary := "برنامه کاری امروز شما با ۳ فعالیت حساس تنظیم شد."

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			t.Fatalf("expected POST, got %s", r.Method)
		}
		if r.URL.Path != "/v1/activity/prioritize-workbench" {
			t.Fatalf("expected /v1/activity/prioritize-workbench, got %s", r.URL.Path)
		}

		var req AIWorkbenchPrioritizeRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		if len(req.Activities) == 0 {
			http.Error(w, "empty activities", http.StatusBadRequest)
			return
		}

		resp := AIWorkbenchPrioritizeResponse{
			Summary: expectedSummary,
			PrioritizedActivities: []AIPrioritizedActivityItem{
				{
					ActivityID:        req.Activities[0].ID,
					Priority:          "CRITICAL",
					Score:             95,
					Reason:            "مذاکره قرارداد ملک",
					SuggestedAction:   "تماس فوری",
					SuggestedTimeSlot: "۱۰:۰۰ - ۱۱:۰۰",
				},
			},
			DailyTimeline: []AIDailyTimelineBlock{
				{
					TimeSlot:         "۱۰:۰۰ - ۱۲:۰۰",
					Title:            "تماس‌های اولویت‌دار",
					ActivityIDs:      []string{req.Activities[0].ID},
					FocusDescription: "پیگیری قرارداد",
				},
			},
			Model:  "test-llm",
			Engine: "workbench_prioritize_v1",
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(resp)
	}))
	defer srv.Close()

	client := NewHTTPAIClient(srv.URL, 5*time.Second)
	res, err := client.PrioritizeWorkbench(context.Background(), AIWorkbenchPrioritizeRequest{
		ConsultantName: "soheil@example.com",
		Activities: []AIActivityItemIn{
			{
				ID:          "act-101",
				Type:        "CALL",
				Title:       "جلسه قرارداد",
				ScheduledAt: time.Now().Format(time.RFC3339),
				LeadStage:   "NEGOTIATION",
			},
		},
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if res.Summary != expectedSummary {
		t.Errorf("expected summary %s, got %s", expectedSummary, res.Summary)
	}
	if len(res.PrioritizedActivities) != 1 {
		t.Fatalf("expected 1 prioritized activity, got %d", len(res.PrioritizedActivities))
	}
	if res.PrioritizedActivities[0].Priority != "CRITICAL" {
		t.Errorf("expected CRITICAL priority, got %s", res.PrioritizedActivities[0].Priority)
	}
	if len(res.DailyTimeline) != 1 {
		t.Errorf("expected 1 timeline block, got %d", len(res.DailyTimeline))
	}
}

func TestService_PrioritizeWorkbench_NilAI(t *testing.T) {
	svc := NewService(nil, nil, nil)
	_, err := svc.PrioritizeWorkbench(context.Background(), "user-1")
	if err == nil {
		t.Fatal("expected error when AI client is nil")
	}
}
