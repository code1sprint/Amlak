package marketing

import (
	"bytes"
	"context"
	"encoding/csv"
	"fmt"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/config"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/phone"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

const (
	MaxBatchSize = 100
)

type Service interface {
	EnsureIndexes(ctx context.Context) error
	SeedDefaultTemplates(ctx context.Context) error
	SetGlobalSMSProvider(provider GlobalSMSProviderFunc)

	// Overall Stats & Settings
	GetStats(ctx context.Context) (*StatsResponse, error)
	GetCredit(ctx context.Context) (float64, error)
	GetLines(ctx context.Context) ([]string, error)
	GetSettings(ctx context.Context) (*SettingsResponse, error)
	UpdateSettings(ctx context.Context, req UpdateSettingsRequest) (*SettingsResponse, error)

	// Sending
	SendBulk(ctx context.Context, req SendBulkRequest) (*CampaignDetailResponse, error)
	SendLikeToLike(ctx context.Context, req SendLikeToLikeRequest) (*CampaignDetailResponse, error)
	RetryCampaign(ctx context.Context, campaignID string, req RetryCampaignRequest) (*CampaignDetailResponse, error)
	CancelScheduledCampaign(ctx context.Context, campaignID string) error
	SyncDeliveryReport(ctx context.Context, campaignID string) (*CampaignDetailResponse, error)

	// Campaigns & Recipients
	ListCampaigns(ctx context.Context, q ListCampaignsQuery) (*PaginatedCampaignsResponse, error)
	GetCampaign(ctx context.Context, id string) (*CampaignDetailResponse, error)
	ListRecipients(ctx context.Context, campaignID string, q ListRecipientsQuery) (*PaginatedRecipientsResponse, error)
	ExportRecipientsCSV(ctx context.Context, campaignID string) ([]byte, string, error)

	// Templates
	ListTemplates(ctx context.Context, search, usageType string) ([]*TemplateResponse, error)
	CreateTemplate(ctx context.Context, req CreateTemplateRequest) (*TemplateResponse, error)
	GetTemplate(ctx context.Context, id string) (*TemplateResponse, error)
	UpdateTemplate(ctx context.Context, id string, req UpdateTemplateRequest) (*TemplateResponse, error)
	DeleteTemplate(ctx context.Context, id string) error
}

type GlobalSMSProviderFunc func(ctx context.Context) (apiKey string, defaultLine string, err error)

type service struct {
	repo              Repository
	smsClient         SMSClient
	cfg               config.MarketingConfig
	userLookup        user.Service
	globalSMSProvider GlobalSMSProviderFunc
	activeLocks       sync.Map // campaignID -> bool (guards against concurrent send/retry)
}

func (s *service) SetGlobalSMSProvider(provider GlobalSMSProviderFunc) {
	s.globalSMSProvider = provider
}

func NewService(repo Repository, smsClient SMSClient, cfg config.MarketingConfig, userLookup user.Service) Service {
	if smsClient == nil {
		smsClient = NewSMSClient(cfg.BaseURL)
	}
	return &service{
		repo:       repo,
		smsClient:  smsClient,
		cfg:        cfg,
		userLookup: userLookup,
	}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

// resolveCredentials returns the active API key, base URL, and default line (checking DB settings first, falling back to global SMS panel settings, then config).
func (s *service) resolveCredentials(ctx context.Context) (apiKey, baseURL, defaultLine string) {
	apiKey = s.cfg.APIKey
	baseURL = s.cfg.BaseURL
	defaultLine = s.cfg.DefaultLine

	// 1. Check marketing settings in DB
	if dbSettings, err := s.repo.GetSettings(ctx); err == nil && dbSettings != nil {
		if strings.TrimSpace(dbSettings.APIKey) != "" {
			apiKey = strings.TrimSpace(dbSettings.APIKey)
		}
		if strings.TrimSpace(dbSettings.BaseURL) != "" {
			baseURL = strings.TrimSpace(dbSettings.BaseURL)
		}
		if strings.TrimSpace(dbSettings.DefaultLine) != "" {
			defaultLine = strings.TrimSpace(dbSettings.DefaultLine)
		}
	}

	// 2. If API key or default line is still empty, fall back to global SMS panel settings
	if s.globalSMSProvider != nil && (apiKey == "" || defaultLine == "") {
		if gKey, gLine, err := s.globalSMSProvider(ctx); err == nil {
			if apiKey == "" && strings.TrimSpace(gKey) != "" {
				apiKey = strings.TrimSpace(gKey)
			}
			if defaultLine == "" && strings.TrimSpace(gLine) != "" {
				defaultLine = strings.TrimSpace(gLine)
			}
		}
	}

	if baseURL == "" {
		baseURL = DefaultBaseURL
	}
	return apiKey, baseURL, defaultLine
}

func maskAPIKey(key string) string {
	k := strings.TrimSpace(key)
	if len(k) <= 8 {
		return "********"
	}
	return k[:4] + strings.Repeat("*", len(k)-8) + k[len(k)-4:]
}

func (s *service) GetSettings(ctx context.Context) (*SettingsResponse, error) {
	apiKey, baseURL, defaultLine := s.resolveCredentials(ctx)
	return &SettingsResponse{
		APIKey:      maskAPIKey(apiKey),
		BaseURL:     baseURL,
		DefaultLine: defaultLine,
		HasAPIKey:   apiKey != "",
	}, nil
}

func (s *service) UpdateSettings(ctx context.Context, req UpdateSettingsRequest) (*SettingsResponse, error) {
	current, _ := s.repo.GetSettings(ctx)
	apiKey := ""
	if current != nil {
		apiKey = current.APIKey
	}
	// If new API key supplied and not masked with asterisks
	if strings.TrimSpace(req.APIKey) != "" && !strings.Contains(req.APIKey, "*") {
		apiKey = strings.TrimSpace(req.APIKey)
	}
	baseURL := strings.TrimSpace(req.BaseURL)
	if baseURL == "" {
		baseURL = DefaultBaseURL
	}
	defaultLine := strings.TrimSpace(req.DefaultLine)

	newSettings := &MarketingSettings{
		APIKey:      apiKey,
		BaseURL:     baseURL,
		DefaultLine: defaultLine,
		UpdatedAt:   time.Now().UTC(),
		UpdatedBy:   requestctx.UserID(ctx),
	}
	if err := s.repo.UpsertSettings(ctx, newSettings); err != nil {
		return nil, fmt.Errorf("خطا در ذخیره تنظیمات: %w", err)
	}

	return &SettingsResponse{
		APIKey:      maskAPIKey(apiKey),
		BaseURL:     baseURL,
		DefaultLine: defaultLine,
		HasAPIKey:   apiKey != "",
	}, nil
}

func (s *service) GetCredit(ctx context.Context) (float64, error) {
	apiKey, _, _ := s.resolveCredentials(ctx)
	if apiKey == "" {
		return 0, errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
	}
	credit, err := s.smsClient.GetCredit(ctx, apiKey)
	if err != nil {
		return 0, errormap.New(502, fmt.Sprintf("خطا در دریافت اعتبار: %v", err), err)
	}
	return credit, nil
}

func (s *service) GetLines(ctx context.Context) ([]string, error) {
	apiKey, _, defaultLine := s.resolveCredentials(ctx)
	if apiKey == "" {
		return nil, errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
	}
	lines, err := s.smsClient.GetLines(ctx, apiKey)
	if err != nil {
		// If error fetching lines, fallback to default line if configured
		if defaultLine != "" {
			return []string{defaultLine}, nil
		}
		return nil, errormap.New(502, fmt.Sprintf("خطا در دریافت لیست خطوط: %v", err), err)
	}
	if len(lines) == 0 && defaultLine != "" {
		lines = []string{defaultLine}
	}
	return lines, nil
}

func (s *service) GetStats(ctx context.Context) (*StatsResponse, error) {
	totalCampaigns, err := s.repo.CountCampaigns(ctx)
	if err != nil {
		return nil, err
	}
	sent, delivered, failed, err := s.repo.GetAggregatedStats(ctx)
	if err != nil {
		return nil, err
	}
	apiKey, _, defaultLine := s.resolveCredentials(ctx)
	var credit float64
	if apiKey != "" {
		if c, err := s.smsClient.GetCredit(ctx, apiKey); err == nil {
			credit = c
		}
	}

	return &StatsResponse{
		TotalCampaigns: totalCampaigns,
		TotalSent:      sent,
		TotalDelivered: delivered,
		TotalFailed:    failed,
		Credit:         credit,
		DefaultLine:    defaultLine,
	}, nil
}

// validateScheduledTime validates that scheduled time is between 1 hour and 365 days in future.
func validateScheduledTime(scheduledUnix *int64) error {
	if scheduledUnix == nil {
		return nil
	}
	now := time.Now().UTC()
	minTime := now.Add(1 * time.Hour).Unix()
	maxTime := now.Add(365 * 24 * time.Hour).Unix()

	if *scheduledUnix < minTime {
		return errormap.New(400, "زمان ارسال زمان‌بندی‌شده باید حداقل ۱ ساعت در آینده باشد", errormap.ErrValidation)
	}
	if *scheduledUnix > maxTime {
		return errormap.New(400, "زمان ارسال زمان‌بندی‌شده نمی‌تواند بیش از ۳۶۵ روز در آینده باشد", errormap.ErrValidation)
	}
	return nil
}

func (s *service) SendBulk(ctx context.Context, req SendBulkRequest) (*CampaignDetailResponse, error) {
	apiKey, _, defaultLine := s.resolveCredentials(ctx)
	if apiKey == "" {
		return nil, errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
	}

	lineNumber := strings.TrimSpace(req.LineNumber)
	if lineNumber == "" {
		lineNumber = defaultLine
	}
	if lineNumber == "" {
		return nil, errormap.New(400, "شماره خط ارسال الزامی است", errormap.ErrValidation)
	}

	msgText := strings.TrimSpace(req.MessageText)
	if msgText == "" {
		return nil, errormap.New(400, "متن پیامک الزامی است", errormap.ErrValidation)
	}

	if len(req.Recipients) == 0 {
		return nil, errormap.New(400, "حداقل یک مخاطب برای ارسال انتخاب کنید", errormap.ErrValidation)
	}

	if err := validateScheduledTime(req.SendDateTime); err != nil {
		return nil, err
	}

	callerID := requestctx.UserID(ctx)
	callerName := ""
	if s.userLookup != nil && callerID != "" {
		if u, err := s.userLookup.GetByID(ctx, callerID); err == nil && u != nil {
			callerName = u.Name
		}
	}

	campaignID := uuid.NewString()

	// Parse and normalize recipients
	var validRecipients []*CampaignRecipient
	var failedRecipients []*CampaignRecipient
	seenMobiles := make(map[string]bool)

	for _, r := range req.Recipients {
		normMobile := phone.NormalizeIranMobile(r.Mobile)
		name := strings.TrimSpace(r.CustomerName)
		if name == "" {
			name = "مشتری"
		}

		if normMobile == "" {
			failedRecipients = append(failedRecipients, &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       r.Mobile,
				MessageText:  msgText,
				Status:       RecipientStatusFailed,
				Attempts:     1,
				LastError:    "شماره موبایل نامعتبر است",
			})
			continue
		}

		if seenMobiles[normMobile] {
			failedRecipients = append(failedRecipients, &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       normMobile,
				MessageText:  msgText,
				Status:       RecipientStatusFailed,
				Attempts:     1,
				LastError:    "شماره موبایل تکراری در این کمپین",
			})
			continue
		}
		seenMobiles[normMobile] = true

		validRecipients = append(validRecipients, &CampaignRecipient{
			ID:           uuid.NewString(),
			CampaignID:   campaignID,
			CustomerID:   r.CustomerID,
			CustomerName: name,
			Mobile:       normMobile,
			MessageText:  msgText,
			Status:       RecipientStatusPending,
		})
	}

	allRecipients := append(validRecipients, failedRecipients...)
	if len(validRecipients) == 0 {
		// Save failed campaign directly
		now := time.Now().UTC()
		c := &Campaign{
			ID:              campaignID,
			Title:           strings.TrimSpace(req.Title),
			Type:            CampaignTypeBulk,
			LineNumber:      lineNumber,
			MessageText:     msgText,
			TemplateID:      req.TemplateID,
			TotalRecipients: len(allRecipients),
			BatchCount:      0,
			AcceptedCount:   0,
			DeliveredCount:  0,
			FailedCount:     len(failedRecipients),
			RemainingCount:  len(failedRecipients),
			Status:          CampaignStatusFailed,
			CreatedBy:       callerID,
			CreatedByName:   callerName,
			CreatedAt:       now,
			UpdatedAt:       now,
		}
		_ = s.repo.CreateCampaign(ctx, c)
		_ = s.repo.CreateRecipientsBulk(ctx, allRecipients)
		return s.GetCampaign(ctx, campaignID)
	}

	totalBatches := (len(validRecipients) + MaxBatchSize - 1) / MaxBatchSize
	now := time.Now().UTC()

	var scheduledTime *time.Time
	if req.SendDateTime != nil {
		t := time.Unix(*req.SendDateTime, 0).UTC()
		scheduledTime = &t
	}

	campaign := &Campaign{
		ID:              campaignID,
		Title:           strings.TrimSpace(req.Title),
		Type:            CampaignTypeBulk,
		LineNumber:      lineNumber,
		MessageText:     msgText,
		TemplateID:      req.TemplateID,
		TotalRecipients: len(allRecipients),
		BatchCount:      totalBatches,
		AcceptedCount:   0,
		DeliveredCount:  0,
		FailedCount:     len(failedRecipients),
		RemainingCount:  len(validRecipients) + len(failedRecipients),
		SendDateTime:    scheduledTime,
		Status:          CampaignStatusSending,
		CreatedBy:       callerID,
		CreatedByName:   callerName,
		CreatedAt:       now,
		UpdatedAt:       now,
	}

	if scheduledTime != nil {
		campaign.Status = CampaignStatusScheduled
	}

	if err := s.repo.CreateCampaign(ctx, campaign); err != nil {
		return nil, err
	}
	if err := s.repo.CreateRecipientsBulk(ctx, allRecipients); err != nil {
		return nil, err
	}

	// Concurrency lock
	s.activeLocks.Store(campaignID, true)
	defer s.activeLocks.Delete(campaignID)

	var totalCost float64
	var acceptedCount int
	var fatalError error

	// Send batches of up to 100
	for batchIdx := 0; batchIdx < totalBatches; batchIdx++ {
		start := batchIdx * MaxBatchSize
		end := start + MaxBatchSize
		if end > len(validRecipients) {
			end = len(validRecipients)
		}
		batchRecipients := validRecipients[start:end]

		mobiles := make([]string, len(batchRecipients))
		for i, rec := range batchRecipients {
			mobiles[i] = rec.Mobile
			rec.BatchIndex = batchIdx
		}

		batch := &SendBatch{
			ID:                uuid.NewString(),
			CampaignID:        campaignID,
			BatchIndex:        batchIdx,
			RecipientCount:    len(batchRecipients),
			Status:            "PENDING",
			ScheduledDateTime: req.SendDateTime,
		}

		sendRes, err := s.smsClient.SendBulk(ctx, apiKey, BulkSendPayload{
			LineNumber:   lineNumber,
			MessageText:  msgText,
			Mobiles:      mobiles,
			SendDateTime: req.SendDateTime,
		})

		batchSentAt := time.Now().UTC()
		if err != nil {
			batch.Status = "FAILED"
			batch.Error = err.Error()
			batch.FailedCount = len(batchRecipients)
			_ = s.repo.CreateBatch(ctx, batch)

			// Mark recipients of this batch as failed or temporary error
			isTemp := strings.Contains(err.Error(), "زمان انتظار") || strings.Contains(err.Error(), "HTTP 500") || strings.Contains(err.Error(), "HTTP 502") || strings.Contains(err.Error(), "HTTP 429")
			for _, rec := range batchRecipients {
				if isTemp {
					rec.Status = RecipientStatusTemporaryError
				} else {
					rec.Status = RecipientStatusFailed
				}
				rec.LastError = err.Error()
				rec.Attempts++
				rec.LastAttemptAt = &batchSentAt
				_ = s.repo.UpdateRecipient(ctx, rec)
			}

			// If credit insufficient or auth failed, stop remaining batches
			if strings.Contains(err.Error(), "102") || strings.Contains(err.Error(), "401") {
				fatalError = err
				break
			}
			continue
		}

		// Batch success
		batch.Status = "ACCEPTED"
		batch.PackID = sendRes.PackID
		batch.AcceptedCount = len(batchRecipients)
		batch.Cost = sendRes.Cost
		batch.SentAt = &batchSentAt
		totalCost += sendRes.Cost
		acceptedCount += len(batchRecipients)
		_ = s.repo.CreateBatch(ctx, batch)

		perItemCost := 0.0
		if len(batchRecipients) > 0 && sendRes.Cost > 0 {
			perItemCost = sendRes.Cost / float64(len(batchRecipients))
		}

		for i, rec := range batchRecipients {
			rec.Status = RecipientStatusAccepted
			rec.PackID = sendRes.PackID
			if i < len(sendRes.MessageIDs) {
				rec.MessageID = sendRes.MessageIDs[i]
			}
			rec.Cost = perItemCost
			rec.SentAt = &batchSentAt
			rec.Attempts++
			rec.LastAttemptAt = &batchSentAt
			_ = s.repo.UpdateRecipient(ctx, rec)
		}
	}

	// Update campaign final status
	campaign.AcceptedCount = acceptedCount
	campaign.FailedCount = len(allRecipients) - acceptedCount
	campaign.RemainingCount = campaign.FailedCount
	campaign.TotalCost = totalCost

	sentTime := time.Now().UTC()
	campaign.SentAt = &sentTime

	if scheduledTime != nil {
		campaign.Status = CampaignStatusScheduled
	} else if acceptedCount == len(allRecipients) {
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

	return s.GetCampaign(ctx, campaignID)
}

func (s *service) SendLikeToLike(ctx context.Context, req SendLikeToLikeRequest) (*CampaignDetailResponse, error) {
	apiKey, _, defaultLine := s.resolveCredentials(ctx)
	if apiKey == "" {
		return nil, errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
	}

	lineNumber := strings.TrimSpace(req.LineNumber)
	if lineNumber == "" {
		lineNumber = defaultLine
	}
	if lineNumber == "" {
		return nil, errormap.New(400, "شماره خط ارسال الزامی است", errormap.ErrValidation)
	}

	if len(req.Recipients) == 0 {
		return nil, errormap.New(400, "حداقل یک مخاطب برای ارسال انتخاب کنید", errormap.ErrValidation)
	}

	if err := validateScheduledTime(req.SendDateTime); err != nil {
		return nil, err
	}

	callerID := requestctx.UserID(ctx)
	callerName := ""
	if s.userLookup != nil && callerID != "" {
		if u, err := s.userLookup.GetByID(ctx, callerID); err == nil && u != nil {
			callerName = u.Name
		}
	}

	campaignID := uuid.NewString()

	var validRecipients []*CampaignRecipient
	var failedRecipients []*CampaignRecipient
	seenMobiles := make(map[string]bool)

	for _, r := range req.Recipients {
		normMobile := phone.NormalizeIranMobile(r.Mobile)
		name := strings.TrimSpace(r.CustomerName)
		if name == "" {
			name = "مشتری"
		}
		text := strings.TrimSpace(r.MessageText)

		if text == "" {
			failedRecipients = append(failedRecipients, &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       r.Mobile,
				MessageText:  "",
				Status:       RecipientStatusFailed,
				Attempts:     1,
				LastError:    "متن پیامک برای این مشتری خالی است",
			})
			continue
		}

		if normMobile == "" {
			failedRecipients = append(failedRecipients, &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       r.Mobile,
				MessageText:  text,
				Status:       RecipientStatusFailed,
				Attempts:     1,
				LastError:    "شماره موبایل نامعتبر است",
			})
			continue
		}

		if seenMobiles[normMobile] {
			failedRecipients = append(failedRecipients, &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       normMobile,
				MessageText:  text,
				Status:       RecipientStatusFailed,
				Attempts:     1,
				LastError:    "شماره موبایل تکراری در این کمپین",
			})
			continue
		}
		seenMobiles[normMobile] = true

		validRecipients = append(validRecipients, &CampaignRecipient{
			ID:           uuid.NewString(),
			CampaignID:   campaignID,
			CustomerID:   r.CustomerID,
			CustomerName: name,
			Mobile:       normMobile,
			MessageText:  text,
			Status:       RecipientStatusPending,
		})
	}

	allRecipients := append(validRecipients, failedRecipients...)
	if len(validRecipients) == 0 {
		now := time.Now().UTC()
		c := &Campaign{
			ID:              campaignID,
			Title:           strings.TrimSpace(req.Title),
			Type:            CampaignTypeLikeToLike,
			LineNumber:      lineNumber,
			TemplateID:      req.TemplateID,
			TotalRecipients: len(allRecipients),
			BatchCount:      0,
			AcceptedCount:   0,
			DeliveredCount:  0,
			FailedCount:     len(failedRecipients),
			RemainingCount:  len(failedRecipients),
			Status:          CampaignStatusFailed,
			CreatedBy:       callerID,
			CreatedByName:   callerName,
			CreatedAt:       now,
			UpdatedAt:       now,
		}
		_ = s.repo.CreateCampaign(ctx, c)
		_ = s.repo.CreateRecipientsBulk(ctx, allRecipients)
		return s.GetCampaign(ctx, campaignID)
	}

	totalBatches := (len(validRecipients) + MaxBatchSize - 1) / MaxBatchSize
	now := time.Now().UTC()

	var scheduledTime *time.Time
	if req.SendDateTime != nil {
		t := time.Unix(*req.SendDateTime, 0).UTC()
		scheduledTime = &t
	}

	campaign := &Campaign{
		ID:              campaignID,
		Title:           strings.TrimSpace(req.Title),
		Type:            CampaignTypeLikeToLike,
		LineNumber:      lineNumber,
		TemplateID:      req.TemplateID,
		TotalRecipients: len(allRecipients),
		BatchCount:      totalBatches,
		AcceptedCount:   0,
		DeliveredCount:  0,
		FailedCount:     len(failedRecipients),
		RemainingCount:  len(validRecipients) + len(failedRecipients),
		SendDateTime:    scheduledTime,
		Status:          CampaignStatusSending,
		CreatedBy:       callerID,
		CreatedByName:   callerName,
		CreatedAt:       now,
		UpdatedAt:       now,
	}

	if scheduledTime != nil {
		campaign.Status = CampaignStatusScheduled
	}

	if err := s.repo.CreateCampaign(ctx, campaign); err != nil {
		return nil, err
	}
	if err := s.repo.CreateRecipientsBulk(ctx, allRecipients); err != nil {
		return nil, err
	}

	s.activeLocks.Store(campaignID, true)
	defer s.activeLocks.Delete(campaignID)

	var totalCost float64
	var acceptedCount int
	var fatalError error

	for batchIdx := 0; batchIdx < totalBatches; batchIdx++ {
		start := batchIdx * MaxBatchSize
		end := start + MaxBatchSize
		if end > len(validRecipients) {
			end = len(validRecipients)
		}
		batchRecipients := validRecipients[start:end]

		mobiles := make([]string, len(batchRecipients))
		texts := make([]string, len(batchRecipients))
		for i, rec := range batchRecipients {
			mobiles[i] = rec.Mobile
			texts[i] = rec.MessageText
			rec.BatchIndex = batchIdx
		}

		batch := &SendBatch{
			ID:                uuid.NewString(),
			CampaignID:        campaignID,
			BatchIndex:        batchIdx,
			RecipientCount:    len(batchRecipients),
			Status:            "PENDING",
			ScheduledDateTime: req.SendDateTime,
		}

		sendRes, err := s.smsClient.SendLikeToLike(ctx, apiKey, LikeToLikePayload{
			LineNumber:   lineNumber,
			MessageTexts: texts,
			Mobiles:      mobiles,
			SendDateTime: req.SendDateTime,
		})

		batchSentAt := time.Now().UTC()
		if err != nil {
			batch.Status = "FAILED"
			batch.Error = err.Error()
			batch.FailedCount = len(batchRecipients)
			_ = s.repo.CreateBatch(ctx, batch)

			isTemp := strings.Contains(err.Error(), "زمان انتظار") || strings.Contains(err.Error(), "HTTP 500") || strings.Contains(err.Error(), "HTTP 502") || strings.Contains(err.Error(), "HTTP 429")
			for _, rec := range batchRecipients {
				if isTemp {
					rec.Status = RecipientStatusTemporaryError
				} else {
					rec.Status = RecipientStatusFailed
				}
				rec.LastError = err.Error()
				rec.Attempts++
				rec.LastAttemptAt = &batchSentAt
				_ = s.repo.UpdateRecipient(ctx, rec)
			}

			if strings.Contains(err.Error(), "102") || strings.Contains(err.Error(), "401") {
				fatalError = err
				break
			}
			continue
		}

		batch.Status = "ACCEPTED"
		batch.PackID = sendRes.PackID
		batch.AcceptedCount = len(batchRecipients)
		batch.Cost = sendRes.Cost
		batch.SentAt = &batchSentAt
		totalCost += sendRes.Cost
		acceptedCount += len(batchRecipients)
		_ = s.repo.CreateBatch(ctx, batch)

		perItemCost := 0.0
		if len(batchRecipients) > 0 && sendRes.Cost > 0 {
			perItemCost = sendRes.Cost / float64(len(batchRecipients))
		}

		for i, rec := range batchRecipients {
			rec.Status = RecipientStatusAccepted
			rec.PackID = sendRes.PackID
			if i < len(sendRes.MessageIDs) {
				rec.MessageID = sendRes.MessageIDs[i]
			}
			rec.Cost = perItemCost
			rec.SentAt = &batchSentAt
			rec.Attempts++
			rec.LastAttemptAt = &batchSentAt
			_ = s.repo.UpdateRecipient(ctx, rec)
		}
	}

	campaign.AcceptedCount = acceptedCount
	campaign.FailedCount = len(allRecipients) - acceptedCount
	campaign.RemainingCount = campaign.FailedCount
	campaign.TotalCost = totalCost

	sentTime := time.Now().UTC()
	campaign.SentAt = &sentTime

	if scheduledTime != nil {
		campaign.Status = CampaignStatusScheduled
	} else if acceptedCount == len(allRecipients) {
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

	return s.GetCampaign(ctx, campaignID)
}

