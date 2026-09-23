package livelocation

import (
	"bytes"
	"context"
	"encoding/csv"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/jalali"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"github.com/xuri/excelize/v2"
)

type UserLookup interface {
	ListActive(ctx context.Context) ([]*user.UserResponse, error)
	GetByID(ctx context.Context, id string) (*user.UserResponse, error)
}

type Service interface {
	Config() ConfigSnapshot
	EnsureIndexes(ctx context.Context) error
	GetMyStatus(ctx context.Context) (*MyStatusResponse, error)
	SetEnabled(ctx context.Context, enabled bool) (*MyStatusResponse, error)
	IngestUpdate(ctx context.Context, userID string, p UpdatePayload) (*Presence, error)
	ListStaff(ctx context.Context, search, statusFilter string) (*StaffListResponse, error)
	GetHistory(ctx context.Context, q HistoryQuery) (*HistoryResponse, error)
	ExportHistory(ctx context.Context, q HistoryQuery, format string) (filename string, contentType string, body []byte, err error)
	ListRetentionAlerts(ctx context.Context) ([]RetentionAlertResponse, error)
	RunCleanup(ctx context.Context) (deleted int64, err error)
	ProcessRetentionAlerts(ctx context.Context) ([]RetentionAlertResponse, error)
	IsEnabled(ctx context.Context, userID string) (bool, error)
	Hub() *Hub
}

type service struct {
	repo     Repository
	presence PresenceStore
	users    UserLookup
	hub      *Hub
	cfg      ConfigSnapshot
}

func NewService(repo Repository, presence PresenceStore, users UserLookup, cfg ConfigSnapshot) Service {
	if cfg.UpdateIntervalSec <= 0 {
		cfg.UpdateIntervalSec = 30
	}
	if cfg.StaleAfter <= 0 {
		cfg.StaleAfter = 90 * time.Second
	}
	if cfg.OfflineAfter <= 0 {
		cfg.OfflineAfter = 3 * time.Minute
	}
	if cfg.RedisTTL <= 0 {
		cfg.RedisTTL = 5 * time.Minute
	}
	if cfg.SampleMinInterval <= 0 {
		cfg.SampleMinInterval = 2 * time.Minute
	}
	if cfg.SampleMinDistanceM <= 0 {
		cfg.SampleMinDistanceM = 50
	}
	if cfg.RetentionMonths <= 0 {
		cfg.RetentionMonths = 3
	}
	if cfg.HistoryMaxPoints <= 0 {
		cfg.HistoryMaxPoints = 500
	}
	if cfg.WSPath == "" {
		cfg.WSPath = "/api/v1/live-location/ws"
	}
	return &service{
		repo:     repo,
		presence: presence,
		users:    users,
		hub:      NewHub(),
		cfg:      cfg,
	}
}

func (s *service) Config() ConfigSnapshot { return s.cfg }
func (s *service) Hub() *Hub              { return s.hub }

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) IsEnabled(ctx context.Context, userID string) (bool, error) {
	if enabled, found, err := s.presence.GetPref(ctx, userID); err == nil && found {
		return enabled, nil
	}
	st, err := s.repo.GetSettings(ctx, userID)
	if err != nil {
		return false, err
	}
	if st == nil {
		return false, nil
	}
	_ = s.presence.SetPref(ctx, userID, st.Enabled)
	return st.Enabled, nil
}

func (s *service) GetMyStatus(ctx context.Context) (*MyStatusResponse, error) {
	userID := requestctx.UserID(ctx)
	if userID == "" {
		return nil, errormap.New(http.StatusUnauthorized, "احراز هویت لازم است", errormap.ErrUnauthorized)
	}
	enabled, err := s.IsEnabled(ctx, userID)
	if err != nil {
		return nil, err
	}
	pres, err := s.presence.Get(ctx, userID)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	status := StatusDisabled
	var lastSeen *time.Time
	var lat, lng, acc *float64
	if !enabled {
		status = StatusDisabled
	} else if pres != nil {
		status = DeriveStatus(true, pres.LastSeen, now, s.cfg.StaleAfter, s.cfg.OfflineAfter)
		ls := pres.LastSeen
		lastSeen = &ls
		lat, lng, acc = &pres.Lat, &pres.Lng, &pres.Accuracy
	} else {
		status = StatusOffline
	}
	return &MyStatusResponse{
		Enabled:           enabled,
		Status:            status,
		LastSeen:          lastSeen,
		Lat:               lat,
		Lng:               lng,
		Accuracy:          acc,
		UpdateIntervalSec: s.cfg.UpdateIntervalSec,
		StaleAfterSec:     int(s.cfg.StaleAfter.Seconds()),
		OfflineAfterSec:   int(s.cfg.OfflineAfter.Seconds()),
		RetentionMonths:   s.cfg.RetentionMonths,
		WSPath:            s.cfg.WSPath,
	}, nil
}

