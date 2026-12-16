package sms

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/internal/notification"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Service interface {
	EnsureIndexes(ctx context.Context) error
	EnsureDefault(ctx context.Context) error

	GetSettings(ctx context.Context) (*SettingsResponse, error)
	UpdateSettings(ctx context.Context, req UpdateSettingsRequest) (*SettingsResponse, error)
	GetCredit(ctx context.Context) (*CreditResponse, error)

	PreviewAppointment(ctx context.Context, req PreviewAppointmentRequest) (*PreviewAppointmentResponse, error)
	ScheduleAppointment(ctx context.Context, req ScheduleAppointmentRequest) (*ScheduleAppointmentResponse, error)
	CancelByActivity(ctx context.Context, activityID string) (int64, error)
	RetryLog(ctx context.Context, logID string) (*LogResponse, error)

	ListLogs(ctx context.Context, q ListLogsQuery) (*ListLogsResponse, error)
	Stats(ctx context.Context) (*StatsResponse, error)

	ProcessDueReminders(ctx context.Context) (int, error)
	SetNotifier(n notification.Emitter)
	SetCustomerLookup(lookup CustomerLookup)
	SetActivityLookup(lookup ActivityLookup)
	CountFailedBetween(ctx context.Context, from, to time.Time) (int64, error)
	SetActivityRecorder(r ActivityRecorder)
	SetQuotaConsumer(fn func(ctx context.Context, segments int, hasCustomPanelKey bool) error)
	HasCustomPanelKey(ctx context.Context) bool
}

type ActorLookup interface {
	FindEntityByID(ctx context.Context, id string) (*user.User, error)
	ListActiveEntitiesByRole(ctx context.Context, role string) ([]*user.User, error)
}

// CustomerLookup resolves customer contact & assignee info for appointment SMS proxy.
type CustomerLookup interface {
	GetOwnerContact(ctx context.Context, id string) (name, mobile, assignedConsultantID string, err error)
}

// ActivityLookup resolves activity type for appointment SMS proxy.
type ActivityLookup interface {
	GetActivityType(ctx context.Context, id string) (activityType string, err error)
}

type service struct {
	repo       Repository
	client     Client
	envAPIKey  string // fallback when DB settings have no apiKey
	baseURL    string
	defaults   Settings
	users      ActorLookup
	customers  CustomerLookup
	activities ActivityLookup
	notifier      notification.Emitter
	alog          ActivityRecorder
	quotaConsumer func(ctx context.Context, segments int, hasCustomPanelKey bool) error
}

type staffTarget struct {
	UserID string
	Name   string
	Mobile string
	Role   string // consultant | super_admin
}

func NewService(repo Repository, client Client, apiKey, baseURL string, defaultTemplateID, defaultStaffTemplateID int, allowedIP string, enabled bool, users ActorLookup) Service {
	def := DefaultSettings()
	def.Enabled = enabled
	if defaultTemplateID > 0 {
		def.TemplateID = defaultTemplateID
	}
	if defaultStaffTemplateID > 0 {
		def.StaffTemplateID = defaultStaffTemplateID
	}
	if strings.TrimSpace(allowedIP) != "" {
		def.AllowedIP = strings.TrimSpace(allowedIP)
	}
	if baseURL == "" {
		baseURL = DefaultBaseURL
	}
	return &service{
		repo:      repo,
		client:    client,
		envAPIKey: strings.TrimSpace(apiKey),
		baseURL:   baseURL,
		defaults:  *def,
		users:     users,
	}
}

func (s *service) SetNotifier(n notification.Emitter) {
	s.notifier = n
}

func (s *service) SetQuotaConsumer(fn func(ctx context.Context, segments int, hasCustomPanelKey bool) error) {
	s.quotaConsumer = fn
}

func (s *service) HasCustomPanelKey(ctx context.Context) bool {
	st, err := s.getOrDefaultSettings(ctx)
	return err == nil && st != nil && strings.TrimSpace(st.APIKey) != ""
}

func (s *service) SetCustomerLookup(lookup CustomerLookup) {
	s.customers = lookup
}

func (s *service) SetActivityLookup(lookup ActivityLookup) {
	s.activities = lookup
}

func (s *service) emitFailed(ctx context.Context, log *Log) {
	if s.notifier == nil || log == nil {
		return
	}
	sender := strings.TrimSpace(log.SentByUserID)
	if sender == "" {
		return
	}
	_ = s.notifier.Emit(ctx, notification.SMSFailed(sender, log.ID))
}

func (s *service) CountFailedBetween(ctx context.Context, from, to time.Time) (int64, error) {
	return s.repo.CountFailedBetween(ctx, from, to)
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) EnsureDefault(ctx context.Context) error {
	_, err := s.repo.GetSettings(ctx)
	if err == nil {
		return nil
	}
	if err != errormap.ErrNotFound {
		return err
	}
	def := s.defaults
	now := time.Now().UTC()
	def.CreatedAt = now
	def.UpdatedAt = now
	return s.repo.UpsertSettings(ctx, &def)
}

func (s *service) requireSuperAdmin(ctx context.Context) error {
	if requestctx.UserRole(ctx) != user.RoleSuperAdmin {
		return errormap.New(403, "فقط مدیر ارشد به پنل پیامکی دسترسی دارد", errormap.ErrForbidden)
	}
	return nil
}

func (s *service) getOrDefaultSettings(ctx context.Context) (*Settings, error) {
	st, err := s.repo.GetSettings(ctx)
	if err == nil {
		s.normalizeSettings(st)
		return st, nil
	}
	if err != errormap.ErrNotFound {
		def := s.defaults
		s.normalizeSettings(&def)
		return &def, nil
	}
	def := s.defaults
	now := time.Now().UTC()
	def.CreatedAt = now
	def.UpdatedAt = now
	s.normalizeSettings(&def)
	_ = s.repo.UpsertSettings(ctx, &def)
	return &def, nil
}

func (s *service) normalizeSettings(st *Settings) {
	if st == nil {
		return
	}
	if st.TemplateID <= 0 {
		if s.defaults.TemplateID > 0 {
			st.TemplateID = s.defaults.TemplateID
		} else {
			st.TemplateID = DefaultTemplateID
		}
	}
	if st.StaffTemplateID <= 0 {
		if s.defaults.StaffTemplateID > 0 {
			st.StaffTemplateID = s.defaults.StaffTemplateID
		} else {
			st.StaffTemplateID = DefaultStaffTemplateID
		}
	}
}