func (s *service) RetryCampaign(ctx context.Context, campaignID string, req RetryCampaignRequest) (*CampaignDetailResponse, error) {
	if _, locked := s.activeLocks.Load(campaignID); locked {
		return nil, errormap.New(409, "این کمپین در حال حاضر در حال پردازش یا ارسال است", errormap.ErrConflict)
	}

	campaign, err := s.repo.FindCampaignByID(ctx, campaignID)
	if err != nil {
		return nil, err
	}

	eligibleRecipients, err := s.repo.FindEligibleRetryRecipients(ctx, campaignID, req.RecipientIDs)
	if err != nil {
		return nil, err
	}

	if len(eligibleRecipients) == 0 {
		return nil, errormap.New(400, "هیچ مخاطب واجد شرایطی برای ارسال مجدد وجود ندارد (پیام‌های پذیرفته‌شده مجدداً ارسال نمی‌شوند)", errormap.ErrValidation)
	}

	apiKey, _, _ := s.resolveCredentials(ctx)
	if apiKey == "" {
		return nil, errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
	}

	s.activeLocks.Store(campaignID, true)
	defer s.activeLocks.Delete(campaignID)

	// Fetch existing batch count to continue batch indexing
	existingBatches, _ := s.repo.ListBatchesByCampaign(ctx, campaignID)
	nextBatchIdx := len(existingBatches)

	retryBatches := (len(eligibleRecipients) + MaxBatchSize - 1) / MaxBatchSize
	var newlyAccepted int
	var additionalCost float64

	for b := 0; b < retryBatches; b++ {
		start := b * MaxBatchSize
		end := start + MaxBatchSize
		if end > len(eligibleRecipients) {
			end = len(eligibleRecipients)
		}
		chunk := eligibleRecipients[start:end]
		currentBatchIdx := nextBatchIdx + b

		mobiles := make([]string, len(chunk))
		texts := make([]string, len(chunk))
		for i, rec := range chunk {
			mobiles[i] = rec.Mobile
			texts[i] = rec.MessageText
		}

		batch := &SendBatch{
			ID:             uuid.NewString(),
			CampaignID:     campaignID,
			BatchIndex:     currentBatchIdx,
			RecipientCount: len(chunk),
			Status:         "PENDING",
		}

		var packID string
		var messageIDs []int64
		var batchCost float64
		var sendErr error

		if campaign.Type == CampaignTypeLikeToLike {
			res, err := s.smsClient.SendLikeToLike(ctx, apiKey, LikeToLikePayload{
				LineNumber:   campaign.LineNumber,
				MessageTexts: texts,
				Mobiles:      mobiles,
			})
			if err != nil {
				sendErr = err
			} else {
				packID = res.PackID
				messageIDs = res.MessageIDs
				batchCost = res.Cost
			}
		} else {
			res, err := s.smsClient.SendBulk(ctx, apiKey, BulkSendPayload{
				LineNumber:  campaign.LineNumber,
				MessageText: campaign.MessageText,
				Mobiles:     mobiles,
			})
			if err != nil {
				sendErr = err
			} else {
				packID = res.PackID
				messageIDs = res.MessageIDs
				batchCost = res.Cost
			}
		}

		batchSentAt := time.Now().UTC()
		if sendErr != nil {
			batch.Status = "FAILED"
			batch.Error = sendErr.Error()
			batch.FailedCount = len(chunk)
			_ = s.repo.CreateBatch(ctx, batch)

			for _, rec := range chunk {
				rec.Status = RecipientStatusFailed
				rec.LastError = sendErr.Error()
				rec.Attempts++
				rec.LastAttemptAt = &batchSentAt
				_ = s.repo.UpdateRecipient(ctx, rec)
			}
			continue
		}

		batch.Status = "ACCEPTED"
		batch.PackID = packID
		batch.AcceptedCount = len(chunk)
		batch.Cost = batchCost
		batch.SentAt = &batchSentAt
		_ = s.repo.CreateBatch(ctx, batch)

		additionalCost += batchCost
		newlyAccepted += len(chunk)

		perItemCost := 0.0
		if len(chunk) > 0 && batchCost > 0 {
			perItemCost = batchCost / float64(len(chunk))
		}

		for i, rec := range chunk {
			rec.Status = RecipientStatusAccepted
			rec.PackID = packID
			if i < len(messageIDs) {
				rec.MessageID = messageIDs[i]
			}
			rec.Cost = perItemCost
			rec.SentAt = &batchSentAt
			rec.Attempts++
			rec.LastError = ""
			rec.LastAttemptAt = &batchSentAt
			_ = s.repo.UpdateRecipient(ctx, rec)
		}
	}

	campaign.BatchCount += retryBatches
	campaign.AcceptedCount += newlyAccepted
	campaign.RemainingCount -= newlyAccepted
	if campaign.RemainingCount < 0 {
		campaign.RemainingCount = 0
	}
	campaign.FailedCount = campaign.RemainingCount
	campaign.TotalCost += additionalCost

	if campaign.AcceptedCount >= campaign.TotalRecipients {
		campaign.Status = CampaignStatusCompleted
	} else if campaign.AcceptedCount > 0 {
		campaign.Status = CampaignStatusPartialFailed
	} else {
		campaign.Status = CampaignStatusFailed
	}

	_ = s.repo.UpdateCampaign(ctx, campaign)
	return s.GetCampaign(ctx, campaignID)
}

