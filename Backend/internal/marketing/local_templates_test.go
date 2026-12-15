package marketing

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/config"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

func ctxWithRole(userID, role string) context.Context {
	ctx := requestctx.WithUserID(context.Background(), userID)
	return requestctx.WithUserRole(ctx, role)
}

type capturingSMSClient struct {
	mockSMSClient
	mu               sync.Mutex
	likeToLikeCalls  []LikeToLikePayload
	lines            []string
	likeToLikeErr    error
	failOnBatchIndex int // 1-based; 0 means never fail
}

func (c *capturingSMSClient) GetLines(ctx context.Context, apiKey string) ([]string, error) {
	if len(c.lines) > 0 {
		return c.lines, nil
	}
	return c.mockSMSClient.GetLines(ctx, apiKey)
}

func (c *capturingSMSClient) SendLikeToLike(ctx context.Context, apiKey string, req LikeToLikePayload) (*LikeToLikeResult, error) {
	c.mu.Lock()
	c.likeToLikeCalls = append(c.likeToLikeCalls, req)
	callNum := len(c.likeToLikeCalls)
	err := c.likeToLikeErr
	failIdx := c.failOnBatchIndex
	c.mu.Unlock()

	if err != nil && (failIdx == 0 || callNum == failIdx) {
		return nil, err
	}
	msgIDs := make([]int64, len(req.Mobiles))
	for i := range req.Mobiles {
		msgIDs[i] = int64(900000 + callNum*1000 + i)
	}
	return &LikeToLikeResult{
		PackID:     "pack-test",
		MessageIDs: msgIDs,
		Cost:       float64(len(req.Mobiles)),
	}, nil
}

func TestLocalTemplatePermissions(t *testing.T) {
	repo := newMemoryRepo()
	svc := NewService(repo, &capturingSMSClient{}, config.MarketingConfig{APIKey: "test-key", DefaultLine: "30001234"}, nil)

	superCtx := ctxWithRole("u-super", user.RoleSuperAdmin)
	mgrCtx := ctxWithRole("u-mgr", user.RoleManager)
	consCtx := ctxWithRole("u-cons", user.RoleConsultant)

	// Non-super-admin cannot create
	if _, err := svc.CreateLocalTemplate(mgrCtx, CreateLocalTemplateRequest{
		Title: "تست مدیر", Body: "متن پیامک تبلیغاتی تست", Category: LocalTemplateCategoryPromo,
	}); !errors.Is(err, errormap.ErrForbidden) {
		t.Fatalf("expected ErrForbidden for manager create, got %v", err)
	}
	if _, err := svc.CreateLocalTemplate(consCtx, CreateLocalTemplateRequest{
		Title: "تست مشاور", Body: "متن پیامک تبلیغاتی تست", Category: LocalTemplateCategoryPromo,
	}); !errors.Is(err, errormap.ErrForbidden) {
		t.Fatalf("expected ErrForbidden for consultant create, got %v", err)
	}

	// Super admin can create
	created, err := svc.CreateLocalTemplate(superCtx, CreateLocalTemplateRequest{
		Title: "قالب ویژه", Body: "سلام، فایل‌های جدید مسکونی آماده معرفی است.", Category: LocalTemplateCategoryPromo,
	})
	if err != nil {
		t.Fatalf("super admin create failed: %v", err)
	}

	// Non-super-admin can list and read full text
	list, err := svc.ListLocalTemplates(consCtx, "", "")
	if err != nil || len(list) != 1 || list[0].Body != created.Body {
		t.Fatalf("expected non-super-admin to list full body, got len=%d err=%v", len(list), err)
	}

	// Non-super-admin cannot update, toggle, or delete
	if _, err := svc.UpdateLocalTemplate(mgrCtx, created.ID, UpdateLocalTemplateRequest{
		Title: "ویرایش", Body: "متن جدید پیامک", Category: LocalTemplateCategoryPromo,
	}); !errors.Is(err, errormap.ErrForbidden) {
		t.Fatalf("expected ErrForbidden for manager update, got %v", err)
	}
	if _, err := svc.ToggleLocalTemplate(mgrCtx, created.ID, false); !errors.Is(err, errormap.ErrForbidden) {
		t.Fatalf("expected ErrForbidden for manager toggle, got %v", err)
	}
	if err := svc.DeleteLocalTemplate(mgrCtx, created.ID); !errors.Is(err, errormap.ErrForbidden) {
		t.Fatalf("expected ErrForbidden for manager delete, got %v", err)
	}

	// Super admin can update, toggle, delete
	if _, err := svc.ToggleLocalTemplate(superCtx, created.ID, false); err != nil {
		t.Fatalf("super admin toggle failed: %v", err)
	}
	// Non-super-admin should not see inactive templates
	activeList, err := svc.ListLocalTemplates(consCtx, "", "")
	if err != nil || len(activeList) != 0 {
		t.Fatalf("expected 0 active templates for consultant, got %d", len(activeList))
	}
	// Super admin still sees inactive templates
	allList, err := svc.ListLocalTemplates(superCtx, "", "")
	if err != nil || len(allList) != 1 {
		t.Fatalf("expected 1 template for super admin, got %d", len(allList))
	}
	if err := svc.DeleteLocalTemplate(superCtx, created.ID); err != nil {
		t.Fatalf("super admin delete failed: %v", err)
	}
}

