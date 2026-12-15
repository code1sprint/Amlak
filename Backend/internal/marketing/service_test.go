package marketing

import (
	"context"
	"fmt"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/pkg/config"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

// mockSMSClient implements SMSClient for unit tests
type mockSMSClient struct {
	mu                   sync.Mutex
	bulkCalls            []BulkSendPayload
	likeToLikeCalls      []LikeToLikePayload
	verifyCalls          []VerifySendPayload
	templates            []SMSIrTemplate
	templatePages        map[int][]SMSIrTemplate
	verifyErrFn          func(callIdx int, req VerifySendPayload) error
	credit               float64
	lines                []string
	packReports          map[string][]MessageReportItem
	failNextWithStatus   int
	failNextWithErr      error
	failOnBatchIndex     int
	batchCounter         int
	cancelScheduledCalls []string
}

func (m *mockSMSClient) SendBulk(ctx context.Context, apiKey string, req BulkSendPayload) (*BulkSendResult, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.bulkCalls = append(m.bulkCalls, req)
	currBatch := m.batchCounter
	m.batchCounter++

	if m.failOnBatchIndex > 0 && currBatch == m.failOnBatchIndex {
		return nil, fmt.Errorf("خطای سامانه پیامک در بسته شماره %d", currBatch)
	}
	if m.failNextWithErr != nil {
		err := m.failNextWithErr
		m.failNextWithErr = nil
		return nil, err
	}

	msgIDs := make([]int64, len(req.Mobiles))
	for i := range req.Mobiles {
		msgIDs[i] = int64(100000 + currBatch*1000 + i)
	}

	return &BulkSendResult{
		PackID:     fmt.Sprintf("pack-%d", currBatch),
		MessageIDs: msgIDs,
		Cost:       float64(len(req.Mobiles) * 600),
	}, nil
}

func (m *mockSMSClient) SendLikeToLike(ctx context.Context, apiKey string, req LikeToLikePayload) (*LikeToLikeResult, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.likeToLikeCalls = append(m.likeToLikeCalls, req)
	currBatch := m.batchCounter
	m.batchCounter++

	if m.failOnBatchIndex > 0 && currBatch == m.failOnBatchIndex {
		return nil, fmt.Errorf("خطای سامانه در ارسال نظیر به نظیر")
	}
	if m.failNextWithErr != nil {
		err := m.failNextWithErr
		m.failNextWithErr = nil
		return nil, err
	}

	msgIDs := make([]int64, len(req.Mobiles))
	for i := range req.Mobiles {
		msgIDs[i] = int64(200000 + currBatch*1000 + i)
	}

	return &LikeToLikeResult{
		PackID:     fmt.Sprintf("like-pack-%d", currBatch),
		MessageIDs: msgIDs,
		Cost:       float64(len(req.Mobiles) * 600),
	}, nil
}

func (m *mockSMSClient) GetCredit(ctx context.Context, apiKey string) (float64, error) {
	return m.credit, nil
}

func (m *mockSMSClient) GetLines(ctx context.Context, apiKey string) ([]string, error) {
	return m.lines, nil
}

func (m *mockSMSClient) GetMessageReport(ctx context.Context, apiKey string, messageID int64) (*MessageReportItem, error) {
	return &MessageReportItem{
		MessageID:     messageID,
		DeliveryState: DeliveryStateDeliveredToHandset,
	}, nil
}

func (m *mockSMSClient) GetPackReport(ctx context.Context, apiKey string, packID string) ([]MessageReportItem, error) {
	if m.packReports != nil {
		if items, ok := m.packReports[packID]; ok {
			return items, nil
		}
	}
	return []MessageReportItem{}, nil
}

func (m *mockSMSClient) CancelScheduledPack(ctx context.Context, apiKey string, packID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.cancelScheduledCalls = append(m.cancelScheduledCalls, packID)
	return nil
}

func (m *mockSMSClient) SendVerify(ctx context.Context, apiKey string, req VerifySendPayload) (*VerifySendResult, error) {
	m.mu.Lock()
	idx := len(m.verifyCalls)
	m.verifyCalls = append(m.verifyCalls, req)
	errFn := m.verifyErrFn
	m.mu.Unlock()

	if errFn != nil {
		if err := errFn(idx, req); err != nil {
			return nil, err
		}
	}
	return &VerifySendResult{
		MessageID: int64(300000 + idx),
		Cost:      600,
	}, nil
}

func (m *mockSMSClient) GetTemplates(ctx context.Context, apiKey string, pageNumber, pageSize, status int) ([]SMSIrTemplate, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.templatePages != nil {
		if page, ok := m.templatePages[pageNumber]; ok {
			return page, nil
		}
		return []SMSIrTemplate{}, nil
	}
	if pageNumber > 1 {
		return []SMSIrTemplate{}, nil
	}
	return m.templates, nil
}

func (m *mockSMSClient) GetTemplateByID(ctx context.Context, apiKey string, templateID int) (*SMSIrTemplate, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, tpl := range m.templates {
		if tpl.ID == templateID {
			copyTpl := tpl
			return &copyTpl, nil
		}
	}
	return nil, &SMSProviderError{HTTPStatus: 200, StatusCode: 113, Message: MapSMSError(113, "")}
}

// memoryRepo implements in-memory Repository for test speed and determinism
type memoryRepo struct {
	mu             sync.Mutex
	campaigns      map[string]*Campaign
	recipients     map[string]*CampaignRecipient
	batches        map[string]*SendBatch
	templates      map[string]*MessageTemplate
	localTemplates map[string]*LocalTemplate
	dailyLogs      map[string]*DailySendLog
	settings       *MarketingSettings
}

func newMemoryRepo() *memoryRepo {
	return &memoryRepo{
		campaigns:      make(map[string]*Campaign),
		recipients:     make(map[string]*CampaignRecipient),
		batches:        make(map[string]*SendBatch),
		templates:      make(map[string]*MessageTemplate),
		localTemplates: make(map[string]*LocalTemplate),
		dailyLogs:      make(map[string]*DailySendLog),
	}
}

func (m *memoryRepo) EnsureIndexes(ctx context.Context) error { return nil }

func (m *memoryRepo) CreateCampaign(ctx context.Context, c *Campaign) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.campaigns[c.ID] = c
	return nil
}

