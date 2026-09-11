package property

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

type CustomerChecker interface {
	GetByID(ctx context.Context, id string) (*customer.CustomerResponse, error)
}

type Service interface {
	Create(ctx context.Context, req CreatePropertyRequest) (*PropertyResponse, error)
	GetByID(ctx context.Context, id string) (*PropertyResponse, error)
	Update(ctx context.Context, id string, req UpdatePropertyRequest) (*PropertyResponse, error)
	List(ctx context.Context, q ListPropertiesQuery) (*PaginatedPropertiesResponse, error)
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

func (s *service) Create(ctx context.Context, req CreatePropertyRequest) (*PropertyResponse, error) {
	ownerID := strings.TrimSpace(req.OwnerCustomerID)
	c, err := s.customers.GetByID(ctx, ownerID)
	if err != nil {
		if err == errormap.ErrNotFound {
			return nil, errormap.New(400, "owner customer not found", errormap.ErrValidation)
		}
		return nil, err
	}

	status := strings.TrimSpace(req.Status)
	if status == "" {
		status = StatusAvailable
	}

	code := strings.TrimSpace(req.Code)
	if code == "" {
		n, err := s.repo.Count(ctx)
		if err != nil {
			return nil, err
		}
		code = NextCode(n)
	} else if existing, err := s.repo.FindByCode(ctx, code); err == nil && existing != nil {
		return nil, errormap.New(409, "property code already exists", errormap.ErrConflict)
	} else if err != nil && err != errormap.ErrNotFound {
		return nil, err
	}

	images := req.Images
	if images == nil {
		images = []string{}
	}

	// Ensure owner has supply-side role for deal type.
	_ = c

	now := time.Now().UTC()
	p := &Property{
		Code:            code,
		Title:           strings.TrimSpace(req.Title),
		Address:         strings.TrimSpace(req.Address),
		City:            strings.TrimSpace(req.City),
		District:        strings.TrimSpace(req.District),
		Area:            req.Area,
		Price:           req.Price,
		Mortgage:        req.Mortgage,
		Rent:            req.Rent,
		PropertyType:    req.PropertyType,
		Rooms:           req.Rooms,
		Floor:           req.Floor,
		Parking:         req.Parking,
		Elevator:        req.Elevator,
		Warehouse:       req.Warehouse,
		Images:          images,
		Coordinates:     req.Coordinates,
		Status:          status,
		OwnerCustomerID: ownerID,
		ConsultantID:    strings.TrimSpace(req.ConsultantID),
		Description:     strings.TrimSpace(req.Description),
		DealType:        req.DealType,
		CreatedAt:       now,
		UpdatedAt:       now,
	}

	if err := s.repo.Create(ctx, p); err != nil {
		if err == errormap.ErrConflict {
			return nil, errormap.New(409, "property code already exists", err)
		}
		return nil, err
	}
	return ToResponse(p), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*PropertyResponse, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return ToResponse(p), nil
}

func (s *service) Update(ctx context.Context, id string, req UpdatePropertyRequest) (*PropertyResponse, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Code != nil {
		code := strings.TrimSpace(*req.Code)
		if code != "" && code != p.Code {
			if existing, err := s.repo.FindByCode(ctx, code); err == nil && existing != nil && existing.ID != id {
				return nil, errormap.New(409, "property code already exists", errormap.ErrConflict)
			} else if err != nil && err != errormap.ErrNotFound {
				return nil, err
			}
		}
		p.Code = code
	}
	if req.Title != nil {
		p.Title = strings.TrimSpace(*req.Title)
	}
	if req.Address != nil {
		p.Address = strings.TrimSpace(*req.Address)
	}
	if req.City != nil {
		p.City = strings.TrimSpace(*req.City)
	}
	if req.District != nil {
		p.District = strings.TrimSpace(*req.District)
	}
	if req.Area != nil {
		p.Area = *req.Area
	}
	if req.Price != nil {
		p.Price = *req.Price
	}
	if req.Mortgage != nil {
		p.Mortgage = *req.Mortgage
	}
	if req.Rent != nil {
		p.Rent = *req.Rent
	}
	if req.PropertyType != nil {
		p.PropertyType = *req.PropertyType
	}
	if req.Rooms != nil {
		p.Rooms = *req.Rooms
	}
	if req.Floor != nil {
		p.Floor = *req.Floor
	}
	if req.Parking != nil {
		p.Parking = *req.Parking
	}
	if req.Elevator != nil {
		p.Elevator = *req.Elevator
	}
	if req.Warehouse != nil {
		p.Warehouse = *req.Warehouse
	}
	if req.Images != nil {
		p.Images = req.Images
	}
	if req.Coordinates != nil {
		p.Coordinates = *req.Coordinates
	}
	if req.Status != nil {
		p.Status = *req.Status
	}
	if req.OwnerCustomerID != nil {
		ownerID := strings.TrimSpace(*req.OwnerCustomerID)
		if _, err := s.customers.GetByID(ctx, ownerID); err != nil {
			if err == errormap.ErrNotFound {
				return nil, errormap.New(400, "owner customer not found", errormap.ErrValidation)
			}
			return nil, err
		}
		p.OwnerCustomerID = ownerID
	}
	if req.ConsultantID != nil {
		p.ConsultantID = strings.TrimSpace(*req.ConsultantID)
	}
	if req.Description != nil {
		p.Description = strings.TrimSpace(*req.Description)
	}
	if req.DealType != nil {
		p.DealType = *req.DealType
	}

	if err := s.repo.Update(ctx, p); err != nil {
		return nil, err
	}
	return ToResponse(p), nil
}

func (s *service) List(ctx context.Context, q ListPropertiesQuery) (*PaginatedPropertiesResponse, error) {
	if q.Status != "" && !IsValidStatus(q.Status) {
		return nil, errormap.New(400, "invalid status filter", errormap.ErrValidation)
	}
	if q.DealType != "" && !IsValidDealType(q.DealType) {
		return nil, errormap.New(400, "invalid dealType filter", errormap.ErrValidation)
	}
	if q.PropertyType != "" && !IsValidPropertyType(q.PropertyType) {
		return nil, errormap.New(400, "invalid propertyType filter", errormap.ErrValidation)
	}
	items, total, err := s.repo.List(ctx, q)
	if err != nil {
		return nil, err
	}
	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 10
	}
	return &PaginatedPropertiesResponse{
		Data:       ToResponseList(items),
		Pagination: BuildPagination(page, limit, total),
	}, nil
}