func TestLocalTemplateValidationAndXSS(t *testing.T) {
	repo := newMemoryRepo()
	svc := NewService(repo, &capturingSMSClient{}, config.MarketingConfig{}, nil)
	superCtx := ctxWithRole("u-super", user.RoleSuperAdmin)

	// HTML rejected
	if _, err := svc.CreateLocalTemplate(superCtx, CreateLocalTemplateRequest{
		Title: "تست", Body: "<script>alert(1)</script>سلام", Category: LocalTemplateCategoryPromo,
	}); err == nil {
		t.Fatalf("expected HTML rejection")
	}

	// Title > 60 chars rejected
	longTitle := "این یک عنوان بسیار طولانی است که قطعا از شصت کاراکتر مجاز بیشتر است و باید رد شود"
	if _, err := svc.CreateLocalTemplate(superCtx, CreateLocalTemplateRequest{
		Title: longTitle, Body: "متن معتبر پیامک تبلیغاتی", Category: LocalTemplateCategoryPromo,
	}); err == nil {
		t.Fatalf("expected long title rejection")
	}
}

func TestSeedLocalTemplatesIdempotent(t *testing.T) {
	repo := newMemoryRepo()
	svc := NewService(repo, &capturingSMSClient{}, config.MarketingConfig{}, nil)
	superCtx := ctxWithRole("u-super", user.RoleSuperAdmin)

	if err := svc.SeedLocalTemplates(superCtx); err != nil {
		t.Fatalf("first seed failed: %v", err)
	}
	list1, err := svc.ListLocalTemplates(superCtx, "", "")
	if err != nil {
		t.Fatalf("list failed: %v", err)
	}
	if len(list1) != 22 {
		t.Fatalf("expected 22 seeded templates (20 promo + 2 seasonal), got %d", len(list1))
	}

	// Edit one seeded template
	editedTitle := "عنوان ویرایش‌شده توسط مدیر ارشد"
	if _, err := svc.UpdateLocalTemplate(superCtx, list1[0].ID, UpdateLocalTemplateRequest{
		Title: editedTitle, Body: list1[0].Body, Category: list1[0].Category,
	}); err != nil {
		t.Fatalf("update failed: %v", err)
	}

	// Re-run seed: should not duplicate or overwrite edit
	if err := svc.SeedLocalTemplates(superCtx); err != nil {
		t.Fatalf("second seed failed: %v", err)
	}
	list2, _ := svc.ListLocalTemplates(superCtx, "", "")
	if len(list2) != 22 {
		t.Fatalf("expected 22 templates after re-seed, got %d", len(list2))
	}
	foundEdited := false
	for _, item := range list2 {
		if item.ID == list1[0].ID && item.Title == editedTitle {
			foundEdited = true
		}
	}
	if !foundEdited {
		t.Fatalf("re-seed overwrote super admin edit")
	}
}

