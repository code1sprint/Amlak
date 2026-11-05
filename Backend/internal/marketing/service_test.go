package marketing

import (
	"context"
	"fmt"
	"strconv"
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

// memoryRepo implements in-memory Repository for test speed and determinism
type memoryRepo struct {
	mu         sync.Mutex
	campaigns  map[string]*Campaign
	recipients map[string]*CampaignRecipient
	batches    map[string]*SendBatch
	templates  map[string]*MessageTemplate
	settings   *MarketingSettings
}

func newMemoryRepo() *memoryRepo {
	return &memoryRepo{
		campaigns:  make(map[string]*Campaign),
		recipients: make(map[string]*CampaignRecipient),
		batches:    make(map[string]*SendBatch),
		templates:  make(map[string]*MessageTemplate),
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

func generateLikeToLikeRecipients(count int) []LikeToLikeRecipientInput {
	out := make([]LikeToLikeRecipientInput, count)
	for i := 0; i < count; i++ {
		out[i] = LikeToLikeRecipientInput{
			CustomerID:   fmt.Sprintf("cust-%d", i+1),
			CustomerName: fmt.Sprintf("مشتری %d", i+1),
			Mobile:       fmt.Sprintf("0912%07d", i+1),
			MessageText:  fmt.Sprintf("سلام مشتری %d، پیشنهاد ویژه ملک شما", i+1),
		}
	}
	return out
}

func setupTestService(mockClient *mockSMSClient) (Service, *memoryRepo) {
	repo := newMemoryRepo()
	cfg := config.MarketingConfig{
		APIKey:      "test-api-key-12345678",
		BaseURL:     "https://api.sms.ir/v1",
		DefaultLine: "30004505000017",
	}
	svc := NewService(repo, mockClient, cfg, nil)
	return svc, repo
}

// 1. Test Bulk Send for 10 recipients (1 batch of 10)
func TestBulkSend_10Recipients(t *testing.T) {
	mock := &mockSMSClient{}
	svc, repo := setupTestService(mock)
	ctx := context.Background()

	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:       "کمپین تست ۱۰ نفره",
		LineNumber:  "30004505000017",
		MessageText: "متن تست پیامک املاک پالیز",
		Recipients:  generateRecipients(10),
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if res.Campaign.TotalRecipients != 10 {
		t.Errorf("expected 10 recipients, got %d", res.Campaign.TotalRecipients)
	}
	if res.Campaign.BatchCount != 1 {
		t.Errorf("expected 1 batch, got %d", res.Campaign.BatchCount)
	}
	if res.Campaign.AcceptedCount != 10 {
		t.Errorf("expected 10 accepted, got %d", res.Campaign.AcceptedCount)
	}
	if res.Campaign.Status != CampaignStatusCompleted {
		t.Errorf("expected COMPLETED, got %s", res.Campaign.Status)
	}
	if len(mock.bulkCalls) != 1 {
		t.Fatalf("expected 1 call to SMS.ir, got %d", len(mock.bulkCalls))
	}
	if len(mock.bulkCalls[0].Mobiles) != 10 {
		t.Errorf("expected 10 mobiles in batch, got %d", len(mock.bulkCalls[0].Mobiles))
	}

	// Verify all recipients stored as ACCEPTED
	recs, _ := repo.FindAllRecipientsByCampaign(ctx, res.Campaign.ID)
	for _, r := range recs {
		if r.Status != RecipientStatusAccepted {
			t.Errorf("expected recipient %s to be ACCEPTED, got %s", r.Mobile, r.Status)
		}
	}
}

// 2. Test Bulk Send for exactly 100 recipients (1 batch of 100)
func TestBulkSend_Exactly100Recipients(t *testing.T) {
	mock := &mockSMSClient{}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:       "کمپین ۱۰۰ نفره",
		LineNumber:  "30004505000017",
		MessageText: "تست ۱۰۰ تایی",
		Recipients:  generateRecipients(100),
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if res.Campaign.BatchCount != 1 {
		t.Errorf("expected 1 batch for 100 recipients, got %d", res.Campaign.BatchCount)
	}
	if res.Campaign.AcceptedCount != 100 {
		t.Errorf("expected 100 accepted, got %d", res.Campaign.AcceptedCount)
	}
	if len(mock.bulkCalls) != 1 {
		t.Fatalf("expected 1 call to SMS.ir, got %d", len(mock.bulkCalls))
	}
	if len(mock.bulkCalls[0].Mobiles) != 100 {
		t.Errorf("expected 100 mobiles in call, got %d", len(mock.bulkCalls[0].Mobiles))
	}
}

// 3. Test Bulk Send for 150 recipients (2 batches: 100 + 50)
func TestBulkSend_150Recipients_TwoBatches(t *testing.T) {
	mock := &mockSMSClient{}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:       "کمپین ۱۵۰ نفره",
		LineNumber:  "30004505000017",
		MessageText: "تست ۱۵۰ تایی",
		Recipients:  generateRecipients(150),
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if res.Campaign.BatchCount != 2 {
		t.Errorf("expected 2 batches, got %d", res.Campaign.BatchCount)
	}
	if res.Campaign.AcceptedCount != 150 {
		t.Errorf("expected 150 accepted, got %d", res.Campaign.AcceptedCount)
	}
	if len(mock.bulkCalls) != 2 {
		t.Fatalf("expected 2 calls to SMS.ir, got %d", len(mock.bulkCalls))
	}
	if len(mock.bulkCalls[0].Mobiles) != 100 {
		t.Errorf("expected batch 1 to have 100 mobiles, got %d", len(mock.bulkCalls[0].Mobiles))
	}
	if len(mock.bulkCalls[1].Mobiles) != 50 {
		t.Errorf("expected batch 2 to have 50 mobiles, got %d", len(mock.bulkCalls[1].Mobiles))
	}
}

// 4. Test Bulk Send for 250 recipients (3 batches: 100, 100, 50)
func TestBulkSend_250Recipients_ThreeBatches(t *testing.T) {
	mock := &mockSMSClient{}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:       "کمپین ۲۵۰ نفره",
		LineNumber:  "30004505000017",
		MessageText: "تست ۲۵۰ تایی",
		Recipients:  generateRecipients(250),
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if res.Campaign.BatchCount != 3 {
		t.Errorf("expected 3 batches, got %d", res.Campaign.BatchCount)
	}
	if res.Campaign.AcceptedCount != 250 {
		t.Errorf("expected 250 accepted, got %d", res.Campaign.AcceptedCount)
	}
	if len(mock.bulkCalls) != 3 {
		t.Fatalf("expected 3 calls to SMS.ir, got %d", len(mock.bulkCalls))
	}
	if len(mock.bulkCalls[0].Mobiles) != 100 {
		t.Errorf("expected batch 1 size 100, got %d", len(mock.bulkCalls[0].Mobiles))
	}
	if len(mock.bulkCalls[1].Mobiles) != 100 {
		t.Errorf("expected batch 2 size 100, got %d", len(mock.bulkCalls[1].Mobiles))
	}
	if len(mock.bulkCalls[2].Mobiles) != 50 {
		t.Errorf("expected batch 3 size 50, got %d", len(mock.bulkCalls[2].Mobiles))
	}
}

// 5. Test Like-to-Like Send with unique messages per customer
func TestLikeToLikeSend_IndividualMessages(t *testing.T) {
	mock := &mockSMSClient{}
	svc, repo := setupTestService(mock)
	ctx := context.Background()

	recipients := []LikeToLikeRecipientInput{
		{CustomerID: "c1", CustomerName: "علی رضایی", Mobile: "09121111111", MessageText: "سلام علی، ملک فرمانیه آماده است"},
		{CustomerID: "c2", CustomerName: "سارا محمدی", Mobile: "09122222222", MessageText: "سلام سارا، ویلای لواسان تخفیف خورد"},
	}

	res, err := svc.SendLikeToLike(ctx, SendLikeToLikeRequest{
		Title:      "کمپین نظیر به نظیر",
		LineNumber: "30004505000017",
		Recipients: recipients,
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if res.Campaign.AcceptedCount != 2 {
		t.Errorf("expected 2 accepted, got %d", res.Campaign.AcceptedCount)
	}
	if len(mock.likeToLikeCalls) != 1 {
		t.Fatalf("expected 1 call, got %d", len(mock.likeToLikeCalls))
	}

	call := mock.likeToLikeCalls[0]
	if len(call.Mobiles) != 2 || len(call.MessageTexts) != 2 {
		t.Fatalf("mismatched mobiles and texts lengths")
	}
	if call.MessageTexts[0] != "سلام علی، ملک فرمانیه آماده است" {
		t.Errorf("unexpected text for first recipient: %s", call.MessageTexts[0])
	}
	if call.MessageTexts[1] != "سلام سارا، ویلای لواسان تخفیف خورد" {
		t.Errorf("unexpected text for second recipient: %s", call.MessageTexts[1])
	}

	recs, _ := repo.FindAllRecipientsByCampaign(ctx, res.Campaign.ID)
	if len(recs) != 2 {
		t.Fatalf("expected 2 saved recipients, got %d", len(recs))
	}
}

// 6. Test Like-to-Like Send for more than 100 recipients (e.g. 230: 100, 100, 30)
func TestLikeToLikeSend_Over100Recipients(t *testing.T) {
	mock := &mockSMSClient{}
	svc, _ := setupTestService(mock)
	ctx := context.Background()

	res, err := svc.SendLikeToLike(ctx, SendLikeToLikeRequest{
		Title:      "نظیر به نظیر ۲۳۰ تایی",
		LineNumber: "30004505000017",
		Recipients: generateLikeToLikeRecipients(230),
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if res.Campaign.BatchCount != 3 {
		t.Errorf("expected 3 batches, got %d", res.Campaign.BatchCount)
	}
	if res.Campaign.AcceptedCount != 230 {
		t.Errorf("expected 230 accepted, got %d", res.Campaign.AcceptedCount)
	}
	if len(mock.likeToLikeCalls) != 3 {
		t.Fatalf("expected 3 calls, got %d", len(mock.likeToLikeCalls))
	}
	if len(mock.likeToLikeCalls[0].Mobiles) != 100 || len(mock.likeToLikeCalls[0].MessageTexts) != 100 {
		t.Errorf("batch 1 size mismatch")
	}
	if len(mock.likeToLikeCalls[1].Mobiles) != 100 || len(mock.likeToLikeCalls[1].MessageTexts) != 100 {
		t.Errorf("batch 2 size mismatch")
	}
	if len(mock.likeToLikeCalls[2].Mobiles) != 30 || len(mock.likeToLikeCalls[2].MessageTexts) != 30 {
		t.Errorf("batch 3 size mismatch")
	}
}

// 7. Test Phone Number Normalization and Invalid Mobile rejection
func TestBulkSend_InvalidAndDuplicateMobiles(t *testing.T) {
	mock := &mockSMSClient{}
	svc, repo := setupTestService(mock)
	ctx := context.Background()

	recipients := []RecipientInput{
		{CustomerID: "c1", CustomerName: "معتبر ۱", Mobile: "09121111111"},
		{CustomerID: "c2", CustomerName: "معتبر با حروف فارسی", Mobile: "۰۹۱۲۲۲۲۲۲۲۲"},
		{CustomerID: "c3", CustomerName: "نامعتبر کوتاه", Mobile: "0912"},
		{CustomerID: "c4", CustomerName: "تکراری", Mobile: "09121111111"},
	}

	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:       "کمپین شماره‌های مختلط",
		LineNumber:  "30004505000017",
		MessageText: "تست اعتبارسنجی",
		Recipients:  recipients,
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if res.Campaign.TotalRecipients != 4 {
		t.Errorf("expected 4 total, got %d", res.Campaign.TotalRecipients)
	}
	if res.Campaign.AcceptedCount != 2 {
		t.Errorf("expected 2 accepted (the two valid unique ones), got %d", res.Campaign.AcceptedCount)
	}
	if res.Campaign.FailedCount != 2 {
		t.Errorf("expected 2 failed, got %d", res.Campaign.FailedCount)
	}

	// Verify failed recipient reasons
	recs, _ := repo.FindAllRecipientsByCampaign(ctx, res.Campaign.ID)
	failedReasons := make(map[string]string)
	for _, r := range recs {
		if r.Status == RecipientStatusFailed {
			failedReasons[r.CustomerName] = r.LastError
		}
	}
	if failedReasons["نامعتبر کوتاه"] != "شماره موبایل نامعتبر است" {
		t.Errorf("unexpected error message for invalid: %s", failedReasons["نامعتبر کوتاه"])
	}
	if failedReasons["تکراری"] != "شماره موبایل تکراری در این کمپین" {
		t.Errorf("unexpected error message for duplicate: %s", failedReasons["تکراری"])
	}
}

// 8. Test Partial Failure: Batch 1 succeeds, Batch 2 fails -> Batch 1 preserved!
func TestBulkSend_PartialFailure_BatchPreservation(t *testing.T) {
	mock := &mockSMSClient{
		failOnBatchIndex: 1, // Second batch (0-indexed: batch 1) will fail
	}
	svc, repo := setupTestService(mock)
	ctx := context.Background()

	// 150 recipients -> Batch 0 (100) succeeds, Batch 1 (50) fails
	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:       "کمپین شکست بخشی",
		LineNumber:  "30004505000017",
		MessageText: "تست شکست بسته دوم",
		Recipients:  generateRecipients(150),
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if res.Campaign.Status != CampaignStatusPartialFailed {
		t.Errorf("expected status PARTIALLY_FAILED, got %s", res.Campaign.Status)
	}
	if res.Campaign.AcceptedCount != 100 {
		t.Errorf("expected 100 accepted from batch 1, got %d", res.Campaign.AcceptedCount)
	}
	if res.Campaign.RemainingCount != 50 {
		t.Errorf("expected 50 remaining, got %d", res.Campaign.RemainingCount)
	}

	// Verify that the first 100 recipients are ACCEPTED and NOT lost
	recs, _ := repo.FindAllRecipientsByCampaign(ctx, res.Campaign.ID)
	acceptedCount := 0
	failedCount := 0
	for _, r := range recs {
		if r.Status == RecipientStatusAccepted {
			acceptedCount++
		} else if r.Status == RecipientStatusFailed {
			failedCount++
		}
	}
	if acceptedCount != 100 {
		t.Errorf("expected 100 ACCEPTED recipients in repo, got %d", acceptedCount)
	}
	if failedCount != 50 {
		t.Errorf("expected 50 FAILED recipients in repo, got %d", failedCount)
	}
}

// 9. Test Smart Retry: Only failed/remaining recipients are resent; accepted are NEVER resent
func TestRetryCampaign_OnlyRemainingResent(t *testing.T) {
	mock := &mockSMSClient{
		failOnBatchIndex: 1, // batch 1 fails initially
	}
	svc, repo := setupTestService(mock)
	ctx := context.Background()

	// Initial send: 150 recipients -> 100 accepted, 50 failed
	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:       "کمپین تست ارسال مجدد",
		LineNumber:  "30004505000017",
		MessageText: "تست ارسال اولیه",
		Recipients:  generateRecipients(150),
	})
	if err != nil {
		t.Fatalf("initial send failed: %v", err)
	}
	if res.Campaign.AcceptedCount != 100 {
		t.Fatalf("expected 100 accepted initially, got %d", res.Campaign.AcceptedCount)
	}

	// Now fix mock so retry succeeds
	mock.mu.Lock()
	mock.failOnBatchIndex = 0
	mock.batchCounter = 0
	initialCalls := len(mock.bulkCalls)
	mock.mu.Unlock()

	// Retry all remaining
	retryRes, err := svc.RetryCampaign(ctx, res.Campaign.ID, RetryCampaignRequest{})
	if err != nil {
		t.Fatalf("retry failed: %v", err)
	}

	if retryRes.Campaign.AcceptedCount != 150 {
		t.Errorf("expected all 150 to be accepted after retry, got %d", retryRes.Campaign.AcceptedCount)
	}
	if retryRes.Campaign.RemainingCount != 0 {
		t.Errorf("expected 0 remaining, got %d", retryRes.Campaign.RemainingCount)
	}
	if retryRes.Campaign.Status != CampaignStatusCompleted {
		t.Errorf("expected COMPLETED, got %s", retryRes.Campaign.Status)
	}

	// The retry call should have sent ONLY 50 recipients!
	mock.mu.Lock()
	newCalls := len(mock.bulkCalls) - initialCalls
	lastCallSize := len(mock.bulkCalls[len(mock.bulkCalls)-1].Mobiles)
	mock.mu.Unlock()

	if newCalls != 1 {
		t.Errorf("expected 1 retry call, got %d", newCalls)
	}
	if lastCallSize != 50 {
		t.Errorf("expected retry call to contain exactly the 50 remaining recipients, got %d", lastCallSize)
	}

	// Verify all 150 in database are now accepted
	recs, _ := repo.FindAllRecipientsByCampaign(ctx, res.Campaign.ID)
	for _, r := range recs {
		if r.Status != RecipientStatusAccepted {
			t.Errorf("expected recipient %s to be ACCEPTED, got %s", r.Mobile, r.Status)
		}
	}
}

// 10. Test Scheduled Send validation & Cancellation
func TestScheduledSend_AndCancellation(t *testing.T) {
	mock := &mockSMSClient{}
	svc, repo := setupTestService(mock)
	ctx := context.Background()

	// Invalid schedule: only 10 minutes in future (must be at least 1 hour)
	badScheduled := time.Now().UTC().Add(10 * time.Minute).Unix()
	_, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:        "زمان‌بندی نامعتبر",
		LineNumber:   "30004505000017",
		MessageText:  "تست",
		Recipients:   generateRecipients(5),
		SendDateTime: &badScheduled,
	})
	if err == nil {
		t.Fatalf("expected error for schedule under 1 hour in future")
	}

	// Valid schedule: 2 hours in future
	validScheduled := time.Now().UTC().Add(2 * time.Hour).Unix()
	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:        "زمان‌بندی معتبر",
		LineNumber:   "30004505000017",
		MessageText:  "تست زمان‌بندی",
		Recipients:   generateRecipients(5),
		SendDateTime: &validScheduled,
	})
	if err != nil {
		t.Fatalf("unexpected error for valid schedule: %v", err)
	}
	if res.Campaign.Status != CampaignStatusScheduled {
		t.Errorf("expected SCHEDULED status, got %s", res.Campaign.Status)
	}

	// Cancel scheduled campaign
	err = svc.CancelScheduledCampaign(ctx, res.Campaign.ID)
	if err != nil {
		t.Fatalf("cancel scheduled failed: %v", err)
	}

	updated, _ := repo.FindCampaignByID(ctx, res.Campaign.ID)
	if updated.Status != CampaignStatusCancelled {
		t.Errorf("expected CANCELLED status, got %s", updated.Status)
	}
	if len(mock.cancelScheduledCalls) != 1 {
		t.Errorf("expected 1 cancel call to SMS.ir, got %d", len(mock.cancelScheduledCalls))
	}
}

// 11. Test Sync Delivery Status from SMS.ir pack report
func TestSyncDeliveryReport(t *testing.T) {
	mock := &mockSMSClient{}
	svc, repo := setupTestService(mock)
	ctx := context.Background()

	res, err := svc.SendBulk(ctx, SendBulkRequest{
		Title:       "کمپین تحویل",
		LineNumber:  "30004505000017",
		MessageText: "تست تحویل",
		Recipients:  generateRecipients(3),
	})
	if err != nil {
		t.Fatalf("send failed: %v", err)
	}

	recs, _ := repo.FindAllRecipientsByCampaign(ctx, res.Campaign.ID)
	if len(recs) != 3 {
		t.Fatalf("expected 3 recipients")
	}

	// Mock SMS.ir pack report with delivery states
	nowUnix := time.Now().UTC().Unix()
	mock.packReports = map[string][]MessageReportItem{
		"pack-0": {
			{MessageID: recs[0].MessageID, DeliveryState: DeliveryStateDeliveredToHandset, DeliveryDateTime: &nowUnix, Cost: 600},
			{MessageID: recs[1].MessageID, DeliveryState: DeliveryStateUndeliveredHandset, DeliveryDateTime: &nowUnix, Cost: 600},
			{MessageID: recs[2].MessageID, DeliveryState: DeliveryStateFailed, DeliveryDateTime: &nowUnix, Cost: 600},
		},
	}

	synced, err := svc.SyncDeliveryReport(ctx, res.Campaign.ID)
	if err != nil {
		t.Fatalf("sync failed: %v", err)
	}

	if synced.Campaign.DeliveredCount != 1 {
		t.Errorf("expected 1 delivered, got %d", synced.Campaign.DeliveredCount)
	}

	// Check individual recipients
	recsAfter, _ := repo.FindAllRecipientsByCampaign(ctx, res.Campaign.ID)
	statusMap := make(map[string]string)
	for _, r := range recsAfter {
		statusMap[strconv.FormatInt(r.MessageID, 10)] = r.Status
	}
	if statusMap[strconv.FormatInt(recs[0].MessageID, 10)] != RecipientStatusDelivered {
		t.Errorf("expected recipient 0 to be DELIVERED, got %s", statusMap[strconv.FormatInt(recs[0].MessageID, 10)])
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
		Title:       "کمپین خروجی CSV",
		LineNumber:  "30004505000017",
		MessageText: "تست خروجی",
		Recipients:  generateRecipients(5),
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