func (m *memoryRepo) UpdateCampaign(ctx context.Context, c *Campaign) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.campaigns[c.ID] = c
	return nil
}

func (m *memoryRepo) FindCampaignByID(ctx context.Context, id string) (*Campaign, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if c, ok := m.campaigns[id]; ok {
		return c, nil
	}
	return nil, errormap.ErrNotFound
}

func (m *memoryRepo) ListCampaigns(ctx context.Context, q ListCampaignsQuery) ([]*Campaign, int64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var list []*Campaign
	for _, c := range m.campaigns {
		list = append(list, c)
	}
	return list, int64(len(list)), nil
}

func (m *memoryRepo) CountCampaigns(ctx context.Context) (int64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	return int64(len(m.campaigns)), nil
}

func (m *memoryRepo) CreateRecipientsBulk(ctx context.Context, items []*CampaignRecipient) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, it := range items {
		m.recipients[it.ID] = it
	}
	return nil
}

func (m *memoryRepo) UpdateRecipient(ctx context.Context, r *CampaignRecipient) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.recipients[r.ID] = r
	return nil
}

func (m *memoryRepo) ListRecipients(ctx context.Context, campaignID string, q ListRecipientsQuery) ([]*CampaignRecipient, int64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var list []*CampaignRecipient
	for _, r := range m.recipients {
		if r.CampaignID == campaignID {
			list = append(list, r)
		}
	}
	return list, int64(len(list)), nil
}

func (m *memoryRepo) FindEligibleRetryRecipients(ctx context.Context, campaignID string, requestedIDs []string) ([]*CampaignRecipient, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	reqMap := make(map[string]bool)
	for _, id := range requestedIDs {
		reqMap[id] = true
	}

	var list []*CampaignRecipient
	for _, r := range m.recipients {
		if r.CampaignID == campaignID {
			if r.Status == RecipientStatusPending || r.Status == RecipientStatusFailed || r.Status == RecipientStatusTemporaryError {
				if len(requestedIDs) == 0 || reqMap[r.ID] {
					list = append(list, r)
				}
			}
		}
	}
	return list, nil
}

