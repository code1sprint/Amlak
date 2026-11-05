package sms

import (
	"context"
	"sync"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/user"
)

type mockRepo struct {
	mu       sync.Mutex
	settings *Settings
	logs     map[string]*Log
}

func newMockRepo() *mockRepo {
	return &mockRepo{
		settings: DefaultSettings(),
		logs:     make(map[string]*Log),
	}
}

func (m *mockRepo) EnsureIndexes(ctx context.Context) error { return nil }
func (m *mockRepo) GetSettings(ctx context.Context) (*Settings, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.settings, nil
}
func (m *mockRepo) UpsertSettings(ctx context.Context, s *Settings) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.settings = s
	return nil
}
func (m *mockRepo) InsertLog(ctx context.Context, log *Log) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if log.ID == "" {
		log.ID = "log-" + time.Now().UTC().Format("150405.000000")
	}
	m.logs[log.ID] = log
	return nil
}
func (m *mockRepo) UpdateLog(ctx context.Context, log *Log) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.logs[log.ID] = log
	return nil
}
func (m *mockRepo) GetLogByID(ctx context.Context, id string) (*Log, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	l, ok := m.logs[id]
	if !ok {
		return nil, nil
	}
	return l, nil
}
func (m *mockRepo) ListLogs(ctx context.Context, q listLogsFilter) ([]Log, int64, error) {
	return nil, 0, nil
}
func (m *mockRepo) CountByStatus(ctx context.Context, sentByUserID string) (int64, int64, int64, int64, error) {
	return 0, 0, 0, 0, nil
}
func (m *mockRepo) CancelPendingByActivity(ctx context.Context, activityID string) (int64, error) {
	return 0, nil
}
func (m *mockRepo) ClaimDueReminders(ctx context.Context, now time.Time, limit int) ([]Log, error) {
	return nil, nil
}
func (m *mockRepo) CountFailedBetween(ctx context.Context, from, to time.Time) (int64, error) {
	return 0, nil
}

type dispatchedSMS struct {
	TemplateID int
	Mobile     string
	Params     map[string]string
}

type mockClient struct {
	mu         sync.Mutex
	dispatched []dispatchedSMS
}

func (c *mockClient) SendVerify(ctx context.Context, apiKey, mobile string, templateID int, params map[string]string) (*VerifyResult, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	copied := make(map[string]string, len(params))
	for k, v := range params {
		copied[k] = v
	}
	c.dispatched = append(c.dispatched, dispatchedSMS{
		TemplateID: templateID,
		Mobile:     mobile,
		Params:     copied,
	})
	return &VerifyResult{
		MessageID:      123456,
		ProviderStatus: 1,
		Cost:           1,
	}, nil
}

func (c *mockClient) GetCredit(ctx context.Context, apiKey string) (float64, error) {
	return 1000, nil
}

type mockActivityLookup struct {
	types map[string]string
}

func (m *mockActivityLookup) GetActivityType(ctx context.Context, id string) (string, error) {
	return m.types[id], nil
}

type mockUserLookup struct{}

func (m *mockUserLookup) FindEntityByID(ctx context.Context, id string) (*user.User, error) {
	return &user.User{
		ID:    id,
		Name:  "مشاور تستی",
		Phone: "09121111111",
		Role:  user.RoleConsultant,
	}, nil
}

func (m *mockUserLookup) ListActiveEntitiesByRole(ctx context.Context, role string) ([]*user.User, error) {
	return nil, nil
}

func setupTestService() (Service, *mockRepo, *mockClient, *mockActivityLookup) {
	repo := newMockRepo()
	client := &mockClient{}
	actLookup := &mockActivityLookup{
		types: map[string]string{
			"act-meeting": "MEETING",
			"act-call":    "CALL",
			"act-visit":   "VISIT",
		},
	}
	svc := NewService(repo, client, "test-api-key", "https://api.sms.ir/v1", 292972, 233799, "127.0.0.1", true, &mockUserLookup{})
	svc.SetActivityLookup(actLookup)
	return svc, repo, client, actLookup
}

