package activitylog

import (
	"bytes"
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/jalali"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"github.com/xuri/excelize/v2"
	"go.uber.org/zap"
)

// UserInfo is a minimal actor snapshot used when resolving display names.
type UserInfo struct {
	Name   string
	Role   string
	Avatar string
}

type UserResolver interface {
	FindActivityActor(ctx context.Context, id string) (*UserInfo, error)
}

// Service provides audit recording and Super Admin read/export APIs.
type Service interface {
	// Record persists an activity without failing the caller on insert errors.
	Record(ctx context.Context, in Input)
	EnsureIndexes(ctx context.Context) error
	List(ctx context.Context, q ListQuery) (*PaginatedResponse, error)
	GetByID(ctx context.Context, id string) (*ActivityLogResponse, error)
	Meta(ctx context.Context) (*MetaResponse, error)
	ExportExcel(ctx context.Context, q ListQuery) (filename string, data []byte, err error)
}

type service struct {
	repo  Repository
	users UserResolver
	log   *zap.Logger
}

func NewService(repo Repository, users UserResolver, log *zap.Logger) Service {
	return &service{repo: repo, users: users, log: log}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) requireSuperAdmin(ctx context.Context) error {
	if requestctx.UserRole(ctx) != "SUPER_ADMIN" {
		return errormap.New(403, "forbidden", errormap.ErrForbidden)
	}
	return nil
}

func (s *service) Record(ctx context.Context, in Input) {
	userID := strings.TrimSpace(in.UserID)
	if userID == "" {
		userID = strings.TrimSpace(requestctx.UserID(ctx))
	}
	userRole := strings.TrimSpace(in.UserRole)
	if userRole == "" {
		userRole = strings.TrimSpace(requestctx.UserRole(ctx))
	}
	if userID == "" && userRole == "" {
		return
	}

	userName := strings.TrimSpace(in.UserName)
	if userName == "" && s.users != nil && userID != "" {
		if u, err := s.users.FindActivityActor(ctx, userID); err == nil && u != nil {
			userName = u.Name
			if userRole == "" {
				userRole = u.Role
			}
		}
	}
	if userName == "" {
		userName = userID
	}

	entry := &ActivityLog{
		UserID:      userID,
		UserName:    userName,
		UserRole:    userRole,
		Action:      strings.TrimSpace(in.Action),
		Module:      strings.TrimSpace(in.Module),
		EntityType:  strings.TrimSpace(in.EntityType),
		EntityID:    strings.TrimSpace(in.EntityID),
		Route:       strings.TrimSpace(in.Route),
		Method:      strings.ToUpper(strings.TrimSpace(in.Method)),
		Description: strings.TrimSpace(in.Description),
		Timestamp:   time.Now().UTC(),
		Changes:     SanitizeChanges(in.Changes),
		Metadata:    sanitizeMetadata(in.Metadata),
	}
	if entry.Action == "" || entry.Module == "" {
		return
	}

	go func() {
		bg, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := s.repo.Insert(bg, entry); err != nil && s.log != nil {
			s.log.Warn("activity log insert failed", zap.Error(err), zap.String("module", entry.Module), zap.String("action", entry.Action))
		}
	}()
}

func sanitizeMetadata(meta map[string]any) map[string]any {
	if len(meta) == 0 {
		return nil
	}
	out := make(map[string]any, len(meta))
	for k, v := range meta {
		if IsSensitiveField(k) {
			continue
		}
		out[k] = SanitizeValue(k, v)
	}
	if len(out) == 0 {
		return nil
	}
	return out
}

func (s *service) List(ctx context.Context, q ListQuery) (*PaginatedResponse, error) {
	if err := s.requireSuperAdmin(ctx); err != nil {
		return nil, err
	}
	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}
	q.Page = page
	q.Limit = limit
	items, total, err := s.repo.List(ctx, q)
	if err != nil {
		return nil, err
	}
	data := make([]*ActivityLogResponse, 0, len(items))
	for _, item := range items {
		data = append(data, ToResponse(item))
	}
	s.attachAvatars(ctx, data)
	return &PaginatedResponse{Data: data, Total: total, Page: page, Limit: limit}, nil
}

func (s *service) GetByID(ctx context.Context, id string) (*ActivityLogResponse, error) {
	if err := s.requireSuperAdmin(ctx); err != nil {
		return nil, err
	}
	item, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	res := ToResponse(item)
	s.attachAvatars(ctx, []*ActivityLogResponse{res})
	return res, nil
}

func (s *service) attachAvatars(ctx context.Context, items []*ActivityLogResponse) {
	if s.users == nil || len(items) == 0 {
		return
	}
	cache := map[string]string{}
	for _, item := range items {
		if item == nil || item.UserID == "" {
			continue
		}
		if avatar, ok := cache[item.UserID]; ok {
			item.UserAvatar = avatar
			continue
		}
		u, err := s.users.FindActivityActor(ctx, item.UserID)
		if err != nil || u == nil {
			cache[item.UserID] = ""
			continue
		}
		cache[item.UserID] = u.Avatar
		item.UserAvatar = u.Avatar
	}
}