func (s *service) CancelScheduledCampaign(ctx context.Context, campaignID string) error {
	campaign, err := s.repo.FindCampaignByID(ctx, campaignID)
	if err != nil {
		return err
	}

	if campaign.Status != CampaignStatusScheduled {
		return errormap.New(400, "تنها کمپین‌های زمان‌بندی‌شده قابل لغو هستند", errormap.ErrValidation)
	}

	if campaign.SendDateTime != nil {
		cutoff := time.Now().UTC().Add(3 * time.Minute)
		if campaign.SendDateTime.Before(cutoff) {
			return errormap.New(400, "لغو ارسال حداکثر تا ۳ دقیقه مانده به زمان ارسال مجاز است", errormap.ErrValidation)
		}
	}

	apiKey, _, _ := s.resolveCredentials(ctx)
	if apiKey == "" {
		return errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
	}

	batches, _ := s.repo.ListBatchesByCampaign(ctx, campaignID)
	for _, b := range batches {
		if b.PackID != "" && b.Status == "ACCEPTED" {
			if err := s.smsClient.CancelScheduledPack(ctx, apiKey, b.PackID); err != nil {
				return errormap.New(502, fmt.Sprintf("خطا در لغو بسته زمان‌بندی: %v", err), err)
			}
			b.Status = "CANCELLED"
			_ = s.repo.UpdateBatch(ctx, b)
		}
	}

	allRecipients, _ := s.repo.FindAllRecipientsByCampaign(ctx, campaignID)
	for _, rec := range allRecipients {
		rec.Status = RecipientStatusCancelled
		_ = s.repo.UpdateRecipient(ctx, rec)
	}

	campaign.Status = CampaignStatusCancelled
	return s.repo.UpdateCampaign(ctx, campaign)
}

