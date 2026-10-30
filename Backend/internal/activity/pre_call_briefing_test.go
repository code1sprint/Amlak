package activity

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/agency"
	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/match"
	"github.com/soheil/amlak/backend/internal/property"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type mockActivityRepo struct {
	activities map[string]*Activity
}

func (m *mockActivityRepo) EnsureIndexes(ctx context.Context) error { return nil }
func (m *mockActivityRepo) Create(ctx context.Context, a *Activity) error {
	m.activities[a.ID] = a
	return nil
}
func (m *mockActivityRepo) FindByID(ctx context.Context, id string) (*Activity, error) {
	a, ok := m.activities[id]
	if !ok {
		return nil, errormap.ErrNotFound
	}
	return a, nil
}
func (m *mockActivityRepo) Update(ctx context.Context, a *Activity) error {
	m.activities[a.ID] = a
	return nil
}
func (m *mockActivityRepo) Delete(ctx context.Context, id string) error {
	delete(m.activities, id)
	return nil
}
func (m *mockActivityRepo) List(ctx context.Context, q ListActivitiesQuery) ([]*Activity, int64, error) {
	var out []*Activity
	for _, a := range m.activities {
		if q.CustomerID != "" && a.CustomerID != q.CustomerID {
			continue
		}
		out = append(out, a)
	}
	return out, int64(len(out)), nil
}
func (m *mockActivityRepo) ListSABusy(ctx context.Context, from, to time.Time, excludeID string) ([]*Activity, error) {
	return nil, nil
}
func (m *mockActivityRepo) ListPendingOverdue(ctx context.Context, now time.Time, limit int) ([]*Activity, error) {
	return nil, nil
}
func (m *mockActivityRepo) ListPendingSoon(ctx context.Context, from, to time.Time, limit int) ([]*Activity, error) {
	return nil, nil
}

type mockCustomerLookup struct {
	customer *customer.CustomerResponse
}

func (m *mockCustomerLookup) GetOwnerContact(ctx context.Context, id string) (name, mobile, assignedConsultantID string, err error) {
	if m.customer != nil {
		return m.customer.Name, m.customer.Mobile, m.customer.AssignedConsultantID, nil
	}
	return "مشتری تستی", "09121112233", "user-1", nil
}

func (m *mockCustomerLookup) GetByID(ctx context.Context, id string) (*customer.CustomerResponse, error) {
	return m.customer, nil
}

type mockLeadLookup struct {
	lead *lead.LeadResponse
}

func (m *mockLeadLookup) GetByID(ctx context.Context, id string) (*lead.LeadResponse, error) {
	return m.lead, nil
}
func (m *mockLeadLookup) SetFirstEffectiveContactIfEmpty(ctx context.Context, id string, at time.Time) error {
	return nil
}
func (m *mockLeadLookup) SetFirstVisitIfEmpty(ctx context.Context, id string, at time.Time) error {
	return nil
}

type mockMatchLookup struct {
	candidates []match.Candidate
}

func (m *mockMatchLookup) Suggest(ctx context.Context, leadID string, req match.SuggestRequest) (*match.SuggestResponse, error) {
	return &match.SuggestResponse{
		Candidates: m.candidates,
	}, nil
}

type mockPropertyLookup struct {
	props map[string]*property.PropertyResponse
}

func (m *mockPropertyLookup) GetByID(ctx context.Context, id string) (*property.PropertyResponse, error) {
	if p, ok := m.props[id]; ok {
		return p, nil
	}
	return nil, nil
}

type mockAgencyLookup struct {
	agency *agency.AgencyResponse
}

func (m *mockAgencyLookup) Get(ctx context.Context) (*agency.AgencyResponse, error) {
	return m.agency, nil
}

type mockUserLookup struct {
	user *user.UserResponse
}

func (m *mockUserLookup) GetByID(ctx context.Context, id string) (*user.UserResponse, error) {
	return m.user, nil
}

