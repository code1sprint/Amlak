package marketing

import (
	"context"
	"errors"
	"fmt"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"
	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/phone"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

const (
	MaxLocalTemplateTitleLen = 60
	MaxLocalTemplateBodyLen  = 280
	staleDailyPendingTimeout = 10 * time.Minute
	linesCacheTTL            = 5 * time.Minute
	likeToLikeBatchDelay     = 100 * time.Millisecond
)

var (
	htmlTagRegex = regexp.MustCompile(`<\/?[a-zA-Z!][^>]*>`)
	tehranLoc    = loadTehranLocation()
)

func loadTehranLocation() *time.Location {
	loc, err := time.LoadLocation("Asia/Tehran")
	if err != nil {
		// Fallback to IRST (+03:30) if tzdata is unavailable
		return time.FixedZone("Asia/Tehran", 3*3600+30*60)
	}
	return loc
}

// tehranDateString returns YYYY-MM-DD in Asia/Tehran timezone.
func tehranDateString(t time.Time) string {
	return t.In(tehranLoc).Format("2006-01-02")
}

// ActivityRecorder is a minimal interface for audit logging (matches internal/sms/audit.go).
type ActivityRecorder interface {
	Record(ctx context.Context, in activitylog.Input)
}

func (s *service) SetActivityRecorder(r ActivityRecorder) {
	s.alog = r
}

func (s *service) recordAudit(ctx context.Context, in activitylog.Input) {
	if s.alog == nil {
		return
	}
	s.alog.Record(ctx, in)
}

func isSuperAdmin(ctx context.Context) bool {
	return requestctx.UserRole(ctx) == user.RoleSuperAdmin
}

func validateLocalTemplateInput(title, body, category string) (string, string, string, error) {
	cleanTitle := strings.TrimSpace(title)
	cleanBody := strings.TrimSpace(body)
	cleanCat := strings.TrimSpace(strings.ToLower(category))
	if cleanCat == "" {
		cleanCat = LocalTemplateCategoryPromo
	}

	if utf8.RuneCountInString(cleanTitle) < 2 {
		return "", "", "", errormap.New(400, "عنوان قالب باید حداقل ۲ کاراکتر باشد", errormap.ErrValidation)
	}
	if utf8.RuneCountInString(cleanTitle) > MaxLocalTemplateTitleLen {
		return "", "", "", errormap.New(400, fmt.Sprintf("عنوان قالب نباید بیشتر از %d کاراکتر باشد", MaxLocalTemplateTitleLen), errormap.ErrValidation)
	}
	if utf8.RuneCountInString(cleanBody) < 5 {
		return "", "", "", errormap.New(400, "متن قالب باید حداقل ۵ کاراکتر باشد", errormap.ErrValidation)
	}
	if utf8.RuneCountInString(cleanBody) > MaxLocalTemplateBodyLen {
		return "", "", "", errormap.New(400, fmt.Sprintf("متن قالب نباید بیشتر از %d کاراکتر باشد", MaxLocalTemplateBodyLen), errormap.ErrValidation)
	}
	if cleanCat != LocalTemplateCategoryPromo && cleanCat != LocalTemplateCategorySeasonal {
		return "", "", "", errormap.New(400, "دسته‌بندی قالب نامعتبر است (promo یا seasonal)", errormap.ErrValidation)
	}
	if htmlTagRegex.MatchString(cleanTitle) || htmlTagRegex.MatchString(cleanBody) ||
		strings.Contains(strings.ToLower(cleanBody), "javascript:") ||
		strings.Contains(strings.ToLower(cleanTitle), "javascript:") {
		return "", "", "", errormap.New(400, "استفاده از کد HTML یا اسکریپت در متن قالب مجاز نیست", errormap.ErrValidation)
	}

	return cleanTitle, cleanBody, cleanCat, nil
}

func toLocalTemplateResponse(t *LocalTemplate) *LocalTemplateResponse {
	return &LocalTemplateResponse{
		ID:            t.ID,
		Title:         t.Title,
		Body:          t.Body,
		Category:      t.Category,
		IsActive:      t.IsActive,
		CreatedBy:     t.CreatedBy,
		CreatedByName: t.CreatedByName,
		UpdatedBy:     t.UpdatedBy,
		UpdatedByName: t.UpdatedByName,
		CreatedAt:     t.CreatedAt.Format(time.RFC3339),
		UpdatedAt:     t.UpdatedAt.Format(time.RFC3339),
	}
}

func (s *service) ListLocalTemplates(ctx context.Context, search, category string) ([]*LocalTemplateResponse, error) {
	// Only Super Admin sees inactive templates; other marketing users see active ones only.
	includeInactive := isSuperAdmin(ctx)
	items, err := s.repo.ListLocalTemplates(ctx, strings.TrimSpace(search), strings.TrimSpace(category), includeInactive)
	if err != nil {
		return nil, err
	}
	res := make([]*LocalTemplateResponse, len(items))
	for i, t := range items {
		res[i] = toLocalTemplateResponse(t)
	}
	return res, nil
}

func (s *service) CreateLocalTemplate(ctx context.Context, req CreateLocalTemplateRequest) (*LocalTemplateResponse, error) {
	if !isSuperAdmin(ctx) {
		return nil, errormap.ErrForbidden
	}

	title, body, category, err := validateLocalTemplateInput(req.Title, req.Body, req.Category)
	if err != nil {
		return nil, err
	}

	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	callerID := requestctx.UserID(ctx)
	callerName := s.resolveUserName(ctx, callerID)

	tpl := &LocalTemplate{
		ID:            uuid.NewString(),
		Title:         title,
		Body:          body,
		Category:      category,
		IsActive:      isActive,
		CreatedBy:     callerID,
		CreatedByName: callerName,
		UpdatedBy:     callerID,
		UpdatedByName: callerName,
	}
	if err := s.repo.CreateLocalTemplate(ctx, tpl); err != nil {
		return nil, err
	}

	s.recordAudit(ctx, activitylog.Input{
		Action:      activitylog.ActionCreate,
		Module:      "MARKETING",
		EntityType:  "local_template",
		EntityID:    tpl.ID,
		Description: fmt.Sprintf("ایجاد قالب محلی پیامک: %s", tpl.Title),
		Metadata: map[string]any{
			"category": tpl.Category,
			"isActive": tpl.IsActive,
		},
	})

	return toLocalTemplateResponse(tpl), nil
}

func (s *service) UpdateLocalTemplate(ctx context.Context, id string, req UpdateLocalTemplateRequest) (*LocalTemplateResponse, error) {
	if !isSuperAdmin(ctx) {
		return nil, errormap.ErrForbidden
	}

	tpl, err := s.repo.FindLocalTemplateByID(ctx, id)
	if err != nil {
		return nil, err
	}

	title, body, category, err := validateLocalTemplateInput(req.Title, req.Body, req.Category)
	if err != nil {
		return nil, err
	}

	callerID := requestctx.UserID(ctx)
	callerName := s.resolveUserName(ctx, callerID)

	oldTitle := tpl.Title
	oldBody := tpl.Body
	oldCat := tpl.Category
	oldActive := tpl.IsActive

	tpl.Title = title
	tpl.Body = body
	tpl.Category = category
	if req.IsActive != nil {
		tpl.IsActive = *req.IsActive
	}
	tpl.UpdatedBy = callerID
	tpl.UpdatedByName = callerName

	if err := s.repo.UpdateLocalTemplate(ctx, tpl); err != nil {
		return nil, err
	}

	s.recordAudit(ctx, activitylog.Input{
		Action:      activitylog.ActionUpdate,
		Module:      "MARKETING",
		EntityType:  "local_template",
		EntityID:    tpl.ID,
		Description: fmt.Sprintf("ویرایش قالب محلی پیامک: %s", tpl.Title),
		Changes: []activitylog.FieldChange{
			{Field: "title", OldValue: oldTitle, NewValue: tpl.Title},
			{Field: "body", OldValue: oldBody, NewValue: tpl.Body},
			{Field: "category", OldValue: oldCat, NewValue: tpl.Category},
			{Field: "isActive", OldValue: oldActive, NewValue: tpl.IsActive},
		},
	})

	return toLocalTemplateResponse(tpl), nil
}

func (s *service) ToggleLocalTemplate(ctx context.Context, id string, isActive bool) (*LocalTemplateResponse, error) {
	if !isSuperAdmin(ctx) {
		return nil, errormap.ErrForbidden
	}

	tpl, err := s.repo.FindLocalTemplateByID(ctx, id)
	if err != nil {
		return nil, err
	}

	oldActive := tpl.IsActive
	callerID := requestctx.UserID(ctx)
	tpl.IsActive = isActive
	tpl.UpdatedBy = callerID
	tpl.UpdatedByName = s.resolveUserName(ctx, callerID)

	if err := s.repo.UpdateLocalTemplate(ctx, tpl); err != nil {
		return nil, err
	}

	s.recordAudit(ctx, activitylog.Input{
		Action:      activitylog.ActionUpdate,
		Module:      "MARKETING",
		EntityType:  "local_template",
		EntityID:    tpl.ID,
		Description: fmt.Sprintf("تغییر وضعیت قالب محلی پیامک: %s", tpl.Title),
		Changes: []activitylog.FieldChange{
			{Field: "isActive", OldValue: oldActive, NewValue: tpl.IsActive},
		},
	})

	return toLocalTemplateResponse(tpl), nil
}

func (s *service) DeleteLocalTemplate(ctx context.Context, id string) error {
	if !isSuperAdmin(ctx) {
		return errormap.ErrForbidden
	}

	tpl, err := s.repo.FindLocalTemplateByID(ctx, id)
	if err != nil {
		return err
	}

	if err := s.repo.SoftDeleteLocalTemplate(ctx, id); err != nil {
		return err
	}

	s.recordAudit(ctx, activitylog.Input{
		Action:      activitylog.ActionDelete,
		Module:      "MARKETING",
		EntityType:  "local_template",
		EntityID:    id,
		Description: fmt.Sprintf("حذف قالب محلی پیامک: %s", tpl.Title),
	})

	return nil
}

func (s *service) resolveUserName(ctx context.Context, userID string) string {
	if s.userLookup == nil || strings.TrimSpace(userID) == "" {
		return ""
	}
	u, err := s.userLookup.GetByID(ctx, userID)
	if err != nil || u == nil {
		return ""
	}
	return u.Name
}

// resolveSenderLineNumber resolves the sender line from DB settings (marketing_settings or /settings?tab=sms),
// then from GET /v1/line (cached briefly), and finally falls back to env/config default.
func (s *service) resolveSenderLineNumber(ctx context.Context, apiKey, _ string) (int64, string, error) {
	var lineStr string
	if dbSettings, err := s.repo.GetSettings(ctx); err == nil && dbSettings != nil {
		lineStr = strings.TrimSpace(dbSettings.DefaultLine)
	}
	if lineStr == "" && s.globalSMSProvider != nil {
		if _, gLine, err := s.globalSMSProvider(ctx); err == nil {
			lineStr = strings.TrimSpace(gLine)
		}
	}
	if lineStr == "" {
		if lines, err := s.getCachedActiveLines(ctx, apiKey); err == nil && len(lines) > 0 {
			lineStr = strings.TrimSpace(lines[0])
		}
	}
	if lineStr == "" {
		lineStr = strings.TrimSpace(s.cfg.DefaultLine)
	}
	if lineStr == "" {
		return 0, "", errormap.New(400, "شماره خط ارسال‌کننده در تنظیمات پیامک یا پنل sms.ir یافت نشد. لطفاً ابتدا شماره خط را تنظیم کنید", errormap.ErrValidation)
	}
	lineNum, err := strconv.ParseInt(lineStr, 10, 64)
	if err != nil || lineNum <= 0 {
		return 0, "", errormap.New(400, "شماره خط ارسال‌کننده نامعتبر است", errormap.ErrValidation)
	}
	return lineNum, lineStr, nil
}

func (s *service) getCachedActiveLines(ctx context.Context, apiKey string) ([]string, error) {
	s.lineCacheMu.Lock()
	if s.lineCacheAPIKey == apiKey && time.Now().Before(s.lineCacheExpires) && len(s.lineCacheItems) > 0 {
		cached := make([]string, len(s.lineCacheItems))
		copy(cached, s.lineCacheItems)
		s.lineCacheMu.Unlock()
		return cached, nil
	}
	s.lineCacheMu.Unlock()

	lines, err := s.smsClient.GetLines(ctx, apiKey)
	if err != nil {
		return nil, err
	}

	s.lineCacheMu.Lock()
	s.lineCacheAPIKey = apiKey
	s.lineCacheItems = make([]string, len(lines))
	copy(s.lineCacheItems, lines)
	s.lineCacheExpires = time.Now().Add(linesCacheTTL)
	s.lineCacheMu.Unlock()

	return lines, nil
}

func (s *service) GetDailyRecipientStatus(ctx context.Context, mobiles []string) (*DailyStatusResponse, error) {
	_ = s.repo.CleanupStaleDailyPending(ctx, time.Now().UTC().Add(-staleDailyPendingTimeout))

	today := tehranDateString(time.Now())
	normalized := make([]string, 0, len(mobiles))
	seen := make(map[string]bool, len(mobiles))
	for _, m := range mobiles {
		norm := phone.NormalizeIranMobile(m)
		if norm != "" && !seen[norm] {
			seen[norm] = true
			normalized = append(normalized, norm)
		}
	}

	logs, err := s.repo.FindDailySendStatusByMobiles(ctx, today, normalized)
	if err != nil {
		return nil, err
	}

	statuses := make(map[string]DailyStatusItem, len(normalized))
	for _, norm := range normalized {
		if entry, ok := logs[norm]; ok {
			statuses[norm] = DailyStatusItem{
				SentToday:     true,
				Status:        entry.Status,
				Mode:          entry.Mode,
				CampaignTitle: entry.CampaignTitle,
				MessageText:   entry.MessageText,
			}
		} else {
			statuses[norm] = DailyStatusItem{
				SentToday: false,
			}
		}
	}

	return &DailyStatusResponse{
		Date:     today,
		Statuses: statuses,
	}, nil
}

func (s *service) sendLikeToLikeWithRetry(ctx context.Context, apiKey string, payload LikeToLikePayload) (*LikeToLikeResult, error) {
	var lastErr error
	for attempt := 0; attempt <= maxRateLimitRetries; attempt++ {
		if attempt > 0 {
			backoff := time.Duration(attempt) * 800 * time.Millisecond
			timer := time.NewTimer(backoff)
			select {
			case <-ctx.Done():
				timer.Stop()
				return nil, ctx.Err()
			case <-timer.C:
			}
		}
		res, err := s.smsClient.SendLikeToLike(ctx, apiKey, payload)
		if err == nil {
			return res, nil
		}
		lastErr = err
		var provErr *SMSProviderError
		if errors.As(err, &provErr) && provErr.IsRateLimit() {
			continue
		}
		return nil, err
	}
	return nil, lastErr
}

func (s *service) SendLikeToLike(ctx context.Context, req SendLikeToLikeRequest) (*CampaignDetailResponse, error) {
	callerID := requestctx.UserID(ctx)
	if err := s.checkAndRecordSendGuards(callerID, strings.TrimSpace(req.IdempotencyKey)); err != nil {
		return nil, err
	}

	title := strings.TrimSpace(req.Title)
	if title == "" || utf8.RuneCountInString(title) < 2 {
		return nil, errormap.New(400, "لطفاً عنوان کمپین را وارد کنید (حداقل ۲ کاراکتر)", errormap.ErrValidation)
	}
	if utf8.RuneCountInString(title) > MaxCampaignTitleLen {
		return nil, errormap.New(400, "عنوان کمپین نباید بیشتر از ۱۰۰ کاراکتر باشد", errormap.ErrValidation)
	}

	localTplID := strings.TrimSpace(req.LocalTemplateID)
	if localTplID == "" {
		return nil, errormap.New(400, "انتخاب قالب محلی الزامی است", errormap.ErrValidation)
	}

	if len(req.Recipients) == 0 {
		return nil, errormap.New(400, "حداقل یک مخاطب برای ارسال انتخاب کنید", errormap.ErrValidation)
	}
	if len(req.Recipients) > MaxCampaignRecipients {
		return nil, errormap.New(400, fmt.Sprintf("حداکثر تعداد مخاطبان در هر کمپین %d نفر است", MaxCampaignRecipients), errormap.ErrValidation)
	}

	tpl, err := s.repo.FindLocalTemplateByID(ctx, localTplID)
	if err != nil {
		if errors.Is(err, errormap.ErrNotFound) {
			return nil, errormap.New(404, "قالب محلی انتخاب‌شده یافت نشد", errormap.ErrNotFound)
		}
		return nil, err
	}
	if !tpl.IsActive {
		return nil, errormap.New(400, "این قالب محلی غیرفعال است و امکان ارسال با آن وجود ندارد", errormap.ErrValidation)
	}

	apiKey, _, defaultLine := s.resolveCredentials(ctx)
	if apiKey == "" {
		return nil, errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
	}

	lineNum, lineStr, err := s.resolveSenderLineNumber(ctx, apiKey, defaultLine)
	if err != nil {
		return nil, err
	}

	// Clean up stale pending daily reservations before reserving
	_ = s.repo.CleanupStaleDailyPending(ctx, time.Now().UTC().Add(-staleDailyPendingTimeout))
	today := tehranDateString(time.Now())

	callerName := s.resolveUserName(ctx, callerID)
	campaignID := uuid.NewString()

	type reservedTarget struct {
		rec        *CampaignRecipient
		apiMobile  string
		dailyLogID string
	}
	var validTargets []reservedTarget
	var skippedRecipients []*CampaignRecipient
	seenMobiles := make(map[string]bool)
	summary := &CampaignSendSummary{}

	for _, r := range req.Recipients {
		apiMobile, ok := phone.ExtractLocalMobile(r.Mobile)
		normMobile := phone.NormalizeIranMobile(r.Mobile)
		name := strings.TrimSpace(r.CustomerName)
		if name == "" {
			name = "مشتری"
		}

		if !ok || normMobile == "" {
			summary.Invalid++
			skippedRecipients = append(skippedRecipients, &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       strings.TrimSpace(r.Mobile),
				MessageText:  tpl.Body,
				Status:       RecipientStatusFailed,
				Attempts:     1,
				LastError:    "شماره موبایل نامعتبر است",
			})
			continue
		}

		if seenMobiles[normMobile] {
			summary.SkippedDuplicate++
			skippedRecipients = append(skippedRecipients, &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       normMobile,
				MessageText:  tpl.Body,
				Status:       RecipientStatusFailed,
				Attempts:     1,
				LastError:    "شماره موبایل تکراری در این کمپین",
			})
			continue
		}
		seenMobiles[normMobile] = true

		logID := uuid.NewString()
		_, resErr := s.repo.ReserveDailySend(ctx, &DailySendLog{
			ID:            logID,
			Mobile:        normMobile,
			SendDate:      today,
			Mode:          "local",
			TemplateRef:   tpl.ID,
			CampaignID:    campaignID,
			CampaignTitle: title,
			MessageText:   tpl.Body,
		})
		if resErr != nil {
			return nil, resErr
		}

		validTargets = append(validTargets, reservedTarget{
			rec: &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       normMobile,
				MessageText:  tpl.Body,
				Status:       RecipientStatusPending,
			},
			apiMobile:  apiMobile,
			dailyLogID: logID,
		})
	}

	allRecipients := make([]*CampaignRecipient, 0, len(validTargets)+len(skippedRecipients))
	for _, t := range validTargets {
		allRecipients = append(allRecipients, t.rec)
	}
	allRecipients = append(allRecipients, skippedRecipients...)

	now := time.Now().UTC()
	if len(validTargets) == 0 {
		c := &Campaign{
			ID:              campaignID,
			Title:           title,
			Type:            CampaignTypeLikeToLike,
			LineNumber:      lineStr,
			MessageText:     tpl.Body,
			TemplateID:      tpl.ID,
			TotalRecipients: len(allRecipients),
			BatchCount:      0,
			AcceptedCount:   0,
			DeliveredCount:  0,
			FailedCount:     len(skippedRecipients),
			RemainingCount:  len(skippedRecipients),
			Status:          CampaignStatusFailed,
			CreatedBy:       callerID,
			CreatedByName:   callerName,
			CreatedAt:       now,
			UpdatedAt:       now,
		}
		_ = s.repo.CreateCampaign(ctx, c)
		_ = s.repo.CreateRecipientsBulk(ctx, allRecipients)
		detail, err := s.GetCampaign(ctx, campaignID)
		if err != nil {
			return nil, err
		}
		detail.Summary = summary
		return detail, nil
	}

	batchCount := (len(validTargets) + MaxBatchSize - 1) / MaxBatchSize
	campaign := &Campaign{
		ID:              campaignID,
		Title:           title,
		Type:            CampaignTypeLikeToLike,
		LineNumber:      lineStr,
		MessageText:     tpl.Body,
		TemplateID:      tpl.ID,
		TotalRecipients: len(allRecipients),
		BatchCount:      batchCount,
		AcceptedCount:   0,
		DeliveredCount:  0,
		FailedCount:     len(skippedRecipients),
		RemainingCount:  len(allRecipients),
		Status:          CampaignStatusSending,
		CreatedBy:       callerID,
		CreatedByName:   callerName,
		CreatedAt:       now,
		UpdatedAt:       now,
	}

	if err := s.repo.CreateCampaign(ctx, campaign); err != nil {
		for _, t := range validTargets {
			_ = s.repo.MarkDailySendFailed(ctx, t.dailyLogID, 0, "خطا در ثبت کمپین")
		}
		return nil, err
	}
	if err := s.repo.CreateRecipientsBulk(ctx, allRecipients); err != nil {
		for _, t := range validTargets {
			_ = s.repo.MarkDailySendFailed(ctx, t.dailyLogID, 0, "خطا در ثبت مخاطبان کمپین")
		}
		return nil, err
	}

	s.activeLocks.Store(campaignID, true)
	defer s.activeLocks.Delete(campaignID)

	var totalCost float64
	var acceptedCount int
	var fatalError error

	for batchIdx := 0; batchIdx < batchCount; batchIdx++ {
		start := batchIdx * MaxBatchSize
		end := start + MaxBatchSize
		if end > len(validTargets) {
			end = len(validTargets)
		}
		chunk := validTargets[start:end]

		if batchIdx > 0 {
			timer := time.NewTimer(likeToLikeBatchDelay)
			select {
			case <-ctx.Done():
				timer.Stop()
				fatalError = ctx.Err()
			case <-timer.C:
			}
			if fatalError != nil {
				for _, t := range validTargets[start:] {
					t.rec.Status = RecipientStatusFailed
					t.rec.LastError = "ارسال لغو شد"
					_ = s.repo.UpdateRecipient(ctx, t.rec)
					_ = s.repo.MarkDailySendFailed(ctx, t.dailyLogID, 0, "ارسال لغو شد")
					summary.Failed++
				}
				break
			}
		}

		mobiles := make([]string, len(chunk))
		texts := make([]string, len(chunk))
		for i, t := range chunk {
			mobiles[i] = t.apiMobile
			texts[i] = tpl.Body
			t.rec.BatchIndex = batchIdx
		}

		res, sendErr := s.sendLikeToLikeWithRetry(ctx, apiKey, LikeToLikePayload{
			LineNumber:   lineNum,
			MessageTexts: texts,
			Mobiles:      mobiles,
		})

		attemptAt := time.Now().UTC()
		if sendErr != nil {
			var provErr *SMSProviderError
			errCode := 0
			if errors.As(sendErr, &provErr) {
				errCode = provErr.StatusCode
			}
			for _, t := range chunk {
				t.rec.Status = RecipientStatusFailed
				t.rec.LastError = sendErr.Error()
				t.rec.Attempts++
				t.rec.LastAttemptAt = &attemptAt
				_ = s.repo.UpdateRecipient(ctx, t.rec)
				_ = s.repo.MarkDailySendFailed(ctx, t.dailyLogID, errCode, sendErr.Error())
				summary.Failed++
			}
			_ = s.repo.CreateBatch(ctx, &SendBatch{
				ID:             uuid.NewString(),
				CampaignID:     campaignID,
				BatchIndex:     batchIdx,
				RecipientCount: len(chunk),
				AcceptedCount:  0,
				FailedCount:    len(chunk),
				Error:          sendErr.Error(),
				SentAt:         &attemptAt,
				Status:         "FAILED",
			})

			if provErr != nil && provErr.IsAccountFailure() {
				fatalError = sendErr
				for j := end; j < len(validTargets); j++ {
					validTargets[j].rec.Status = RecipientStatusFailed
					validTargets[j].rec.LastError = sendErr.Error()
					validTargets[j].rec.LastAttemptAt = &attemptAt
					_ = s.repo.UpdateRecipient(ctx, validTargets[j].rec)
					_ = s.repo.MarkDailySendFailed(ctx, validTargets[j].dailyLogID, errCode, sendErr.Error())
					summary.Failed++
				}
				break
			}
			continue
		}

		var perMsgCost float64
		if len(chunk) > 0 && res.Cost > 0 {
			perMsgCost = res.Cost / float64(len(chunk))
		}
		for i, t := range chunk {
			var msgID int64
			if i < len(res.MessageIDs) {
				msgID = res.MessageIDs[i]
			}
			t.rec.Status = RecipientStatusAccepted
			t.rec.MessageID = msgID
			t.rec.PackID = res.PackID
			t.rec.Cost = perMsgCost
			t.rec.SentAt = &attemptAt
			t.rec.Attempts++
			t.rec.LastAttemptAt = &attemptAt
			_ = s.repo.UpdateRecipient(ctx, t.rec)
			_ = s.repo.MarkDailySendSent(ctx, t.dailyLogID, msgID)
		}

		_ = s.repo.CreateBatch(ctx, &SendBatch{
			ID:             uuid.NewString(),
			CampaignID:     campaignID,
			BatchIndex:     batchIdx,
			PackID:         res.PackID,
			RecipientCount: len(chunk),
			AcceptedCount:  len(chunk),
			FailedCount:    0,
			Cost:           res.Cost,
			SentAt:         &attemptAt,
			Status:         "ACCEPTED",
		})

		acceptedCount += len(chunk)
		totalCost += res.Cost
		summary.Sent += len(chunk)
	}

	campaign.AcceptedCount = acceptedCount
	campaign.FailedCount = len(allRecipients) - acceptedCount
	campaign.RemainingCount = campaign.FailedCount
	campaign.TotalCost = totalCost
	sentTime := time.Now().UTC()
	campaign.SentAt = &sentTime

	if acceptedCount == len(allRecipients) {
		campaign.Status = CampaignStatusCompleted
	} else if acceptedCount > 0 {
		campaign.Status = CampaignStatusPartialFailed
	} else {
		campaign.Status = CampaignStatusFailed
	}

	_ = s.repo.UpdateCampaign(ctx, campaign)

	if fatalError != nil && acceptedCount == 0 {
		return nil, errormap.New(400, fatalError.Error(), fatalError)
	}

	detail, err := s.GetCampaign(ctx, campaignID)
	if err != nil {
		return nil, err
	}
	detail.Summary = summary
	return detail, nil
}