func (s *service) SyncDeliveryReport(ctx context.Context, campaignID string) (*CampaignDetailResponse, error) {
	campaign, err := s.repo.FindCampaignByID(ctx, campaignID)
	if err != nil {
		return nil, err
	}

	apiKey, _, _ := s.resolveCredentials(ctx)
	if apiKey == "" {
		return nil, errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
	}

	batches, err := s.repo.ListBatchesByCampaign(ctx, campaignID)
	if err != nil {
		return nil, err
	}

	deliveredCount := 0
	failedDeliveryCount := 0

	for _, b := range batches {
		if b.PackID == "" || b.Status != "ACCEPTED" {
			continue
		}
		items, err := s.smsClient.GetPackReport(ctx, apiKey, b.PackID)
		if err != nil {
			continue
		}

		for _, item := range items {
			var deliveredAt *time.Time
			if item.DeliveryDateTime != nil && *item.DeliveryDateTime > 0 {
				t := time.Unix(*item.DeliveryDateTime, 0).UTC()
				deliveredAt = &t
			}
			stateName := DeliveryStateLabel(item.DeliveryState)
			_ = s.repo.UpdateRecipientDeliveryReport(ctx, item.MessageID, item.DeliveryState, stateName, item.Cost, deliveredAt)

			if item.DeliveryState == DeliveryStateDeliveredToHandset {
				deliveredCount++
			} else if item.DeliveryState == DeliveryStateFailed || item.DeliveryState == DeliveryStateBlacklist {
				failedDeliveryCount++
			}
		}
	}

	campaign.DeliveredCount = deliveredCount
	_ = s.repo.UpdateCampaign(ctx, campaign)

	return s.GetCampaign(ctx, campaignID)
}

