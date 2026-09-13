package lead

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

// CustomerChecker verifies a customer exists before linking a lead.
type CustomerChecker interface {
	GetByID(ctx context.Context, id string) (*customer.CustomerResponse, error)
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
}

func NewService(repo Repository, customers CustomerChecker) Service {
	return &service{repo: repo, customers: customers}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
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
	if cust.ContactRestricted {
		return nil, errormap.New(403, "owner contact is restricted", errormap.ErrForbidden)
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
		AssignedConsultantID: strings.TrimSpace(req.AssignedConsultantID),
		MatchedPropertyIDs:   []string{},
		CreatedAt:            now,
		UpdatedAt:            now,
		ClosedAt:             closedAt,
	}

	if err := s.repo.Create(ctx, l); err != nil {
		return nil, err
	}
	return ToResponse(l), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*LeadResponse, error) {
	l, err := s.repo.FindByID(ctx, id)
	if err != nil {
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
		l.AssignedConsultantID = strings.TrimSpace(*req.AssignedConsultantID)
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
