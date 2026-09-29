package lead

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/internal/permission"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/phone"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

// CustomerChecker verifies a customer exists before linking a lead.
type CustomerChecker interface {
	GetByID(ctx context.Context, id string) (*customer.CustomerResponse, error)
	// GetOwnerContact returns unredacted mobile for proof comparison only.
	GetOwnerContact(ctx context.Context, id string) (name, mobile, assignedConsultantID string, err error)
	// ClaimAssignedConsultant sets the customer assignee after a matching proof.
	ClaimAssignedConsultant(ctx context.Context, customerID, userID string) error
}

// PermissionChecker looks up module actions for the caller's role.
type PermissionChecker interface {
	HasPermission(ctx context.Context, role, module, action string) (bool, error)
}

type Service interface {
	Create(ctx context.Context, req CreateLeadRequest) (*LeadResponse, error)
	GetByID(ctx context.Context, id string) (*LeadResponse, error)
	Update(ctx context.Context, id string, req UpdateLeadRequest) (*LeadResponse, error)
	List(ctx context.Context, q ListLeadsQuery) (*PaginatedLeadsResponse, error)
	EnsureIndexes(ctx context.Context) error
}

type service struct {
	repo      Repository
	customers CustomerChecker
	perms     PermissionChecker
}

func NewService(repo Repository, customers CustomerChecker, perms PermissionChecker) Service {
	return &service{repo: repo, customers: customers, perms: perms}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) requireAccess(ctx context.Context, assignedConsultantID string) error {
	if requestctx.BypassOwnership(ctx) {
		return nil
	}
	viewerID := requestctx.UserID(ctx)
	viewerRole := requestctx.UserRole(ctx)
	if !CanViewLead(viewerID, viewerRole, assignedConsultantID) {
		return errLeadForbidden()
	}
	return nil
}

func (s *service) hasReassign(ctx context.Context) (bool, error) {
	if s.perms == nil {
		return false, nil
	}
	role := requestctx.UserRole(ctx)
	return s.perms.HasPermission(ctx, role, permission.ModuleLeads, permission.ActionReassign)
}

func (s *service) assertCanAssign(ctx context.Context, assigneeID string) error {
	assigneeID = strings.TrimSpace(assigneeID)
	viewerID := strings.TrimSpace(requestctx.UserID(ctx))
	viewerRole := requestctx.UserRole(ctx)
	if IsManagerRole(viewerRole) {
		return nil
	}
	if assigneeID == "" || assigneeID == viewerID {
		return nil
	}
	ok, err := s.hasReassign(ctx)
	if err != nil {
		return err
	}
	if !ok {
		return errLeadReassignForbidden()
	}
	return nil
}

func (s *service) Create(ctx context.Context, req CreateLeadRequest) (*LeadResponse, error) {
	customerID := strings.TrimSpace(req.CustomerID)
	cust, err := s.customers.GetByID(ctx, customerID)
	if err != nil {
		if err == errormap.ErrNotFound {
			return nil, errormap.New(400, "customer not found", errormap.ErrValidation)
		}
		return nil, err
	}
	// Restricted consultants must prove they know the mobile. A match claims the
	// customer for the logged-in user. Viewers who already see contact (assignee,
	// listing consultant, manager) keep the previous create path and do not claim.
	needsClaim := cust.ContactRestricted
	if needsClaim {
		_, storedMobile, _, err := s.customers.GetOwnerContact(ctx, customerID)
		if err != nil {
			if err == errormap.ErrNotFound {
				return nil, errormap.New(400, "customer not found", errormap.ErrValidation)
			}
			return nil, err
		}
		if err := verifyOwnerMobileProof(req.OwnerMobile, storedMobile); err != nil {
			return nil, err
		}
	}

	assignee := strings.TrimSpace(req.AssignedConsultantID)
	if assignee == "" {
		assignee = strings.TrimSpace(requestctx.UserID(ctx))
	}
	if err := s.assertCanAssign(ctx, assignee); err != nil {
		return nil, err
	}

	stage := strings.TrimSpace(req.Stage)
	if stage == "" {
		stage = StageNew
	}
	if !IsValidStage(stage) {
		return nil, errormap.New(400, "invalid stage", errormap.ErrValidation)
	}

	now := time.Now().UTC()
	propertyTypes := req.PropertyTypes
	if propertyTypes == nil {
		propertyTypes = []string{}
	}
	preferredAreas := req.PreferredAreas
	if preferredAreas == nil {
		preferredAreas = []string{}
	}

	var closedAt *time.Time
	if stage == StageClosed || stage == StageLost {
		closedAt = &now
	}

	l := &Lead{
		CustomerID:           customerID,
		Intent:               req.Intent,
		Stage:                stage,
		Source:               strings.TrimSpace(req.Source),
		BudgetMin:            req.BudgetMin,
		BudgetMax:            req.BudgetMax,
		MortgageMax:          req.MortgageMax,
		RentMax:              req.RentMax,
		PropertyTypes:        propertyTypes,
		PreferredAreas:       preferredAreas,
		AreaMin:              req.AreaMin,
		AreaMax:              req.AreaMax,
		RoomsMin:             req.RoomsMin,
		Notes:                strings.TrimSpace(req.Notes),
		AssignedConsultantID: assignee,
		MatchedPropertyIDs:   []string{},
		CreatedAt:            now,
		UpdatedAt:            now,
		ClosedAt:             closedAt,
	}

	if needsClaim {
		actor := strings.TrimSpace(requestctx.UserID(ctx))
		if err := s.customers.ClaimAssignedConsultant(ctx, customerID, actor); err != nil {
			return nil, err
		}
	}

	if err := s.repo.Create(ctx, l); err != nil {
		return nil, err
	}
	return ToResponse(l), nil
}

