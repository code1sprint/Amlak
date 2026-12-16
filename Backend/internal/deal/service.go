package deal

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"path/filepath"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/notification"
	"github.com/soheil/amlak/backend/internal/permission"
	"github.com/soheil/amlak/backend/internal/property"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/imageproc"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"github.com/soheil/amlak/backend/pkg/storage"
)

type CustomerFacade interface {
	GetByID(ctx context.Context, id string) (*customer.CustomerResponse, error)
	EnsureRoles(ctx context.Context, id string, roles []string) error
}

type PropertyFacade interface {
	GetByID(ctx context.Context, id string) (*property.PropertyResponse, error)
	SetStatusInternal(ctx context.Context, id, status string) error
}

type LeadFacade interface {
	GetByID(ctx context.Context, id string) (*lead.LeadResponse, error)
	Update(ctx context.Context, id string, req lead.UpdateLeadRequest) (*lead.LeadResponse, error)
	SetConvertedDealIfEmpty(ctx context.Context, id, dealID string) error
}

type PermissionChecker interface {
	HasPermission(ctx context.Context, role, module, action string) (bool, error)
}

type UserLookup interface {
	FindEntityByID(ctx context.Context, id string) (*user.User, error)
}

type Service interface {
	Create(ctx context.Context, req CreateDealRequest) (*DealResponse, error)
	GetByID(ctx context.Context, id string) (*DealResponse, error)
	Update(ctx context.Context, id string, req UpdateDealRequest) (*DealResponse, error)
	Transition(ctx context.Context, id string, req TransitionDealRequest) (*DealResponse, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, q ListDealsQuery) (*PaginatedDealsResponse, error)
	Stats(ctx context.Context, primaryConsultantID, from, to string) (*DealStatsSummary, error)
	AddDocument(ctx context.Context, id, docType, fileName, mimeType string, size int64, r io.Reader) (*DealResponse, error)
	DeleteDocument(ctx context.Context, id, docID string) (*DealResponse, error)
	// AuthorizeFileAccess enforces CanViewDeal for objects under deals/{folder}/…
	AuthorizeFileAccess(ctx context.Context, dealFolder string) error
	EnsureIndexes(ctx context.Context) error
	SetUserLookup(lookup UserLookup)
	SetNotifier(n notification.Emitter)
	CountCancelledBetween(ctx context.Context, from, to time.Time) (int64, error)
	SetActivityRecorder(r ActivityRecorder)
	SetContractFeatureChecker(fn func() bool)
	Repo() Repository
}

type service struct {
	repo            Repository
	customers       CustomerFacade
	properties      PropertyFacade
	leads           LeadFacade
	store           storage.Store
	perms           PermissionChecker
	users           UserLookup
	notifier        notification.Emitter
	alog            ActivityRecorder
	contractChecker func() bool
}

func NewService(repo Repository, customers CustomerFacade, properties PropertyFacade, leads LeadFacade, store storage.Store, perms PermissionChecker) Service {
	return &service{
		repo:       repo,
		customers:  customers,
		properties: properties,
		leads:      leads,
		store:      store,
		perms:      perms,
	}
}