// resolveAPIKey prefers the panel-stored key; falls back to SMS_API_KEY env.
func (s *service) resolveAPIKey(st *Settings) string {
	if st != nil {
		if k := strings.TrimSpace(st.APIKey); k != "" {
			return k
		}
	}
	return s.envAPIKey
}

func (s *service) settingsResponse(st *Settings) *SettingsResponse {
	return ToSettingsResponse(st, s.resolveAPIKey(st), s.baseURL)
}

func (s *service) GetSettings(ctx context.Context) (*SettingsResponse, error) {
	if err := s.requireSuperAdmin(ctx); err != nil {
		return nil, err
	}
	st, err := s.getOrDefaultSettings(ctx)
	if err != nil {
		return nil, err
	}
	return s.settingsResponse(st), nil
}

func (s *service) UpdateSettings(ctx context.Context, req UpdateSettingsRequest) (*SettingsResponse, error) {
	if err := s.requireSuperAdmin(ctx); err != nil {
		return nil, err
	}
	st, err := s.getOrDefaultSettings(ctx)
	if err != nil {
		return nil, err
	}
	if req.Enabled != nil {
		st.Enabled = *req.Enabled
	}
	if req.TemplateID != nil {
		st.TemplateID = *req.TemplateID
	}
	if req.StaffTemplateID != nil {
		st.StaffTemplateID = *req.StaffTemplateID
	}
	if req.LineNumber != nil {
		st.LineNumber = *req.LineNumber
	}
	if req.SenderName != nil {
		st.SenderName = strings.TrimSpace(*req.SenderName)
	}
	if req.ReminderOffsetMin != nil {
		st.ReminderOffsetMin = *req.ReminderOffsetMin
	}
	if req.AllowedIP != nil {
		st.AllowedIP = strings.TrimSpace(*req.AllowedIP)
	}
	// Secret-field UX: empty/omitted apiKey keeps the existing DB value.
	// Only ClearAPIKey=true wipes the stored key (env fallback may still apply).
	if req.ClearAPIKey != nil && *req.ClearAPIKey {
		st.APIKey = ""
	} else if req.APIKey != nil {
		if trimmed := strings.TrimSpace(*req.APIKey); trimmed != "" {
			st.APIKey = trimmed
		}
	}
	st.UpdatedAt = time.Now().UTC()
	if err := s.repo.UpsertSettings(ctx, st); err != nil {
		return nil, err
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionUpdate,
		Module:      activitylog.ModuleSettings,
		EntityType:  activitylog.EntitySMS,
		Route:       "/settings",
		Method:      "PUT",
		Description: "تنظیمات پنل پیامک به‌روزرسانی شد",
		Changes: activitylog.SnapshotFields(map[string]any{
			"enabled":           st.Enabled,
			"templateId":        st.TemplateID,
			"staffTemplateId":   st.StaffTemplateID,
			"lineNumber":        st.LineNumber,
			"senderName":        st.SenderName,
			"reminderOffsetMin": st.ReminderOffsetMin,
			"allowedIp":         st.AllowedIP,
			"apiKeyConfigured":  strings.TrimSpace(st.APIKey) != "",
		}),
	})
	return s.settingsResponse(st), nil
}

func (s *service) GetCredit(ctx context.Context) (*CreditResponse, error) {
	if err := s.requireSuperAdmin(ctx); err != nil {
		return nil, err
	}
	st, err := s.getOrDefaultSettings(ctx)
	if err != nil {
		return nil, err
	}
	apiKey := s.resolveAPIKey(st)
	if apiKey == "" {
		return nil, errormap.New(400, "کلید API پیامک تنظیم نشده است", errormap.ErrValidation)
	}
	credit, err := s.client.GetCredit(ctx, apiKey)
	if err != nil {
		return nil, errormap.New(502, "دریافت اعتبار پیامک ناموفق بود: "+err.Error(), err)
	}
	return &CreditResponse{Credit: credit}, nil
}

