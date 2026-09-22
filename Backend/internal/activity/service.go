package activity

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Service interface {
	EnsureIndexes(ctx context.Context) error
	Create(ctx context.Context, req CreateActivityRequest) (*ActivityResponse, error)
	GetByID(ctx context.Context, id string) (*ActivityResponse, error)
	Update(ctx context.Context, id string, req UpdateActivityRequest) (*ActivityResponse, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, q ListActivitiesQuery) (*PaginatedActivitiesResponse, error)
	CheckSAAvailability(ctx context.Context, req SAAvailabilityRequest) (*SAAvailabilityResponse, error)
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) assertCanAssign(ctx context.Context, consultantID string) error {
	consultantID = strings.TrimSpace(consultantID)
	viewerID := strings.TrimSpace(requestctx.UserID(ctx))
	viewerRole := requestctx.UserRole(ctx)
	if IsManagerRole(viewerRole) {
		return nil
	}
	if consultantID == "" || consultantID == viewerID {
		return nil
	}
	return errAssignForbidden()
}

func parseRFC3339(raw string) (time.Time, error) {
	t, err := time.Parse(time.RFC3339, strings.TrimSpace(raw))
	if err != nil {
		return time.Time{}, errormap.New(400, "تاریخ زمان‌بندی نامعتبر است", errormap.ErrValidation)
	}
	return t.UTC(), nil
}

func resolveDurationMin(requireSA bool, explicit *int) int {
	if requireSA {
		if explicit != nil && *explicit > int(SuperAdminMandatoryDuration/time.Minute) {
			return *explicit
		}
		return int(SuperAdminMandatoryDuration / time.Minute)
	}
	if explicit != nil && *explicit > 0 {
		return *explicit
	}
	return int(DefaultDuration / time.Minute)
}

func (s *service) Create(ctx context.Context, req CreateActivityRequest) (*ActivityResponse, error) {
	status := strings.TrimSpace(req.Status)
	if status == "" {
		status = StatusPending
	}
	if !IsValidStatus(status) {
		return nil, errormap.New(400, "وضعیت نامعتبر است", errormap.ErrValidation)
	}
	if !IsValidType(req.Type) {
		return nil, errormap.New(400, "نوع فعالیت نامعتبر است", errormap.ErrValidation)
	}

	viewerID := strings.TrimSpace(requestctx.UserID(ctx))
	consultantID := strings.TrimSpace(req.ConsultantID)
	if consultantID == "" {
		consultantID = viewerID
	}
	if err := s.assertCanAssign(ctx, consultantID); err != nil {
		return nil, err
	}

	scheduledAt, err := parseRFC3339(req.ScheduledAt)
	if err != nil {
		return nil, err
	}

	var completedAt *time.Time
	if req.CompletedAt != nil && strings.TrimSpace(*req.CompletedAt) != "" {
		t, err := parseRFC3339(*req.CompletedAt)
		if err != nil {
			return nil, err
		}
		completedAt = &t
	} else if status == StatusCompleted {
		now := time.Now().UTC()
		completedAt = &now
	}

	durationMin := resolveDurationMin(req.RequireSuperAdmin, req.DurationMin)

	if req.RequireSuperAdmin && status == StatusPending {
		avail, err := s.checkConflict(ctx, scheduledAt, durationMin, "")
		if err != nil {
			return nil, err
		}
		if avail.Conflict {
			return nil, errSAConflict()
		}
	}

	now := time.Now().UTC()
	a := &Activity{
		CustomerID:        strings.TrimSpace(req.CustomerID),
		Type:              req.Type,
		Title:             strings.TrimSpace(req.Title),
		Description:       strings.TrimSpace(req.Description),
		Status:            status,
		ScheduledAt:       scheduledAt,
		CompletedAt:       completedAt,
		ConsultantID:      consultantID,
		RequireSuperAdmin: req.RequireSuperAdmin,
		DurationMin:       durationMin,
		CreatedAt:         now,
		UpdatedAt:         now,
	}
	if err := s.repo.Create(ctx, a); err != nil {
		return nil, err
	}
	return ToResponse(a), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*ActivityResponse, error) {
	a, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if !CanViewActivity(requestctx.UserID(ctx), requestctx.UserRole(ctx), a.ConsultantID) {
		return nil, errActivityForbidden()
	}
	return ToResponse(a), nil
}