func (m *memoryRepo) FindAllRecipientsByCampaign(ctx context.Context, campaignID string) ([]*CampaignRecipient, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var list []*CampaignRecipient
	for _, r := range m.recipients {
		if r.CampaignID == campaignID {
			list = append(list, r)
		}
	}
	return list, nil
}

func (m *memoryRepo) UpdateRecipientDeliveryReport(ctx context.Context, messageID int64, deliveryState int, stateName string, cost float64, deliveredAt *time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, r := range m.recipients {
		if r.MessageID == messageID {
			r.DeliveryState = deliveryState
			r.DeliveryStateName = stateName
			r.Cost = cost
			r.DeliveredAt = deliveredAt
			if deliveryState == DeliveryStateDeliveredToHandset {
				r.Status = RecipientStatusDelivered
			}
		}
	}
	return nil
}

func (m *memoryRepo) CreateBatch(ctx context.Context, b *SendBatch) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.batches[b.ID] = b
	return nil
}

func (m *memoryRepo) UpdateBatch(ctx context.Context, b *SendBatch) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.batches[b.ID] = b
	return nil
}

func (m *memoryRepo) ListBatchesByCampaign(ctx context.Context, campaignID string) ([]*SendBatch, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var list []*SendBatch
	for _, b := range m.batches {
		if b.CampaignID == campaignID {
			list = append(list, b)
		}
	}
	return list, nil
}

func (m *memoryRepo) CreateTemplate(ctx context.Context, t *MessageTemplate) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if strings.TrimSpace(t.ID) == "" {
		t.ID = fmt.Sprintf("tpl-%d", len(m.templates)+1)
	}
	m.templates[t.ID] = t
	return nil
}

func (m *memoryRepo) UpdateTemplate(ctx context.Context, t *MessageTemplate) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.templates[t.ID] = t
	return nil
}

func (m *memoryRepo) DeleteTemplate(ctx context.Context, id string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	delete(m.templates, id)
	return nil
}

func (m *memoryRepo) FindTemplateByID(ctx context.Context, id string) (*MessageTemplate, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if t, ok := m.templates[id]; ok {
		return t, nil
	}
	return nil, errormap.ErrNotFound
}

func (m *memoryRepo) ListTemplates(ctx context.Context, search, usageType string) ([]*MessageTemplate, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var list []*MessageTemplate
	for _, t := range m.templates {
		list = append(list, t)
	}
	return list, nil
}

func (m *memoryRepo) CountTemplates(ctx context.Context) (int64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	return int64(len(m.templates)), nil
}

func (m *memoryRepo) GetSettings(ctx context.Context) (*MarketingSettings, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.settings, nil
}

func (m *memoryRepo) UpsertSettings(ctx context.Context, s *MarketingSettings) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.settings = s
	return nil
}

func (m *memoryRepo) GetAggregatedStats(ctx context.Context) (sent int64, delivered int64, failed int64, err error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, r := range m.recipients {
		if r.Status == RecipientStatusAccepted || r.Status == RecipientStatusDelivered {
			sent++
		}
		if r.Status == RecipientStatusDelivered {
			delivered++
		}
		if r.Status == RecipientStatusFailed {
			failed++
		}
	}
	return sent, delivered, failed, nil
}

func (m *memoryRepo) CreateLocalTemplate(ctx context.Context, t *LocalTemplate) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if t.ID == "" {
		t.ID = fmt.Sprintf("ltpl-%d", len(m.localTemplates)+1)
	}
	now := time.Now().UTC()
	if t.CreatedAt.IsZero() {
		t.CreatedAt = now
	}
	t.UpdatedAt = now
	cp := *t
	m.localTemplates[t.ID] = &cp
	return nil
}

func (m *memoryRepo) UpdateLocalTemplate(ctx context.Context, t *LocalTemplate) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	existing, ok := m.localTemplates[t.ID]
	if !ok || existing.DeletedAt != nil {
		return errormap.ErrNotFound
	}
	t.UpdatedAt = time.Now().UTC()
	cp := *t
	m.localTemplates[t.ID] = &cp
	return nil
}

func (m *memoryRepo) SoftDeleteLocalTemplate(ctx context.Context, id string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	existing, ok := m.localTemplates[id]
	if !ok || existing.DeletedAt != nil {
		return errormap.ErrNotFound
	}
	now := time.Now().UTC()
	existing.DeletedAt = &now
	existing.IsActive = false
	existing.UpdatedAt = now
	return nil
}