func TestHTTPAIClient_PreCallBriefing_Success(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			t.Fatalf("expected POST, got %s", r.Method)
		}
		if r.URL.Path != "/v1/activity/pre-call-briefing" {
			t.Fatalf("expected /v1/activity/pre-call-briefing, got %s", r.URL.Path)
		}

		var req AIPreCallBriefingRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		resp := AIPreCallBriefingResponse{
			ThreeLineSummary: []string{
				"مشتری خریدار ۳ خوابه در محدوده حافظ، بودجه ۴ میلیارد",
				"در تماس قبلی نگران پارکینگ بود",
				"۲ روز پیش از فایل P-014 بازدید کرد",
			},
			KeyTalkingPoints: []string{
				"استعلام نظر نهایی درباره فایل P-014",
				"معرفی فایل جدید دارای پارکینگ اختصاصی",
			},
			MatchedProperties: req.MatchingProperties,
			CommunicationDrafts: AICommunicationDrafts{
				VisitReminder:       "یادآوری قرار بازدید",
				PostMeetingFollowup: "تشکر از حضور شما در جلسه",
				NewOptionsPitch:     "معرفی فایل جدید",
			},
			Model:  "gpt-4o-mini",
			Engine: "pre_call_briefing_v1",
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(resp)
	}))
	defer srv.Close()

	client := NewHTTPAIClient(srv.URL, 5*time.Second)
	res, err := client.PreCallBriefing(context.Background(), AIPreCallBriefingRequest{
		ActivityID:     "act-1",
		ActivityType:   "CALL",
		ConsultantName: "مشاور",
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(res.ThreeLineSummary) != 3 {
		t.Fatalf("expected 3 summary lines, got %d", len(res.ThreeLineSummary))
	}
	if res.ThreeLineSummary[0] != "مشتری خریدار ۳ خوابه در محدوده حافظ، بودجه ۴ میلیارد" {
		t.Errorf("unexpected summary line 1: %s", res.ThreeLineSummary[0])
	}
}

func TestService_GetPreCallBriefing_Success_RuleFallback(t *testing.T) {
	repo := &mockActivityRepo{
		activities: map[string]*Activity{
			"act-1": {
				ID:           "act-1",
				CustomerID:   "cust-1",
				LeadID:       "lead-1",
				ConsultantID: "user-1",
				Type:         "CALL",
				Title:        "تماس پیگیری پس از بازدید",
				ScheduledAt:  time.Now().Add(2 * time.Hour),
			},
			"act-prev": {
				ID:           "act-prev",
				CustomerID:   "cust-1",
				LeadID:       "lead-1",
				ConsultantID: "user-1",
				Type:         "VISIT",
				Title:        "بازدید از فایل P-014",
				Outcome:      "VISIT_DONE",
				OutcomeNote:  "مشتری نگران پارکینگ بود",
				PropertyID:   "prop-1",
				ScheduledAt:  time.Now().Add(-48 * time.Hour),
			},
		},
	}

	budgetMax := 4_000_000_000.0
	roomsMin := 3
	leadLookup := &mockLeadLookup{
		lead: &lead.LeadResponse{
			ID:             "lead-1",
			CustomerID:     "cust-1",
			Intent:         "BUY",
			Stage:          "INTERESTED",
			BudgetMax:      &budgetMax,
			RoomsMin:       &roomsMin,
			PreferredAreas: []string{"حافظ"},
			PropertyTypes:  []string{"APARTMENT"},
		},
	}

	customerLookup := &mockCustomerLookup{
		customer: &customer.CustomerResponse{
			ID:     "cust-1",
			Name:   "رضا کاظمی",
			Mobile: "09123456789",
		},
	}

	matchLookup := &mockMatchLookup{
		candidates: []match.Candidate{
			{
				PropertyID: "prop-2",
				Code:       "P-018",
				Title:      "آپارتمان ۱۴۰ متری حافظ",
				DealType:   "BUY",
				Price:      3_900_000_000,
				District:   "حافظ",
				Rooms:      3,
				Score:      96,
				Reasons:    []string{"پارکینگ سندی", "بودجه مناسب"},
			},
		},
	}

	propLookup := &mockPropertyLookup{
		props: map[string]*property.PropertyResponse{
			"prop-1": {
				ID:   "prop-1",
				Code: "P-014",
			},
		},
	}

	agencyLookup := &mockAgencyLookup{
		agency: &agency.AgencyResponse{
			Name: "املاک پالیز",
		},
	}

	userLookup := &mockUserLookup{
		user: &user.UserResponse{
			ID:   "user-1",
			Name: "علی رضایی",
		},
	}

	svc := NewService(repo, leadLookup, nil)
	svc.SetCustomerLookup(customerLookup)
	svc.SetMatchLookup(matchLookup)
	svc.SetPropertyLookup(propLookup)
	svc.SetAgencyLookup(agencyLookup)
	svc.SetUserLookup(userLookup)

	// User is authorized as user-1
	ctx := requestctx.WithUserID(context.Background(), "user-1")
	ctx = requestctx.WithUserRole(ctx, "CONSULTANT")

	res, err := svc.GetPreCallBriefing(ctx, "act-1")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if len(res.ThreeLineSummary) != 3 {
		t.Fatalf("expected 3 lines, got %d", len(res.ThreeLineSummary))
	}

	// Line 1 contains customer, buyer, 3 rooms, Hafez, 4 billion budget
	t.Logf("Summary Line 1: %s", res.ThreeLineSummary[0])
	t.Logf("Summary Line 2: %s", res.ThreeLineSummary[1])
	t.Logf("Summary Line 3: %s", res.ThreeLineSummary[2])

	// Verify matching properties surfaced in real time
	if len(res.MatchedProperties) != 1 {
		t.Fatalf("expected 1 matched property, got %d", len(res.MatchedProperties))
	}
	if res.MatchedProperties[0].Code != "P-018" {
		t.Errorf("expected P-018, got %s", res.MatchedProperties[0].Code)
	}

	// Verify communication drafts
	if res.CommunicationDrafts.VisitReminder == "" {
		t.Error("expected non-empty VisitReminder draft")
	}
	if res.CommunicationDrafts.NewOptionsPitch == "" {
		t.Error("expected non-empty NewOptionsPitch draft")
	}
}

func TestService_GetPreCallBriefing_NotFound(t *testing.T) {
	repo := &mockActivityRepo{activities: map[string]*Activity{}}
	svc := NewService(repo, nil, nil)
	ctx := requestctx.WithUserID(context.Background(), "user-1")

	_, err := svc.GetPreCallBriefing(ctx, "non-existent")
	if err == nil {
		t.Fatal("expected error for non-existent activity")
	}
}