func (s *service) SetUserLookup(lookup UserLookup) {
	s.users = lookup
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

func (s *service) emitAssignment(ctx context.Context, d *Deal, actor, prevPrimary string, prevCollabs []string) {
	if d == nil {
		return
	}
	if d.PrimaryConsultantID != "" && d.PrimaryConsultantID != prevPrimary {
		s.emit(ctx, notification.DealAssigned(actor, d.ID, d.PrimaryConsultantID))
	}
	prev := map[string]struct{}{}
	for _, id := range prevCollabs {
		id = strings.TrimSpace(id)
		if id != "" {
			prev[id] = struct{}{}
		}
	}
	for _, id := range d.CollaboratorIDs {
		id = strings.TrimSpace(id)
		if id == "" {
			continue
		}
		if _, ok := prev[id]; ok {
			continue
		}
		s.emit(ctx, notification.DealCollaboratorAdded(actor, d.ID, id))
	}
}

func (s *service) Repo() Repository {
	return s.repo
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	if err := s.repo.EnsureIndexes(ctx); err != nil {
		return err
	}
	return s.repo.MigrateLegacyOpenStatuses(ctx)
}

func (s *service) requireAccess(ctx context.Context, d *Deal) error {
	if requestctx.BypassOwnership(ctx) {
		return nil
	}
	if !CanViewDeal(requestctx.UserID(ctx), requestctx.UserRole(ctx), d.PrimaryConsultantID, d.CollaboratorIDs) {
		return errDealForbidden()
	}
	return nil
}

// AuthorizeFileAccess looks up a deal by storage folder (code, then id) and
// applies the same object-level ACL as GetByID / document APIs.
func (s *service) AuthorizeFileAccess(ctx context.Context, dealFolder string) error {
	dealFolder = strings.TrimSpace(dealFolder)
	if dealFolder == "" {
		return errormap.New(404, "file not found", errormap.ErrNotFound)
	}
	d, err := s.repo.FindByCode(ctx, dealFolder)
	if err != nil {
		if !errors.Is(err, errormap.ErrNotFound) {
			return err
		}
		d, err = s.repo.FindByID(ctx, dealFolder)
		if err != nil {
			if errors.Is(err, errormap.ErrNotFound) {
				// Do not serve orphan deal files; hide existence from callers without ACL.
				return errDealForbidden()
			}
			return err
		}
	}
	return s.requireAccess(ctx, d)
}

func (s *service) hasReassign(ctx context.Context) (bool, error) {
	if s.perms == nil {
		return false, nil
	}
	return s.perms.HasPermission(ctx, requestctx.UserRole(ctx), permission.ModuleDeals, permission.ActionReassign)
}

func (s *service) assertListingConsultant(ctx context.Context, propertyID string) error {
	propertyID = strings.TrimSpace(propertyID)
	if propertyID == "" {
		return nil
	}
	p, err := s.properties.GetByID(ctx, propertyID)
	if err != nil {
		if err == errormap.ErrNotFound {
			return errormap.New(400, "property not found", errormap.ErrValidation)
		}
		return err
	}
	if !CanOperateDealOnListing(requestctx.UserID(ctx), requestctx.UserRole(ctx), p.ConsultantID) {
		return errDealListingForbidden()
	}
	return nil
}

func (s *service) assertCanAssignPrimary(ctx context.Context, primaryID string) error {
	primaryID = strings.TrimSpace(primaryID)
	viewerID := strings.TrimSpace(requestctx.UserID(ctx))
	if primaryID == "" || primaryID == viewerID {
		return nil
	}
	ok, err := s.hasReassign(ctx)
	if err != nil {
		return err
	}
	if !ok {
		return errDealReassignForbidden()
	}
	return nil
}

func (s *service) leadCtx(ctx context.Context) context.Context {
	return requestctx.WithBypassOwnership(ctx)
}

func (s *service) SetContractFeatureChecker(fn func() bool) {
	s.contractChecker = fn
}

func (s *service) Create(ctx context.Context, req CreateDealRequest) (*DealResponse, error) {
	now := time.Now().UTC()
	dealType := strings.TrimSpace(req.Type)
	if !IsValidType(dealType) {
		return nil, errormap.New(400, "invalid type", errormap.ErrValidation)
	}

	status := strings.TrimSpace(req.Status)
	if status == "" {
		status = StatusOpen
	}
	if IsLegacyOpenStatus(status) {
		return nil, errormap.New(400, "invalid status", errormap.ErrValidation)
	}
	if !IsValidStatus(status) {
		return nil, errormap.New(400, "invalid status", errormap.ErrValidation)
	}

	primary := strings.TrimSpace(req.PrimaryConsultantID)
	if primary == "" {
		primary = strings.TrimSpace(requestctx.UserID(ctx))
	}
	if err := s.assertCanAssignPrimary(ctx, primary); err != nil {
		return nil, err
	}

	d := &Deal{
		Type:                dealType,
		Status:              status,
		StatusChangedAt:     now,
		PropertyID:          strings.TrimSpace(req.PropertyID),
		LeadID:              strings.TrimSpace(req.LeadID),
		PrimaryConsultantID: primary,
		CollaboratorIDs:     nonNilStrings(req.CollaboratorIDs),
		Parties:             partiesFromInput(req.Parties),
		Notes:               strings.TrimSpace(req.Notes),
		CancelReason:        strings.TrimSpace(req.CancelReason),
		CreatedBy:           requestctx.UserID(ctx),
		CreatedAt:           now,
		UpdatedAt:           now,
		Documents:           []DealDocument{},
		Financials:          DealFinancials{Currency: "IRR"},
		Commission:          DealCommission{SettlementStatus: SettlementUnsettled},
		Contract:            DealContract{Status: ContractNone},
	}

	if err := applyFinancialsInput(&d.Financials, req.Financials); err != nil {
		return nil, err
	}
	if err := applyCommissionInput(&d.Commission, req.Commission); err != nil {
		return nil, err
	}
	if req.Contract != nil && s.contractChecker != nil && !s.contractChecker() {
		return nil, errormap.New(403, "مدیریت قراردادها در پلن فعلی شما فعال نیست", errormap.ErrForbidden)
	}
	if err := applyContractInput(&d.Contract, req.Contract); err != nil {
		return nil, err
	}
	expected, err := parseTimePtr(req.ExpectedCloseDate)
	if err != nil {
		return nil, errormap.New(400, err.Error(), errormap.ErrValidation)
	}
	d.ExpectedCloseDate = expected

	if err := s.enrichFromRelations(ctx, d, !req.SkipAutoParties); err != nil {
		return nil, err
	}
	if err := s.assertListingConsultant(ctx, d.PropertyID); err != nil {
		return nil, err
	}
	if err := s.ensurePartyCustomers(ctx, d); err != nil {
		return nil, err
	}
	if err := s.assertUniqueness(ctx, d, ""); err != nil {
		return nil, err
	}
	if err := ValidateStatusGates(d, d.Status); err != nil {
		return nil, err
	}
	s.applyStatusTimestamps(d, d.Status, now)

	code := strings.TrimSpace(req.Code)
	if code == "" {
		n, err := s.repo.Count(ctx)
		if err != nil {
			return nil, err
		}
		code = NextCode(n)
		// Retry a few times on collision.
		for i := int64(0); i < 20; i++ {
			if existing, err := s.repo.FindByCode(ctx, code); err == errormap.ErrNotFound {
				break
			} else if err != nil {
				return nil, err
			} else if existing != nil {
				code = NextCode(n + i + 1)
			}
		}
	} else if existing, err := s.repo.FindByCode(ctx, code); err == nil && existing != nil {
		return nil, errormap.New(409, "deal code already exists", errormap.ErrConflict)
	} else if err != nil && err != errormap.ErrNotFound {
		return nil, err
	}
	d.Code = code

	title := strings.TrimSpace(req.Title)
	if title == "" {
		title = s.buildTitle(ctx, d)
	}
	d.Title = title

	if err := s.repo.Create(ctx, d); err != nil {
		return nil, err
	}
	if err := s.applySideEffects(ctx, d, "", d.Status, LeadOutcomeKeep); err != nil {
		return nil, err
	}
	s.emitAssignment(ctx, d, requestctx.UserID(ctx), "", nil)
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionCreate,
		Module:      activitylog.ModuleDeals,
		EntityType:  activitylog.EntityDeal,
		EntityID:    d.ID,
		Route:       "/deals",
		Method:      "POST",
		Description: "معامله ایجاد شد",
		Changes:     activitylog.SnapshotFields(dealAuditFields(d)),
	})
	return ToResponse(d), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*DealResponse, error) {
	d, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := s.requireAccess(ctx, d); err != nil {
		return nil, err
	}
	if requestctx.ActivityRead(ctx) {
		s.record(ctx, activitylog.Input{
			Action:      activitylog.ActionRead,
			Module:      activitylog.ModuleDeals,
			EntityType:  activitylog.EntityDeal,
			EntityID:    d.ID,
			Route:       "/deals",
			Method:      "GET",
			Description: "معامله مشاهده شد",
		})
	}
	return ToResponse(d), nil
}