func (m *memoryRepo) FindLocalTemplateByID(ctx context.Context, id string) (*LocalTemplate, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	existing, ok := m.localTemplates[id]
	if !ok || existing.DeletedAt != nil {
		return nil, errormap.ErrNotFound
	}
	cp := *existing
	return &cp, nil
}

func (m *memoryRepo) FindLocalTemplateBySeedKey(ctx context.Context, seedKey string) (*LocalTemplate, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, t := range m.localTemplates {
		if t.SeedKey == seedKey {
			cp := *t
			return &cp, nil
		}
	}
	return nil, errormap.ErrNotFound
}

func (m *memoryRepo) ListLocalTemplates(ctx context.Context, search, category string, includeInactive bool) ([]*LocalTemplate, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := make([]*LocalTemplate, 0)
	for _, t := range m.localTemplates {
		if t.DeletedAt != nil {
			continue
		}
		if !includeInactive && !t.IsActive {
			continue
		}
		if category != "" && t.Category != category {
			continue
		}
		if search != "" && !strings.Contains(strings.ToLower(t.Title), strings.ToLower(search)) && !strings.Contains(strings.ToLower(t.Body), strings.ToLower(search)) {
			continue
		}
		cp := *t
		out = append(out, &cp)
	}
	return out, nil
}

func (m *memoryRepo) ReserveDailySend(ctx context.Context, entry *DailySendLog) (bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, existing := range m.dailyLogs {
		if existing.Mobile == entry.Mobile && existing.SendDate == entry.SendDate &&
			(existing.Status == DailySendStatusPending || existing.Status == DailySendStatusSent) {
			return false, nil
		}
	}
	if entry.ID == "" {
		entry.ID = fmt.Sprintf("dlog-%d", len(m.dailyLogs)+1)
	}
	now := time.Now().UTC()
	entry.Status = DailySendStatusPending
	entry.CreatedAt = now
	entry.UpdatedAt = now
	cp := *entry
	m.dailyLogs[entry.ID] = &cp
	return true, nil
}

func (m *memoryRepo) MarkDailySendSent(ctx context.Context, id string, messageID int64) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if e, ok := m.dailyLogs[id]; ok {
		e.Status = DailySendStatusSent
		e.MessageID = messageID
		e.UpdatedAt = time.Now().UTC()
	}
	return nil
}

func (m *memoryRepo) MarkDailySendFailed(ctx context.Context, id string, errorCode int, errorMsg string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if e, ok := m.dailyLogs[id]; ok {
		e.Status = DailySendStatusFailed
		e.ErrorCode = errorCode
		e.ErrorMessage = errorMsg
		e.UpdatedAt = time.Now().UTC()
	}
	return nil
}

func (m *memoryRepo) CleanupStaleDailyPending(ctx context.Context, before time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, e := range m.dailyLogs {
		if e.Status == DailySendStatusPending && e.CreatedAt.Before(before) {
			e.Status = DailySendStatusFailed
			e.ErrorMessage = "زمان انتظار ارسال منقضی شد"
			e.UpdatedAt = time.Now().UTC()
		}
	}
	return nil
}

func (m *memoryRepo) FindDailySendStatusByMobiles(ctx context.Context, sendDate string, mobiles []string) (map[string]*DailySendLog, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	set := make(map[string]bool, len(mobiles))
	for _, mob := range mobiles {
		set[mob] = true
	}
	out := make(map[string]*DailySendLog)
	for _, e := range m.dailyLogs {
		if e.SendDate == sendDate && set[e.Mobile] &&
			(e.Status == DailySendStatusPending || e.Status == DailySendStatusSent) {
			cp := *e
			out[e.Mobile] = &cp
		}
	}
	return out, nil
}

func generateRecipients(count int) []RecipientInput {
	out := make([]RecipientInput, count)
	for i := 0; i < count; i++ {
		out[i] = RecipientInput{
			CustomerID:   fmt.Sprintf("cust-%d", i+1),
			CustomerName: fmt.Sprintf("مشتری %d", i+1),
			Mobile:       fmt.Sprintf("0912%07d", i+1),
		}
	}
	return out
}

