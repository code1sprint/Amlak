package activity

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/notification"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

// LeadLookup resolves a lead for customer-match validation (optional dependency)
// and writes KPI first-event timestamps without public Update validation.
type LeadLookup interface {
	GetByID(ctx context.Context, id string) (*lead.LeadResponse, error)
	SetFirstEffectiveContactIfEmpty(ctx context.Context, id string, at time.Time) error
	SetFirstVisitIfEmpty(ctx context.Context, id string, at time.Time) error
}

// DealLookup resolves a deal for customer-party validation (optional dependency).
type DealLookup interface {
	GetByID(ctx context.Context, id string) (*deal.DealResponse, error)
}

// CustomerLookup resolves customer contact & assignee info for co-work notifications.
type CustomerLookup interface {
	GetOwnerContact(ctx context.Context, id string) (name, mobile, assignedConsultantID string, err error)
}

type Service interface {
	EnsureIndexes(ctx context.Context) error
	Create(ctx context.Context, req CreateActivityRequest) (*ActivityResponse, error)
	GetByID(ctx context.Context, id string) (*ActivityResponse, error)
	Update(ctx context.Context, id string, req UpdateActivityRequest) (*ActivityResponse, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, q ListActivitiesQuery) (*PaginatedActivitiesResponse, error)
	CheckSAAvailability(ctx context.Context, req SAAvailabilityRequest) (*SAAvailabilityResponse, error)
	SetNotifier(n notification.Emitter)
	SetCustomerLookup(lookup CustomerLookup)
	ListPendingOverdue(ctx context.Context, now time.Time, limit int) ([]*Activity, error)
	ListPendingSoon(ctx context.Context, from, to time.Time, limit int) ([]*Activity, error)
	SetActivityRecorder(r ActivityRecorder)
}

type service struct {
	repo      Repository
	leads     LeadLookup
	deals     DealLookup
	customers CustomerLookup
	notifier  notification.Emitter
	alog      ActivityRecorder
}

func NewService(repo Repository, leads LeadLookup, deals DealLookup) Service {
	return &service{repo: repo, leads: leads, deals: deals}
}

func (s *service) SetCustomerLookup(lookup CustomerLookup) {
	s.customers = lookup
}

func (s *service) SetNotifier(n notification.Emitter) {
	s.notifier = n
}

func (s *service) emit(ctx context.Context, ev notification.Event) {
	if s.notifier == nil {
		return
	}
	_ = s.notifier.Emit(ctx, ev)
}

func (s *service) ListPendingOverdue(ctx context.Context, now time.Time, limit int) ([]*Activity, error) {
	return s.repo.ListPendingOverdue(ctx, now, limit)
}

func (s *service) ListPendingSoon(ctx context.Context, from, to time.Time, limit int) ([]*Activity, error) {
	return s.repo.ListPendingSoon(ctx, from, to, limit)
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) leadCtx(ctx context.Context) context.Context {
	return requestctx.WithBypassOwnership(ctx)
}

// resolveLeadLink validates leadId against customerId. When leadId is set and
// customerId is empty, customer is derived from the lead.
func (s *service) resolveLeadLink(ctx context.Context, customerID, leadID string) (string, string, error) {
	customerID = strings.TrimSpace(customerID)
	leadID = strings.TrimSpace(leadID)
	if leadID == "" {
		return customerID, "", nil
	}
	if s.leads == nil {
		return "", "", errormap.New(500, "سرویس لید در دسترس نیست", errormap.ErrInternal)
	}
	ld, err := s.leads.GetByID(s.leadCtx(ctx), leadID)
	if err != nil {
		if err == errormap.ErrNotFound {
			return "", "", errormap.New(400, "لید یافت نشد", errormap.ErrValidation)
		}
		return "", "", err
	}
	if customerID == "" {
		return ld.CustomerID, leadID, nil
	}
	if ld.CustomerID != customerID {
		return "", "", errormap.New(400, "لید متعلق به این مشتری نیست", errormap.ErrValidation)
	}
	return customerID, leadID, nil
}