func (s *service) Update(ctx context.Context, id string, req UpdateActivityRequest) (*ActivityResponse, error) {
	a, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if !CanManageActivity(requestctx.UserID(ctx), requestctx.UserRole(ctx), a.ConsultantID) {
		return nil, errActivityForbidden()
	}

	if req.CustomerID != nil {
		a.CustomerID = strings.TrimSpace(*req.CustomerID)
	}
	if req.Type != nil {
		if !IsValidType(*req.Type) {
			return nil, errormap.New(400, "نوع فعالیت نامعتبر است", errormap.ErrValidation)
		}
		a.Type = *req.Type
	}
	if req.Title != nil {
		a.Title = strings.TrimSpace(*req.Title)
	}
	if req.Description != nil {
		a.Description = strings.TrimSpace(*req.Description)
	}
	if req.Status != nil {
		if !IsValidStatus(*req.Status) {
			return nil, errormap.New(400, "وضعیت نامعتبر است", errormap.ErrValidation)
		}
		a.Status = *req.Status
		if a.Status == StatusCompleted && a.CompletedAt == nil {
			now := time.Now().UTC()
			a.CompletedAt = &now
		}
		if a.Status == StatusCancelled || a.Status == StatusPending {
			if a.Status == StatusCancelled {
				a.CompletedAt = nil
			}
		}
	}
	if req.ScheduledAt != nil {
		t, err := parseRFC3339(*req.ScheduledAt)
		if err != nil {
			return nil, err
		}
		a.ScheduledAt = t
	}
	if req.CompletedAt != nil {
		if strings.TrimSpace(*req.CompletedAt) == "" {
			a.CompletedAt = nil
		} else {
			t, err := parseRFC3339(*req.CompletedAt)
			if err != nil {
				return nil, err
			}
			a.CompletedAt = &t
		}
	}
	if req.ConsultantID != nil {
		next := strings.TrimSpace(*req.ConsultantID)
		if next != a.ConsultantID {
			if err := s.assertCanAssign(ctx, next); err != nil {
				return nil, err
			}
			a.ConsultantID = next
		}
	}
	if req.RequireSuperAdmin != nil {
		a.RequireSuperAdmin = *req.RequireSuperAdmin
	}
	if req.DurationMin != nil || req.RequireSuperAdmin != nil {
		a.DurationMin = resolveDurationMin(a.RequireSuperAdmin, req.DurationMin)
	}

	if a.RequireSuperAdmin && a.Status == StatusPending {
		avail, err := s.checkConflict(ctx, a.ScheduledAt, a.DurationMin, a.ID)
		if err != nil {
			return nil, err
		}
		if avail.Conflict {
			return nil, errSAConflict()
		}
	}

	if err := s.repo.Update(ctx, a); err != nil {
		return nil, err
	}
	return ToResponse(a), nil
}

func (s *service) Delete(ctx context.Context, id string) error {
	a, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if !CanManageActivity(requestctx.UserID(ctx), requestctx.UserRole(ctx), a.ConsultantID) {
		return errActivityForbidden()
	}
	return s.repo.Delete(ctx, id)
}

func (s *service) List(ctx context.Context, q ListActivitiesQuery) (*PaginatedActivitiesResponse, error) {
	if q.Type != "" && !IsValidType(q.Type) {
		return nil, errormap.New(400, "نوع فعالیت نامعتبر است", errormap.ErrValidation)
	}
	if q.Status != "" && !IsValidStatus(q.Status) {
		return nil, errormap.New(400, "وضعیت نامعتبر است", errormap.ErrValidation)
	}

	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 20
	}

	viewerID := requestctx.UserID(ctx)
	viewerRole := requestctx.UserRole(ctx)
	if !IsManagerRole(viewerRole) {
		q.ConsultantID = strings.TrimSpace(viewerID)
	}

	items, total, err := s.repo.List(ctx, q)
	if err != nil {
		return nil, err
	}
	return &PaginatedActivitiesResponse{
		Data:       ToResponseList(items),
		Pagination: BuildPagination(page, limit, total),
	}, nil
}