func TestPreviewAppointment_DynamicActivityType(t *testing.T) {
	svc, _, _, _ := setupTestService()
	ctx := context.Background()

	testCases := []struct {
		name                 string
		reqType              string
		activityID           string
		expectedActivityType string
		expectedInBody       string
	}{
		{
			name:                 "Meeting Activity",
			reqType:              "MEETING",
			expectedActivityType: "جلسه",
			expectedInBody:       "جلسه شما",
		},
		{
			name:                 "Call Activity",
			reqType:              "CALL",
			expectedActivityType: "تماس",
			expectedInBody:       "تماس شما",
		},
		{
			name:                 "Visit Activity",
			reqType:              "VISIT",
			expectedActivityType: "بازدید",
			expectedInBody:       "بازدید شما",
		},
		{
			name:                 "Activity type resolved via ActivityLookup ID",
			reqType:              "",
			activityID:           "act-visit",
			expectedActivityType: "بازدید",
			expectedInBody:       "بازدید شما",
		},
		{
			name:                 "Unknown Activity Type",
			reqType:              "UNKNOWN_TYPE",
			expectedActivityType: "", // must not fabricate
			expectedInBody:       "جلسه شما",
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			apptTime := time.Now().UTC().Add(3 * time.Hour).Format(time.RFC3339)
			res, err := svc.PreviewAppointment(ctx, PreviewAppointmentRequest{
				CustomerName:     "رضا کریمی",
				Mobile:           "09123456789",
				ConsultantID:     "cons-1",
				ConsultantName:   "مشاور تستی",
				ConsultantMobile: "09121111111",
				AppointmentAt:    apptTime,
				DateJalali:       "1403/08/10",
				TimeJalali:       "18:00",
				ActivityID:       tc.activityID,
				ActivityType:     tc.reqType,
			})
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}

			// 1. Check existing variables
			if res.Params["NAME"] != "رضا کریمی" {
				t.Errorf("NAME = %q, expected 'رضا کریمی'", res.Params["NAME"])
			}
			if res.Params["DATE"] != "1403/08/10" {
				t.Errorf("DATE = %q, expected '1403/08/10'", res.Params["DATE"])
			}
			if res.Params["TIME"] != "18:00" {
				t.Errorf("TIME = %q, expected '18:00'", res.Params["TIME"])
			}

			// 2. Check ACTIVITY_TYPE
			if tc.expectedActivityType != "" {
				if res.Params["ACTIVITY_TYPE"] != tc.expectedActivityType {
					t.Errorf("ACTIVITY_TYPE = %q, expected %q", res.Params["ACTIVITY_TYPE"], tc.expectedActivityType)
				}
			} else {
				if _, ok := res.Params["ACTIVITY_TYPE"]; ok {
					t.Errorf("expected ACTIVITY_TYPE to be absent for unknown type, got %q", res.Params["ACTIVITY_TYPE"])
				}
			}

			// 3. Check body preview contains expected phrase
			if !containsSubstr(res.BodyPreview, tc.expectedInBody) {
				t.Errorf("BodyPreview %q does not contain %q", res.BodyPreview, tc.expectedInBody)
			}
			if !containsSubstr(res.StaffBodyPreview, tc.expectedInBody) {
				t.Errorf("StaffBodyPreview %q does not contain %q", res.StaffBodyPreview, tc.expectedInBody)
			}
		})
	}
}

func TestScheduleAppointment_DispatchesCorrectActivityTypeToCustomerAndStaff(t *testing.T) {
	svc, _, client, _ := setupTestService()
	ctx := context.Background()

	apptTime := time.Now().UTC().Add(3 * time.Hour).Format(time.RFC3339)
	req := ScheduleAppointmentRequest{
		Confirmed:        true,
		CustomerName:     "مشتری آزمایشی",
		Mobile:           "09123456789",
		ConsultantID:     "cons-1",
		ConsultantName:   "مشاور آزمایشی",
		ConsultantMobile: "09121111111",
		AppointmentAt:    apptTime,
		DateJalali:       "1403/08/12",
		TimeJalali:       "14:30",
		ActivityType:     "CALL",
	}

	res, err := svc.ScheduleAppointment(ctx, req)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if res.Confirmation == nil {
		t.Fatal("expected confirmation response, got nil")
	}

	// Client should have dispatched:
	// 1. Customer confirmation
	// 2. Staff confirmation
	if len(client.dispatched) < 2 {
		t.Fatalf("expected at least 2 dispatched SMS (customer + staff), got %d", len(client.dispatched))
	}

	custSMS := client.dispatched[0]
	if custSMS.Params["ACTIVITY_TYPE"] != "تماس" {
		t.Errorf("customer SMS ACTIVITY_TYPE = %q, expected 'تماس'", custSMS.Params["ACTIVITY_TYPE"])
	}
	if custSMS.Params["NAME"] != "مشتری آزمایشی" {
		t.Errorf("customer SMS NAME = %q, expected 'مشتری آزمایشی'", custSMS.Params["NAME"])
	}

	staffSMS := client.dispatched[1]
	if staffSMS.Params["ACTIVITY_TYPE"] != "تماس" {
		t.Errorf("staff SMS ACTIVITY_TYPE = %q, expected 'تماس'", staffSMS.Params["ACTIVITY_TYPE"])
	}
	if staffSMS.Params["CUSTOMER_NAME"] != "مشتری آزمایشی" {
		t.Errorf("staff SMS CUSTOMER_NAME = %q, expected 'مشتری آزمایشی'", staffSMS.Params["CUSTOMER_NAME"])
	}
	if staffSMS.Params["NAME"] != "مشاور آزمایشی" {
		t.Errorf("staff SMS NAME = %q, expected 'مشاور آزمایشی'", staffSMS.Params["NAME"])
	}
}

func TestScheduleAppointment_VisitActivityType(t *testing.T) {
	svc, _, client, _ := setupTestService()
	ctx := context.Background()

	apptTime := time.Now().UTC().Add(3 * time.Hour).Format(time.RFC3339)
	req := ScheduleAppointmentRequest{
		Confirmed:        true,
		CustomerName:     "مشتری آزمایشی",
		Mobile:           "09123456789",
		ConsultantID:     "cons-1",
		ConsultantName:   "مشاور آزمایشی",
		ConsultantMobile: "09121111111",
		AppointmentAt:    apptTime,
		DateJalali:       "1403/08/12",
		TimeJalali:       "14:30",
		ActivityType:     "VISIT",
	}

	_, err := svc.ScheduleAppointment(ctx, req)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if len(client.dispatched) < 2 {
		t.Fatalf("expected at least 2 dispatched SMS, got %d", len(client.dispatched))
	}

	custSMS := client.dispatched[0]
	if custSMS.Params["ACTIVITY_TYPE"] != "بازدید" {
		t.Errorf("customer SMS ACTIVITY_TYPE = %q, expected 'بازدید'", custSMS.Params["ACTIVITY_TYPE"])
	}

	staffSMS := client.dispatched[1]
	if staffSMS.Params["ACTIVITY_TYPE"] != "بازدید" {
		t.Errorf("staff SMS ACTIVITY_TYPE = %q, expected 'بازدید'", staffSMS.Params["ACTIVITY_TYPE"])
	}
}