func (s *service) PreviewAppointment(ctx context.Context, req PreviewAppointmentRequest) (*PreviewAppointmentResponse, error) {
	st, err := s.getOrDefaultSettings(ctx)
	if err != nil {
		return nil, err
	}
	mobile := NormalizeIranMobile(req.Mobile)
	primaryRestricted := false
	var primaryOwnerConsultantID string
	if (mobile == "" || strings.Contains(req.Mobile, "*")) && req.CustomerID != "" && s.customers != nil {
		cName, realMobile, ownerID, err := s.customers.GetOwnerContact(ctx, req.CustomerID)
		if err == nil && realMobile != "" {
			mobile = NormalizeIranMobile(realMobile)
			primaryRestricted = true
			primaryOwnerConsultantID = ownerID
			if req.CustomerName == "" && cName != "" {
				req.CustomerName = cName
			}
		}
	} else if req.CustomerID != "" && s.customers != nil {
		_, _, ownerID, err := s.customers.GetOwnerContact(ctx, req.CustomerID)
		if err == nil {
			primaryOwnerConsultantID = ownerID
		}
	}
	if mobile == "" {
		return nil, errormap.New(400, "شماره موبایل نامعتبر است", errormap.ErrValidation)
	}
	appt, err := time.Parse(time.RFC3339, req.AppointmentAt)
	if err != nil {
		return nil, errormap.New(400, "تاریخ جلسه نامعتبر است", errormap.ErrValidation)
	}

	resolvedType := strings.TrimSpace(req.ActivityType)
	if resolvedType == "" && strings.TrimSpace(req.ActivityID) != "" && s.activities != nil {
		if t, err := s.activities.GetActivityType(ctx, req.ActivityID); err == nil && t != "" {
			resolvedType = t
		}
	}
	actType := FormatActivityType(resolvedType)

	name := TruncateParam(req.CustomerName, 25)
	date := TruncateParam(req.DateJalali, 25)
	tm := TruncateParam(req.TimeJalali, 25)
	params := map[string]string{"NAME": name, "DATE": date, "TIME": tm}
	if actType != "" {
		params["ACTIVITY_TYPE"] = actType
	}
	sendReminder := true
	if req.SendReminder != nil {
		sendReminder = *req.SendReminder
	}
	offset := time.Duration(st.ReminderOffsetMin) * time.Minute
	if offset <= 0 {
		offset = time.Hour
	}
	nowPreview := time.Now().UTC()
	reminderAt := appt.Add(-offset)
	// Skip PENDING reminder when appointment is closer than the reminder offset
	// (e.g. less than 60 minutes away when offset is 60).
	reminderSkippedNear := sendReminder && appt.Sub(nowPreview) < offset
	var reminderStr *string
	willReminder := sendReminder && !reminderSkippedNear && !reminderAt.Before(nowPreview)
	if willReminder {
		rs := reminderAt.UTC().Format(time.RFC3339)
		reminderStr = &rs
	}

	secondPartyMobile := NormalizeIranMobile(req.SecondPartyMobile)
	secondPartyRestricted := false
	var secOwnerConsultantID string
	if (secondPartyMobile == "" || strings.Contains(req.SecondPartyMobile, "*")) && req.SecondPartyCustomerID != "" && s.customers != nil {
		spName, spRealMobile, spOwnerID, err := s.customers.GetOwnerContact(ctx, req.SecondPartyCustomerID)
		if err == nil && spRealMobile != "" {
			secondPartyMobile = NormalizeIranMobile(spRealMobile)
			secondPartyRestricted = true
			secOwnerConsultantID = spOwnerID
			if req.SecondPartyName == "" && spName != "" {
				req.SecondPartyName = spName
			}
		}
	} else if req.SecondPartyCustomerID != "" && s.customers != nil {
		_, _, spOwnerID, err := s.customers.GetOwnerContact(ctx, req.SecondPartyCustomerID)
		if err == nil {
			secOwnerConsultantID = spOwnerID
		}
	}

	partnerIDs := make([]string, 0, 2)
	if primaryOwnerConsultantID != "" {
		partnerIDs = append(partnerIDs, primaryOwnerConsultantID)
	}
	if secOwnerConsultantID != "" && secOwnerConsultantID != primaryOwnerConsultantID {
		partnerIDs = append(partnerIDs, secOwnerConsultantID)
	}

	notifySA := false
	if req.NotifySuperAdmin != nil {
		notifySA = *req.NotifySuperAdmin
	}

	consultantUserID := strings.TrimSpace(req.ConsultantID)
	staff, staffSkips := s.resolveStaffTargets(ctx, mobile, consultantUserID, req.ConsultantName, req.ConsultantMobile, notifySA, partnerIDs)
	staffPreviews := make([]StaffRecipientPreview, 0, len(staff)+len(staffSkips))
	willConsultant := false
	consultantSkipped := ""
	willSuperAdmins := false
	var staffPreview string
	consultantMobile := NormalizeIranMobile(req.ConsultantMobile)
	consultantName := TruncateParam(req.ConsultantName, 25)

	for _, t := range staff {
		staffPreviews = append(staffPreviews, StaffRecipientPreview{
			Name:     t.Name,
			Mobile:   t.Mobile,
			Role:     t.Role,
			WillSend: true,
		})
		if t.Role == RecipientTypeConsultant {
			willConsultant = true
			consultantMobile = t.Mobile
			consultantName = t.Name
		} else if t.Role == RecipientTypeSuperAdmin {
			willSuperAdmins = true
		}
		if staffPreview == "" {
			staffPreview = BuildStaffBodyPreview(t.Name, date, tm, name, st.SenderName, actType)
		}
	}
	for _, sk := range staffSkips {
		staffPreviews = append(staffPreviews, sk)
		if sk.Role == RecipientTypeConsultant {
			consultantSkipped = sk.SkippedReason
			if sk.Name != "" {
				consultantName = sk.Name
			}
			if sk.Mobile != "" {
				consultantMobile = sk.Mobile
			}
		}
	}
	if staffPreview == "" && (willConsultant || willSuperAdmins || consultantName != "") {
		n := consultantName
		if n == "" {
			n = "همکار"
		}
		staffPreview = BuildStaffBodyPreview(n, date, tm, name, st.SenderName, actType)
	}

	secondPartyName := TruncateParam(req.SecondPartyName, 25)
	willSecondParty := false
	secondPartySkipped := ""
	var secondPartyBodyPreview string
	if strings.TrimSpace(req.SecondPartyName) != "" || strings.TrimSpace(req.SecondPartyMobile) != "" || req.SecondPartyCustomerID != "" {
		if secondPartyMobile == "" {
			secondPartySkipped = "شماره موبایل طرف دوم نامعتبر است"
		} else if secondPartyMobile == mobile {
			secondPartySkipped = "شماره موبایل طرف اول و طرف دوم یکسان است"
		} else {
			willSecondParty = true
			secondPartyBodyPreview = BuildBodyPreview(secondPartyName, date, tm, st.SenderName, actType)
		}
	}

	warning := ""
	apiKey := s.resolveAPIKey(st)
	if !st.Enabled {
		warning = "ارسال پیامک در تنظیمات غیرفعال است"
	} else if apiKey == "" {
		warning = "کلید API پیامک تنظیم نشده است"
	} else if reminderSkippedNear {
		warning = "چون زمان تنظیم‌شده حداقل یک ساعت آینده نیست (کمتر از یک ساعت مانده)، فقط یک پیامک ارسال می‌شود — پیامک تأیید فوری. یادآوری یک‌ساعت‌قبل زمان‌بندی نخواهد شد."
	}
	if secondPartySkipped != "" {
		if warning != "" {
			warning = warning + " — " + secondPartySkipped
		} else {
			warning = secondPartySkipped
		}
	}
	for _, sk := range staffSkips {
		if sk.SkippedReason == "" {
			continue
		}
		if warning != "" {
			warning = warning + " — " + sk.SkippedReason
		} else {
			warning = sk.SkippedReason
		}
	}

	units := 1
	if willReminder {
		units++
	}
	if willSecondParty {
		units++
		if willReminder {
			units++
		}
	}
	staffCount := len(staff)
	units += staffCount
	if willReminder {
		units += staffCount
	}
	costHint := "هر پیامک تایید معمولاً ۱ واحد اعتبار کسر می‌کند (بسته به قالب)."
	if units > 1 {
		costHint = "حدوداً تا " + itoaPersian(units) + " واحد اعتبار کسر می‌شود (تأیید/یادآوری برای طرفین و کارکنان)."
	}

	canSend := st.Enabled && apiKey != ""
	respMobile := mobile
	if primaryRestricted {
		respMobile = maskIranPhone(mobile)
	}
	respSecondPartyMobile := secondPartyMobile
	if secondPartyRestricted {
		respSecondPartyMobile = maskIranPhone(secondPartyMobile)
	}
	return &PreviewAppointmentResponse{
		Enabled:                  st.Enabled,
		Mobile:                   respMobile,
		RecipientName:            name,
		SecondPartyMobile:        respSecondPartyMobile,
		SecondPartyName:          secondPartyName,
		SecondPartyRole:          req.SecondPartyRole,
		WillSendSecondParty:      willSecondParty && canSend,
		SecondPartySkippedReason: secondPartySkipped,
		SecondPartyBodyPreview:   secondPartyBodyPreview,
		ConsultantMobile:         consultantMobile,
		ConsultantName:           consultantName,
		WillSendConsultant:       willConsultant && canSend,
		ConsultantSkippedReason:  consultantSkipped,
		WillSendSuperAdmins:      willSuperAdmins && canSend,
		StaffRecipients:          staffPreviews,
		TemplateID:               st.TemplateID,
		StaffTemplateID:          st.StaffTemplateID,
		Params:                   params,
		BodyPreview:              BuildBodyPreview(name, date, tm, st.SenderName, actType),
		ConsultantBodyPreview:    staffPreview,
		StaffBodyPreview:         staffPreview,
		AppointmentAt:            appt.UTC().Format(time.RFC3339),
		ReminderAt:               reminderStr,
		WillSendConfirm:          canSend,
		WillSendReminder:         willReminder && canSend,
		ReminderSkippedNear:      reminderSkippedNear,
		EstimatedCostHint:        costHint,
		Warning:                  warning,
	}, nil
}