func defaultTestTemplates() []SMSIrTemplate {
	return []SMSIrTemplate{
		{
			ID:     292972,
			Title:  "قالب مشتری تنظیمات",
			Text:   "سلام #NAME#",
			Status: 2,
			Parameters: []SMSIrTemplateParam{
				{Name: "NAME", Description: "نام"},
			},
		},
		{
			ID:     233799,
			Title:  "قالب مشاور تنظیمات",
			Text:   "سلام #NAME#",
			Status: 2,
			Parameters: []SMSIrTemplateParam{
				{Name: "NAME", Description: "نام"},
			},
		},
		{
			ID:     5001,
			Title:  "اطلاع‌رسانی فایل جدید",
			Text:   "سلام #NAME# عزیز، ملک #CODE# ثبت شد.",
			Status: 2,
			Parameters: []SMSIrTemplateParam{
				{Name: "NAME", Description: "نام مشتری"},
				{Name: "CODE", Description: "کد ملک"},
			},
		},
	}
}

func setupTestService(mockClient *mockSMSClient) (Service, *memoryRepo) {
	repo := newMemoryRepo()
	cfg := config.MarketingConfig{
		APIKey:      "test-api-key-12345678",
		BaseURL:     "https://api.sms.ir/v1",
		DefaultLine: "30004505000017",
	}
	if len(mockClient.templates) == 0 && mockClient.templatePages == nil {
		mockClient.templates = defaultTestTemplates()
	}
	svc := NewService(repo, mockClient, cfg, nil)
	svc.SetExcludedTemplateIDsProvider(func(ctx context.Context) ([]int, error) {
		return []int{292972, 233799}, nil
	})
	return svc, repo
}

func TestApprovedTemplates_PaginationAndDynamicExclusion(t *testing.T) {
	page1 := make([]SMSIrTemplate, 100)
	for i := 0; i < 100; i++ {
		page1[i] = SMSIrTemplate{ID: 1000 + i, Title: fmt.Sprintf("T%d", i), Text: "متن #CODE#", Status: 2}
	}
	page1[0].ID = 292972 // excluded dynamically
	page2 := []SMSIrTemplate{
		{ID: 233799, Title: "Staff", Text: "متن", Status: 2},          // excluded dynamically
		{ID: 7777, Title: "Pending", Text: "متن", Status: 1},          // not approved (status != 2)
		{ID: 8888, Title: "کمپین پاییزه", Text: "سلام #NAME#", Status: 2}, // approved
	}
	mock := &mockSMSClient{
		templatePages: map[int][]SMSIrTemplate{
			1: page1,
			2: page2,
		},
	}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	list, err := svc.ListApprovedTemplates(ctx, false)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	// 99 from page1 + 1 from page2 = 100
	if len(list) != 100 {
		t.Fatalf("expected 100 templates after pagination and exclusion, got %d", len(list))
	}
	for _, tpl := range list {
		if tpl.ID == 292972 || tpl.ID == 233799 || tpl.ID == 7777 {
			t.Errorf("unexpected template ID %d in filtered list", tpl.ID)
		}
	}
}

func TestApprovedTemplates_EmptyWhenAllExcluded(t *testing.T) {
	mock := &mockSMSClient{
		templates: []SMSIrTemplate{
			{ID: 292972, Title: "Customer", Text: "متن", Status: 2},
			{ID: 233799, Title: "Staff", Text: "متن", Status: 2},
		},
	}
	svc, _ := setupTestService(mock)
	list, err := svc.ListApprovedTemplates(context.Background(), false)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(list) != 0 {
		t.Errorf("expected empty list when only excluded templates exist, got %d", len(list))
	}
}

func TestSendBulk_TitleValidation(t *testing.T) {
	mock := &mockSMSClient{}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	_, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:      "   ",
		TemplateID: 5001,
		Parameters: map[string]string{"NAME": "علی", "CODE": "101"},
		Recipients: generateRecipients(1),
	})
	if err == nil {
		t.Fatalf("expected error for empty title")
	}

	tooLong := strings.Repeat("آ", 101)
	_, err = svc.SendBulk(ctx, SendBulkRequest{
		Title:      tooLong,
		TemplateID: 5001,
		Parameters: map[string]string{"NAME": "علی", "CODE": "101"},
		Recipients: generateRecipients(1),
	})
	if err == nil {
		t.Fatalf("expected error for title > 100 chars")
	}
}

