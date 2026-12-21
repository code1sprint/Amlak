package marketing

import (
	"bytes"
	"context"
	"encoding/csv"
	"errors"
	"fmt"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/google/uuid"
	"github.com/soheil/amlak/backend/internal/agency"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/config"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/phone"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

const (
	MaxBatchSize          = 100
	MaxCampaignTitleLen   = 100
	MaxCampaignRecipients = 500
	MaxParamValueLen      = 25
	templateCacheTTL      = 60 * time.Second
	sendCooldown          = 3 * time.Second
	verifySendDelay       = 80 * time.Millisecond
	maxRateLimitRetries   = 3
)

var templateParamRegex = regexp.MustCompile(`#([A-Za-z0-9_]+)#`)

type ExcludedTemplateIDsProviderFunc func(ctx context.Context) ([]int, error)

type AgencyFinder interface {
	Get(ctx context.Context) (*agency.Agency, error)
}

type Service interface {
	EnsureIndexes(ctx context.Context) error
	SeedDefaultTemplates(ctx context.Context) error
	SeedLocalTemplates(ctx context.Context) error
	SetGlobalSMSProvider(provider GlobalSMSProviderFunc)
	SetExcludedTemplateIDsProvider(provider ExcludedTemplateIDsProviderFunc)
	SetActivityRecorder(r ActivityRecorder)
	SetAgencyFinder(f AgencyFinder)

	// Overall Stats & Settings
	GetStats(ctx context.Context) (*StatsResponse, error)
	GetCredit(ctx context.Context) (float64, error)
	GetLines(ctx context.Context) ([]string, error)
	GetSettings(ctx context.Context) (*SettingsResponse, error)
	UpdateSettings(ctx context.Context, req UpdateSettingsRequest) (*SettingsResponse, error)

	// Approved sms.ir Templates
	ListApprovedTemplates(ctx context.Context, refresh bool) ([]ApprovedTemplateDTO, error)

	// Local Promotional Templates (Mode B)
	ListLocalTemplates(ctx context.Context, search, category string) ([]*LocalTemplateResponse, error)
	CreateLocalTemplate(ctx context.Context, req CreateLocalTemplateRequest) (*LocalTemplateResponse, error)
	UpdateLocalTemplate(ctx context.Context, id string, req UpdateLocalTemplateRequest) (*LocalTemplateResponse, error)
	ToggleLocalTemplate(ctx context.Context, id string, isActive bool) (*LocalTemplateResponse, error)
	DeleteLocalTemplate(ctx context.Context, id string) error

	// Daily Duplicate Protection
	GetDailyRecipientStatus(ctx context.Context, mobiles []string) (*DailyStatusResponse, error)

	// Sending
	StartScheduler(ctx context.Context)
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
	repo                        Repository
	smsClient                   SMSClient
	cfg                         config.MarketingConfig
	userLookup                  user.Service
	globalSMSProvider           GlobalSMSProviderFunc
	excludedTemplateIDsProvider ExcludedTemplateIDsProviderFunc
	alog                        ActivityRecorder
	agencies                    AgencyFinder
	activeLocks                 sync.Map // campaignID -> bool (guards against concurrent send/retry)
	userLastSend                sync.Map // userID -> time.Time
	idempotencyKeys             sync.Map // userID:key -> time.Time

	tplCacheMu      sync.Mutex
	tplCacheAPIKey  string
	tplCacheItems   []ApprovedTemplateDTO
	tplCacheExpires time.Time

	lineCacheMu      sync.Mutex
	lineCacheAPIKey  string
	lineCacheItems   []string
	lineCacheExpires time.Time
}

func (s *service) SetGlobalSMSProvider(provider GlobalSMSProviderFunc) {
	s.globalSMSProvider = provider
}

func (s *service) SetExcludedTemplateIDsProvider(provider ExcludedTemplateIDsProviderFunc) {
	s.excludedTemplateIDsProvider = provider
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

	// 2. If API key or default line is still empty, fall back to global SMS panel settings (/settings?tab=sms)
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

	// 3. Fall back to env/config defaults
	if apiKey == "" {
		apiKey = s.cfg.APIKey
	}
	if baseURL == "" {
		baseURL = s.cfg.BaseURL
	}
	if defaultLine == "" {
		defaultLine = s.cfg.DefaultLine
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

// validateScheduledTime validates that scheduled time is between 5 minutes and 365 days in future.
func validateScheduledTime(scheduledUnix *int64) error {
	if scheduledUnix == nil {
		return nil
	}
	now := time.Now().UTC()
	minTime := now.Add(5 * time.Minute).Unix()
	maxTime := now.Add(365 * 24 * time.Hour).Unix()

	if *scheduledUnix < minTime {
		return errormap.New(400, "زمان ارسال زمان‌بندی‌شده باید حداقل ۵ دقیقه در آینده باشد", errormap.ErrValidation)
	}
	if *scheduledUnix > maxTime {
		return errormap.New(400, "زمان ارسال زمان‌بندی‌شده نمی‌تواند بیش از ۳۶۵ روز در آینده باشد", errormap.ErrValidation)
	}
	return nil
}

func (s *service) getExcludedTemplateIDs(ctx context.Context) map[int]bool {
	excluded := make(map[int]bool)
	if s.excludedTemplateIDsProvider == nil {
		return excluded
	}
	ids, err := s.excludedTemplateIDsProvider(ctx)
	if err != nil {
		return excluded
	}
	for _, id := range ids {
		if id > 0 {
			excluded[id] = true
		}
	}
	return excluded
}

func extractTemplateParams(tpl SMSIrTemplate) []ApprovedTemplateParamDTO {
	if len(tpl.Parameters) > 0 {
		out := make([]ApprovedTemplateParamDTO, 0, len(tpl.Parameters))
		seen := make(map[string]bool, len(tpl.Parameters))
		for _, p := range tpl.Parameters {
			name := strings.TrimSpace(p.Name)
			if name == "" || seen[name] {
				continue
			}
			seen[name] = true
			desc := strings.TrimSpace(p.Description)
			if desc == "" {
				desc = name
			}
			out = append(out, ApprovedTemplateParamDTO{
				Name:        name,
				Description: desc,
			})
		}
		return out
	}

	matches := templateParamRegex.FindAllStringSubmatch(tpl.Text, -1)
	if len(matches) == 0 {
		return []ApprovedTemplateParamDTO{}
	}
	out := make([]ApprovedTemplateParamDTO, 0, len(matches))
	seen := make(map[string]bool, len(matches))
	for _, m := range matches {
		if len(m) < 2 {
			continue
		}
		name := strings.TrimSpace(m[1])
		if name == "" || seen[name] {
			continue
		}
		seen[name] = true
		out = append(out, ApprovedTemplateParamDTO{
			Name:        name,
			Description: name,
		})
	}
	return out
}

func (s *service) ListApprovedTemplates(ctx context.Context, refresh bool) ([]ApprovedTemplateDTO, error) {
	apiKey, _, _ := s.resolveCredentials(ctx)
	if apiKey == "" {
		return nil, errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
	}

	excluded := s.getExcludedTemplateIDs(ctx)
	now := time.Now()

	if !refresh {
		s.tplCacheMu.Lock()
		if s.tplCacheAPIKey == apiKey && now.Before(s.tplCacheExpires) && s.tplCacheItems != nil {
			cached := make([]ApprovedTemplateDTO, 0, len(s.tplCacheItems))
			for _, item := range s.tplCacheItems {
				if !excluded[item.ID] {
					cached = append(cached, item)
				}
			}
			s.tplCacheMu.Unlock()
			return cached, nil
		}
		s.tplCacheMu.Unlock()
	}

	const pageSize = 100
	const maxPages = 50
	seenIDs := make(map[int]bool)
	allApproved := make([]ApprovedTemplateDTO, 0)

	for page := 1; page <= maxPages; page++ {
		items, err := s.smsClient.GetTemplates(ctx, apiKey, page, pageSize, 2)
		if err != nil {
			return nil, errormap.New(502, fmt.Sprintf("خطا در دریافت قالب‌های sms.ir: %v", err), err)
		}
		for _, tpl := range items {
			if tpl.ID <= 0 || seenIDs[tpl.ID] {
				continue
			}
			// status=2 means approved; if sms.ir omits status (0) when filtered by status=2, allow it, otherwise require 2.
			if tpl.Status != 0 && tpl.Status != 2 {
				continue
			}
			seenIDs[tpl.ID] = true
			allApproved = append(allApproved, ApprovedTemplateDTO{
				ID:         tpl.ID,
				Title:      strings.TrimSpace(tpl.Title),
				Text:       tpl.Text,
				Parameters: extractTemplateParams(tpl),
			})
		}
		if len(items) < pageSize {
			break
		}
	}

	s.tplCacheMu.Lock()
	s.tplCacheAPIKey = apiKey
	s.tplCacheItems = allApproved
	s.tplCacheExpires = now.Add(templateCacheTTL)
	s.tplCacheMu.Unlock()

	filtered := make([]ApprovedTemplateDTO, 0, len(allApproved))
	for _, item := range allApproved {
		if !excluded[item.ID] {
			filtered = append(filtered, item)
		}
	}
	return filtered, nil
}

func truncateRunes(s string, max int) string {
	r := []rune(strings.TrimSpace(s))
	if len(r) <= max {
		return string(r)
	}
	return string(r[:max])
}

func resolveRecipientVerifyParams(
	tpl ApprovedTemplateDTO,
	baseParams map[string]string,
	autoFill map[string]string,
	customerName string,
	mobile string,
) []VerifyParam {
	params := make([]VerifyParam, 0, len(tpl.Parameters))
	for _, p := range tpl.Parameters {
		val := strings.TrimSpace(baseParams[p.Name])
		if field, ok := autoFill[p.Name]; ok {
			switch field {
			case "customerName":
				if strings.TrimSpace(customerName) != "" {
					val = strings.TrimSpace(customerName)
				}
			case "mobile":
				if strings.TrimSpace(mobile) != "" {
					val = strings.TrimSpace(mobile)
				}
			}
		}
		params = append(params, VerifyParam{
			Name:  p.Name,
			Value: truncateRunes(val, MaxParamValueLen),
		})
	}
	return params
}

func renderTemplatePreview(text string, baseParams map[string]string, autoFill map[string]string) string {
	out := text
	for k, field := range autoFill {
		label := "[نام مشتری]"
		if field == "mobile" {
			label = "[شماره موبایل]"
		}
		out = strings.ReplaceAll(out, "#"+k+"#", label)
	}
	for k, v := range baseParams {
		if _, isAuto := autoFill[k]; isAuto {
			continue
		}
		out = strings.ReplaceAll(out, "#"+k+"#", strings.TrimSpace(v))
	}
	return out
}

func (s *service) sendVerifyWithRetry(ctx context.Context, apiKey string, payload VerifySendPayload) (*VerifySendResult, error) {
	var lastErr error
	for attempt := 0; attempt <= maxRateLimitRetries; attempt++ {
		res, err := s.smsClient.SendVerify(ctx, apiKey, payload)
		if err == nil {
			return res, nil
		}
		lastErr = err
		var provErr *SMSProviderError
		if !errors.As(err, &provErr) || !provErr.IsRateLimit() {
			return nil, err
		}
		if attempt == maxRateLimitRetries {
			break
		}
		backoff := time.Duration(1<<attempt) * time.Second
		timer := time.NewTimer(backoff)
		select {
		case <-ctx.Done():
			timer.Stop()
			return nil, ctx.Err()
		case <-timer.C:
		}
	}
	return nil, lastErr
}

func isFatalAccountOrTemplateError(err error) bool {
	var provErr *SMSProviderError
	if errors.As(err, &provErr) {
		return provErr.IsAccountFailure() || provErr.StatusCode == 124 || provErr.StatusCode == 113
	}
	return strings.Contains(err.Error(), "401") || strings.Contains(err.Error(), "102")
}

func (s *service) checkAndRecordSendGuards(callerID, idempotencyKey string) error {
	now := time.Now()
	if idempotencyKey != "" {
		k := callerID + ":" + idempotencyKey
		if expRaw, exists := s.idempotencyKeys.Load(k); exists {
			if exp, ok := expRaw.(time.Time); ok && now.Before(exp) {
				return errormap.New(409, "این درخواست ارسال قبلاً ثبت شده است", errormap.ErrConflict)
			}
		}
		s.idempotencyKeys.Store(k, now.Add(60*time.Second))
	}
	if callerID != "" {
		if lastRaw, exists := s.userLastSend.Load(callerID); exists {
			if last, ok := lastRaw.(time.Time); ok && now.Sub(last) < sendCooldown {
				return errormap.New(429, "لطفاً چند ثانیه صبر کنید و سپس دوباره ارسال کنید", errormap.ErrValidation)
			}
		}
		s.userLastSend.Store(callerID, now)
	}
	return nil
}

func (s *service) SendBulk(ctx context.Context, req SendBulkRequest) (*CampaignDetailResponse, error) {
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

	if req.TemplateID <= 0 {
		return nil, errormap.New(400, "انتخاب قالب تاییدشده sms.ir الزامی است", errormap.ErrValidation)
	}

	if len(req.Recipients) == 0 {
		return nil, errormap.New(400, "حداقل یک مخاطب برای ارسال انتخاب کنید", errormap.ErrValidation)
	}
	if len(req.Recipients) > MaxCampaignRecipients {
		return nil, errormap.New(400, fmt.Sprintf("حداکثر تعداد مخاطبان در هر کمپین %d نفر است", MaxCampaignRecipients), errormap.ErrValidation)
	}

	if err := validateScheduledTime(req.SendDateTime); err != nil {
		return nil, err
	}

	apiKey, _, _ := s.resolveCredentials(ctx)
	if apiKey == "" {
		return nil, errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
	}

	excluded := s.getExcludedTemplateIDs(ctx)
	if excluded[req.TemplateID] {
		return nil, errormap.New(403, "استفاده از قالب‌های تنظیمات پیامک در کمپین‌های مارکتینگ مجاز نیست", errormap.ErrForbidden)
	}

	approvedTemplates, err := s.ListApprovedTemplates(ctx, false)
	if err != nil {
		return nil, err
	}
	var selectedTpl *ApprovedTemplateDTO
	for i := range approvedTemplates {
		if approvedTemplates[i].ID == req.TemplateID {
			selectedTpl = &approvedTemplates[i]
			break
		}
	}
	if selectedTpl == nil {
		// Refresh once in case template was just approved in sms.ir panel
		refreshed, rErr := s.ListApprovedTemplates(ctx, true)
		if rErr == nil {
			for i := range refreshed {
				if refreshed[i].ID == req.TemplateID {
					selectedTpl = &refreshed[i]
					break
				}
			}
		}
	}
	if selectedTpl == nil {
		return nil, errormap.New(400, "قالب انتخاب‌شده در لیست قالب‌های تاییدشده sms.ir یافت نشد", errormap.ErrValidation)
	}

	// Validate template parameters & auto-fill fields
	cleanAutoFill := make(map[string]string)
	paramSet := make(map[string]ApprovedTemplateParamDTO, len(selectedTpl.Parameters))
	for _, p := range selectedTpl.Parameters {
		paramSet[p.Name] = p
	}
	for paramName, sourceField := range req.AutoFillFields {
		if _, ok := paramSet[paramName]; !ok {
			return nil, errormap.New(400, fmt.Sprintf("پارامتر «%s» متعلق به قالب انتخاب‌شده نیست", paramName), errormap.ErrValidation)
		}
		if sourceField != "customerName" && sourceField != "mobile" {
			return nil, errormap.New(400, "فیلد مقداردهی خودکار نامعتبر است", errormap.ErrValidation)
		}
		cleanAutoFill[paramName] = sourceField
	}

	cleanParams := make(map[string]string, len(selectedTpl.Parameters))
	for _, p := range selectedTpl.Parameters {
		if _, isAuto := cleanAutoFill[p.Name]; isAuto {
			if fb := strings.TrimSpace(req.Parameters[p.Name]); fb != "" {
				if utf8.RuneCountInString(fb) > MaxParamValueLen {
					return nil, errormap.New(400, fmt.Sprintf("مقدار پارامتر «%s» نباید بیشتر از ۲۵ کاراکتر باشد", p.Description), errormap.ErrValidation)
				}
				cleanParams[p.Name] = fb
			}
			continue
		}
		val := strings.TrimSpace(req.Parameters[p.Name])
		if val == "" {
			return nil, errormap.New(400, fmt.Sprintf("مقدار پارامتر «%s» الزامی است", p.Description), errormap.ErrValidation)
		}
		if utf8.RuneCountInString(val) > MaxParamValueLen {
			return nil, errormap.New(400, fmt.Sprintf("مقدار پارامتر «%s» نباید بیشتر از ۲۵ کاراکتر باشد", p.Description), errormap.ErrValidation)
		}
		cleanParams[p.Name] = val
	}

	callerName := ""
	if s.userLookup != nil && callerID != "" {
		if u, err := s.userLookup.GetByID(ctx, callerID); err == nil && u != nil {
			callerName = u.Name
		}
	}

	campaignID := uuid.NewString()
	agName, agShort := s.resolveAgencyNames(ctx)
	previewText := resolveAgencyPlaceholders(renderTemplatePreview(selectedTpl.Text, cleanParams, cleanAutoFill), agName, agShort)

	type pendingTarget struct {
		rec        *CampaignRecipient
		apiMobile  string
		dailyLogID string
	}
	var validTargets []pendingTarget
	var failedRecipients []*CampaignRecipient
	seenMobiles := make(map[string]bool)
	summary := &CampaignSendSummary{}

	isImmediate := req.SendDateTime == nil
	var todayTehran string
	if isImmediate {
		_ = s.repo.CleanupStaleDailyPending(ctx, time.Now().UTC().Add(-staleDailyPendingTimeout))
		todayTehran = tehranDateString(time.Now())
	}

	for _, r := range req.Recipients {
		apiMobile, ok := phone.ExtractLocalMobile(r.Mobile)
		normMobile := phone.NormalizeIranMobile(r.Mobile)
		name := strings.TrimSpace(r.CustomerName)
		if name == "" {
			name = "مشتری"
		}

		if !ok || normMobile == "" {
			summary.Invalid++
			failedRecipients = append(failedRecipients, &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       strings.TrimSpace(r.Mobile),
				MessageText:  previewText,
				Status:       RecipientStatusFailed,
				Attempts:     1,
				LastError:    "شماره موبایل نامعتبر است",
			})
			continue
		}

		if seenMobiles[normMobile] {
			summary.SkippedDuplicate++
			failedRecipients = append(failedRecipients, &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       normMobile,
				MessageText:  previewText,
				Status:       RecipientStatusFailed,
				Attempts:     1,
				LastError:    "شماره موبایل تکراری در این کمپین",
			})
			continue
		}
		seenMobiles[normMobile] = true

		logID := ""
		if isImmediate {
			logID = uuid.NewString()
			_, resErr := s.repo.ReserveDailySend(ctx, &DailySendLog{
				ID:            logID,
				Mobile:        normMobile,
				SendDate:      todayTehran,
				Mode:          "sms_ir",
				TemplateRef:   strconv.Itoa(selectedTpl.ID),
				CampaignID:    campaignID,
				CampaignTitle: title,
				MessageText:   previewText,
			})
			if resErr != nil {
				return nil, resErr
			}
		}

		validTargets = append(validTargets, pendingTarget{
			rec: &CampaignRecipient{
				ID:           uuid.NewString(),
				CampaignID:   campaignID,
				CustomerID:   r.CustomerID,
				CustomerName: name,
				Mobile:       normMobile,
				MessageText:  previewText,
				Status:       RecipientStatusPending,
			},
			apiMobile:  apiMobile,
			dailyLogID: logID,
		})
	}

	allRecipients := make([]*CampaignRecipient, 0, len(validTargets)+len(failedRecipients))
	for _, t := range validTargets {
		allRecipients = append(allRecipients, t.rec)
	}
	allRecipients = append(allRecipients, failedRecipients...)

	now := time.Now().UTC()
	if len(validTargets) == 0 {
		c := &Campaign{
			ID:              campaignID,
			Title:           title,
			Type:            CampaignTypeBulk,
			MessageText:     previewText,
			TemplateID:      strconv.Itoa(selectedTpl.ID),
			Parameters:      cleanParams,
			AutoFillFields:  cleanAutoFill,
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
		detail, err := s.GetCampaign(ctx, campaignID)
		if err != nil {
			return nil, err
		}
		detail.Summary = summary
		return detail, nil
	}

	var scheduledTime *time.Time
	if req.SendDateTime != nil {
		t := time.Unix(*req.SendDateTime, 0).UTC()
		scheduledTime = &t
	}

	campaign := &Campaign{
		ID:              campaignID,
		Title:           title,
		Type:            CampaignTypeBulk,
		MessageText:     previewText,
		TemplateID:      strconv.Itoa(selectedTpl.ID),
		Parameters:      cleanParams,
		AutoFillFields:  cleanAutoFill,
		TotalRecipients: len(allRecipients),
		BatchCount:      1,
		AcceptedCount:   0,
		DeliveredCount:  0,
		FailedCount:     len(failedRecipients),
		RemainingCount:  len(allRecipients),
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
		for _, t := range validTargets {
			if t.dailyLogID != "" {
				_ = s.repo.MarkDailySendFailed(ctx, t.dailyLogID, 0, "خطا در ثبت کمپین")
			}
		}
		return nil, err
	}
	if err := s.repo.CreateRecipientsBulk(ctx, allRecipients); err != nil {
		for _, t := range validTargets {
			if t.dailyLogID != "" {
				_ = s.repo.MarkDailySendFailed(ctx, t.dailyLogID, 0, "خطا در ثبت مخاطبان کمپین")
			}
		}
		return nil, err
	}

	// If scheduled on Amlak server, do not send now; the background scheduler will execute it at SendDateTime.
	if scheduledTime != nil {
		return s.GetCampaign(ctx, campaignID)
	}

	s.activeLocks.Store(campaignID, true)
	defer s.activeLocks.Delete(campaignID)

	var totalCost float64
	var acceptedCount int
	var fatalError error

	for idx, target := range validTargets {
		if idx > 0 {
			timer := time.NewTimer(verifySendDelay)
			select {
			case <-ctx.Done():
				timer.Stop()
				fatalError = ctx.Err()
			case <-timer.C:
			}
			if fatalError != nil {
				for j := idx; j < len(validTargets); j++ {
					validTargets[j].rec.Status = RecipientStatusFailed
					validTargets[j].rec.LastError = "ارسال لغو شد"
					_ = s.repo.UpdateRecipient(ctx, validTargets[j].rec)
					if validTargets[j].dailyLogID != "" {
						_ = s.repo.MarkDailySendFailed(ctx, validTargets[j].dailyLogID, 0, "ارسال لغو شد")
					}
					summary.Failed++
				}
				break
			}
		}

		params := resolveRecipientVerifyParams(*selectedTpl, cleanParams, cleanAutoFill, target.rec.CustomerName, target.rec.Mobile)
		res, sendErr := s.sendVerifyWithRetry(ctx, apiKey, VerifySendPayload{
			Mobile:     target.apiMobile,
			TemplateID: selectedTpl.ID,
			Parameters: params,
		})

		attemptAt := time.Now().UTC()
		if sendErr != nil {
			var provErr *SMSProviderError
			errCode := 0
			if errors.As(sendErr, &provErr) {
				errCode = provErr.StatusCode
			}
			isTemp := strings.Contains(sendErr.Error(), "زمان انتظار") ||
				strings.Contains(sendErr.Error(), "HTTP 500") ||
				strings.Contains(sendErr.Error(), "HTTP 502") ||
				(provErr != nil && provErr.IsRateLimit())

			if isTemp {
				target.rec.Status = RecipientStatusTemporaryError
			} else {
				target.rec.Status = RecipientStatusFailed
			}
			target.rec.LastError = sendErr.Error()
			target.rec.Attempts++
			target.rec.LastAttemptAt = &attemptAt
			_ = s.repo.UpdateRecipient(ctx, target.rec)
			if target.dailyLogID != "" {
				_ = s.repo.MarkDailySendFailed(ctx, target.dailyLogID, errCode, sendErr.Error())
			}
			summary.Failed++

			if isFatalAccountOrTemplateError(sendErr) {
				fatalError = sendErr
				for j := idx + 1; j < len(validTargets); j++ {
					validTargets[j].rec.Status = RecipientStatusFailed
					validTargets[j].rec.LastError = sendErr.Error()
					validTargets[j].rec.LastAttemptAt = &attemptAt
					_ = s.repo.UpdateRecipient(ctx, validTargets[j].rec)
					if validTargets[j].dailyLogID != "" {
						_ = s.repo.MarkDailySendFailed(ctx, validTargets[j].dailyLogID, errCode, sendErr.Error())
					}
					summary.Failed++
				}
				break
			}
			continue
		}

		target.rec.Status = RecipientStatusAccepted
		target.rec.MessageID = res.MessageID
		target.rec.Cost = res.Cost
		target.rec.SentAt = &attemptAt
		target.rec.Attempts++
		target.rec.LastAttemptAt = &attemptAt
		_ = s.repo.UpdateRecipient(ctx, target.rec)
		if target.dailyLogID != "" {
			_ = s.repo.MarkDailySendSent(ctx, target.dailyLogID, res.MessageID)
		}

		acceptedCount++
		totalCost += res.Cost
		summary.Sent++
	}

	batchStatus := "FAILED"
	if acceptedCount == len(validTargets) {
		batchStatus = "ACCEPTED"
	} else if acceptedCount > 0 {
		batchStatus = "PARTIAL"
	}
	batch := &SendBatch{
		ID:             uuid.NewString(),
		CampaignID:     campaignID,
		BatchIndex:     0,
		RecipientCount: len(validTargets),
		AcceptedCount:  acceptedCount,
		FailedCount:    len(validTargets) - acceptedCount,
		Cost:           totalCost,
		SentAt:         &now,
		Status:         batchStatus,
	}
	if fatalError != nil {
		batch.Error = fatalError.Error()
	}
	_ = s.repo.CreateBatch(ctx, batch)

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

func (s *service) RetryCampaign(ctx context.Context, campaignID string, req RetryCampaignRequest) (*CampaignDetailResponse, error) {
	if _, locked := s.activeLocks.Load(campaignID); locked {
		return nil, errormap.New(409, "این کمپین در حال حاضر در حال پردازش یا ارسال است", errormap.ErrConflict)
	}

	campaign, err := s.repo.FindCampaignByID(ctx, campaignID)
	if err != nil {
		return nil, err
	}

	templateID, convErr := strconv.Atoi(strings.TrimSpace(campaign.TemplateID))
	if convErr != nil || templateID <= 0 || campaign.Type == CampaignTypeLikeToLike {
		return nil, errormap.New(400, "ارسال مجدد فقط برای کمپین‌های مبتنی بر قالب‌های تاییدشده sms.ir امکان‌پذیر است", errormap.ErrValidation)
	}

	excluded := s.getExcludedTemplateIDs(ctx)
	if excluded[templateID] {
		return nil, errormap.New(403, "استفاده از قالب‌های تنظیمات پیامک در کمپین‌های مارکتینگ مجاز نیست", errormap.ErrForbidden)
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

	approvedTemplates, err := s.ListApprovedTemplates(ctx, false)
	if err != nil {
		return nil, err
	}
	var selectedTpl *ApprovedTemplateDTO
	for i := range approvedTemplates {
		if approvedTemplates[i].ID == templateID {
			selectedTpl = &approvedTemplates[i]
			break
		}
	}
	if selectedTpl == nil {
		return nil, errormap.New(400, "قالب این کمپین در لیست قالب‌های تاییدشده sms.ir یافت نشد", errormap.ErrValidation)
	}

	s.activeLocks.Store(campaignID, true)
	defer s.activeLocks.Delete(campaignID)

	existingBatches, _ := s.repo.ListBatchesByCampaign(ctx, campaignID)
	nextBatchIdx := len(existingBatches)

	var newlyAccepted int
	var additionalCost float64
	var fatalError error
	var attempted int

	for idx, rec := range eligibleRecipients {
		apiMobile, ok := phone.ExtractLocalMobile(rec.Mobile)
		if !ok {
			attemptAt := time.Now().UTC()
			rec.Status = RecipientStatusFailed
			rec.LastError = "شماره موبایل نامعتبر است"
			rec.Attempts++
			rec.LastAttemptAt = &attemptAt
			_ = s.repo.UpdateRecipient(ctx, rec)
			continue
		}

		if idx > 0 {
			timer := time.NewTimer(verifySendDelay)
			select {
			case <-ctx.Done():
				timer.Stop()
				fatalError = ctx.Err()
			case <-timer.C:
			}
			if fatalError != nil {
				break
			}
		}

		attempted++
		params := resolveRecipientVerifyParams(*selectedTpl, campaign.Parameters, campaign.AutoFillFields, rec.CustomerName, rec.Mobile)
		res, sendErr := s.sendVerifyWithRetry(ctx, apiKey, VerifySendPayload{
			Mobile:     apiMobile,
			TemplateID: templateID,
			Parameters: params,
		})

		attemptAt := time.Now().UTC()
		if sendErr != nil {
			rec.Status = RecipientStatusFailed
			rec.LastError = sendErr.Error()
			rec.Attempts++
			rec.LastAttemptAt = &attemptAt
			_ = s.repo.UpdateRecipient(ctx, rec)

			if isFatalAccountOrTemplateError(sendErr) {
				fatalError = sendErr
				break
			}
			continue
		}

		rec.Status = RecipientStatusAccepted
		rec.MessageID = res.MessageID
		rec.Cost = res.Cost
		rec.SentAt = &attemptAt
		rec.Attempts++
		rec.LastError = ""
		rec.LastAttemptAt = &attemptAt
		_ = s.repo.UpdateRecipient(ctx, rec)

		newlyAccepted++
		additionalCost += res.Cost
	}

	now := time.Now().UTC()
	batchStatus := "FAILED"
	if newlyAccepted == attempted && attempted > 0 {
		batchStatus = "ACCEPTED"
	} else if newlyAccepted > 0 {
		batchStatus = "PARTIAL"
	}
	batch := &SendBatch{
		ID:             uuid.NewString(),
		CampaignID:     campaignID,
		BatchIndex:     nextBatchIdx,
		RecipientCount: len(eligibleRecipients),
		AcceptedCount:  newlyAccepted,
		FailedCount:    len(eligibleRecipients) - newlyAccepted,
		Cost:           additionalCost,
		SentAt:         &now,
		Status:         batchStatus,
	}
	if fatalError != nil {
		batch.Error = fatalError.Error()
	}
	_ = s.repo.CreateBatch(ctx, batch)

	campaign.BatchCount++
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

	batches, _ := s.repo.ListBatchesByCampaign(ctx, campaignID)
	var apiKey string
	for _, b := range batches {
		if b.PackID != "" && b.Status == "ACCEPTED" {
			if apiKey == "" {
				apiKey, _, _ = s.resolveCredentials(ctx)
				if apiKey == "" {
					return errormap.New(400, "کلید API سامانه پیامک تنظیم نشده است", errormap.ErrValidation)
				}
			}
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

func (s *service) StartScheduler(ctx context.Context) {
	s.processDueScheduledCampaigns(ctx)
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			s.processDueScheduledCampaigns(ctx)
		}
	}
}

func (s *service) processDueScheduledCampaigns(ctx context.Context) {
	campaigns, _, err := s.repo.ListCampaigns(ctx, ListCampaignsQuery{
		Status: CampaignStatusScheduled,
		Page:   1,
		Limit:  50,
	})
	if err != nil {
		return
	}
	now := time.Now().UTC()
	for _, c := range campaigns {
		if c.SendDateTime == nil || c.SendDateTime.After(now) {
			continue
		}
		s.executeScheduledCampaign(ctx, c)
	}
}

func (s *service) executeScheduledCampaign(ctx context.Context, campaign *Campaign) {
	if _, loaded := s.activeLocks.LoadOrStore(campaign.ID, true); loaded {
		return
	}
	defer s.activeLocks.Delete(campaign.ID)

	templateID, convErr := strconv.Atoi(strings.TrimSpace(campaign.TemplateID))
	if convErr != nil || templateID <= 0 {
		campaign.Status = CampaignStatusFailed
		_ = s.repo.UpdateCampaign(ctx, campaign)
		return
	}

	apiKey, _, _ := s.resolveCredentials(ctx)
	if apiKey == "" {
		return
	}

	excluded := s.getExcludedTemplateIDs(ctx)
	if excluded[templateID] {
		campaign.Status = CampaignStatusFailed
		_ = s.repo.UpdateCampaign(ctx, campaign)
		return
	}

	approvedTemplates, err := s.ListApprovedTemplates(ctx, false)
	if err != nil {
		return
	}
	var selectedTpl *ApprovedTemplateDTO
	for i := range approvedTemplates {
		if approvedTemplates[i].ID == templateID {
			selectedTpl = &approvedTemplates[i]
			break
		}
	}
	if selectedTpl == nil {
		return
	}

	campaign.Status = CampaignStatusSending
	_ = s.repo.UpdateCampaign(ctx, campaign)

	allRecipients, err := s.repo.FindAllRecipientsByCampaign(ctx, campaign.ID)
	if err != nil {
		return
	}

	var pending []*CampaignRecipient
	for _, rec := range allRecipients {
		if rec.Status == RecipientStatusPending {
			pending = append(pending, rec)
		}
	}

	var totalCost float64
	var acceptedCount int
	var fatalError error

	for idx, rec := range pending {
		apiMobile, ok := phone.ExtractLocalMobile(rec.Mobile)
		if !ok {
			attemptAt := time.Now().UTC()
			rec.Status = RecipientStatusFailed
			rec.LastError = "شماره موبایل نامعتبر است"
			rec.Attempts++
			rec.LastAttemptAt = &attemptAt
			_ = s.repo.UpdateRecipient(ctx, rec)
			continue
		}

		if idx > 0 {
			timer := time.NewTimer(verifySendDelay)
			select {
			case <-ctx.Done():
				timer.Stop()
				fatalError = ctx.Err()
			case <-timer.C:
			}
			if fatalError != nil {
				break
			}
		}

		params := resolveRecipientVerifyParams(*selectedTpl, campaign.Parameters, campaign.AutoFillFields, rec.CustomerName, rec.Mobile)
		res, sendErr := s.sendVerifyWithRetry(ctx, apiKey, VerifySendPayload{
			Mobile:     apiMobile,
			TemplateID: templateID,
			Parameters: params,
		})

		attemptAt := time.Now().UTC()
		if sendErr != nil {
			rec.Status = RecipientStatusFailed
			rec.LastError = sendErr.Error()
			rec.Attempts++
			rec.LastAttemptAt = &attemptAt
			_ = s.repo.UpdateRecipient(ctx, rec)

			if isFatalAccountOrTemplateError(sendErr) {
				fatalError = sendErr
				for j := idx + 1; j < len(pending); j++ {
					pending[j].Status = RecipientStatusFailed
					pending[j].LastError = sendErr.Error()
					pending[j].LastAttemptAt = &attemptAt
					_ = s.repo.UpdateRecipient(ctx, pending[j])
				}
				break
			}
			continue
		}

		rec.Status = RecipientStatusAccepted
		rec.MessageID = res.MessageID
		rec.Cost = res.Cost
		rec.SentAt = &attemptAt
		rec.Attempts++
		rec.LastAttemptAt = &attemptAt
		_ = s.repo.UpdateRecipient(ctx, rec)

		acceptedCount++
		totalCost += res.Cost
	}

	now := time.Now().UTC()
	batchStatus := "FAILED"
	if acceptedCount == len(pending) && len(pending) > 0 {
		batchStatus = "ACCEPTED"
	} else if acceptedCount > 0 {
		batchStatus = "PARTIAL"
	}
	batch := &SendBatch{
		ID:             uuid.NewString(),
		CampaignID:     campaign.ID,
		BatchIndex:     0,
		RecipientCount: len(pending),
		AcceptedCount:  acceptedCount,
		FailedCount:    len(pending) - acceptedCount,
		Cost:           totalCost,
		SentAt:         &now,
		Status:         batchStatus,
	}
	if fatalError != nil {
		batch.Error = fatalError.Error()
	}
	_ = s.repo.CreateBatch(ctx, batch)

	campaign.AcceptedCount = acceptedCount
	campaign.FailedCount = len(allRecipients) - acceptedCount
	campaign.RemainingCount = campaign.FailedCount
	campaign.TotalCost = totalCost
	campaign.SentAt = &now

	if acceptedCount == len(allRecipients) {
		campaign.Status = CampaignStatusCompleted
	} else if acceptedCount > 0 {
		campaign.Status = CampaignStatusPartialFailed
	} else {
		campaign.Status = CampaignStatusFailed
	}
	_ = s.repo.UpdateCampaign(ctx, campaign)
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

func (s *service) SetAgencyFinder(f AgencyFinder) {
	s.agencies = f
}

func (s *service) resolveAgencyNames(ctx context.Context) (string, string) {
	if s.agencies != nil {
		if ag, err := s.agencies.Get(ctx); err == nil && ag != nil {
			return ag.Name, ag.ShortName
		}
	}
	def := agency.DefaultPaliz()
	return def.Name, def.ShortName
}

func resolveAgencyPlaceholders(text, name, shortName string) string {
	if !strings.Contains(text, "{{agency") {
		return text
	}
	resolvedName := strings.TrimSpace(name)
	if resolvedName == "" {
		resolvedName = "آژانس املاک"
	}
	resolvedShort := strings.TrimSpace(shortName)
	if resolvedShort == "" {
		resolvedShort = resolvedName
	}
	out := strings.ReplaceAll(text, "{{agencyName}}", resolvedName)
	out = strings.ReplaceAll(out, "{{agencyShortName}}", resolvedShort)
	return out
}

func isPersianWordRune(r rune) bool {
	return unicode.Is(unicode.Arabic, r) || r == '\u200c'
}

func replaceWholePersianWord(s, word, replacement string) string {
	var b strings.Builder
	i := 0
	for i < len(s) {
		idx := strings.Index(s[i:], word)
		if idx < 0 {
			b.WriteString(s[i:])
			break
		}
		start := i + idx
		end := start + len(word)
		prevOK := true
		if start > 0 {
			r, _ := utf8.DecodeLastRuneInString(s[:start])
			prevOK = !isPersianWordRune(r)
		}
		nextOK := true
		if end < len(s) {
			r, _ := utf8.DecodeRuneInString(s[end:])
			nextOK = !isPersianWordRune(r)
		}
		b.WriteString(s[i:start])
		if prevOK && nextOK {
			b.WriteString(replacement)
		} else {
			b.WriteString(word)
		}
		i = end
	}
	return b.String()
}

func (s *service) SeedDefaultTemplates(ctx context.Context) error {
	count, err := s.repo.CountTemplates(ctx)
	if err != nil {
		return err
	}
	if count > 0 {
		existing, listErr := s.repo.ListTemplates(ctx, "", "")
		if listErr == nil {
			for _, t := range existing {
				if !t.IsDefault {
					continue
				}
				nextTitle := replaceWholePersianWord(replaceWholePersianWord(t.Title, "املاک پالیز", "{{agencyName}}"), "پالیز", "{{agencyShortName}}")
				nextText := replaceWholePersianWord(replaceWholePersianWord(t.Text, "املاک پالیز", "{{agencyName}}"), "پالیز", "{{agencyShortName}}")
				nextDesc := replaceWholePersianWord(replaceWholePersianWord(t.Description, "املاک پالیز", "{{agencyName}}"), "پالیز", "{{agencyShortName}}")
				if nextTitle != t.Title || nextText != t.Text || nextDesc != t.Description {
					t.Title = nextTitle
					t.Text = nextText
					t.Description = nextDesc
					_ = s.repo.UpdateTemplate(ctx, t)
				}
			}
		}
		return nil
	}

	defaults := []MessageTemplate{
		{
			Title:       "پیگیری درخواست خرید ملک",
			Text:        "{{customerName}} عزیز، پیرو درخواست شما برای خرید ملک، جهت بررسی گزینه‌های مناسب و دریافت اطلاعات بیشتر می‌توانید با مشاور ما در ارتباط باشید. {{agencyName}}",
			Description: "پیگیری متقاضیان خرید ملک پس از ثبت اولیه درخواست",
			UsageType:   "FOLLOW_UP",
			IsDefault:   true,
		},
		{
			Title:       "معرفی ملک جدید",
			Text:        "{{customerName}} عزیز، فایل جدیدی متناسب با درخواست شما در {{agencyName}} ثبت شده است. برای دریافت مشخصات و هماهنگی بازدید با ما تماس بگیرید.",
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
			Text:        "{{customerName}} عزیز، بازدید شما از ملک {{propertyTitle}} در تاریخ {{meetingDate}} ساعت {{meetingTime}} برنامه‌ریزی شده است. {{agencyName}}",
			Description: "یادآوری قرار بازدید ملک با مشتری",
			UsageType:   "VISIT_REMINDER",
			IsDefault:   true,
		},
		{
			Title:       "پیگیری پس از بازدید",
			Text:        "{{customerName}} عزیز، امیدواریم بازدید شما از ملک موردنظر رضایت‌بخش بوده باشد. برای دریافت اطلاعات تکمیلی و ادامه مراحل، با مشاور {{agencyName}} در ارتباط باشید.",
			Description: "پیگیری بازخورد مشتری بعد از انجام جلسه بازدید",
			UsageType:   "POST_VISIT",
			IsDefault:   true,
		},
		{
			Title:       "معرفی خدمات {{agencyName}}",
			Text:        "مشتری گرامی، مجموعه {{agencyName}} آماده ارائه خدمات مشاوره خرید، فروش و اجاره ملک به شماست. برای دریافت مشاوره با کارشناسان ما تماس بگیرید.",
			Description: "معرفی کلیه خدمات دپارتمان {{agencyName}}",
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
	agName, agShort := s.resolveAgencyNames(ctx)
	res := make([]*TemplateResponse, len(items))
	for i, t := range items {
		r := toTemplateResponse(t)
		r.Title = resolveAgencyPlaceholders(r.Title, agName, agShort)
		r.Text = resolveAgencyPlaceholders(r.Text, agName, agShort)
		r.Description = resolveAgencyPlaceholders(r.Description, agName, agShort)
		res[i] = r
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