func (s *service) ListCampaigns(ctx context.Context, q ListCampaignsQuery) (*PaginatedCampaignsResponse, error) {
	items, total, err := s.repo.ListCampaigns(ctx, q)
	if err != nil {
		return nil, err
	}

	data := make([]CampaignResponse, len(items))
	for i, c := range items {
		data[i] = toCampaignResponse(c)
	}

	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 10
	}
	totalPages := int(total) / limit
	if int(total)%limit != 0 {
		totalPages++
	}
	if total == 0 {
		totalPages = 0
	}

	return &PaginatedCampaignsResponse{
		Data: data,
		Pagination: PaginationMeta{
			Page:        page,
			Limit:       limit,
			Total:       total,
			TotalPages:  totalPages,
			HasNextPage: page < totalPages,
			HasPrevPage: page > 1,
		},
	}, nil
}

func (s *service) GetCampaign(ctx context.Context, id string) (*CampaignDetailResponse, error) {
	campaign, err := s.repo.FindCampaignByID(ctx, id)
	if err != nil {
		return nil, err
	}
	batches, _ := s.repo.ListBatchesByCampaign(ctx, id)
	batchResponses := make([]BatchResponse, len(batches))
	for i, b := range batches {
		var sentAtStr *string
		if b.SentAt != nil {
			v := b.SentAt.Format(time.RFC3339)
			sentAtStr = &v
		}
		batchResponses[i] = BatchResponse{
			ID:             b.ID,
			BatchIndex:     b.BatchIndex,
			PackID:         b.PackID,
			Status:         b.Status,
			RecipientCount: b.RecipientCount,
			AcceptedCount:  b.AcceptedCount,
			FailedCount:    b.FailedCount,
			Cost:           b.Cost,
			Error:          b.Error,
			SentAt:         sentAtStr,
			CreatedAt:      b.CreatedAt.Format(time.RFC3339),
		}
	}

	return &CampaignDetailResponse{
		Campaign: toCampaignResponse(campaign),
		Batches:  batchResponses,
	}, nil
}