func (s *service) Update(ctx context.Context, id string, req UpdateDealRequest) (*DealResponse, error) {
	d, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := s.requireAccess(ctx, d); err != nil {
		return nil, err
	}
	before := dealAuditFields(d)
	prevStatus := d.Status
	prevPrimary := d.PrimaryConsultantID
	prevCollabs := append([]string(nil), d.CollaboratorIDs...)

	if req.Type != nil {
		if NormalizeStatus(d.Status) != StatusOpen {
			return nil, errormap.New(400, "type can only change while OPEN", errormap.ErrValidation)
		}
		if !IsValidType(*req.Type) {
			return nil, errormap.New(400, "invalid type", errormap.ErrValidation)
		}
		d.Type = *req.Type
	}
	if req.Title != nil {
		d.Title = strings.TrimSpace(*req.Title)
	}
	if req.PropertyID != nil {
		if NormalizeStatus(d.Status) != StatusOpen {
			return nil, errormap.New(400, "propertyId can only change while OPEN", errormap.ErrValidation)
		}
		d.PropertyID = strings.TrimSpace(*req.PropertyID)
		if err := s.assertListingConsultant(ctx, d.PropertyID); err != nil {
			return nil, err
		}
	}
	if req.LeadID != nil {
		d.LeadID = strings.TrimSpace(*req.LeadID)
	}
	if req.PrimaryConsultantID != nil {
		next := strings.TrimSpace(*req.PrimaryConsultantID)
		if next != d.PrimaryConsultantID {
			ok, err := s.hasReassign(ctx)
			if err != nil {
				return nil, err
			}
			if !ok {
				return nil, errDealReassignForbidden()
			}
			d.PrimaryConsultantID = next
		}
	}
	if req.CollaboratorIDs != nil {
		if !CanEditCollaborators(requestctx.UserID(ctx), requestctx.UserRole(ctx), d.PrimaryConsultantID) {
			return nil, errDealCollaboratorsForbidden()
		}
		d.CollaboratorIDs = nonNilStrings(req.CollaboratorIDs)
	}
	if req.Parties != nil {
		d.Parties = partiesFromInput(req.Parties)
	}
	if req.Financials != nil {
		if err := applyFinancialsInput(&d.Financials, req.Financials); err != nil {
			return nil, err
		}
	}
	if req.Commission != nil {
		if err := applyCommissionInput(&d.Commission, req.Commission); err != nil {
			return nil, err
		}
	}
	if req.Contract != nil {
		if s.contractChecker != nil && !s.contractChecker() {
			return nil, errormap.New(403, "مدیریت قراردادها در پلن فعلی شما فعال نیست", errormap.ErrForbidden)
		}
		if err := applyContractInput(&d.Contract, req.Contract); err != nil {
			return nil, err
		}
		if d.Contract.SignedAt != nil && d.ContractSignedAt == nil {
			d.ContractSignedAt = d.Contract.SignedAt
		}
	}
	if req.ExpectedCloseDate != nil {
		t, err := parseTimePtr(req.ExpectedCloseDate)
		if err != nil {
			return nil, errormap.New(400, err.Error(), errormap.ErrValidation)
		}
		d.ExpectedCloseDate = t
	}
	if req.Notes != nil {
		d.Notes = strings.TrimSpace(*req.Notes)
	}
	if req.CancelReason != nil {
		d.CancelReason = strings.TrimSpace(*req.CancelReason)
	}

	if err := s.enrichFromRelations(ctx, d, false); err != nil {
		return nil, err
	}
	if err := s.ensurePartyCustomers(ctx, d); err != nil {
		return nil, err
	}

	targetStatus := d.Status
	if req.Status != nil {
		targetStatus = strings.TrimSpace(*req.Status)
		if IsLegacyOpenStatus(targetStatus) || !IsValidStatus(targetStatus) {
			return nil, errormap.New(400, "invalid status", errormap.ErrValidation)
		}
		if !CanTransition(d.Status, targetStatus) {
			return nil, errormap.New(400, "invalid status transition", errormap.ErrValidation)
		}
	}

	if err := s.assertUniqueness(ctx, d, d.ID); err != nil {
		return nil, err
	}
	if err := ValidateStatusGates(d, targetStatus); err != nil {
		return nil, err
	}
	if targetStatus == StatusClosed {
		if err := s.assertListingConsultant(ctx, d.PropertyID); err != nil {
			return nil, err
		}
	}

	now := time.Now().UTC()
	if targetStatus != d.Status {
		d.Status = targetStatus
		d.StatusChangedAt = now
		s.applyStatusTimestamps(d, targetStatus, now)
	}

	if err := s.repo.Update(ctx, d); err != nil {
		return nil, err
	}
	if err := s.applySideEffects(ctx, d, prevStatus, d.Status, LeadOutcomeKeep); err != nil {
		return nil, err
	}
	s.emitAssignment(ctx, d, requestctx.UserID(ctx), prevPrimary, prevCollabs)
	changes := activitylog.DiffMaps(before, dealAuditFields(d))
	action := activitylog.ActionUpdate
	desc := "معامله به‌روزرسانی شد"
	if prevStatus != d.Status {
		action = activitylog.ActionStatusChange
		desc = "وضعیت معامله تغییر کرد"
	} else if prevPrimary != d.PrimaryConsultantID {
		action = activitylog.ActionAssign
		desc = "تخصیص معامله تغییر کرد"
	}
	s.record(ctx, activitylog.Input{
		Action:      action,
		Module:      activitylog.ModuleDeals,
		EntityType:  activitylog.EntityDeal,
		EntityID:    d.ID,
		Route:       "/deals",
		Method:      "PUT",
		Description: desc,
		Changes:     changes,
	})
	return ToResponse(d), nil
}