func (s *service) Meta(ctx context.Context) (*MetaResponse, error) {
	if err := s.requireSuperAdmin(ctx); err != nil {
		return nil, err
	}
	stats, err := s.repo.Stats(ctx)
	if err != nil {
		return nil, err
	}
	return &MetaResponse{
		Stats: stats,
		Actions: []string{
			ActionCreate, ActionRead, ActionUpdate, ActionDelete,
			ActionStatusChange, ActionAssign, ActionUnassign, ActionComplete,
			ActionSendSMS, ActionExport, ActionLogin, ActionLogout,
		},
		Modules: []string{
			ModuleLeads, ModuleDeals, ModuleProperties, ModuleCustomers,
			ModuleFollowUps, ModuleSettings, ModuleActivityLog, ModuleAuth,
		},
	}, nil
}

func (s *service) ExportExcel(ctx context.Context, q ListQuery) (string, []byte, error) {
	if err := s.requireSuperAdmin(ctx); err != nil {
		return "", nil, err
	}

	// Fetch all matching retained rows first so the subsequent EXPORT log
	// is not included in this workbook (avoids recursive export loops).
	q.Page = 1
	q.Limit = 100
	var all []*ActivityLog
	for {
		items, total, err := s.repo.List(ctx, q)
		if err != nil {
			return "", nil, err
		}
		all = append(all, items...)
		if int64(len(all)) >= total || len(items) == 0 {
			break
		}
		q.Page++
	}

	filename := buildExportFilename(time.Now())
	data, err := buildExcel(all)
	if err != nil {
		return "", nil, err
	}

	meta := map[string]any{
		"recordCount": len(all),
		"filename":    filename,
	}
	if q.From != nil {
		meta["from"] = q.From.UTC().Format(time.RFC3339)
	}
	if q.To != nil {
		meta["to"] = q.To.UTC().Format(time.RFC3339)
	}
	s.Record(ctx, Input{
		Action:      ActionExport,
		Module:      ModuleActivityLog,
		EntityType:  EntityActivityLog,
		Route:       "/activity-log",
		Method:      "GET",
		Description: fmt.Sprintf("خروجی اکسل %d رکورد لاگ فعالیت", len(all)),
		Metadata:    meta,
	})

	return filename, data, nil
}

func buildExportFilename(now time.Time) string {
	loc := jalali.Location()
	local := now.In(loc)
	jy, jm, jd := jalali.FromGregorian(local.Year(), int(local.Month()), local.Day())
	return fmt.Sprintf("activity-log-%04d-%02d-%02d-%02d%02d%02d.xlsx", jy, jm, jd, local.Hour(), local.Minute(), local.Second())
}

func buildExcel(items []*ActivityLog) ([]byte, error) {
	f := excelize.NewFile()
	defer func() { _ = f.Close() }()
	sheet := "Activity Log"
	_ = f.SetSheetName("Sheet1", sheet)

	headers := []string{
		"Date", "Time", "User", "Role", "Action", "Module",
		"Entity Type", "Entity ID", "Route", "HTTP Method",
		"Description", "Changed Fields", "Old Values", "New Values",
	}
	for i, h := range headers {
		cell, _ := excelize.CoordinatesToCellName(i+1, 1)
		_ = f.SetCellValue(sheet, cell, h)
	}

	loc := jalali.Location()
	for rowIdx, item := range items {
		local := item.Timestamp.In(loc)
		jy, jm, jd := jalali.FromGregorian(local.Year(), int(local.Month()), local.Day())
		dateStr := fmt.Sprintf("%04d/%02d/%02d", jy, jm, jd)
		timeStr := local.Format("15:04:05")
		fields, olds, news := flattenChanges(item.Changes)
		values := []any{
			dateStr, timeStr, item.UserName, item.UserRole, item.Action, item.Module,
			item.EntityType, item.EntityID, item.Route, item.Method,
			item.Description, fields, olds, news,
		}
		for col, v := range values {
			cell, _ := excelize.CoordinatesToCellName(col+1, rowIdx+2)
			_ = f.SetCellValue(sheet, cell, v)
		}
	}

	var buf bytes.Buffer
	if err := f.Write(&buf); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func flattenChanges(changes []FieldChange) (fields, olds, news string) {
	if len(changes) == 0 {
		return "", "", ""
	}
	fs := make([]string, 0, len(changes))
	os := make([]string, 0, len(changes))
	ns := make([]string, 0, len(changes))
	for _, ch := range changes {
		fs = append(fs, ch.Field)
		os = append(os, fmt.Sprint(ch.OldValue))
		ns = append(ns, fmt.Sprint(ch.NewValue))
	}
	return strings.Join(fs, " | "), strings.Join(os, " | "), strings.Join(ns, " | ")
}