func (s *service) ListRecipients(ctx context.Context, campaignID string, q ListRecipientsQuery) (*PaginatedRecipientsResponse, error) {
	items, total, err := s.repo.ListRecipients(ctx, campaignID, q)
	if err != nil {
		return nil, err
	}

	data := make([]RecipientResponse, len(items))
	for i, rec := range items {
		data[i] = toRecipientResponse(rec)
	}

	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 50
	}
	totalPages := int(total) / limit
	if int(total)%limit != 0 {
		totalPages++
	}
	if total == 0 {
		totalPages = 0
	}

	return &PaginatedRecipientsResponse{
		Data: data,
		Pagination: PaginationMeta{
			Page:        page,
			Limit:       limit,
			Total:       total,
			TotalPages:  totalPages,
			HasNextPage: page < totalPages,
			HasPrevPage: page > 1,
		},
	}, nil
}

func (s *service) ExportRecipientsCSV(ctx context.Context, campaignID string) ([]byte, string, error) {
	campaign, err := s.repo.FindCampaignByID(ctx, campaignID)
	if err != nil {
		return nil, "", err
	}

	recipients, err := s.repo.FindAllRecipientsByCampaign(ctx, campaignID)
	if err != nil {
		return nil, "", err
	}

	var buf bytes.Buffer
	// UTF-8 BOM for Excel RTL support
	buf.Write([]byte{0xEF, 0xBB, 0xBF})

	w := csv.NewWriter(&buf)
	header := []string{
		"نام مخاطب",
		"شماره موبایل",
		"وضعیت",
		"وضعیت تحویل",
		"شناسه پیامک SMS.ir",
		"شناسه بسته (PackId)",
		"هزینه (ریال)",
		"متن پیامک",
		"آخرین خطا",
		"زمان ارسال",
	}
	if err := w.Write(header); err != nil {
		return nil, "", err
	}

	for _, rec := range recipients {
		sentAtStr := ""
		if rec.SentAt != nil {
			sentAtStr = rec.SentAt.Format("2006-01-02 15:04:05")
		}
		msgIDStr := ""
		if rec.MessageID > 0 {
			msgIDStr = strconv.FormatInt(rec.MessageID, 10)
		}

		row := []string{
			rec.CustomerName,
			rec.Mobile,
			RecipientStatusLabel(rec.Status),
			rec.DeliveryStateName,
			msgIDStr,
			rec.PackID,
			fmt.Sprintf("%.0f", rec.Cost),
			rec.MessageText,
			rec.LastError,
			sentAtStr,
		}
		if err := w.Write(row); err != nil {
			return nil, "", err
		}
	}
	w.Flush()

	filename := fmt.Sprintf("campaign-%s-report.csv", campaign.ID[:8])
	return buf.Bytes(), filename, nil
}