func itoaPersian(n int) string {
	digits := []rune("۰۱۲۳۴۵۶۷۸۹")
	if n == 0 {
		return string(digits[0])
	}
	var out []rune
	for n > 0 {
		out = append([]rune{digits[n%10]}, out...)
		n /= 10
	}
	return string(out)
}

func maskIranPhone(phone string) string {
	s := strings.TrimSpace(phone)
	if s == "" {
		return ""
	}
	if len(s) < 7 {
		return "••••••••"
	}
	if len(s) >= 10 {
		return s[:4] + "***" + s[len(s)-4:]
	}
	return s[:2] + "***" + s[len(s)-2:]
}

// resolveStaffTargets builds unique staff SMS recipients (consultant + optional partner consultants + optional super admins).
// Super admins are included only when notifySuperAdmin is true (حضور حتمی مدیر ارشد).
// Dedupes by user ID and normalized mobile. Skips invalid mobiles / same-as-customer.
func (s *service) resolveStaffTargets(ctx context.Context, customerMobile, consultantUserID, consultantName, consultantMobileRaw string, notifySuperAdmin bool, partnerConsultantIDs []string) (targets []staffTarget, skips []StaffRecipientPreview) {
	seenPhones := map[string]struct{}{}
	seenUsers := map[string]struct{}{}
	if customerMobile != "" {
		seenPhones[customerMobile] = struct{}{}
	}

	hasConsultantHint := strings.TrimSpace(consultantUserID) != "" ||
		strings.TrimSpace(consultantMobileRaw) != "" ||
		strings.TrimSpace(consultantName) != ""

	if hasConsultantHint {
		cMobile := NormalizeIranMobile(consultantMobileRaw)
		cName := TruncateParam(consultantName, 25)
		if cName == "" {
			cName = "مشاور"
		}
		switch {
		case cMobile == "":
			skips = append(skips, StaffRecipientPreview{
				Name:          cName,
				Role:          RecipientTypeConsultant,
				WillSend:      false,
				SkippedReason: "مشاور موبایل معتبر ندارد؛ پیامک مشاور ارسال نمی‌شود",
			})
		case cMobile == customerMobile:
			skips = append(skips, StaffRecipientPreview{
				Name:          cName,
				Mobile:        cMobile,
				Role:          RecipientTypeConsultant,
				WillSend:      false,
				SkippedReason: "شماره مشاور با مشتری یکسان است؛ فقط پیامک مشتری ارسال می‌شود",
			})
			seenUsers[consultantUserID] = struct{}{}
		default:
			targets = append(targets, staffTarget{
				UserID: consultantUserID,
				Name:   cName,
				Mobile: cMobile,
				Role:   RecipientTypeConsultant,
			})
			seenPhones[cMobile] = struct{}{}
			if consultantUserID != "" {
				seenUsers[consultantUserID] = struct{}{}
			}
		}
	}

	for _, partnerID := range partnerConsultantIDs {
		partnerID = strings.TrimSpace(partnerID)
		if partnerID == "" || partnerID == consultantUserID {
			continue
		}
		if _, ok := seenUsers[partnerID]; ok {
			continue
		}
		if s.users == nil {
			continue
		}
		pUser, err := s.users.FindEntityByID(ctx, partnerID)
		if err != nil || pUser == nil {
			continue
		}
		pName := TruncateParam(pUser.Name, 25)
		if pName == "" {
			pName = "همکار مسئول مشتری"
		}
		pMobile := NormalizeIranMobile(pUser.Phone)
		switch {
		case pMobile == "":
			skips = append(skips, StaffRecipientPreview{
				Name:          pName,
				Role:          RecipientTypeConsultantPartner,
				WillSend:      false,
				SkippedReason: "همکار مسئول مشتری «" + pName + "» موبایل معتبر ندارد؛ پیامک ارسال نمی‌شود",
			})
		case pMobile == customerMobile:
			skips = append(skips, StaffRecipientPreview{
				Name:          pName,
				Mobile:        pMobile,
				Role:          RecipientTypeConsultantPartner,
				WillSend:      false,
				SkippedReason: "شماره همکار مسئول مشتری با مشتری یکسان است",
			})
			seenUsers[partnerID] = struct{}{}
		default:
			if _, ok := seenPhones[pMobile]; ok {
				skips = append(skips, StaffRecipientPreview{
					Name:          pName,
					Mobile:        pMobile,
					Role:          RecipientTypeConsultantPartner,
					WillSend:      false,
					SkippedReason: "شماره همکار مسئول مشتری تکراری است؛ یک پیامک ارسال می‌شود",
				})
				continue
			}
			targets = append(targets, staffTarget{
				UserID: pUser.ID,
				Name:   pName,
				Mobile: pMobile,
				Role:   RecipientTypeConsultantPartner,
			})
			seenPhones[pMobile] = struct{}{}
			seenUsers[partnerID] = struct{}{}
		}
	}

	if !notifySuperAdmin || s.users == nil {
		return targets, skips
	}
	admins, err := s.users.ListActiveEntitiesByRole(ctx, user.RoleSuperAdmin)
	if err != nil || len(admins) == 0 {
		return targets, skips
	}
	for _, u := range admins {
		if u == nil {
			continue
		}
		aName := TruncateParam(u.Name, 25)
		if aName == "" {
			aName = "مدیر ارشد"
		}
		if _, ok := seenUsers[u.ID]; ok {
			skips = append(skips, StaffRecipientPreview{
				Name:          aName,
				Role:          RecipientTypeSuperAdmin,
				WillSend:      false,
				SkippedReason: "مدیر ارشد با مشاور یکی است؛ یک پیامک کارکنان ارسال می‌شود",
			})
			continue
		}
		aMobile := NormalizeIranMobile(u.Phone)
		switch {
		case aMobile == "":
			skips = append(skips, StaffRecipientPreview{
				Name:          aName,
				Role:          RecipientTypeSuperAdmin,
				WillSend:      false,
				SkippedReason: "مدیر ارشد «" + aName + "» موبایل معتبر ندارد؛ پیامک ارسال نمی‌شود",
			})
		case aMobile == customerMobile:
			skips = append(skips, StaffRecipientPreview{
				Name:          aName,
				Mobile:        aMobile,
				Role:          RecipientTypeSuperAdmin,
				WillSend:      false,
				SkippedReason: "شماره مدیر ارشد با مشتری یکسان است؛ پیامک جداگانه ارسال نمی‌شود",
			})
		default:
			if _, ok := seenPhones[aMobile]; ok {
				skips = append(skips, StaffRecipientPreview{
					Name:          aName,
					Mobile:        aMobile,
					Role:          RecipientTypeSuperAdmin,
					WillSend:      false,
					SkippedReason: "شماره مدیر ارشد تکراری است؛ یک پیامک کارکنان ارسال می‌شود",
				})
				continue
			}
			targets = append(targets, staffTarget{
				UserID: u.ID,
				Name:   aName,
				Mobile: aMobile,
				Role:   RecipientTypeSuperAdmin,
			})
			seenPhones[aMobile] = struct{}{}
			seenUsers[u.ID] = struct{}{}
		}
	}
	return targets, skips
}