func (s *service) SetEnabled(ctx context.Context, enabled bool) (*MyStatusResponse, error) {
	userID := requestctx.UserID(ctx)
	if userID == "" {
		return nil, errormap.New(http.StatusUnauthorized, "احراز هویت لازم است", errormap.ErrUnauthorized)
	}
	now := time.Now().UTC()
	if err := s.repo.UpsertSettings(ctx, Settings{UserID: userID, Enabled: enabled, UpdatedAt: now}); err != nil {
		return nil, err
	}
	_ = s.presence.SetPref(ctx, userID, enabled)
	if !enabled {
		_ = s.presence.Delete(ctx, userID)
		s.hub.BroadcastPresence(Presence{UserID: userID, Status: StatusDisabled, Enabled: false, UpdatedAt: now})
	}
	return s.GetMyStatus(ctx)
}

func (s *service) IngestUpdate(ctx context.Context, userID string, p UpdatePayload) (*Presence, error) {
	if userID == "" {
		return nil, errormap.New(http.StatusUnauthorized, "احراز هویت لازم است", errormap.ErrUnauthorized)
	}
	now := time.Now().UTC()
	if err := ValidateUpdate(p, now); err != nil {
		return nil, errormap.New(http.StatusBadRequest, err.Error(), errormap.ErrValidation)
	}
	enabled, err := s.IsEnabled(ctx, userID)
	if err != nil {
		return nil, err
	}
	if !enabled {
		return nil, errormap.New(http.StatusForbidden, "موقعیت مکانی غیرفعال است", errormap.ErrForbidden)
	}
	ts := time.UnixMilli(p.Timestamp).UTC()
	pres := Presence{
		UserID:    userID,
		Lat:       p.Lat,
		Lng:       p.Lng,
		Accuracy:  p.Accuracy,
		LastSeen:  ts,
		Status:    StatusLive,
		UpdatedAt: now,
		Enabled:   true,
	}
	if err := s.presence.Set(ctx, pres, s.cfg.RedisTTL); err != nil {
		return nil, err
	}

	last, _ := s.repo.LastHistory(ctx, userID)
	if ShouldSample(last, p.Lat, p.Lng, ts, s.cfg.SampleMinInterval, s.cfg.SampleMinDistanceM) {
		_ = s.repo.InsertHistory(ctx, HistoryPoint{
			UserID: userID, Lat: p.Lat, Lng: p.Lng, Accuracy: p.Accuracy, Timestamp: ts,
		})
	}

	s.hub.BroadcastPresence(pres)
	return &pres, nil
}

func (s *service) requireManager(ctx context.Context) error {
	if !CanManageLiveLocation(requestctx.UserRole(ctx)) {
		return errormap.New(http.StatusForbidden, "فقط مدیر ارشد به داشبورد موقعیت دسترسی دارد", errormap.ErrForbidden)
	}
	return nil
}

func (s *service) ListStaff(ctx context.Context, search, statusFilter string) (*StaffListResponse, error) {
	if err := s.requireManager(ctx); err != nil {
		return nil, err
	}
	users, err := s.users.ListActive(ctx)
	if err != nil {
		return nil, err
	}
	ids := make([]string, 0, len(users))
	for _, u := range users {
		ids = append(ids, u.ID)
	}
	presMap, err := s.presence.GetMany(ctx, ids)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	search = strings.TrimSpace(strings.ToLower(search))
	statusFilter = strings.ToUpper(strings.TrimSpace(statusFilter))
	items := make([]StaffLocationResponse, 0, len(users))
	var counts StatusCounts
	for _, u := range users {
		enabled, _ := s.IsEnabled(ctx, u.ID)
		pres := presMap[u.ID]
		var lastSeen time.Time
		var lat, lng, acc *float64
		var offlineSince *time.Time
		if pres != nil {
			lastSeen = pres.LastSeen
			lat, lng, acc = &pres.Lat, &pres.Lng, &pres.Accuracy
		}
		st := DeriveStatus(enabled, lastSeen, now, s.cfg.StaleAfter, s.cfg.OfflineAfter)
		if st == StatusOffline && !lastSeen.IsZero() {
			off := lastSeen.Add(s.cfg.OfflineAfter)
			offlineSince = &off
		}
		item := StaffLocationResponse{
			UserID: u.ID, Name: u.Name, Phone: u.Phone, Role: u.Role,
			RoleLabel: user.RoleLabelFA(u.Role), Avatar: u.Avatar,
			Enabled: enabled, Status: st, Lat: lat, Lng: lng, Accuracy: acc,
			OfflineSince: offlineSince,
		}
		if !lastSeen.IsZero() {
			ls := lastSeen
			item.LastSeen = &ls
		}
		counts.Total++
		switch st {
		case StatusLive, StatusOnline:
			counts.Live++
			counts.Online++
		case StatusStale:
			counts.Stale++
		case StatusOffline:
			counts.Offline++
		case StatusDisabled:
			counts.Disabled++
		}
		if search != "" {
			hay := strings.ToLower(u.Name + " " + u.Phone + " " + u.Role + " " + user.RoleLabelFA(u.Role))
			if !strings.Contains(hay, search) {
				continue
			}
		}
		if statusFilter != "" && statusFilter != "ALL" {
			if statusFilter == "ONLINE" || statusFilter == "LIVE" {
				if st != StatusLive && st != StatusOnline {
					continue
				}
			} else if st != statusFilter {
				continue
			}
		}
		items = append(items, item)
	}
	return &StaffListResponse{Items: items, Counts: counts}, nil
}