func (s *service) CheckSAAvailability(ctx context.Context, req SAAvailabilityRequest) (*SAAvailabilityResponse, error) {
	proposed, err := parseRFC3339(req.ScheduledAt)
	if err != nil {
		return nil, err
	}
	durationMin := resolveDurationMin(true, req.DurationMin)
	return s.checkConflict(ctx, proposed, durationMin, strings.TrimSpace(req.ExcludeActivityID))
}

func (s *service) checkConflict(ctx context.Context, proposed time.Time, durationMin int, excludeID string) (*SAAvailabilityResponse, error) {
	duration := time.Duration(durationMin) * time.Minute
	if duration < SuperAdminMandatoryDuration {
		duration = SuperAdminMandatoryDuration
		durationMin = int(SuperAdminMandatoryDuration / time.Minute)
	}
	proposedEnd := proposed.Add(duration)

	loc := tehranLocation()
	now := time.Now().UTC()

	windowStart, windowEnd := dayWindowInLoc(proposed, loc, saDaysAhead)
	// Floor at "now" so ended meetings never enter conflict / calendar payloads.
	effectiveFrom := windowStart
	if now.After(effectiveFrom) {
		effectiveFrom = now
	}
	busyActs, err := s.repo.ListSABusy(ctx, effectiveFrom, windowEnd, excludeID)
	if err != nil {
		return nil, err
	}

	var busyBlocks []BusyBlock
	var intervals []timeInterval
	conflict := false
	for _, a := range busyActs {
		start := a.ScheduledAt
		end := a.BusyEnd()
		// Past meetings must not block or appear in the SA calendar.
		if !end.After(now) {
			continue
		}
		intervals = append(intervals, timeInterval{Start: start, End: end})
		busyBlocks = append(busyBlocks, BusyBlock{
			ActivityID:   a.ID,
			Title:        a.Title,
			ScheduledAt:  start.UTC().Format(time.RFC3339),
			EndsAt:       end.UTC().Format(time.RFC3339),
			CustomerID:   a.CustomerID,
			ConsultantID: a.ConsultantID,
		})
		if overlaps(proposed, proposedEnd, start, end) {
			conflict = true
		}
	}

	intervals = filterFutureBusy(intervals, now)

	notBefore := now.Add(15 * time.Minute)
	if windowStart.After(notBefore) {
		notBefore = windowStart
	}
	// Scan the full remaining window so suggestions can sit before OR after a conflict.
	rawSlots := findFreeSlots(
		intervals,
		windowStart,
		windowEnd,
		duration,
		notBefore,
		saSuggestStep,
		saSuggestScanLimit,
		loc,
	)
	slots := rankSlotsByProximity(rawSlots, proposed, saSuggestReturn)

	days := buildDaySchedules(intervals, busyBlocks, proposed, loc, now, saDaysAhead)

	msg := ""
	if conflict {
		msg = "زمان انتخاب‌شده با جلسهٔ دارای «حضور حتمی مدیر ارشد» تداخل دارد. بازه‌های مشغول را ببینید و یکی از زمان‌های آزاد پیشنهادی را انتخاب کنید."
	}

	return &SAAvailabilityResponse{
		Available:     !conflict,
		Conflict:      conflict,
		ProposedStart: proposed.UTC().Format(time.RFC3339),
		ProposedEnd:   proposedEnd.UTC().Format(time.RFC3339),
		DurationMin:   durationMin,
		Busy:          busyBlocks,
		FreeSlots:     slots,
		Days:          days,
		Message:       msg,
	}, nil
}