// verifyOwnerMobileProof requires the entered mobile to match the stored owner
// mobile after normalization. Does not include the real number in the error.
func verifyOwnerMobileProof(entered, stored string) error {
	entered = strings.TrimSpace(entered)
	if entered == "" {
		return errormap.New(400, "ownerMobile is required", errormap.ErrValidation)
	}
	enteredNorm, err := normalizeOptionalMobile(entered)
	if err != nil {
		return err
	}
	storedNorm := phone.NormalizeIranMobile(strings.TrimSpace(stored))
	if storedNorm == "" || enteredNorm != storedNorm {
		return errormap.New(400, "owner mobile does not match", errormap.ErrValidation)
	}
	return nil
}

func normalizeOptionalMobile(raw string) (string, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return "", nil
	}
	if !phone.IsValidIranMobile(raw) {
		return "", errormap.New(400, "invalid mobile number", errormap.ErrValidation)
	}
	return phone.NormalizeIranMobile(raw), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*LeadResponse, error) {
	l, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := s.requireAccess(ctx, l.AssignedConsultantID); err != nil {
		return nil, err
	}
	cust, err := s.customers.GetByID(ctx, l.CustomerID)
	if err != nil {
		return nil, err
	}
	if cust.ContactRestricted {
		return nil, errormap.New(403, "owner contact is restricted", errormap.ErrForbidden)
	}
	return ToResponse(l), nil
}

func (s *service) Update(ctx context.Context, id string, req UpdateLeadRequest) (*LeadResponse, error) {
	l, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := s.requireAccess(ctx, l.AssignedConsultantID); err != nil {
		return nil, err
	}
	cust, err := s.customers.GetByID(ctx, l.CustomerID)
	if err != nil {
		return nil, err
	}
	if cust.ContactRestricted {
		return nil, errormap.New(403, "owner contact is restricted", errormap.ErrForbidden)
	}

	if req.Intent != nil {
		l.Intent = *req.Intent
	}
	if req.Stage != nil {
		stage := *req.Stage
		if !IsValidStage(stage) {
			return nil, errormap.New(400, "invalid stage", errormap.ErrValidation)
		}
		l.Stage = stage
		now := time.Now().UTC()
		if stage == StageClosed || stage == StageLost {
			l.ClosedAt = &now
		} else {
			l.ClosedAt = nil
		}
	}
	if req.Source != nil {
		l.Source = strings.TrimSpace(*req.Source)
	}
	if req.BudgetMin != nil {
		l.BudgetMin = req.BudgetMin
	}
	if req.BudgetMax != nil {
		l.BudgetMax = req.BudgetMax
	}
	if req.MortgageMax != nil {
		l.MortgageMax = req.MortgageMax
	}
	if req.RentMax != nil {
		l.RentMax = req.RentMax
	}
	if req.PropertyTypes != nil {
		l.PropertyTypes = req.PropertyTypes
	}
	if req.PreferredAreas != nil {
		l.PreferredAreas = req.PreferredAreas
	}
	if req.AreaMin != nil {
		l.AreaMin = req.AreaMin
	}
	if req.AreaMax != nil {
		l.AreaMax = req.AreaMax
	}
	if req.RoomsMin != nil {
		l.RoomsMin = req.RoomsMin
	}
	if req.Notes != nil {
		l.Notes = strings.TrimSpace(*req.Notes)
	}
	if req.AssignedConsultantID != nil {
		next := strings.TrimSpace(*req.AssignedConsultantID)
		if next != l.AssignedConsultantID {
			ok, err := s.hasReassign(ctx)
			if err != nil {
				return nil, err
			}
			if !ok {
				return nil, errLeadReassignForbidden()
			}
			l.AssignedConsultantID = next
		}
	}
	if req.MatchedPropertyIDs != nil {
		l.MatchedPropertyIDs = req.MatchedPropertyIDs
	}

	if err := s.repo.Update(ctx, l); err != nil {
		return nil, err
	}
	return ToResponse(l), nil
}

func (s *service) List(ctx context.Context, q ListLeadsQuery) (*PaginatedLeadsResponse, error) {
	if q.Intent != "" && !IsValidIntent(q.Intent) {
		return nil, errormap.New(400, "invalid intent filter", errormap.ErrValidation)
	}
	if q.Stage != "" && !IsValidStage(q.Stage) {
		return nil, errormap.New(400, "invalid stage filter", errormap.ErrValidation)
	}

	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 10
	}

	viewerID := requestctx.UserID(ctx)
	viewerRole := requestctx.UserRole(ctx)
	if !IsManagerRole(viewerRole) {
		// Force own-scope; ignore client attempts to view other consultants.
		q.AssignedConsultantID = strings.TrimSpace(viewerID)
	}

	if strings.TrimSpace(q.CustomerID) != "" {
		cust, err := s.customers.GetByID(ctx, q.CustomerID)
		if err != nil {
			return nil, err
		}
		if cust.ContactRestricted {
			return &PaginatedLeadsResponse{
				Data:       []*LeadResponse{},
				Pagination: BuildPagination(page, limit, 0),
			}, nil
		}
	}

	items, total, err := s.repo.List(ctx, q)
	if err != nil {
		return nil, err
	}
	return &PaginatedLeadsResponse{
		Data:       ToResponseList(items),
		Pagination: BuildPagination(page, limit, total),
	}, nil
}