func (s *service) Transition(ctx context.Context, id string, req TransitionDealRequest) (*DealResponse, error) {
	d, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := s.requireAccess(ctx, d); err != nil {
		return nil, err
	}
	prevStatus := d.Status
	toStatus := strings.TrimSpace(req.ToStatus)
	if IsLegacyOpenStatus(toStatus) || !IsValidStatus(toStatus) {
		return nil, errormap.New(400, "invalid status", errormap.ErrValidation)
	}
	if !CanTransition(d.Status, toStatus) {
		return nil, errormap.New(400, "invalid status transition", errormap.ErrValidation)
	}
	if toStatus == StatusCancelled {
		reason := strings.TrimSpace(req.CancelReason)
		if reason == "" {
			reason = d.CancelReason
		}
		d.CancelReason = reason
	}
	if note := strings.TrimSpace(req.Note); note != "" {
		if d.Notes == "" {
			d.Notes = note
		} else {
			d.Notes = d.Notes + "\n" + note
		}
	}

	if err := ValidateStatusGates(d, toStatus); err != nil {
		return nil, err
	}
	if toStatus == StatusClosed {
		if err := s.assertListingConsultant(ctx, d.PropertyID); err != nil {
			return nil, err
		}
	}
	if err := s.assertUniqueness(ctx, d, d.ID); err != nil {
		return nil, err
	}

	now := time.Now().UTC()
	d.Status = toStatus
	d.StatusChangedAt = now
	s.applyStatusTimestamps(d, toStatus, now)

	if toStatus == StatusClosed {
		s.fillClosedSnapshot(ctx, d)
	}

	if err := s.repo.Update(ctx, d); err != nil {
		return nil, err
	}

	outcome := strings.TrimSpace(req.LeadOutcome)
	if outcome == "" {
		outcome = LeadOutcomeKeep
	}
	if err := s.applySideEffects(ctx, d, prevStatus, toStatus, outcome); err != nil {
		return nil, err
	}
	s.emitPipeline(ctx, d, toStatus, outcome)
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionStatusChange,
		Module:      activitylog.ModuleDeals,
		EntityType:  activitylog.EntityDeal,
		EntityID:    d.ID,
		Route:       "/deals",
		Method:      "POST",
		Description: "وضعیت معامله انتقال یافت",
		Changes: []activitylog.FieldChange{{
			Field: "status", OldValue: prevStatus, NewValue: toStatus,
		}},
	})
	return ToResponse(d), nil
}