func TestSendBulk_ServerSideTemplateAndParamValidation(t *testing.T) {
	mock := &mockSMSClient{}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	// Excluded settings template must be rejected (403)
	_, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:      "تست قالب ممنوعه",
		TemplateID: 292972,
		Parameters: map[string]string{"NAME": "علی"},
		Recipients: generateRecipients(1),
	})
	if err == nil {
		t.Fatalf("expected error for excluded template ID")
	}

	// Non-existent / unapproved template must be rejected
	_, err = svc.SendBulk(ctx, SendBulkRequest{
		Title:      "تست قالب ناموجود",
		TemplateID: 999999,
		Parameters: map[string]string{"NAME": "علی"},
		Recipients: generateRecipients(1),
	})
	if err == nil {
		t.Fatalf("expected error for non-existent template ID")
	}

	// Parameter > 25 chars must be rejected
	_, err = svc.SendBulk(ctx, SendBulkRequest{
		Title:      "تست پارامتر طولانی",
		TemplateID: 5001,
		Parameters: map[string]string{
			"NAME": strings.Repeat("ب", 26),
			"CODE": "101",
		},
		Recipients: generateRecipients(1),
	})
	if err == nil {
		t.Fatalf("expected error for parameter > 25 chars")
	}
}

func TestSendBulk_AutoFillAndVerifySend(t *testing.T) {
	mock := &mockSMSClient{}
	svc, repo := setupTestService(mock)
	ctx := context.Background()

	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:          "کمپین قالب تاییدشده",
		TemplateID:     5001,
		Parameters:     map[string]string{"CODE": "A-12"},
		AutoFillFields: map[string]string{"NAME": "customerName"},
		Recipients: []RecipientInput{
			{CustomerID: "c1", CustomerName: "سارا محمدی", Mobile: "09121111111"},
			{CustomerID: "c2", CustomerName: "رضا کریمی", Mobile: "۰۹۱۲۲۲۲۲۲۲۲"},
			{CustomerID: "c3", CustomerName: "نامعتبر", Mobile: "0912"},
			{CustomerID: "c4", CustomerName: "تکراری", Mobile: "09121111111"},
		},
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if res.Campaign.AcceptedCount != 2 || res.Campaign.FailedCount != 2 {
		t.Errorf("expected 2 accepted & 2 failed, got %d / %d", res.Campaign.AcceptedCount, res.Campaign.FailedCount)
	}
	if len(mock.verifyCalls) != 2 {
		t.Fatalf("expected 2 Verify calls, got %d", len(mock.verifyCalls))
	}
	if mock.verifyCalls[0].Mobile != "9121111111" {
		t.Errorf("expected API mobile 9121111111, got %s", mock.verifyCalls[0].Mobile)
	}
	if mock.verifyCalls[0].TemplateID != 5001 {
		t.Errorf("expected templateId 5001, got %d", mock.verifyCalls[0].TemplateID)
	}
	if mock.verifyCalls[0].Parameters[0].Value != "سارا محمدی" {
		t.Errorf("expected auto-filled customerName 'سارا محمدی', got %s", mock.verifyCalls[0].Parameters[0].Value)
	}

	recs, _ := repo.FindAllRecipientsByCampaign(ctx, res.Campaign.ID)
	if len(recs) != 4 {
		t.Errorf("expected 4 saved recipients, got %d", len(recs))
	}
}

func TestSendBulk_EarlyStopOnAccountErrorAndStatus124(t *testing.T) {
	mock := &mockSMSClient{
		verifyErrFn: func(idx int, req VerifySendPayload) error {
			return &SMSProviderError{HTTPStatus: 200, StatusCode: 124, Message: MapSMSError(124, "")}
		},
	}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	_, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:      "تست خطای 124",
		TemplateID: 5001,
		Parameters: map[string]string{"NAME": "علی", "CODE": "101"},
		Recipients: generateRecipients(5),
	})
	if err == nil {
		t.Fatalf("expected error on status 124")
	}
	if !strings.Contains(err.Error(), "OTP") {
		t.Errorf("expected readable OTP error message, got: %v", err)
	}
	if len(mock.verifyCalls) != 1 {
		t.Errorf("expected early stop after 1st recipient, got %d calls", len(mock.verifyCalls))
	}
}