func dealHasCustomer(d *deal.DealResponse, customerID string) bool {
	if d == nil {
		return false
	}
	for _, p := range d.Parties {
		if strings.TrimSpace(p.CustomerID) == customerID {
			return true
		}
	}
	return false
}

// resolveDealLink validates dealId against the activity customer (must be a party).
func (s *service) resolveDealLink(ctx context.Context, customerID, dealID string) (string, error) {
	dealID = strings.TrimSpace(dealID)
	if dealID == "" {
		return "", nil
	}
	if s.deals == nil {
		return "", errormap.New(500, "سرویس معامله در دسترس نیست", errormap.ErrInternal)
	}
	d, err := s.deals.GetByID(s.leadCtx(ctx), dealID)
	if err != nil {
		if err == errormap.ErrNotFound {
			return "", errormap.New(400, "معامله یافت نشد", errormap.ErrValidation)
		}
		return "", err
	}
	if strings.TrimSpace(customerID) == "" {
		return "", errormap.New(400, "انتخاب مشتری الزامی است", errormap.ErrValidation)
	}
	if !dealHasCustomer(d, customerID) {
		return "", errormap.New(400, "معامله متعلق به این مشتری نیست", errormap.ErrValidation)
	}
	return dealID, nil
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

func normalizeOutcome(raw string) (string, error) {
	v := strings.TrimSpace(raw)
	if v == "" {
		return "", nil
	}
	if !IsValidOutcome(v) {
		return "", errormap.New(400, "نتیجهٔ فعالیت نامعتبر است", errormap.ErrValidation)
	}
	return v, nil
}

// validateOutcomeOnComplete: light check — if the client explicitly sends outcome
// while completing CALL/MEETING/VISIT, it must be non-empty. Omitted outcome
// (edit-form status flip) remains allowed; the complete dialog enforces required.
func validateOutcomeOnComplete(activityType, status string, outcomeExplicit *string, resolvedOutcome string) error {
	if status != StatusCompleted || !RequiresOutcomeOnComplete(activityType) {
		return nil
	}
	if outcomeExplicit != nil && strings.TrimSpace(resolvedOutcome) == "" {
		return errormap.New(400, "برای تکمیل تماس، جلسه یا بازدید، انتخاب نتیجه الزامی است", errormap.ErrValidation)
	}
	return nil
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

	customerID, leadID, err := s.resolveLeadLink(ctx, req.CustomerID, req.LeadID)
	if err != nil {
		return nil, err
	}
	if customerID == "" {
		return nil, errormap.New(400, "انتخاب مشتری الزامی است", errormap.ErrValidation)
	}
	secondaryCustomerID := strings.TrimSpace(req.SecondaryCustomerID)
	secondPartyRole := strings.TrimSpace(req.SecondPartyRole)
	if secondPartyRole != "" && !IsValidPartyRole(secondPartyRole) {
		return nil, errormap.New(400, "نقش طرف دوم نامعتبر است", errormap.ErrValidation)
	}
	if secondaryCustomerID != "" && secondaryCustomerID == customerID {
		return nil, errormap.New(400, "طرف اول و طرف دوم نمی‌توانند یکسان باشند", errormap.ErrValidation)
	}

	dealID, err := s.resolveDealLink(ctx, customerID, req.DealID)
	if err != nil {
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

	outcome, err := normalizeOutcome(req.Outcome)
	if err != nil {
		return nil, err
	}
	outcomeNote := strings.TrimSpace(req.OutcomeNote)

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
		CustomerID:          customerID,
		SecondaryCustomerID: secondaryCustomerID,
		SecondPartyRole:     secondPartyRole,
		LeadID:              leadID,
		PropertyID:          strings.TrimSpace(req.PropertyID),
		DealID:              dealID,
		Type:                req.Type,
		Title:               strings.TrimSpace(req.Title),
		Description:         strings.TrimSpace(req.Description),
		Status:              status,
		ScheduledAt:         scheduledAt,
		CompletedAt:         completedAt,
		ConsultantID:        consultantID,
		RequireSuperAdmin:   req.RequireSuperAdmin,
		DurationMin:         durationMin,
		Outcome:             outcome,
		OutcomeNote:         outcomeNote,
		CreatedAt:           now,
		UpdatedAt:           now,
	}
	if err := s.repo.Create(ctx, a); err != nil {
		return nil, err
	}
	if err := s.applyLeadKPI(ctx, a); err != nil {
		return nil, err
	}
	if consultantID != viewerID {
		s.emit(ctx, notification.ActivityAssigned(viewerID, a.ID, consultantID, a.Title))
	}
	if s.customers != nil {
		custName, _, custAssignee, err := s.customers.GetOwnerContact(ctx, customerID)
		if err == nil && custAssignee != "" && custAssignee != viewerID && custAssignee != consultantID {
			s.emit(ctx, notification.ActivityCoWork(viewerID, a.ID, custAssignee, custName, a.Title))
		}
		if secondaryCustomerID != "" {
			secName, _, secAssignee, err := s.customers.GetOwnerContact(ctx, secondaryCustomerID)
			if err == nil && secAssignee != "" && secAssignee != viewerID && secAssignee != consultantID && secAssignee != custAssignee {
				s.emit(ctx, notification.ActivityCoWork(viewerID, a.ID, secAssignee, secName, a.Title))
			}
		}
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionCreate,
		Module:      activitylog.ModuleFollowUps,
		EntityType:  activitylog.EntityActivity,
		EntityID:    a.ID,
		Route:       "/follow-ups",
		Method:      "POST",
		Description: "پیگیری ایجاد شد",
		Changes:     activitylog.SnapshotFields(activityAuditFields(a)),
	})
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
	s.maybeRecordRead(ctx, a)
	return ToResponse(a), nil
}