func (s *service) ScheduleAppointment(ctx context.Context, req ScheduleAppointmentRequest) (*ScheduleAppointmentResponse, error) {
	if !req.Confirmed {
		return nil, errormap.New(400, "برای ارسال پیامک باید تأیید کنید", errormap.ErrValidation)
	}
	st, err := s.getOrDefaultSettings(ctx)
	if err != nil {
		return nil, err
	}
	if !st.Enabled {
		return nil, errormap.New(400, "ارسال پیامک غیرفعال است", errormap.ErrValidation)
	}
	if s.quotaConsumer != nil {
		if err := s.quotaConsumer(ctx, 1, strings.TrimSpace(st.APIKey) != ""); err != nil {
			return nil, err
		}
	}
	if s.resolveAPIKey(st) == "" {
		return nil, errormap.New(400, "کلید API پیامک تنظیم نشده است", errormap.ErrValidation)
	}
	if s.quotaConsumer != nil {
		// Estimate 1 segment per recipient (customer + optional second party + staff).
		est := 2
		if req.SecondPartyMobile != "" || req.SecondPartyCustomerID != "" {
			est = 3
		}
		if err := s.quotaConsumer(ctx, est, strings.TrimSpace(st.APIKey) != ""); err != nil {
			return nil, err
		}
	}
	mobile := NormalizeIranMobile(req.Mobile)
	var primaryOwnerConsultantID string
	if (mobile == "" || strings.Contains(req.Mobile, "*")) && req.CustomerID != "" && s.customers != nil {
		cName, realMobile, ownerID, err := s.customers.GetOwnerContact(ctx, req.CustomerID)
		if err == nil && realMobile != "" {
			mobile = NormalizeIranMobile(realMobile)
			primaryOwnerConsultantID = ownerID
			if req.CustomerName == "" && cName != "" {
				req.CustomerName = cName
			}
		}
	} else if req.CustomerID != "" && s.customers != nil {
		_, _, ownerID, err := s.customers.GetOwnerContact(ctx, req.CustomerID)
		if err == nil {
			primaryOwnerConsultantID = ownerID
		}
	}
	if mobile == "" {
		return nil, errormap.New(400, "شماره موبایل نامعتبر است", errormap.ErrValidation)
	}
	appt, err := time.Parse(time.RFC3339, req.AppointmentAt)
	if err != nil {
		return nil, errormap.New(400, "تاریخ جلسه نامعتبر است", errormap.ErrValidation)
	}
	actorID := requestctx.UserID(ctx)
	actorRole := requestctx.UserRole(ctx)
	actorName := ""
	if s.users != nil && actorID != "" {
		if u, err := s.users.FindEntityByID(ctx, actorID); err == nil && u != nil {
			actorName = u.Name
			if actorRole == "" {
				actorRole = u.Role
			}
		}
	}

	consultantUserID := strings.TrimSpace(req.ConsultantID)
	if consultantUserID == "" {
		consultantUserID = actorID
	}

	resolvedType := strings.TrimSpace(req.ActivityType)
	if resolvedType == "" && strings.TrimSpace(req.ActivityID) != "" && s.activities != nil {
		if t, err := s.activities.GetActivityType(ctx, req.ActivityID); err == nil && t != "" {
			resolvedType = t
		}
	}
	actType := FormatActivityType(resolvedType)

	name := TruncateParam(req.CustomerName, 25)
	date := TruncateParam(req.DateJalali, 25)
	tm := TruncateParam(req.TimeJalali, 25)
	params := map[string]string{"NAME": name, "DATE": date, "TIME": tm}
	if actType != "" {
		params["ACTIVITY_TYPE"] = actType
	}
	preview := BuildBodyPreview(name, date, tm, st.SenderName, actType)
	now := time.Now().UTC()

	confirm := &Log{
		Kind:             KindConfirmation,
		Status:           StatusPending,
		Mobile:           mobile,
		RecipientName:    name,
		RecipientType:    RecipientTypeCustomer,
		TemplateID:       st.TemplateID,
		Params:           params,
		BodyPreview:      preview,
		SentByUserID:     actorID,
		SentByName:       actorName,
		SentByRole:       actorRole,
		CustomerID:       strings.TrimSpace(req.CustomerID),
		CustomerName:     name,
		ActivityID:       strings.TrimSpace(req.ActivityID),
		ConsultantUserID: consultantUserID,
		AppointmentAt:    appt.UTC(),
		CreatedAt:        now,
		UpdatedAt:        now,
	}
	if err := s.repo.InsertLog(ctx, confirm); err != nil {
		return nil, err
	}
	if err := s.dispatch(ctx, confirm); err != nil {
		confirm.Status = StatusFailed
		confirm.Error = err.Error()
		confirm.UpdatedAt = time.Now().UTC()
		_ = s.repo.UpdateLog(ctx, confirm)
		cres := ToLogResponse(confirm)
		return &ScheduleAppointmentResponse{Confirmation: &cres}, errormap.New(502, "ارسال پیامک تأیید ناموفق بود: "+err.Error(), err)
	}

	sendReminder := true
	if req.SendReminder != nil {
		sendReminder = *req.SendReminder
	}
	offset := time.Duration(st.ReminderOffsetMin) * time.Minute
	if offset <= 0 {
		offset = time.Hour
	}
	nowSched := time.Now().UTC()
	reminderAt := appt.Add(-offset)
	willScheduleReminder := sendReminder && appt.Sub(nowSched) >= offset && !reminderAt.Before(nowSched)
	var reminderResp *LogResponse
	if willScheduleReminder {
		rs := reminderAt.UTC()
		reminder := &Log{
			Kind:             KindReminder,
			Status:           StatusPending,
			Mobile:           mobile,
			RecipientName:    name,
			RecipientType:    RecipientTypeCustomer,
			TemplateID:       st.TemplateID,
			Params:           params,
			BodyPreview:      preview,
			SentByUserID:     actorID,
			SentByName:       actorName,
			SentByRole:       actorRole,
			CustomerID:       strings.TrimSpace(req.CustomerID),
			CustomerName:     name,
			ActivityID:       strings.TrimSpace(req.ActivityID),
			ConsultantUserID: consultantUserID,
			AppointmentAt:    appt.UTC(),
			ScheduledFor:     &rs,
			CreatedAt:        time.Now().UTC(),
			UpdatedAt:        time.Now().UTC(),
		}
		if err := s.repo.InsertLog(ctx, reminder); err != nil {
			return nil, err
		}
		rr := ToLogResponse(reminder)
		reminderResp = &rr
	}

	var secondPartyConfirmResp *LogResponse
	var secondPartyReminderResp *LogResponse
	secondPartySkippedReason := ""

	secMobile := NormalizeIranMobile(req.SecondPartyMobile)
	var secOwnerConsultantID string
	if (secMobile == "" || strings.Contains(req.SecondPartyMobile, "*")) && req.SecondPartyCustomerID != "" && s.customers != nil {
		spName, spRealMobile, spOwnerID, err := s.customers.GetOwnerContact(ctx, req.SecondPartyCustomerID)
		if err == nil && spRealMobile != "" {
			secMobile = NormalizeIranMobile(spRealMobile)
			secOwnerConsultantID = spOwnerID
			if req.SecondPartyName == "" && spName != "" {
				req.SecondPartyName = spName
			}
		}
	} else if req.SecondPartyCustomerID != "" && s.customers != nil {
		_, _, spOwnerID, err := s.customers.GetOwnerContact(ctx, req.SecondPartyCustomerID)
		if err == nil {
			secOwnerConsultantID = spOwnerID
		}
	}
	secName := TruncateParam(req.SecondPartyName, 25)
	if strings.TrimSpace(req.SecondPartyName) != "" || strings.TrimSpace(req.SecondPartyMobile) != "" || req.SecondPartyCustomerID != "" {
		if secMobile == "" {
			secondPartySkippedReason = "شماره موبایل طرف دوم نامعتبر است"
		} else if secMobile == mobile {
			secondPartySkippedReason = "شماره موبایل طرف اول و طرف دوم یکسان است"
		} else {
			secParams := map[string]string{"NAME": secName, "DATE": date, "TIME": tm}
			if actType != "" {
				secParams["ACTIVITY_TYPE"] = actType
			}
			secPreview := BuildBodyPreview(secName, date, tm, st.SenderName, actType)
			secConfirm := &Log{
				Kind:             KindConfirmation,
				Status:           StatusPending,
				Mobile:           secMobile,
				RecipientName:    secName,
				RecipientType:    RecipientTypeCustomer,
				TemplateID:       st.TemplateID,
				Params:           secParams,
				BodyPreview:      secPreview,
				SentByUserID:     actorID,
				SentByName:       actorName,
				SentByRole:       actorRole,
				CustomerID:       strings.TrimSpace(req.SecondPartyCustomerID),
				CustomerName:     secName,
				ActivityID:       strings.TrimSpace(req.ActivityID),
				ConsultantUserID: consultantUserID,
				AppointmentAt:    appt.UTC(),
				CreatedAt:        time.Now().UTC(),
				UpdatedAt:        time.Now().UTC(),
			}
			if err := s.repo.InsertLog(ctx, secConfirm); err == nil {
				if err := s.dispatch(ctx, secConfirm); err != nil {
					secConfirm.Status = StatusFailed
					secConfirm.Error = err.Error()
					secConfirm.UpdatedAt = time.Now().UTC()
					_ = s.repo.UpdateLog(ctx, secConfirm)
				}
				scres := ToLogResponse(secConfirm)
				secondPartyConfirmResp = &scres
			}
			if willScheduleReminder {
				rs := reminderAt.UTC()
				secReminder := &Log{
					Kind:             KindReminder,
					Status:           StatusPending,
					Mobile:           secMobile,
					RecipientName:    secName,
					RecipientType:    RecipientTypeCustomer,
					TemplateID:       st.TemplateID,
					Params:           secParams,
					BodyPreview:      secPreview,
					SentByUserID:     actorID,
					SentByName:       actorName,
					SentByRole:       actorRole,
					CustomerID:       strings.TrimSpace(req.SecondPartyCustomerID),
					CustomerName:     secName,
					ActivityID:       strings.TrimSpace(req.ActivityID),
					ConsultantUserID: consultantUserID,
					AppointmentAt:    appt.UTC(),
					ScheduledFor:     &rs,
					CreatedAt:        time.Now().UTC(),
					UpdatedAt:        time.Now().UTC(),
				}
				if err := s.repo.InsertLog(ctx, secReminder); err == nil {
					srres := ToLogResponse(secReminder)
					secondPartyReminderResp = &srres
				}
			}
		}
	}

	out := &ScheduleAppointmentResponse{
		Confirmation:             func() *LogResponse { r := ToLogResponse(confirm); return &r }(),
		Reminder:                 reminderResp,
		SecondPartyConfirmation:  secondPartyConfirmResp,
		SecondPartyReminder:      secondPartyReminderResp,
		SecondPartySkippedReason: secondPartySkippedReason,
	}

	partnerIDs := make([]string, 0, 2)
	if primaryOwnerConsultantID != "" {
		partnerIDs = append(partnerIDs, primaryOwnerConsultantID)
	}
	if secOwnerConsultantID != "" && secOwnerConsultantID != primaryOwnerConsultantID {
		partnerIDs = append(partnerIDs, secOwnerConsultantID)
	}

	notifySA := false
	if req.NotifySuperAdmin != nil {
		notifySA = *req.NotifySuperAdmin
	}
	staff, staffSkips := s.resolveStaffTargets(ctx, mobile, consultantUserID, req.ConsultantName, req.ConsultantMobile, notifySA, partnerIDs)
	for _, sk := range staffSkips {
		if sk.SkippedReason == "" {
			continue
		}
		out.StaffSkippedReasons = append(out.StaffSkippedReasons, sk.SkippedReason)
		if sk.Role == RecipientTypeConsultant {
			out.ConsultantSkippedReason = sk.SkippedReason
		} else if sk.Role == RecipientTypeSuperAdmin {
			out.SuperAdminSkippedReasons = append(out.SuperAdminSkippedReasons, sk.SkippedReason)
		}
	}

	for _, t := range staff {
		cParams := map[string]string{
			"NAME":          t.Name,
			"DATE":          date,
			"TIME":          tm,
			"CUSTOMER_NAME": name,
		}
		if actType != "" {
			cParams["ACTIVITY_TYPE"] = actType
		}
		cPreview := BuildStaffBodyPreview(t.Name, date, tm, name, st.SenderName, actType)
		cConfirm := &Log{
			Kind:             KindConfirmation,
			Status:           StatusPending,
			Mobile:           t.Mobile,
			RecipientName:    t.Name,
			RecipientType:    t.Role,
			TemplateID:       st.StaffTemplateID,
			Params:           cParams,
			BodyPreview:      cPreview,
			SentByUserID:     actorID,
			SentByName:       actorName,
			SentByRole:       actorRole,
			CustomerID:       strings.TrimSpace(req.CustomerID),
			CustomerName:     name,
			ActivityID:       strings.TrimSpace(req.ActivityID),
			ConsultantUserID: consultantUserID,
			AppointmentAt:    appt.UTC(),
			CreatedAt:        time.Now().UTC(),
			UpdatedAt:        time.Now().UTC(),
		}
		if err := s.repo.InsertLog(ctx, cConfirm); err != nil {
			msg := "ثبت پیامک کارکنان ناموفق بود"
			if t.Role == RecipientTypeConsultant {
				out.ConsultantSkippedReason = msg
			} else {
				out.SuperAdminSkippedReasons = append(out.SuperAdminSkippedReasons, msg+" ("+t.Name+")")
			}
			out.StaffSkippedReasons = append(out.StaffSkippedReasons, msg)
			continue
		}
		if err := s.dispatch(ctx, cConfirm); err != nil {
			cConfirm.Status = StatusFailed
			cConfirm.Error = err.Error()
			cConfirm.UpdatedAt = time.Now().UTC()
			_ = s.repo.UpdateLog(ctx, cConfirm)
			cr := ToLogResponse(cConfirm)
			failMsg := "ارسال پیامک کارکنان ناموفق بود — در گزارش قابل تلاش مجدد است"
			if t.Role == RecipientTypeConsultant {
				out.ConsultantConfirmation = &cr
				out.ConsultantSkippedReason = failMsg
			} else {
				out.SuperAdminConfirmations = append(out.SuperAdminConfirmations, cr)
				out.SuperAdminSkippedReasons = append(out.SuperAdminSkippedReasons, failMsg+" ("+t.Name+")")
			}
			out.StaffSkippedReasons = append(out.StaffSkippedReasons, failMsg)
			continue
		}
		cr := ToLogResponse(cConfirm)
		if t.Role == RecipientTypeConsultant {
			out.ConsultantConfirmation = &cr
		} else {
			out.SuperAdminConfirmations = append(out.SuperAdminConfirmations, cr)
		}

		if willScheduleReminder {
			rs := reminderAt.UTC()
			cReminder := &Log{
				Kind:             KindReminder,
				Status:           StatusPending,
				Mobile:           t.Mobile,
				RecipientName:    t.Name,
				RecipientType:    t.Role,
				TemplateID:       st.StaffTemplateID,
				Params:           cParams,
				BodyPreview:      cPreview,
				SentByUserID:     actorID,
				SentByName:       actorName,
				SentByRole:       actorRole,
				CustomerID:       strings.TrimSpace(req.CustomerID),
				CustomerName:     name,
				ActivityID:       strings.TrimSpace(req.ActivityID),
				ConsultantUserID: consultantUserID,
				AppointmentAt:    appt.UTC(),
				ScheduledFor:     &rs,
				CreatedAt:        time.Now().UTC(),
				UpdatedAt:        time.Now().UTC(),
			}
			if err := s.repo.InsertLog(ctx, cReminder); err == nil {
				rr := ToLogResponse(cReminder)
				if t.Role == RecipientTypeConsultant {
					out.ConsultantReminder = &rr
				} else {
					out.SuperAdminReminders = append(out.SuperAdminReminders, rr)
				}
			}
		}
	}

	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionSendSMS,
		Module:      activitylog.ModuleFollowUps,
		EntityType:  activitylog.EntityActivity,
		EntityID:    strings.TrimSpace(req.ActivityID),
		Route:       "/follow-ups",
		Method:      "POST",
		Description: "پیامک قرار ملاقات زمان‌بندی شد",
		Metadata: map[string]any{
			"customerId":  strings.TrimSpace(req.CustomerID),
			"hasReminder": willScheduleReminder,
		},
	})
	return out, nil
}