// Template management

func (s *service) SeedDefaultTemplates(ctx context.Context) error {
	count, err := s.repo.CountTemplates(ctx)
	if err != nil {
		return err
	}
	if count > 0 {
		return nil
	}

	defaults := []MessageTemplate{
		{
			Title:       "پیگیری درخواست خرید ملک",
			Text:        "{{customerName}} عزیز، پیرو درخواست شما برای خرید ملک، جهت بررسی گزینه‌های مناسب و دریافت اطلاعات بیشتر می‌توانید با مشاور ما در ارتباط باشید. املاک پالیز",
			Description: "پیگیری متقاضیان خرید ملک پس از ثبت اولیه درخواست",
			UsageType:   "FOLLOW_UP",
			IsDefault:   true,
		},
		{
			Title:       "معرفی ملک جدید",
			Text:        "{{customerName}} عزیز، فایل جدیدی متناسب با درخواست شما در املاک پالیز ثبت شده است. برای دریافت مشخصات و هماهنگی بازدید با ما تماس بگیرید.",
			Description: "اطلاع‌رسانی فایل جدید و متناسب با بودجه و نیاز مشتری",
			UsageType:   "NEW_PROPERTY",
			IsDefault:   true,
		},
		{
			Title:       "اطلاع‌رسانی تغییر قیمت",
			Text:        "{{customerName}} عزیز، قیمت ملک {{propertyTitle}} به‌روزرسانی شده است. جهت اطلاع از قیمت جدید و جزئیات بیشتر با مشاور خود تماس بگیرید.",
			Description: "اطلاع‌رسانی تخفیف یا به‌روزرسانی قیمت فایل ملکی",
			UsageType:   "PRICE_CHANGE",
			IsDefault:   true,
		},
		{
			Title:       "یادآوری زمان بازدید",
			Text:        "{{customerName}} عزیز، بازدید شما از ملک {{propertyTitle}} در تاریخ {{meetingDate}} ساعت {{meetingTime}} برنامه‌ریزی شده است. املاک پالیز",
			Description: "یادآوری قرار بازدید ملک با مشتری",
			UsageType:   "VISIT_REMINDER",
			IsDefault:   true,
		},
		{
			Title:       "پیگیری پس از بازدید",
			Text:        "{{customerName}} عزیز، امیدواریم بازدید شما از ملک موردنظر رضایت‌بخش بوده باشد. برای دریافت اطلاعات تکمیلی و ادامه مراحل، با مشاور املاک پالیز در ارتباط باشید.",
			Description: "پیگیری بازخورد مشتری بعد از انجام جلسه بازدید",
			UsageType:   "POST_VISIT",
			IsDefault:   true,
		},
		{
			Title:       "معرفی خدمات املاک پالیز",
			Text:        "مشتری گرامی، مجموعه املاک پالیز آماده ارائه خدمات مشاوره خرید، فروش و اجاره ملک به شماست. برای دریافت مشاوره با کارشناسان ما تماس بگیرید.",
			Description: "معرفی کلیه خدمات دپارتمان املاک پالیز",
			UsageType:   "GENERAL",
			IsDefault:   true,
		},
	}

	for _, t := range defaults {
		item := t
		_ = s.repo.CreateTemplate(ctx, &item)
	}
	return nil
}