func TestSendLikeToLikeBatchingAndLineFallback(t *testing.T) {
	repo := newMemoryRepo()
	client := &capturingSMSClient{
		lines: []string{"30004505000017"},
	}
	svc := NewService(repo, client, config.MarketingConfig{
		APIKey: "test-key",
		// DefaultLine intentionally empty to test GET /v1/line fallback
	}, nil)

	superCtx := ctxWithRole("u-super", user.RoleSuperAdmin)
	tpl, err := svc.CreateLocalTemplate(superCtx, CreateLocalTemplateRequest{
		Title: "کمپین تست", Body: "سلام و احترام، فایل‌های جدید آماده بازدید است.", Category: LocalTemplateCategoryPromo,
	})
	if err != nil {
		t.Fatalf("create template failed: %v", err)
	}

	// 250 recipients -> 3 batches: 100, 100, 50
	recipients := generateRecipients(250)
	consCtx := ctxWithRole("u-cons", user.RoleConsultant)
	res, err := svc.SendLikeToLike(consCtx, SendLikeToLikeRequest{
		Title:           "ارسال گروهی محلی",
		LocalTemplateID: tpl.ID,
		Recipients:      recipients,
	})
	if err != nil {
		t.Fatalf("SendLikeToLike failed: %v", err)
	}
	if res.Campaign.AcceptedCount != 250 || res.Campaign.BatchCount != 3 {
		t.Fatalf("expected 250 accepted in 3 batches, got accepted=%d batches=%d", res.Campaign.AcceptedCount, res.Campaign.BatchCount)
	}
	if len(client.likeToLikeCalls) != 3 {
		t.Fatalf("expected 3 API calls, got %d", len(client.likeToLikeCalls))
	}
	expectedSizes := []int{100, 100, 50}
	for i, call := range client.likeToLikeCalls {
		if len(call.Mobiles) != expectedSizes[i] || len(call.MessageTexts) != expectedSizes[i] {
			t.Fatalf("batch %d: expected len %d, got mobiles=%d texts=%d", i, expectedSizes[i], len(call.Mobiles), len(call.MessageTexts))
		}
		if call.LineNumber != int64(30004505000017) {
			t.Fatalf("expected fallback line 30004505000017, got %v", call.LineNumber)
		}
	}
}