func (s *service) dispatch(ctx context.Context, log *Log) error {
	st, err := s.getOrDefaultSettings(ctx)
	if err != nil {
		return err
	}
	apiKey := s.resolveAPIKey(st)
	apiMobile := ToAPIMobile(log.Mobile)
	res, err := s.client.SendVerify(ctx, apiKey, apiMobile, log.TemplateID, log.Params)
	now := time.Now().UTC()
	log.UpdatedAt = now
	if res != nil {
		log.ProviderStatus = res.ProviderStatus
		log.ProviderMsg = res.ProviderMsg
		log.MessageID = res.MessageID
		log.Cost = res.Cost
	}
	if err != nil {
		log.Status = StatusFailed
		log.Error = err.Error()
		_ = s.repo.UpdateLog(ctx, log)
		s.emitFailed(ctx, log)
		return err
	}
	log.Status = StatusSent
	log.SentAt = &now
	log.Error = ""
	return s.repo.UpdateLog(ctx, log)
}

func (s *service) CancelByActivity(ctx context.Context, activityID string) (int64, error) {
	if strings.TrimSpace(activityID) == "" {
		return 0, errormap.New(400, "شناسه فعالیت الزامی است", errormap.ErrValidation)
	}
	return s.repo.CancelPendingByActivity(ctx, activityID)
}

