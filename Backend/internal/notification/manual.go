package notification

import (
	"context"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

var allowedManualRoles = map[string]struct{}{
	"CONSULTANT": {},
	"ASSISTANT":  {},
	"MANAGER":    {},
}

// allActiveStaffRoles is every CRM staff role (never customers).
var allActiveStaffRoles = []string{"CONSULTANT", "ASSISTANT", "MANAGER", "SUPER_ADMIN"}

func canSendManual(role string) bool {
	return role == "SUPER_ADMIN" || role == "MANAGER"
}

func (s *service) SetStaff(src StaffSource) { s.staff = src }

func (s *service) ManualQuota(ctx context.Context) (*ManualQuotaResponse, error) {
	uid, err := s.requireUser(ctx)
	if err != nil {
		return nil, err
	}
	if !canSendManual(requestctx.UserRole(ctx)) {
		return nil, errormap.New(http.StatusForbidden, "فقط مدیر می‌تواند اعلان دستی بفرستد", errormap.ErrForbidden)
	}
	now := time.Now()
	used, err := s.repo.CountManualSendsSince(ctx, uid, tehranDayStart(now))
	if err != nil {
		return nil, err
	}
	remain := ManualDailyLimit - int(used)
	if remain < 0 {
		remain = 0
	}
	return &ManualQuotaResponse{
		Limit:     ManualDailyLimit,
		Used:      int(used),
		Remaining: remain,
		Date:      tehranDate(now),
	}, nil
}

func (s *service) SendManual(ctx context.Context, req SendManualRequest) (*SendManualResponse, error) {
	uid, err := s.requireUser(ctx)
	if err != nil {
		return nil, err
	}
	if !canSendManual(requestctx.UserRole(ctx)) {
		return nil, errormap.New(http.StatusForbidden, "فقط مدیر می‌تواند اعلان دستی بفرستد", errormap.ErrForbidden)
	}

	title := strings.TrimSpace(req.Title)
	body := strings.TrimSpace(req.Body)
	if title == "" || body == "" {
		return nil, errormap.New(400, "عنوان و متن اعلان الزامی است", errormap.ErrValidation)
	}
	if utf8.RuneCountInString(title) > ManualTitleMax {
		return nil, errormap.New(400, "عنوان حداکثر ۸۰ نویسه است", errormap.ErrValidation)
	}
	if utf8.RuneCountInString(body) > ManualBodyMax {
		return nil, errormap.New(400, "متن حداکثر ۲۸۰ نویسه است", errormap.ErrValidation)
	}

	href := strings.TrimSpace(req.Href)
	if !validManualHref(href) {
		return nil, errormap.New(400, "لینک باید مسیر داخلی لید، معامله یا فایل باشد", errormap.ErrValidation)
	}

	entityType := strings.TrimSpace(req.EntityType)
	entityID := strings.TrimSpace(req.EntityID)
	switch entityType {
	case "", EntityLead, EntityDeal, EntityProperty:
	default:
		return nil, errormap.New(400, "نوع موجودیت نامعتبر است", errormap.ErrValidation)
	}
	if href == "" && entityType != "" && entityID != "" {
		switch entityType {
		case EntityLead:
			href = "/leads/" + entityID
		case EntityDeal:
			href = "/deals/" + entityID
		case EntityProperty:
			href = "/properties/" + entityID
		}
	}
	if href == "" {
		href = ManualDefaultHref
	}

	recipients, err := s.resolveManualRecipients(ctx, uid, req)
	if err != nil {
		return nil, err
	}
	if len(recipients) == 0 {
		return nil, errormap.New(400, "مخاطب معتبری انتخاب نشده است", errormap.ErrValidation)
	}

	quota, err := s.ManualQuota(ctx)
	if err != nil {
		return nil, err
	}
	if quota.Remaining <= 0 {
		return nil, errormap.New(http.StatusTooManyRequests, "سقف ۳ اعلان دستی در روز پر شده است", errormap.ErrValidation)
	}

	sendID := uuid.NewString()
	now := time.Now().UTC()
	if err := s.repo.InsertManualSend(ctx, uid, sendID, now); err != nil {
		return nil, err
	}
	for _, rid := range recipients {
		if err := s.Emit(ctx, ManagerManual(uid, sendID, rid, title, body, href, entityType, entityID, now)); err != nil {
			return nil, err
		}
	}
	return &SendManualResponse{
		Sent:           len(recipients),
		RemainingToday: quota.Remaining - 1,
		SendID:         sendID,
	}, nil
}

func (s *service) resolveManualRecipients(ctx context.Context, actor string, req SendManualRequest) ([]string, error) {
	hasIDs := false
	for _, id := range req.RecipientUserIDs {
		if strings.TrimSpace(id) != "" {
			hasIDs = true
			break
		}
	}
	role := strings.TrimSpace(req.Role)
	if !req.AllActive && !hasIDs && role == "" {
		return nil, errormap.New(400, "مخاطب الزامی است: افراد، یک نقش، یا همهٔ کارکنان فعال", errormap.ErrValidation)
	}
	if !req.AllActive && role != "" {
		if _, ok := allowedManualRoles[role]; !ok {
			return nil, errormap.New(400, "نقش مخاطب نامعتبر است", errormap.ErrValidation)
		}
	}
	if s.staff == nil {
		return nil, errormap.New(500, "فهرست کارکنان در دسترس نیست", errormap.ErrInternal)
	}

	seen := map[string]struct{}{}
	var ids []string
	add := func(id string) {
		id = strings.TrimSpace(id)
		if id == "" || id == actor {
			return
		}
		if _, ok := seen[id]; ok {
			return
		}
		seen[id] = struct{}{}
		ids = append(ids, id)
	}

	if req.AllActive {
		for _, r := range allActiveStaffRoles {
			staff, err := s.staff.ListActiveByRole(ctx, r)
			if err != nil {
				return nil, err
			}
			for _, u := range staff {
				if u.ID == "" || !u.Active {
					continue
				}
				add(u.ID)
			}
		}
	} else {
		if hasIDs {
			for _, id := range req.RecipientUserIDs {
				add(id)
			}
		}
		if role != "" {
			staff, err := s.staff.ListActiveByRole(ctx, role)
			if err != nil {
				return nil, err
			}
			for _, u := range staff {
				if u.ID == "" || !u.Active {
					continue
				}
				add(u.ID)
			}
		}
	}

	out := make([]string, 0, len(ids))
	for _, id := range ids {
		u, err := s.staff.GetByID(ctx, id)
		if err != nil || u == nil || !u.Active || u.ID == actor {
			continue
		}
		out = append(out, u.ID)
	}
	return out, nil
}

func validManualHref(href string) bool {
	if href == "" {
		return true
	}
	if strings.Contains(href, "://") || strings.HasPrefix(href, "//") || strings.Contains(href, "..") {
		return false
	}
	return href == "/leads" || strings.HasPrefix(href, "/leads/") ||
		href == "/deals" || strings.HasPrefix(href, "/deals/") ||
		href == "/properties" || strings.HasPrefix(href, "/properties/") ||
		href == "/customers" || strings.HasPrefix(href, "/customers/")
}

func tehranDayStart(now time.Time) time.Time {
	loc := locationFor(DefaultTimezone)
	local := now.In(loc)
	y, m, d := local.Date()
	return time.Date(y, m, d, 0, 0, 0, 0, loc)
}