func (s *service) CountCancelledBetween(ctx context.Context, from, to time.Time) (int64, error) {
	return s.repo.CountCancelledBetween(ctx, from, to)
}

func (s *service) emitPipeline(ctx context.Context, d *Deal, newStatus, leadOutcome string) {
	if d == nil {
		return
	}
	switch newStatus {
	case StatusAgreed, StatusUnderContract, StatusClosed, StatusCancelled:
	default:
		return
	}
	actor := strings.TrimSpace(requestctx.UserID(ctx))
	recips := make([]string, 0, 1+len(d.CollaboratorIDs))
	if strings.TrimSpace(d.PrimaryConsultantID) != "" {
		recips = append(recips, d.PrimaryConsultantID)
	}
	recips = append(recips, d.CollaboratorIDs...)
	s.emit(ctx, notification.DealMilestone(actor, d.ID, newStatus, recips))
	if newStatus == StatusCancelled && leadOutcome == LeadOutcomeLost {
		s.emit(ctx, notification.DealLost(actor, d.ID, recips))
	}
}

func (s *service) Delete(ctx context.Context, id string) error {
	d, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if err := s.requireAccess(ctx, d); err != nil {
		return err
	}
	if NormalizeStatus(d.Status) != StatusOpen && d.Status != StatusCancelled {
		return errormap.New(400, "only open or cancelled deals can be deleted", errormap.ErrValidation)
	}
	deletedBy := requestctx.UserID(ctx)
	deletedByRole := requestctx.UserRole(ctx)
	deletedByName := deletedBy
	if s.users != nil && deletedBy != "" {
		if u, err := s.users.FindEntityByID(ctx, deletedBy); err == nil && u != nil {
			deletedByName = u.Name
		}
	}
	if err := s.repo.SoftDelete(ctx, id, deletedBy, deletedByName, deletedByRole, d.Status); err != nil {
		return err
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionDelete,
		Module:      activitylog.ModuleDeals,
		EntityType:  activitylog.EntityDeal,
		EntityID:    d.ID,
		Route:       "/deals",
		Method:      "DELETE",
		Description: "معامله حذف شد",
		Changes: activitylog.SnapshotFields(map[string]any{
			"code":   d.Code,
			"title":  d.Title,
			"status": d.Status,
		}),
	})
	return nil
}

func (s *service) List(ctx context.Context, q ListDealsQuery) (*PaginatedDealsResponse, error) {
	if q.Type != "" && !IsValidType(q.Type) {
		return nil, errormap.New(400, "invalid type filter", errormap.ErrValidation)
	}
	if q.Status != "" && !IsFilterableStatus(q.Status) {
		return nil, errormap.New(400, "invalid status filter", errormap.ErrValidation)
	}
	for _, st := range q.Statuses {
		if !IsFilterableStatus(st) {
			return nil, errormap.New(400, "invalid statuses filter", errormap.ErrValidation)
		}
	}
	if q.SettlementStatus != "" && !IsValidSettlementStatus(q.SettlementStatus) {
		return nil, errormap.New(400, "invalid settlementStatus filter", errormap.ErrValidation)
	}
	if len(q.Statuses) > 0 {
		q.Statuses = ExpandStatusFilter(q.Statuses)
	} else if q.Status != "" {
		expanded := ExpandStatusFilter([]string{q.Status})
		if len(expanded) == 1 {
			q.Status = expanded[0]
		} else {
			q.Statuses = expanded
			q.Status = ""
		}
	}

	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 10
	}

	viewerID := strings.TrimSpace(requestctx.UserID(ctx))
	viewerRole := requestctx.UserRole(ctx)
	if !IsManagerRole(viewerRole) {
		q.ViewerID = viewerID
		q.PrimaryConsultantID = ""
	}

	items, total, err := s.repo.List(ctx, q)
	if err != nil {
		return nil, err
	}

	nameCache := map[string]string{}
	out := make([]*DealListItem, 0, len(items))
	for _, item := range items {
		demandID := primaryPartyID(item.Parties, DemandRolesForType(item.Type))
		supplyID := primaryPartyID(item.Parties, SupplyRolesForType(item.Type))
		out = append(out, ToListItem(item, s.customerName(ctx, demandID, nameCache), s.customerName(ctx, supplyID, nameCache)))
	}
	return &PaginatedDealsResponse{
		Data:       out,
		Pagination: BuildPagination(page, limit, total),
	}, nil
}