func (s *service) resolveHistoryWindow(q HistoryQuery, now time.Time) (from, to time.Time, err error) {
	cutoff := jalali.RetentionCutoff(now, s.cfg.RetentionMonths)
	to = now
	if !q.To.IsZero() {
		to = q.To
	}
	preset := strings.ToLower(strings.TrimSpace(q.Preset))
	switch preset {
	case "today", "":
		if q.From.IsZero() && preset == "today" || preset == "today" {
			y, m, d := now.Date()
			from = time.Date(y, m, d, 0, 0, 0, 0, now.Location())
		} else if !q.From.IsZero() {
			from = q.From
		} else {
			y, m, d := now.Date()
			from = time.Date(y, m, d, 0, 0, 0, 0, now.Location())
		}
	case "yesterday":
		y, m, d := now.AddDate(0, 0, -1).Date()
		from = time.Date(y, m, d, 0, 0, 0, 0, now.Location())
		to = from.Add(24*time.Hour - time.Nanosecond)
	case "week":
		from = now.AddDate(0, 0, -7)
	case "custom":
		if q.From.IsZero() || q.To.IsZero() {
			return time.Time{}, time.Time{}, errormap.New(http.StatusBadRequest, "بازه سفارشی نیاز به from و to دارد", errormap.ErrValidation)
		}
		from, to = q.From, q.To
	default:
		if !q.From.IsZero() {
			from = q.From
		} else {
			y, m, d := now.Date()
			from = time.Date(y, m, d, 0, 0, 0, 0, now.Location())
		}
	}
	if from.Before(cutoff) || to.Before(cutoff) {
		return time.Time{}, time.Time{}, errormap.New(http.StatusBadRequest,
			fmt.Sprintf("تاریخچه فقط تا %d ماه شمسی نگهداری می‌شود. بازه انتخابی خارج از پنجره مجاز است.", s.cfg.RetentionMonths),
			errormap.ErrValidation)
	}
	if to.Before(from) {
		return time.Time{}, time.Time{}, errormap.New(http.StatusBadRequest, "بازه زمانی نامعتبر است", errormap.ErrValidation)
	}
	return from, to, nil
}

func (s *service) GetHistory(ctx context.Context, q HistoryQuery) (*HistoryResponse, error) {
	if err := s.requireManager(ctx); err != nil {
		return nil, err
	}
	if strings.TrimSpace(q.UserID) == "" {
		return nil, errormap.New(http.StatusBadRequest, "userId الزامی است", errormap.ErrValidation)
	}
	now := time.Now().UTC()
	from, to, err := s.resolveHistoryWindow(q, now)
	if err != nil {
		return nil, err
	}
	points, err := s.repo.ListHistory(ctx, q.UserID, from, to, 5000)
	if err != nil {
		return nil, err
	}
	down, did := DownsampleHistory(points, s.cfg.HistoryMaxPoints)
	out := make([]HistoryPointResponse, 0, len(down))
	for _, p := range down {
		out = append(out, HistoryPointResponse{Lat: p.Lat, Lng: p.Lng, Accuracy: p.Accuracy, Timestamp: p.Timestamp})
	}
	return &HistoryResponse{
		UserID: q.UserID, From: from, To: to, Points: out,
		Downsampled: did, Cutoff: jalali.RetentionCutoff(now, s.cfg.RetentionMonths),
	}, nil
}