func TestDailyDuplicateProtectionAndRetryAfterFailure(t *testing.T) {
	repo := newMemoryRepo()
	client := &capturingSMSClient{
		lines:         []string{"30004505000017"},
		likeToLikeErr: &SMSProviderError{HTTPStatus: 400, StatusCode: 102, Message: "اعتبار پنل پیامک کافی نیست"},
	}
	svc := NewService(repo, client, config.MarketingConfig{APIKey: "test-key", DefaultLine: "30004505000017"}, nil)
	superCtx := ctxWithRole("u-super", user.RoleSuperAdmin)

	tpl, _ := svc.CreateLocalTemplate(superCtx, CreateLocalTemplateRequest{
		Title: "قالب روزانه", Body: "متن پیامک تست روزانه", Category: LocalTemplateCategoryPromo,
	})

	recips := []RecipientInput{
		{CustomerID: "c1", CustomerName: "علی", Mobile: "09121112233"},
		{CustomerID: "c2", CustomerName: "رضا", Mobile: "+989124445566"},
	}

	// 1. Failed send (status 102) should release reservations so retry is allowed same day
	if _, err := svc.SendLikeToLike(superCtx, SendLikeToLikeRequest{
		Title: "تلاش ناموفق", LocalTemplateID: tpl.ID, Recipients: recips,
	}); err == nil {
		t.Fatalf("expected failure on status 102")
	}

	// Clear error and retry immediately (bypass cooldown by using a second user)
	client.mu.Lock()
	client.likeToLikeErr = nil
	client.mu.Unlock()
	mgrCtx := ctxWithRole("u-mgr", user.RoleManager)

	res, err := svc.SendLikeToLike(mgrCtx, SendLikeToLikeRequest{
		Title: "تلاش موفق", LocalTemplateID: tpl.ID, Recipients: recips,
	})
	if err != nil {
		t.Fatalf("retry after failure should succeed, got %v", err)
	}
	if res.Summary == nil || res.Summary.Sent != 2 {
		t.Fatalf("expected 2 sent, got %+v", res.Summary)
	}

	// 2. Sending again same day is allowed (no hard block), and daily status reports sentToday + campaignTitle
	consCtx := ctxWithRole("u-cons", user.RoleConsultant)
	res2, err := svc.SendLikeToLike(consCtx, SendLikeToLikeRequest{
		Title: "ارسال مجدد همان روز", LocalTemplateID: tpl.ID, Recipients: recips,
	})
	if err != nil {
		t.Fatalf("expected second send same day to succeed, got %v", err)
	}
	if res2.Summary == nil || res2.Summary.Sent != 2 {
		t.Fatalf("expected 2 sent on second same-day send, got %+v", res2.Summary)
	}

	// 3. Check GetDailyRecipientStatus returns SentToday + CampaignTitle + MessageText
	statusRes, err := svc.GetDailyRecipientStatus(consCtx, []string{"09121112233", "09129998877"})
	if err != nil {
		t.Fatalf("GetDailyRecipientStatus failed: %v", err)
	}
	if !statusRes.Statuses["09121112233"].SentToday {
		t.Fatalf("expected 09121112233 SentToday=true")
	}
	if statusRes.Statuses["09121112233"].CampaignTitle == "" || statusRes.Statuses["09121112233"].MessageText == "" {
		t.Fatalf("expected CampaignTitle and MessageText in daily status, got %+v", statusRes.Statuses["09121112233"])
	}
	if statusRes.Statuses["09129998877"].SentToday {
		t.Fatalf("expected 09129998877 SentToday=false")
	}
}

func TestTehranMidnightBoundary(t *testing.T) {
	// 2026-12-15 23:59:59 +03:30 == 2026-12-15 20:29:59 UTC
	beforeMidnight := time.Date(2026, 12, 15, 20, 29, 59, 0, time.UTC)
	// 2026-12-16 00:00:00 +03:30 == 2026-12-15 20:30:00 UTC
	atMidnight := time.Date(2026, 12, 15, 20, 30, 0, 0, time.UTC)

	if got := tehranDateString(beforeMidnight); got != "2026-12-15" {
		t.Fatalf("expected 2026-12-15 before Tehran midnight, got %s", got)
	}
	if got := tehranDateString(atMidnight); got != "2026-12-16" {
		t.Fatalf("expected 2026-12-16 at Tehran midnight, got %s", got)
	}
}

func TestConcurrentDailyLogsRecorded(t *testing.T) {
	repo := newMemoryRepo()
	ctx := context.Background()
	today := tehranDateString(time.Now())

	var wg sync.WaitGroup
	var mu sync.Mutex
	recorded := 0

	for i := 0; i < 10; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			ok, err := repo.ReserveDailySend(ctx, &DailySendLog{
				Mobile:   "09120001111",
				SendDate: today,
				Mode:     "local",
			})
			if err == nil && ok {
				mu.Lock()
				recorded++
				mu.Unlock()
			}
		}()
	}
	wg.Wait()

	if recorded != 10 {
		t.Fatalf("expected all 10 concurrent logs recorded without blocking, got %d", recorded)
	}
}