func (s *service) Stats(ctx context.Context, primaryConsultantID, from, to string) (*DealStatsSummary, error) {
	viewerID := ""
	primary := strings.TrimSpace(primaryConsultantID)
	if !IsManagerRole(requestctx.UserRole(ctx)) {
		viewerID = strings.TrimSpace(requestctx.UserID(ctx))
		primary = ""
	}
	return s.repo.Stats(ctx, primary, viewerID, strings.TrimSpace(from), strings.TrimSpace(to))
}

func (s *service) AddDocument(ctx context.Context, id, docType, fileName, mimeType string, size int64, r io.Reader) (*DealResponse, error) {
	d, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := s.requireAccess(ctx, d); err != nil {
		return nil, err
	}
	docType = strings.TrimSpace(docType)
	if docType == "" {
		docType = DocOther
	}
	if !IsValidDocumentType(docType) {
		return nil, errormap.New(400, "invalid document type", errormap.ErrValidation)
	}
	_ = mimeType
	_ = size
	folder := dealStorageFolder(d)
	if folder == "" {
		return nil, errormap.New(500, "deal storage key is missing", errormap.ErrInternal)
	}
	saved, err := s.store.SaveDealFile(folder, r)
	if err != nil {
		return nil, imageproc.MapError(err)
	}
	docID, err := newDocID()
	if err != nil {
		return nil, err
	}
	storedName := saved.FileName
	if strings.TrimSpace(fileName) != "" {
		// Keep original display name but force safe extension for images/PDFs.
		base := filepath.Base(fileName)
		base = strings.ReplaceAll(base, "..", "")
		if saved.MIME == imageproc.MIMEWebP {
			ext := filepath.Ext(base)
			base = strings.TrimSuffix(base, ext) + imageproc.ExtWebP
		} else if saved.MIME == "application/pdf" {
			ext := filepath.Ext(base)
			base = strings.TrimSuffix(base, ext) + ".pdf"
		}
		storedName = base
	}
	d.Documents = append(d.Documents, DealDocument{
		ID:         docID,
		Type:       docType,
		FileName:   storedName,
		FileURL:    saved.URL,
		MimeType:   saved.MIME,
		SizeBytes:  saved.Size,
		UploadedAt: time.Now().UTC(),
		UploadedBy: requestctx.UserID(ctx),
	})
	if err := s.repo.Update(ctx, d); err != nil {
		_ = s.store.RemoveByPublicPath(saved.URL)
		return nil, err
	}
	return ToResponse(d), nil
}

func (s *service) DeleteDocument(ctx context.Context, id, docID string) (*DealResponse, error) {
	d, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := s.requireAccess(ctx, d); err != nil {
		return nil, err
	}
	idx := -1
	var removed DealDocument
	for i, doc := range d.Documents {
		if doc.ID == docID {
			idx = i
			removed = doc
			break
		}
	}
	if idx < 0 {
		return nil, errormap.ErrNotFound
	}
	d.Documents = append(d.Documents[:idx], d.Documents[idx+1:]...)
	if err := s.repo.Update(ctx, d); err != nil {
		return nil, err
	}
	_ = s.store.RemoveByPublicPath(removed.FileURL)
	return ToResponse(d), nil
}

func (s *service) enrichFromRelations(ctx context.Context, d *Deal, autoParties bool) error {
	var prop *property.PropertyResponse
	if d.PropertyID != "" {
		p, err := s.properties.GetByID(ctx, d.PropertyID)
		if err != nil {
			if err == errormap.ErrNotFound {
				return errormap.New(400, "property not found", errormap.ErrValidation)
			}
			return err
		}
		prop = p
		if p.DealType != d.Type {
			return errormap.New(400, "property dealType mismatch", errormap.ErrValidation)
		}
	}

	var ld *lead.LeadResponse
	if d.LeadID != "" {
		l, err := s.leads.GetByID(s.leadCtx(ctx), d.LeadID)
		if err != nil {
			if err == errormap.ErrNotFound {
				return errormap.New(400, "lead not found", errormap.ErrValidation)
			}
			return err
		}
		ld = l
		if !leadIntentMatchesDealType(l.Intent, d.Type) {
			return errormap.New(400, "lead intent mismatch", errormap.ErrValidation)
		}
	}

	if !autoParties {
		return nil
	}

	if ld != nil && !hasPartyRole(d.Parties, DemandRolesForType(d.Type)) {
		role := PartyBuyer
		if ld.Intent == lead.IntentRent {
			role = PartyTenant
		}
		d.Parties = append(d.Parties, DealParty{
			CustomerID: ld.CustomerID,
			Role:       role,
			IsPrimary:  true,
		})
	}
	if prop != nil && prop.OwnerCustomerID != "" && d.Type != TypeParticipation {
		supplyRoles := SupplyRolesForType(d.Type)
		if !hasPartyRole(d.Parties, supplyRoles) && len(supplyRoles) > 0 {
			d.Parties = append(d.Parties, DealParty{
				CustomerID: prop.OwnerCustomerID,
				Role:       supplyRoles[0],
				IsPrimary:  true,
			})
		}
	}
	return nil
}

