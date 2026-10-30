package notification

import (
	"context"
	"strings"
	"sync"
	"time"

	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"go.uber.org/zap"
)

// Emitter is the write-side hook used by lead/deal/activity/sms.
type Emitter interface {
	Emit(ctx context.Context, event Event) error
}

type Service interface {
	Emitter
	EnsureIndexes(ctx context.Context) error

	List(ctx context.Context, q ListQuery) (*ListResponse, error)
	UnreadCount(ctx context.Context) (*UnreadCountResponse, error)
	MarkRead(ctx context.Context, id string) (*NotificationResponse, error)
	MarkAllRead(ctx context.Context) (*ReadAllResponse, error)

	GetPreferences(ctx context.Context) (*PreferencesResponse, error)
	UpdatePreferences(ctx context.Context, req UpdatePreferencesRequest) (*PreferencesResponse, error)

	VAPIDPublic(ctx context.Context) *VAPIDResponse
	SubscribePush(ctx context.Context, req SubscribePushRequest) (*PushSubscriptionResponse, error)
	UnsubscribePush(ctx context.Context, req UnsubscribePushRequest) error

	SetActivityCues(src ActivityCueSource)
	SetLeadSLA(src LeadSLASource)
	SetManagers(src ManagerSource)
	SetDigestSource(src DigestSource)
	SetKPIBriefSource(src KPIBriefSource)
	SetKPIBriefAI(ai KPIBriefAI)
	SetKPIBriefSchedule(afterHour, afterMinute int)
	SetVAPID(publicKey, privateKey, subject string)

	ProcessCues(ctx context.Context) (int, error)
	ProcessSLA(ctx context.Context) (int, error)
	ProcessMorningDigest(ctx context.Context) (int, error)
	ProcessKPIBrief(ctx context.Context) (int, error)

	SetStaff(src StaffSource)
	SendManual(ctx context.Context, req SendManualRequest) (*SendManualResponse, error)
	ManualQuota(ctx context.Context) (*ManualQuotaResponse, error)
}

type service struct {
	repo     Repository
	log      *zap.Logger
	cues     ActivityCueSource
	leads    LeadSLASource
	managers ManagerSource
	digest   DigestSource
	staff    StaffSource

	kpiBriefSrc KPIBriefSource
	kpiBriefAI  KPIBriefAI
	// kpiBriefAfterHour/Minute: Asia/Tehran wall clock; defaults 9:00 (morning).
	kpiBriefAfterHour   int
	kpiBriefAfterMinute int
	kpiBriefLastDate    string
	kpiBriefMu          sync.Mutex

	vapidPublic  string
	vapidPrivate string
	vapidSubject string
}

func NewService(repo Repository, log *zap.Logger) Service {
	return &service{repo: repo, log: log, kpiBriefAfterHour: 9, kpiBriefAfterMinute: 0}
}

func (s *service) SetActivityCues(src ActivityCueSource) { s.cues = src }
func (s *service) SetLeadSLA(src LeadSLASource)          { s.leads = src }
func (s *service) SetManagers(src ManagerSource)         { s.managers = src }
func (s *service) SetDigestSource(src DigestSource)      { s.digest = src }

func (s *service) SetVAPID(publicKey, privateKey, subject string) {
	s.vapidPublic = strings.TrimSpace(publicKey)
	s.vapidPrivate = strings.TrimSpace(privateKey)
	s.vapidSubject = strings.TrimSpace(subject)
	if s.vapidSubject == "" {
		s.vapidSubject = "mailto:crm@amlakepaliz.ir"
	}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) requireUser(ctx context.Context) (string, error) {
	uid := strings.TrimSpace(requestctx.UserID(ctx))
	if uid == "" {
		return "", errormap.New(401, "احراز هویت لازم است", errormap.ErrUnauthorized)
	}
	return uid, nil
}

func (s *service) getOrDefaultPrefs(ctx context.Context, userID string) *Preferences {
	p, err := s.repo.GetPreferences(ctx, userID)
	if err == nil && p != nil {
		s.normalizePrefs(p)
		return p
	}
	def := DefaultPreferences(userID)
	_ = s.repo.UpsertPreferences(ctx, def)
	return def
}

func (s *service) normalizePrefs(p *Preferences) {
	if p == nil {
		return
	}
	if p.Types == nil {
		p.Types = map[string]string{}
	}
	for _, t := range AllTypes {
		if !IsValidChannel(p.Types[t]) {
			p.Types[t] = ChannelInAppPush
		}
	}
	if strings.TrimSpace(p.Quiet.Timezone) == "" {
		p.Quiet.Timezone = DefaultTimezone
	}
	if len(p.Quiet.Days) == 0 {
		p.Quiet.Days = append([]int(nil), DefaultActiveWeekdays...)
	}
	if _, ok := parseHHMM(p.Quiet.Start); !ok {
		p.Quiet.Start = DefaultQuietStart
	}
	if _, ok := parseHHMM(p.Quiet.End); !ok {
		p.Quiet.End = DefaultQuietEnd
	}
}