func (s *service) RetryLog(ctx context.Context, logID string) (*LogResponse, error) {
	log, err := s.repo.GetLogByID(ctx, logID)
	if err != nil {
		return nil, err
	}
	role := requestctx.UserRole(ctx)
	uid := requestctx.UserID(ctx)
	if role != user.RoleSuperAdmin && log.SentByUserID != uid && log.ConsultantUserID != uid {
		return nil, errormap.New(403, "دسترسی به این پیامک ندارید", errormap.ErrForbidden)
	}
	if log.Status != StatusFailed {
		return nil, errormap.New(400, "فقط پیامک‌های ناموفق قابل تلاش مجدد هستند", errormap.ErrValidation)
	}
	st, err := s.getOrDefaultSettings(ctx)
	if err != nil {
		return nil, err
	}
	if !st.Enabled {
		return nil, errormap.New(400, "ارسال پیامک غیرفعال است", errormap.ErrValidation)
	}
	if s.quotaConsumer != nil {
		if err := s.quotaConsumer(ctx, 1, strings.TrimSpace(st.APIKey) != ""); err != nil {
			return nil, err
		}
	}

	// Preserve original template + params (customer vs staff).
	templateID := log.TemplateID
	if templateID <= 0 {
		if log.RecipientType == RecipientTypeConsultant || log.RecipientType == RecipientTypeSuperAdmin {
			templateID = st.StaffTemplateID
		} else {
			templateID = st.TemplateID
		}
	}

	now := time.Now().UTC()
	params := make(map[string]string, len(log.Params))
	for k, v := range log.Params {
		params[k] = v
	}
	if _, ok := params["ACTIVITY_TYPE"]; !ok && log.ActivityID != "" && s.activities != nil {
		if t, err := s.activities.GetActivityType(ctx, log.ActivityID); err == nil && t != "" {
			if act := FormatActivityType(t); act != "" {
				params["ACTIVITY_TYPE"] = act
			}
		}
	}

	retry := &Log{
		Kind:             KindRetry,
		Status:           StatusPending,
		Mobile:           log.Mobile,
		RecipientName:    log.RecipientName,
		RecipientType:    log.RecipientType,
		TemplateID:       templateID,
		Params:           params,
		BodyPreview:      log.BodyPreview,
		SentByUserID:     uid,
		SentByRole:       role,
		CustomerID:       log.CustomerID,
		CustomerName:     log.CustomerName,
		ActivityID:       log.ActivityID,
		ConsultantUserID: log.ConsultantUserID,
		AppointmentAt:    log.AppointmentAt,
		CreatedAt:        now,
		UpdatedAt:        now,
	}
	if s.users != nil && uid != "" {
		if u, err := s.users.FindEntityByID(ctx, uid); err == nil && u != nil {
			retry.SentByName = u.Name
		}
	}
	if err := s.repo.InsertLog(ctx, retry); err != nil {
		return nil, err
	}
	if err := s.dispatch(ctx, retry); err != nil {
		res := ToLogResponse(retry)
		return &res, errormap.New(502, "تلاش مجدد ناموفق بود: "+err.Error(), err)
	}
	res := ToLogResponse(retry)
	return &res, nil
}