func (s *service) ensurePartyCustomers(ctx context.Context, d *Deal) error {
	for _, p := range d.Parties {
		if strings.TrimSpace(p.CustomerID) == "" {
			continue
		}
		if _, err := s.customers.GetByID(ctx, p.CustomerID); err != nil {
			if err == errormap.ErrNotFound {
				return errormap.New(400, "party customer not found", errormap.ErrValidation)
			}
			return err
		}
		if role := CustomerRoleForParty(p.Role); role != "" {
			if err := s.customers.EnsureRoles(ctx, p.CustomerID, []string{role}); err != nil {
				return err
			}
		}
	}
	return nil
}

func (s *service) assertUniqueness(ctx context.Context, d *Deal, excludeID string) error {
	if d.PropertyID != "" && IsActivePipelineStatus(d.Status) {
		n, err := s.repo.CountActiveByProperty(ctx, d.PropertyID, excludeID)
		if err != nil {
			return err
		}
		if n > 0 {
			return errormap.New(409, "property already has an active deal", errormap.ErrConflict)
		}
	}
	if d.LeadID != "" && d.Status != StatusClosed && d.Status != StatusCancelled {
		n, err := s.repo.CountOpenByLead(ctx, d.LeadID, excludeID)
		if err != nil {
			return err
		}
		if n > 0 {
			return errormap.New(409, "lead already has an open deal", errormap.ErrConflict)
		}
	}
	return nil
}

func (s *service) applyStatusTimestamps(d *Deal, status string, now time.Time) {
	switch NormalizeStatus(status) {
	case StatusOpen:
		if d.AgreedAt == nil {
			d.AgreedAt = &now
		}
	case StatusClosed:
		d.ClosedAt = &now
		d.CancelledAt = nil
	case StatusCancelled:
		d.CancelledAt = &now
		d.ClosedAt = nil
	}
}

func (s *service) applySideEffects(ctx context.Context, d *Deal, prevStatus, newStatus, leadOutcome string) error {
	if d.PropertyID != "" {
		if err := s.syncPropertyStatus(ctx, d, prevStatus, newStatus); err != nil {
			return err
		}
	}
	if d.LeadID != "" {
		if err := s.syncLeadStatus(ctx, d, newStatus, leadOutcome); err != nil {
			return err
		}
		if err := s.markLeadConverted(ctx, d, newStatus); err != nil {
			return err
		}
	}
	return nil
}

func isDemandDealType(typ string) bool {
	switch typ {
	case TypeSale, TypePreSale, TypeRent:
		return true
	default:
		return false
	}
}

func (s *service) markLeadConverted(ctx context.Context, d *Deal, newStatus string) error {
	if s.leads == nil || d == nil || newStatus != StatusClosed {
		return nil
	}
	if !isDemandDealType(d.Type) || strings.TrimSpace(d.LeadID) == "" {
		return nil
	}
	return s.leads.SetConvertedDealIfEmpty(s.leadCtx(ctx), d.LeadID, d.ID)
}

func (s *service) syncPropertyStatus(ctx context.Context, d *Deal, prevStatus, newStatus string) error {
	prop, err := s.properties.GetByID(ctx, d.PropertyID)
	if err != nil {
		return err
	}
	var next *string
	switch NormalizeStatus(newStatus) {
	case StatusOpen:
		if prop.Status == property.StatusAvailable {
			v := property.StatusReserved
			next = &v
		}
	case StatusClosed:
		switch d.Type {
		case TypeSale, TypePreSale:
			v := property.StatusSold
			next = &v
		case TypeRent:
			v := property.StatusRented
			next = &v
		case TypeParticipation:
			v := property.StatusReserved
			next = &v
		}
	case StatusCancelled:
		if prop.Status == property.StatusReserved {
			// Only free if no other active deal remains.
			n, err := s.repo.CountActiveByProperty(ctx, d.PropertyID, d.ID)
			if err != nil {
				return err
			}
			if n == 0 {
				v := property.StatusAvailable
				next = &v
			}
		}
	}
	_ = prevStatus
	if next == nil || *next == prop.Status {
		return nil
	}
	if err := s.properties.SetStatusInternal(ctx, d.PropertyID, *next); err != nil {
		return err
	}
	switch *next {
	case property.StatusReserved, property.StatusSold, property.StatusRented:
		actor := strings.TrimSpace(requestctx.UserID(ctx))
		recips := append([]string{}, prop.ConsultantID)
		recips = append(recips, prop.FollowerIDs...)
		s.emit(ctx, notification.PropertyStatusChanged(actor, d.PropertyID, *next, recips))
	}
	return nil
}