func (s *service) ListTemplates(ctx context.Context, search, usageType string) ([]*TemplateResponse, error) {
	items, err := s.repo.ListTemplates(ctx, search, usageType)
	if err != nil {
		return nil, err
	}
	res := make([]*TemplateResponse, len(items))
	for i, t := range items {
		res[i] = toTemplateResponse(t)
	}
	return res, nil
}

func (s *service) CreateTemplate(ctx context.Context, req CreateTemplateRequest) (*TemplateResponse, error) {
	callerID := requestctx.UserID(ctx)
	callerName := ""
	if s.userLookup != nil && callerID != "" {
		if u, err := s.userLookup.GetByID(ctx, callerID); err == nil && u != nil {
			callerName = u.Name
		}
	}

	t := &MessageTemplate{
		Title:         strings.TrimSpace(req.Title),
		Text:          strings.TrimSpace(req.Text),
		Description:   strings.TrimSpace(req.Description),
		UsageType:     strings.TrimSpace(req.UsageType),
		IsDefault:     false,
		CreatedBy:     callerID,
		CreatedByName: callerName,
	}
	if err := s.repo.CreateTemplate(ctx, t); err != nil {
		return nil, err
	}
	return toTemplateResponse(t), nil
}

func (s *service) GetTemplate(ctx context.Context, id string) (*TemplateResponse, error) {
	t, err := s.repo.FindTemplateByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return toTemplateResponse(t), nil
}

func (s *service) UpdateTemplate(ctx context.Context, id string, req UpdateTemplateRequest) (*TemplateResponse, error) {
	t, err := s.repo.FindTemplateByID(ctx, id)
	if err != nil {
		return nil, err
	}
	t.Title = strings.TrimSpace(req.Title)
	t.Text = strings.TrimSpace(req.Text)
	t.Description = strings.TrimSpace(req.Description)
	if req.UsageType != "" {
		t.UsageType = strings.TrimSpace(req.UsageType)
	}
	if err := s.repo.UpdateTemplate(ctx, t); err != nil {
		return nil, err
	}
	return toTemplateResponse(t), nil
}

func (s *service) DeleteTemplate(ctx context.Context, id string) error {
	return s.repo.DeleteTemplate(ctx, id)
}

// Helpers

func toCampaignResponse(c *Campaign) CampaignResponse {
	var sendDateTimeStr *string
	if c.SendDateTime != nil {
		v := c.SendDateTime.Format(time.RFC3339)
		sendDateTimeStr = &v
	}
	var sentAtStr *string
	if c.SentAt != nil {
		v := c.SentAt.Format(time.RFC3339)
		sentAtStr = &v
	}

	statusLabel := c.Status
	switch c.Status {
	case CampaignStatusDraft:
		statusLabel = "پیش‌نویس"
	case CampaignStatusScheduled:
		statusLabel = "زمان‌بندی‌شده"
	case CampaignStatusSending:
		statusLabel = "در حال ارسال"
	case CampaignStatusCompleted:
		statusLabel = "ارسال کامل"
	case CampaignStatusPartialFailed:
		statusLabel = "ارسال همراه با خطا"
	case CampaignStatusFailed:
		statusLabel = "ارسال ناموفق"
	case CampaignStatusCancelled:
		statusLabel = "لغوشده"
	}

	return CampaignResponse{
		ID:              c.ID,
		Title:           c.Title,
		Type:            c.Type,
		LineNumber:      c.LineNumber,
		MessageText:     c.MessageText,
		TemplateID:      c.TemplateID,
		TotalRecipients: c.TotalRecipients,
		BatchCount:      c.BatchCount,
		AcceptedCount:   c.AcceptedCount,
		DeliveredCount:  c.DeliveredCount,
		FailedCount:     c.FailedCount,
		RemainingCount:  c.RemainingCount,
		TotalCost:       c.TotalCost,
		SendDateTime:    sendDateTimeStr,
		Status:          c.Status,
		StatusLabel:     statusLabel,
		CreatedBy:       c.CreatedBy,
		CreatedByName:   c.CreatedByName,
		CreatedAt:       c.CreatedAt.Format(time.RFC3339),
		UpdatedAt:       c.UpdatedAt.Format(time.RFC3339),
		SentAt:          sentAtStr,
	}
}

func toRecipientResponse(r *CampaignRecipient) RecipientResponse {
	var sentAtStr *string
	if r.SentAt != nil {
		v := r.SentAt.Format(time.RFC3339)
		sentAtStr = &v
	}
	var deliveredAtStr *string
	if r.DeliveredAt != nil {
		v := r.DeliveredAt.Format(time.RFC3339)
		deliveredAtStr = &v
	}
	var lastAttemptAtStr *string
	if r.LastAttemptAt != nil {
		v := r.LastAttemptAt.Format(time.RFC3339)
		lastAttemptAtStr = &v
	}

	return RecipientResponse{
		ID:                r.ID,
		CampaignID:        r.CampaignID,
		CustomerID:        r.CustomerID,
		CustomerName:      r.CustomerName,
		Mobile:            r.Mobile,
		MessageText:       r.MessageText,
		Status:            r.Status,
		StatusLabel:       RecipientStatusLabel(r.Status),
		MessageID:         r.MessageID,
		PackID:            r.PackID,
		BatchIndex:        r.BatchIndex,
		Cost:              r.Cost,
		SentAt:            sentAtStr,
		DeliveredAt:       deliveredAtStr,
		DeliveryState:     r.DeliveryState,
		DeliveryStateName: r.DeliveryStateName,
		Attempts:          r.Attempts,
		LastError:         r.LastError,
		LastAttemptAt:     lastAttemptAtStr,
		CreatedAt:         r.CreatedAt.Format(time.RFC3339),
	}
}

func toTemplateResponse(t *MessageTemplate) *TemplateResponse {
	return &TemplateResponse{
		ID:            t.ID,
		Title:         t.Title,
		Text:          t.Text,
		Description:   t.Description,
		UsageType:     t.UsageType,
		IsDefault:     t.IsDefault,
		CreatedBy:     t.CreatedBy,
		CreatedByName: t.CreatedByName,
		CreatedAt:     t.CreatedAt.Format(time.RFC3339),
		UpdatedAt:     t.UpdatedAt.Format(time.RFC3339),
	}
}