func (s *service) ExportHistory(ctx context.Context, q HistoryQuery, format string) (string, string, []byte, error) {
	hist, err := s.GetHistory(ctx, q)
	if err != nil {
		return "", "", nil, err
	}
	format = strings.ToLower(strings.TrimSpace(format))
	if format == "" {
		format = "csv"
	}
	switch format {
	case "csv":
		var buf bytes.Buffer
		w := csv.NewWriter(&buf)
		_ = w.Write([]string{"timestamp", "lat", "lng", "accuracy"})
		for _, p := range hist.Points {
			_ = w.Write([]string{
				p.Timestamp.UTC().Format(time.RFC3339),
				fmt.Sprintf("%.6f", p.Lat),
				fmt.Sprintf("%.6f", p.Lng),
				fmt.Sprintf("%.1f", p.Accuracy),
			})
		}
		w.Flush()
		name := fmt.Sprintf("location-%s-%s.csv", q.UserID, time.Now().UTC().Format("20060102"))
		return name, "text/csv; charset=utf-8", buf.Bytes(), nil
	case "xlsx", "excel":
		f := excelize.NewFile()
		sheet := f.GetSheetName(0)
		_ = f.SetSheetRow(sheet, "A1", &[]any{"timestamp", "lat", "lng", "accuracy"})
		for i, p := range hist.Points {
			cell := fmt.Sprintf("A%d", i+2)
			_ = f.SetSheetRow(sheet, cell, &[]any{
				p.Timestamp.UTC().Format(time.RFC3339), p.Lat, p.Lng, p.Accuracy,
			})
		}
		var buf bytes.Buffer
		if err := f.Write(&buf); err != nil {
			return "", "", nil, err
		}
		_ = f.Close()
		name := fmt.Sprintf("location-%s-%s.xlsx", q.UserID, time.Now().UTC().Format("20060102"))
		return name, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buf.Bytes(), nil
	default:
		return "", "", nil, errormap.New(http.StatusBadRequest, "فرمت خروجی باید csv یا excel باشد", errormap.ErrValidation)
	}
}

func (s *service) RunCleanup(ctx context.Context) (int64, error) {
	cutoff := jalali.RetentionCutoff(time.Now().UTC(), s.cfg.RetentionMonths)
	var total int64
	for {
		n, err := s.repo.DeleteHistoryBefore(ctx, cutoff, 1000)
		if err != nil {
			return total, err
		}
		total += n
		if n == 0 {
			break
		}
	}
	return total, nil
}

var retentionAlertDays = []int{30, 14, 7, 1}

func (s *service) ProcessRetentionAlerts(ctx context.Context) ([]RetentionAlertResponse, error) {
	now := time.Now().UTC()
	cutoff := jalali.RetentionCutoff(now, s.cfg.RetentionMonths)
	userIDs, err := s.repo.ListUserIDsWithHistory(ctx)
	if err != nil {
		return nil, err
	}
	var alerts []RetentionAlertResponse
	for _, uid := range userIDs {
		oldest, err := s.repo.OldestHistory(ctx, uid)
		if err != nil || oldest == nil {
			continue
		}
		// Point expires when it falls before retention cutoff; days until expire ≈ oldest - cutoff distance from now perspective
		expireAt := oldest.Timestamp.Add(now.Sub(cutoff))
		daysLeft := int(expireAt.Sub(now).Hours() / 24)
		for _, d := range retentionAlertDays {
			if daysLeft != d {
				continue
			}
			exists, err := s.repo.HasAlert(ctx, uid, d, expireAt.Truncate(24*time.Hour))
			if err != nil || exists {
				continue
			}
			name := uid
			if u, err := s.users.GetByID(ctx, uid); err == nil && u != nil {
				name = u.Name
			}
			msg := fmt.Sprintf("تاریخچه موقعیت «%s» تا %d روز دیگر منقضی می‌شود. پیش از حذف، خروجی بگیرید.", name, d)
			_ = s.repo.InsertAlert(ctx, RetentionAlert{
				ID: uuid.NewString(), UserID: uid, DaysBefore: d,
				ExpireAt: expireAt.Truncate(24 * time.Hour), SentAt: now,
			})
			alerts = append(alerts, RetentionAlertResponse{
				UserID: uid, Name: name, DaysBefore: d, ExpireAt: expireAt,
				OldestAt: oldest.Timestamp, Message: msg,
			})
		}
	}
	return alerts, nil
}

func (s *service) ListRetentionAlerts(ctx context.Context) ([]RetentionAlertResponse, error) {
	if err := s.requireManager(ctx); err != nil {
		return nil, err
	}
	return s.ProcessRetentionAlerts(ctx)
}