func (s *service) syncLeadStatus(ctx context.Context, d *Deal, newStatus, leadOutcome string) error {
	ld, err := s.leads.GetByID(s.leadCtx(ctx), d.LeadID)
	if err != nil {
		return err
	}
	var stage *string
	switch NormalizeStatus(newStatus) {
	case StatusOpen:
		if ld.Stage == lead.StageNew || ld.Stage == lead.StageContacted || ld.Stage == lead.StageInterested {
			v := lead.StageNegotiation
			stage = &v
		}
	case StatusClosed:
		v := lead.StageClosed
		stage = &v
	case StatusCancelled:
		switch leadOutcome {
		case LeadOutcomeLost:
			v := lead.StageLost
			stage = &v
		case LeadOutcomeNegotiation:
			v := lead.StageNegotiation
			stage = &v
		}
	}
	if stage == nil {
		return nil
	}
	_, err = s.leads.Update(s.leadCtx(ctx), d.LeadID, lead.UpdateLeadRequest{Stage: stage})
	return err
}

func (s *service) fillClosedSnapshot(ctx context.Context, d *Deal) {
	snap := &ClosedSnapshot{
		AgreedPrice:    d.Financials.AgreedPrice,
		MortgageAmount: d.Financials.MortgageAmount,
		RentAmount:     d.Financials.RentAmount,
		PartyNames:     []string{},
	}
	if d.PropertyID != "" {
		if prop, err := s.properties.GetByID(ctx, d.PropertyID); err == nil {
			snap.PropertyCode = prop.Code
			snap.PropertyTitle = prop.Title
			snap.PropertyAddress = firstNonEmpty(prop.FullAddress, prop.Address)
		}
	}
	for _, p := range d.Parties {
		if cust, err := s.customers.GetByID(ctx, p.CustomerID); err == nil {
			snap.PartyNames = append(snap.PartyNames, cust.Name)
		}
	}
	d.ClosedSnapshot = snap
}

func (s *service) buildTitle(ctx context.Context, d *Deal) string {
	parts := []string{TypeLabel(d.Type)}
	if d.PropertyID != "" {
		if prop, err := s.properties.GetByID(ctx, d.PropertyID); err == nil {
			if prop.Title != "" {
				parts = append(parts, prop.Title)
			} else if prop.Code != "" {
				parts = append(parts, prop.Code)
			}
		}
	}
	demandID := primaryPartyID(d.Parties, DemandRolesForType(d.Type))
	if demandID != "" {
		if cust, err := s.customers.GetByID(ctx, demandID); err == nil && cust.Name != "" {
			parts = append(parts, cust.Name)
		}
	}
	return strings.Join(parts, " — ")
}

func (s *service) customerName(ctx context.Context, id string, cache map[string]string) string {
	if id == "" {
		return ""
	}
	if name, ok := cache[id]; ok {
		return name
	}
	cust, err := s.customers.GetByID(ctx, id)
	if err != nil {
		cache[id] = ""
		return ""
	}
	cache[id] = cust.Name
	return cust.Name
}

func primaryPartyID(parties []DealParty, roles []string) string {
	roleSet := map[string]struct{}{}
	for _, r := range roles {
		roleSet[r] = struct{}{}
	}
	var fallback string
	for _, p := range parties {
		if _, ok := roleSet[p.Role]; !ok {
			continue
		}
		if p.IsPrimary {
			return p.CustomerID
		}
		if fallback == "" {
			fallback = p.CustomerID
		}
	}
	return fallback
}

func leadIntentMatchesDealType(intent, dealType string) bool {
	switch intent {
	case lead.IntentBuy:
		return dealType == TypeSale || dealType == TypePreSale
	case lead.IntentRent:
		return dealType == TypeRent
	default:
		return false
	}
}

func nonNilStrings(in []string) []string {
	if in == nil {
		return []string{}
	}
	out := make([]string, 0, len(in))
	for _, s := range in {
		s = strings.TrimSpace(s)
		if s != "" {
			out = append(out, s)
		}
	}
	return out
}

func firstNonEmpty(values ...string) string {
	for _, v := range values {
		if strings.TrimSpace(v) != "" {
			return strings.TrimSpace(v)
		}
	}
	return ""
}

// dealStorageFolder is the MinIO/local prefix for deal files.
// Prefer human-readable deal Code (stored in Mongo); fall back to API id.
func dealStorageFolder(d *Deal) string {
	if d == nil {
		return ""
	}
	if code := strings.TrimSpace(d.Code); code != "" {
		if _, err := storage.SanitizeKeySegment(code); err == nil {
			return code
		}
	}
	id := strings.TrimSpace(d.ID)
	if _, err := storage.SanitizeKeySegment(id); err == nil {
		return id
	}
	return ""
}

func newDocID() (string, error) {
	b := make([]byte, 12)
	if _, err := rand.Read(b); err != nil {
		return "", fmt.Errorf("generate doc id: %w", err)
	}
	return hex.EncodeToString(b), nil
}