func TestSendLikeToLike_Rejected(t *testing.T) {
	mock := &mockSMSClient{}
	svc, _ := setupTestService(mock)
	_, err := svc.SendLikeToLike(context.Background(), SendLikeToLikeRequest{
		Title:      "تست",
		Recipients: generateRecipients(1),
	})
	if err == nil {
		t.Fatalf("expected SendLikeToLike to be rejected")
	}
}

func TestScheduledSend_ServerSideAndCancellation(t *testing.T) {
	mock := &mockSMSClient{}
	svc, repo := setupTestService(mock)
	ctx := context.Background()

	// Too soon (< 1 hour) must be rejected
	tooSoon := time.Now().UTC().Add(10 * time.Minute).Unix()
	_, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:        "زمان‌بندی نامعتبر",
		TemplateID:   5001,
		Parameters:   map[string]string{"NAME": "علی", "CODE": "101"},
		Recipients:   generateRecipients(2),
		SendDateTime: &tooSoon,
	})
	if err == nil {
		t.Fatalf("expected error for schedule < 1 hour in future")
	}

	// Valid schedule: 2 hours in future -> stored as SCHEDULED, not sent yet
	validAt := time.Now().UTC().Add(2 * time.Hour).Unix()
	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:        "کمپین زمان‌بندی سرور",
		TemplateID:   5001,
		Parameters:   map[string]string{"NAME": "علی", "CODE": "101"},
		Recipients:   generateRecipients(2),
		SendDateTime: &validAt,
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if res.Campaign.Status != CampaignStatusScheduled {
		t.Errorf("expected SCHEDULED status, got %s", res.Campaign.Status)
	}
	if len(mock.verifyCalls) != 0 {
		t.Fatalf("expected 0 Verify calls while scheduled in future, got %d", len(mock.verifyCalls))
	}

	// Cancel scheduled campaign directly on server
	if err := svc.CancelScheduledCampaign(ctx, res.Campaign.ID); err != nil {
		t.Fatalf("cancel scheduled failed: %v", err)
	}
	updated, _ := repo.FindCampaignByID(ctx, res.Campaign.ID)
	if updated.Status != CampaignStatusCancelled {
		t.Errorf("expected CANCELLED status, got %s", updated.Status)
	}
}

func TestScheduledSend_ExecutesWhenDue(t *testing.T) {
	mock := &mockSMSClient{}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	validAt := time.Now().UTC().Add(2 * time.Hour).Unix()
	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:        "کمپین سررسید شده",
		TemplateID:   5001,
		Parameters:   map[string]string{"NAME": "علی", "CODE": "101"},
		Recipients:   generateRecipients(2),
		SendDateTime: &validAt,
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	// Simulate time passing so SendDateTime is in the past
	impl := svc.(*service)
	c, _ := impl.repo.FindCampaignByID(ctx, res.Campaign.ID)
	past := time.Now().UTC().Add(-1 * time.Minute)
	c.SendDateTime = &past
	_ = impl.repo.UpdateCampaign(ctx, c)

	impl.processDueScheduledCampaigns(ctx)

	after, err := svc.GetCampaign(ctx, res.Campaign.ID)
	if err != nil {
		t.Fatalf("get campaign failed: %v", err)
	}
	if after.Campaign.Status != CampaignStatusCompleted || after.Campaign.AcceptedCount != 2 {
		t.Errorf("expected COMPLETED with 2 accepted, got %s (%d)", after.Campaign.Status, after.Campaign.AcceptedCount)
	}
	if len(mock.verifyCalls) != 2 {
		t.Errorf("expected 2 Verify calls after due execution, got %d", len(mock.verifyCalls))
	}
}