func (s *service) Update(ctx context.Context, id string, req UpdateActivityRequest) (*ActivityResponse, error) {
	a, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	prevConsultant := a.ConsultantID
	if !CanManageActivity(requestctx.UserID(ctx), requestctx.UserRole(ctx), a.ConsultantID) {
		return nil, errActivityForbidden()
	}
	before := activityAuditFields(a)
	prevStatus := a.Status

	if req.CustomerID != nil {
		a.CustomerID = strings.TrimSpace(*req.CustomerID)
	}
	if req.SecondaryCustomerID != nil {
		secID := strings.TrimSpace(*req.SecondaryCustomerID)
		if secID != "" && secID == a.CustomerID {
			return nil, errormap.New(400, "طرف اول و طرف دوم نمی‌توانند یکسان باشند", errormap.ErrValidation)
		}
		a.SecondaryCustomerID = secID
	}
	if req.SecondPartyRole != nil {
		role := strings.TrimSpace(*req.SecondPartyRole)
		if role != "" && !IsValidPartyRole(role) {
			return nil, errormap.New(400, "نقش طرف دوم نامعتبر است", errormap.ErrValidation)
		}
		a.SecondPartyRole = role
	}
	if req.LeadID != nil {
		a.LeadID = strings.TrimSpace(*req.LeadID)
	}
	if req.PropertyID != nil {
		a.PropertyID = strings.TrimSpace(*req.PropertyID)
	}
	if req.DealID != nil {
		a.DealID = strings.TrimSpace(*req.DealID)
	}

	customerID, leadID, err := s.resolveLeadLink(ctx, a.CustomerID, a.LeadID)
	if err != nil {
		return nil, err
	}
	a.CustomerID = customerID
	if a.SecondaryCustomerID != "" && a.SecondaryCustomerID == a.CustomerID {
		return nil, errormap.New(400, "طرف اول و طرف دوم نمی‌توانند یکسان باشند", errormap.ErrValidation)
	}
	a.LeadID = leadID
	dealID, err := s.resolveDealLink(ctx, a.CustomerID, a.DealID)
	if err != nil {
		return nil, err
	}
	a.DealID = dealID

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
	if req.Outcome != nil {
		outcome, err := normalizeOutcome(*req.Outcome)
		if err != nil {
			return nil, err
		}
		a.Outcome = outcome
	}
	if req.OutcomeNote != nil {
		a.OutcomeNote = strings.TrimSpace(*req.OutcomeNote)
	}
	if a.Status == StatusPending || a.Status == StatusCancelled {
		// Clear sales outcome when reopening / cancelling.
		if req.Status != nil && (*req.Status == StatusPending || *req.Status == StatusCancelled) {
			if req.Outcome == nil {
				a.Outcome = ""
			}
			if req.OutcomeNote == nil {
				a.OutcomeNote = ""
			}
		}
	}
	if err := validateOutcomeOnComplete(a.Type, a.Status, req.Outcome, a.Outcome); err != nil {
		return nil, err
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
	if err := s.applyLeadKPI(ctx, a); err != nil {
		return nil, err
	}
	viewerID := strings.TrimSpace(requestctx.UserID(ctx))
	if a.ConsultantID != prevConsultant && a.ConsultantID != "" && a.ConsultantID != viewerID {
		s.emit(ctx, notification.ActivityAssigned(viewerID, a.ID, a.ConsultantID, a.Title))
	}
	changes := activitylog.DiffMaps(before, activityAuditFields(a))
	action := activitylog.ActionUpdate
	desc := "پیگیری به‌روزرسانی شد"
	if prevStatus != a.Status {
		switch a.Status {
		case StatusCompleted:
			action = activitylog.ActionComplete
			desc = "پیگیری تکمیل شد"
		default:
			action = activitylog.ActionStatusChange
			desc = "وضعیت پیگیری تغییر کرد"
		}
	}
	s.record(ctx, activitylog.Input{
		Action:      action,
		Module:      activitylog.ModuleFollowUps,
		EntityType:  activitylog.EntityActivity,
		EntityID:    a.ID,
		Route:       "/follow-ups",
		Method:      "PUT",
		Description: desc,
		Changes:     changes,
	})
	return ToResponse(a), nil
}

func isEffectiveContact(typ, outcome string) bool {
	if typ != TypeCall && typ != TypeMeeting {
		return false
	}
	return outcome == OutcomeConnected || outcome == OutcomeInterested
}

func (s *service) applyLeadKPI(ctx context.Context, a *Activity) error {
	if s.leads == nil || a == nil {
		return nil
	}
	leadID := strings.TrimSpace(a.LeadID)
	if leadID == "" || a.Status != StatusCompleted || a.CompletedAt == nil {
		return nil
	}
	at := a.CompletedAt.UTC()
	if isEffectiveContact(a.Type, a.Outcome) {
		if err := s.leads.SetFirstEffectiveContactIfEmpty(s.leadCtx(ctx), leadID, at); err != nil {
			return err
		}
	}
	if a.Type == TypeVisit && a.Outcome == OutcomeVisitDone {
		if err := s.leads.SetFirstVisitIfEmpty(s.leadCtx(ctx), leadID, at); err != nil {
			return err
		}
	}
	return nil
}

func (s *service) Delete(ctx context.Context, id string) error {
	a, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if !CanManageActivity(requestctx.UserID(ctx), requestctx.UserRole(ctx), a.ConsultantID) {
		return errActivityForbidden()
	}
	if err := s.repo.Delete(ctx, id); err != nil {
		return err
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionDelete,
		Module:      activitylog.ModuleFollowUps,
		EntityType:  activitylog.EntityActivity,
		EntityID:    a.ID,
		Route:       "/follow-ups",
		Method:      "DELETE",
		Description: "پیگیری حذف شد",
		Changes: activitylog.SnapshotFields(map[string]any{
			"title": a.Title,
			"type":  a.Type,
		}),
	})
	return nil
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