// SeedLocalTemplates idempotently inserts ~20 real-estate promotional templates + 2 seasonal templates.
// It never duplicates on re-run and never overwrites edits made by Super Admin.
func (s *service) SeedLocalTemplates(ctx context.Context) error {
	seeds := []LocalTemplate{
		// 20 Real Estate Promotional Templates (category: promo, <= 140 chars, polite/warm Persian, no customer name placeholder)
		{
			SeedKey:  "seed_promo_01",
			Title:    "معرفی فایل‌های جدید مسکونی",
			Body:     "سلام و احترام. فایل‌های جدید آپارتمان با شرایط متنوع در منطقه ثبت شده است. برای دریافت اطلاعات و مشاوره در خدمت شما هستیم.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_02",
			Title:    "کارشناسی و قیمت‌گذاری رایگان ملک",
			Body:     "همراه گرامی، برای اطلاع از ارزش واقعی ملک خود می‌توانید از خدمات کارشناسی و مشاوره رایگان کارشناسان ما بهره‌مند شوید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_03",
			Title:    "فرصت‌های رهن و اجاره",
			Body:     "سلام. گزینه‌های به‌روز رهن و اجاره متناسب با بودجه‌های مختلف آماده معرفی است. در صورت نیاز با مشاوران ما در تماس باشید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_04",
			Title:    "پیشنهادهای سرمایه‌گذاری ملکی",
			Body:     "با درود. برای آشنایی با فرصت‌های مطمئن سرمایه‌گذاری در بخش مسکن و زمین، کارشناسان ما آماده ارائه مشاوره تخصصی هستند.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_05",
			Title:    "املاک تجاری و اداری",
			Body:     "سلام و احترام. فایل‌های منتخب اداری و تجاری در موقعیت‌های مناسب شهری آماده ارائه به شماست. برای هماهنگی بازدید با ما تماس بگیرید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_06",
			Title:    "فایل‌های زمین و کلنگی",
			Body:     "همراه گرامی، قطعات زمین و املاک کلنگی با مدارک کامل و شرایط مناسب برای ساخت و سرمایه‌گذاری موجود است. با کمال میل پاسخگوی شماییم.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_07",
			Title:    "پیگیری درخواست قبلی مشتری",
			Body:     "سلام. امیدواریم سلامت باشید. موارد تازه‌ای متناسب با معیارهای جستجوی قبلی شما ثبت شده است؛ در صورت تمایل با ما در ارتباط باشید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_08",
			Title:    "دعوت به بازدید حضوری",
			Body:     "با درود. امکان هماهنگی بازدید حضوری از فایل‌های منتخب این هفته فراهم است. برای رزرو زمان مناسب با مشاور خود تماس بگیرید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_09",
			Title:    "اطلاع‌رسانی کاهش قیمت",
			Body:     "سلام و احترام. برخی از فایل‌های منتخب مسکونی با تعدیل قیمت و شرایط جدید آماده معامله هستند. برای اطلاع از جزئیات در خدمتیم.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_10",
			Title:    "تشکر پس از انجام معامله",
			Body:     "همراه گرامی، از اعتماد و انتخاب شما صمیمانه سپاسگزاریم. برایتان آرامش و برکت آرزومندیم و همواره در کنارتان هستیم.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_11",
			Title:    "دعوت به معرفی دوستان",
			Body:     "سلام. اگر از خدمات مشاوره ما رضایت داشته‌اید، معرفی ما به دوستان و آشنایانتان مایه افتخار ماست. با سپاس از همراهی شما.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_12",
			Title:    "گزارش وضعیت بازار مسکن",
			Body:     "با درود. برای اطلاع از آخرین وضعیت معاملات و روند قیمت‌ها در منطقه، می‌توانید از مشاوره تحلیلی کارشناسان ما استفاده کنید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_13",
			Title:    "سپردن ملک برای فروش یا اجاره",
			Body:     "سلام و احترام. در صورت تمایل به فروش یا اجاره ملک خود در کوتاه‌ترین زمان و با اطمینان خاطر، مشخصات آن را به ما بسپارید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_14",
			Title:    "واحدهای نوساز و کلیدنخورده",
			Body:     "همراه گرامی، فایل‌های نوساز و خوش‌نقشه با امکانات کامل و سند آماده انتقال معرفی می‌شوند. برای بازدید با ما همراه باشید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_15",
			Title:    "مشاوره حقوقی و قراردادهای ملکی",
			Body:     "سلام. تیم ما از مرحله انتخاب تا تنظیم قرارداد قانونی و امن در کنار شماست. برای دریافت مشاوره تخصصی با ما در تماس باشید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_16",
			Title:    "پیشنهادهای ویلایی و باغ",
			Body:     "با درود. مجموعه‌ای از املاک ویلایی و باغی خوش‌آب‌وهوا با مدارک معتبر آماده معرفی است. خوشحال می‌شویم میزبان شما باشیم.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_17",
			Title:    "واحدهای نقلی و اقتصادی",
			Body:     "سلام و احترام. گزینه‌های خوش‌قیمت و نقلی مناسب سکونت زوج‌های جوان و سرمایه‌گذاری ثبت شده است. برای اطلاعات بیشتر پیام دهید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_18",
			Title:    "تمدید و بازبینی قرارداد اجاره",
			Body:     "همراه گرامی، در صورت نزدیک بودن زمان تمدید یا جابه‌جایی ملک، مشاوران ما آماده راهنمایی و معرفی بهترین گزینه‌ها هستند.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_19",
			Title:    "پروژه‌های پیش‌فروش معتبر",
			Body:     "سلام. پروژه‌های پیش‌فروش با سازندگان خوش‌نام و شرایط پرداخت مرحله‌ای قابل بررسی است. برای دریافت جزئیات با ما تماس بگیرید.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		{
			SeedKey:  "seed_promo_20",
			Title:    "تبریک اعیاد و مناسبت‌ها",
			Body:     "همراه گرامی، فرا رسیدن این ایام فرخنده را صمیمانه تبریک می‌گوییم و برایتان تندرستی، شادی و روزهایی پر از خیر و برکت آرزومندیم.",
			Category: LocalTemplateCategoryPromo,
			IsActive: true,
		},
		// 2 Seasonal Templates (category: seasonal, no hardcoded year)
		{
			SeedKey:  "seed_seasonal_yalda",
			Title:    "تبریک شب یلدا",
			Body:     "همراه گرامی، بلندترین شب سال و یلدای زیبا بر شما و خانواده محترمتان مبارک. برایتان دلی گرم، تندرستی و شادی همیشگی آرزومندیم.",
			Category: LocalTemplateCategorySeasonal,
			IsActive: true,
		},
		{
			SeedKey:  "seed_seasonal_nowruz",
			Title:    "تبریک عید نوروز",
			Body:     "فرا رسیدن بهار و عید نوروز بر شما مبارک باد. سالی سرشار از آرامش، تندرستی، موفقیت و خانه‌ای پر از مهر برایتان آرزومندیم.",
			Category: LocalTemplateCategorySeasonal,
			IsActive: true,
		},
	}

	const localTemplateSignature = "\nاملاک پالیز\nوبسایت : https://amlakepaliz.ir/"

	for _, sItem := range seeds {
		existing, err := s.repo.FindLocalTemplateBySeedKey(ctx, sItem.SeedKey)
		if err == nil && existing != nil {
			continue // Already seeded (or edited/soft-deleted by Super Admin)
		}
		if err != nil && !errors.Is(err, errormap.ErrNotFound) {
			return err
		}
		item := sItem
		item.ID = uuid.NewString()
		item.Body = strings.TrimSpace(sItem.Body) + localTemplateSignature
		if err := s.repo.CreateLocalTemplate(ctx, &item); err != nil {
			// Ignore duplicate key error in case of concurrent startup
			continue
		}
	}
	return nil
}