func TestRetryCampaign_OnlyRemainingResent(t *testing.T) {
	failFirst := true
	mock := &mockSMSClient{
		verifyErrFn: func(idx int, req VerifySendPayload) error {
			if failFirst && idx == 1 {
				return &SMSProviderError{HTTPStatus: 500, StatusCode: 0, Message: "خطای موقت"}
			}
			return nil
		},
	}
	svc, repo := setupTestService(mock)
	ctx := context.Background()

	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:      "کمپین ارسال مجدد",
		TemplateID: 5001,
		Parameters: map[string]string{"NAME": "مشتری", "CODE": "202"},
		Recipients: generateRecipients(3),
	})
	if err != nil {
		t.Fatalf("initial send failed: %v", err)
	}
	if res.Campaign.AcceptedCount != 2 || res.Campaign.RemainingCount != 1 {
		t.Fatalf("expected 2 accepted & 1 remaining, got %d / %d", res.Campaign.AcceptedCount, res.Campaign.RemainingCount)
	}

	failFirst = false
	beforeCalls := len(mock.verifyCalls)
	retryRes, err := svc.RetryCampaign(ctx, res.Campaign.ID, RetryCampaignRequest{})
	if err != nil {
		t.Fatalf("retry failed: %v", err)
	}
	if retryRes.Campaign.AcceptedCount != 3 || retryRes.Campaign.Status != CampaignStatusCompleted {
		t.Errorf("expected all 3 accepted after retry, got %d (%s)", retryRes.Campaign.AcceptedCount, retryRes.Campaign.Status)
	}
	if len(mock.verifyCalls)-beforeCalls != 1 {
		t.Errorf("expected exactly 1 retry Verify call, got %d", len(mock.verifyCalls)-beforeCalls)
	}

	recs, _ := repo.FindAllRecipientsByCampaign(ctx, res.Campaign.ID)
	for _, r := range recs {
		if r.Status != RecipientStatusAccepted {
			t.Errorf("expected recipient %s to be ACCEPTED, got %s", r.Mobile, r.Status)
		}
	}
}

// 12. Test Template CRUD and Default Seeding
func TestTemplates_SeedAndCRUD(t *testing.T) {
	mock := &mockSMSClient{}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	// Seed defaults
	err := svc.SeedDefaultTemplates(ctx)
	if err != nil {
		t.Fatalf("seed templates failed: %v", err)
	}

	templates, err := svc.ListTemplates(ctx, "", "")
	if err != nil {
		t.Fatalf("list templates failed: %v", err)
	}
	if len(templates) != 6 {
		t.Errorf("expected 6 default seeded templates, got %d", len(templates))
	}

	// Verify one template content
	found := false
	for _, tpl := range templates {
		if tpl.Title == "پیگیری درخواست خرید ملک" {
			found = true
			if !strings.Contains(tpl.Text, "{{customerName}}") {
				t.Errorf("expected template to contain {{customerName}}")
			}
		}
	}
	if !found {
		t.Errorf("default template 'پیگیری درخواست خرید ملک' not found")
	}

	// Create custom template
	custom, err := svc.CreateTemplate(ctx, CreateTemplateRequest{
		Title:       "قالب اختصاصی تخفیف",
		Text:        "{{customerName}} عزیز، تخفیف ویژه برای ملک {{propertyTitle}} در نظر گرفته شد.",
		Description: "توضیحات تست",
		UsageType:   "SPECIAL_OFFER",
	})
	if err != nil {
		t.Fatalf("create custom template failed: %v", err)
	}
	if custom.Title != "قالب اختصاصی تخفیف" {
		t.Errorf("expected title to match")
	}

	// Delete custom template
	err = svc.DeleteTemplate(ctx, custom.ID)
	if err != nil {
		t.Fatalf("delete template failed: %v", err)
	}
}

// 13. Test CSV Export Generation
func TestExportRecipientsCSV(t *testing.T) {
	mock := &mockSMSClient{}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:      "کمپین خروجی CSV",
		TemplateID: 5001,
		Parameters: map[string]string{"NAME": "مشتری", "CODE": "303"},
		Recipients: generateRecipients(5),
	})
	if err != nil {
		t.Fatalf("send failed: %v", err)
	}

	data, filename, err := svc.ExportRecipientsCSV(ctx, res.Campaign.ID)
	if err != nil {
		t.Fatalf("export CSV failed: %v", err)
	}

	if len(data) == 0 {
		t.Errorf("expected non-empty CSV data")
	}
	if !strings.HasSuffix(filename, ".csv") {
		t.Errorf("expected .csv filename, got %s", filename)
	}

	// Check UTF-8 BOM
	if len(data) < 3 || data[0] != 0xEF || data[1] != 0xBB || data[2] != 0xBF {
		t.Errorf("expected UTF-8 BOM at beginning of CSV for Excel RTL support")
	}
}