func (s *service) ListLogs(ctx context.Context, q ListLogsQuery) (*ListLogsResponse, error) {
	role := requestctx.UserRole(ctx)
	uid := requestctx.UserID(ctx)
	filter := listLogsFilter{
		Page:   q.Page,
		Limit:  q.Limit,
		Status: q.Status,
		Kind:   q.Kind,
		Search: q.Search,
	}
	if role != user.RoleSuperAdmin || q.OnlyMine {
		filter.ScopeUserID = uid
	}
	logs, total, err := s.repo.ListLogs(ctx, filter)
	if err != nil {
		return nil, err
	}
	data := make([]LogResponse, 0, len(logs))
	for i := range logs {
		data = append(data, ToLogResponse(&logs[i]))
	}
	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 20
	}
	return &ListLogsResponse{Data: data, Total: total, Page: page, Limit: limit}, nil
}

func (s *service) Stats(ctx context.Context) (*StatsResponse, error) {
	role := requestctx.UserRole(ctx)
	uid := requestctx.UserID(ctx)
	scope := ""
	if role != user.RoleSuperAdmin {
		scope = uid
	}
	sent, failed, pending, total, err := s.repo.CountByStatus(ctx, scope)
	if err != nil {
		return nil, err
	}
	return &StatsResponse{Total: total, Sent: sent, Failed: failed, Pending: pending}, nil
}

func (s *service) ProcessDueReminders(ctx context.Context) (int, error) {
	st, err := s.getOrDefaultSettings(ctx)
	if err != nil {
		return 0, err
	}
	if !st.Enabled || s.resolveAPIKey(st) == "" {
		return 0, nil
	}
	due, err := s.repo.ClaimDueReminders(ctx, time.Now().UTC(), 30)
	if err != nil {
		return 0, err
	}
	n := 0
	for i := range due {
		log := &due[i]
		if err := s.dispatch(ctx, log); err == nil {
			n++
		}
	}
	return n, nil
}