func (s *service) Emit(ctx context.Context, event Event) error {
	actor := strings.TrimSpace(event.ActorUserID)
	seen := map[string]struct{}{}
	var recipients []string
	for _, id := range event.Recipients {
		id = strings.TrimSpace(id)
		if id == "" || id == actor {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		recipients = append(recipients, id)
	}
	if len(recipients) == 0 {
		return nil
	}
	if strings.TrimSpace(event.DedupeKey) == "" {
		return nil
	}
	priority := event.Priority
	if priority == "" {
		priority = PriorityNormal
	}

	for _, uid := range recipients {
		pref := s.getOrDefaultPrefs(ctx, uid)
		ch := pref.ChannelFor(event.Type)
		if ch == ChannelOff {
			continue
		}
		now := time.Now().UTC()
		n := &Notification{
			UserID:      uid,
			Type:        event.Type,
			Priority:    priority,
			Title:       event.Title,
			Body:        event.Body,
			EntityType:  event.EntityType,
			EntityID:    event.EntityID,
			Href:        event.Href,
			DedupeKey:   event.DedupeKey,
			ActorUserID: actor,
			CreatedAt:   now,
			InApp:       ch == ChannelInApp || ch == ChannelInAppPush,
			Push:        ch == ChannelInAppPush,
			Meta:        event.Meta,
		}
		if !n.InApp && !n.Push {
			continue
		}
		_, skipped, err := s.repo.UpsertByDedupe(ctx, n)
		if err != nil {
			if s.log != nil {
				s.log.Warn("notification emit failed", zap.String("type", event.Type), zap.String("userId", uid), zap.Error(err))
			}
			continue
		}
		if skipped || !n.Push {
			continue
		}
		s.maybeSendPush(ctx, pref, n)
	}
	return nil
}

func (s *service) List(ctx context.Context, q ListQuery) (*ListResponse, error) {
	uid, err := s.requireUser(ctx)
	if err != nil {
		return nil, err
	}
	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 || limit > 50 {
		limit = 20
	}
	items, total, err := s.repo.ListByUser(ctx, uid, page, limit, q.Unread)
	if err != nil {
		return nil, err
	}
	return &ListResponse{
		Data:       ToResponseList(items),
		Pagination: BuildPagination(page, limit, total),
	}, nil
}

func (s *service) UnreadCount(ctx context.Context) (*UnreadCountResponse, error) {
	uid, err := s.requireUser(ctx)
	if err != nil {
		return nil, err
	}
	n, err := s.repo.CountUnread(ctx, uid)
	if err != nil {
		return nil, err
	}
	return &UnreadCountResponse{Count: n}, nil
}

func (s *service) MarkRead(ctx context.Context, id string) (*NotificationResponse, error) {
	uid, err := s.requireUser(ctx)
	if err != nil {
		return nil, err
	}
	if err := s.repo.MarkRead(ctx, uid, id); err != nil {
		return nil, err
	}
	n, err := s.repo.GetByID(ctx, uid, id)
	if err != nil {
		return nil, err
	}
	res := ToResponse(n)
	return &res, nil
}

func (s *service) MarkAllRead(ctx context.Context) (*ReadAllResponse, error) {
	uid, err := s.requireUser(ctx)
	if err != nil {
		return nil, err
	}
	n, err := s.repo.MarkAllRead(ctx, uid)
	if err != nil {
		return nil, err
	}
	return &ReadAllResponse{Updated: n}, nil
}

func (s *service) GetPreferences(ctx context.Context) (*PreferencesResponse, error) {
	uid, err := s.requireUser(ctx)
	if err != nil {
		return nil, err
	}
	return ToPreferencesResponse(s.getOrDefaultPrefs(ctx, uid)), nil
}

func (s *service) UpdatePreferences(ctx context.Context, req UpdatePreferencesRequest) (*PreferencesResponse, error) {
	uid, err := s.requireUser(ctx)
	if err != nil {
		return nil, err
	}
	p := s.getOrDefaultPrefs(ctx, uid)
	if req.Types != nil {
		for k, v := range *req.Types {
			if !IsValidType(k) {
				return nil, errormap.New(400, "نوع اعلان نامعتبر است", errormap.ErrValidation)
			}
			if !IsValidChannel(v) {
				return nil, errormap.New(400, "کانال اعلان نامعتبر است", errormap.ErrValidation)
			}
			p.Types[k] = v
		}
	}
	if req.Quiet != nil {
		if req.Quiet.Enabled != nil {
			p.Quiet.Enabled = *req.Quiet.Enabled
		}
		if req.Quiet.Timezone != nil && strings.TrimSpace(*req.Quiet.Timezone) != "" {
			p.Quiet.Timezone = strings.TrimSpace(*req.Quiet.Timezone)
		}
		if req.Quiet.Days != nil {
			for _, d := range req.Quiet.Days {
				if d < 0 || d > 6 {
					return nil, errormap.New(400, "روز هفته نامعتبر است", errormap.ErrValidation)
				}
			}
			p.Quiet.Days = append([]int(nil), req.Quiet.Days...)
		}
		if req.Quiet.Start != nil {
			if _, ok := parseHHMM(*req.Quiet.Start); !ok {
				return nil, errormap.New(400, "ساعت شروع نامعتبر است", errormap.ErrValidation)
			}
			p.Quiet.Start = strings.TrimSpace(*req.Quiet.Start)
		}
		if req.Quiet.End != nil {
			if _, ok := parseHHMM(*req.Quiet.End); !ok {
				return nil, errormap.New(400, "ساعت پایان نامعتبر است", errormap.ErrValidation)
			}
			p.Quiet.End = strings.TrimSpace(*req.Quiet.End)
		}
	}
	s.normalizePrefs(p)
	p.UpdatedAt = time.Now().UTC()
	if err := s.repo.UpsertPreferences(ctx, p); err != nil {
		return nil, err
	}
	return ToPreferencesResponse(p), nil
}

func (s *service) VAPIDPublic(_ context.Context) *VAPIDResponse {
	return &VAPIDResponse{
		PublicKey:  s.vapidPublic,
		Configured: s.vapidPublic != "" && s.vapidPrivate != "",
	}
}

func (s *service) SubscribePush(ctx context.Context, req SubscribePushRequest) (*PushSubscriptionResponse, error) {
	uid, err := s.requireUser(ctx)
	if err != nil {
		return nil, err
	}
	sub := &PushSubscription{
		UserID:    uid,
		Endpoint:  strings.TrimSpace(req.Endpoint),
		P256dh:    strings.TrimSpace(req.Keys.P256dh),
		Auth:      strings.TrimSpace(req.Keys.Auth),
		UserAgent: strings.TrimSpace(req.UserAgent),
		CreatedAt: time.Now().UTC(),
		UpdatedAt: time.Now().UTC(),
	}
	if sub.Endpoint == "" || sub.P256dh == "" || sub.Auth == "" {
		return nil, errormap.New(400, "اشتراک پوش نامعتبر است", errormap.ErrValidation)
	}
	if err := s.repo.UpsertPushSubscription(ctx, sub); err != nil {
		return nil, err
	}
	res := ToPushSubscriptionResponse(sub)
	return &res, nil
}

func (s *service) UnsubscribePush(ctx context.Context, req UnsubscribePushRequest) error {
	uid, err := s.requireUser(ctx)
	if err != nil {
		return err
	}
	return s.repo.DeletePushSubscription(ctx, uid, strings.TrimSpace(req.Endpoint))
}

func (s *service) ProcessCues(ctx context.Context) (int, error) {
	if s.cues == nil {
		return 0, nil
	}
	now := time.Now().UTC()
	n := 0
	overdue, err := s.cues.ListPendingOverdue(ctx, now, 500)
	if err != nil {
		return 0, err
	}
	byUser := map[string]int{}
	for _, a := range overdue {
		id := strings.TrimSpace(a.ConsultantID)
		if id == "" {
			continue
		}
		byUser[id]++
	}
	for uid, count := range byUser {
		if err := s.Emit(ctx, ActivityOverdueDigest(uid, count, now)); err != nil {
			if s.log != nil {
				s.log.Warn("overdue digest emit failed", zap.String("userId", uid), zap.Error(err))
			}
			continue
		}
		n++
	}

	soonFrom := now
	soonTo := now.Add(SoonWindow)
	soon, err := s.cues.ListPendingSoon(ctx, soonFrom, soonTo, 500)
	if err != nil {
		return n, err
	}
	for _, a := range soon {
		if strings.TrimSpace(a.ConsultantID) == "" || strings.TrimSpace(a.ID) == "" {
			continue
		}
		if err := s.Emit(ctx, ActivitySoon(a.ID, a.ConsultantID, a.Title)); err != nil {
			if s.log != nil {
				s.log.Warn("soon emit failed", zap.String("activityId", a.ID), zap.Error(err))
			}
			continue
		}
		n++
	}
	return n, nil
}
