package user

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"golang.org/x/crypto/bcrypt"
)

type Service interface {
	Create(ctx context.Context, req CreateUserRequest) (*UserResponse, error)
	GetByID(ctx context.Context, id string) (*UserResponse, error)
	Update(ctx context.Context, id string, req UpdateUserRequest) (*UserResponse, error)
	UpdateStatus(ctx context.Context, id string, isActive bool) (*UserResponse, error)
	List(ctx context.Context, q ListUsersQuery) (*PaginatedUsersResponse, error)
	ListActive(ctx context.Context) ([]*UserResponse, error)
	// Used by auth package
	FindEntityByEmail(ctx context.Context, email string) (*User, error)
	FindEntityByID(ctx context.Context, id string) (*User, error)
	VerifyPassword(u *User, password string) bool
	EnsureIndexes(ctx context.Context) error
	SeedIfEmpty(ctx context.Context, users []*User) error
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

func (s *service) SeedIfEmpty(ctx context.Context, users []*User) error {
	existing, total, err := s.repo.List(ctx, ListUsersQuery{Page: 1, Limit: 1})
	if err != nil {
		return err
	}
	_ = existing
	if total > 0 {
		return nil
	}
	for _, u := range users {
		if err := s.repo.Create(ctx, u); err != nil {
			return err
		}
	}
	return nil
}

func (s *service) Create(ctx context.Context, req CreateUserRequest) (*UserResponse, error) {
	email := strings.ToLower(strings.TrimSpace(req.Email))
	if _, err := s.repo.FindByEmail(ctx, email); err == nil {
		return nil, errormap.New(409, "email already exists", errormap.ErrConflict)
	} else if err != errormap.ErrNotFound {
		return nil, err
	}

	callerRole := requestctx.UserRole(ctx)
	if req.Role == RoleSuperAdmin && callerRole != RoleSuperAdmin {
		return nil, errormap.New(403, "only SUPER_ADMIN can create SUPER_ADMIN users", errormap.ErrForbidden)
	}

	hash, err := hashPassword(req.Password)
	if err != nil {
		return nil, err
	}

	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	now := time.Now().UTC()
	u := &User{
		Name:         strings.TrimSpace(req.Name),
		Email:        email,
		PasswordHash: hash,
		Phone:        strings.TrimSpace(req.Phone),
		Role:         req.Role,
		Avatar:       req.Avatar,
		Department:   strings.TrimSpace(req.Department),
		IsActive:     isActive,
		CreatedAt:    now,
		UpdatedAt:    now,
	}

	if err := s.repo.Create(ctx, u); err != nil {
		if err == errormap.ErrConflict {
			return nil, errormap.New(409, "email already exists", err)
		}
		return nil, err
	}
	return ToResponse(u), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*UserResponse, error) {
	u, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return ToResponse(u), nil
}

func (s *service) Update(ctx context.Context, id string, req UpdateUserRequest) (*UserResponse, error) {
	u, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	callerID := requestctx.UserID(ctx)
	callerRole := requestctx.UserRole(ctx)

	if req.Email != nil {
		email := strings.ToLower(strings.TrimSpace(*req.Email))
		if email != u.Email {
			if existing, err := s.repo.FindByEmail(ctx, email); err == nil && existing.ID != u.ID {
				return nil, errormap.New(409, "email already exists", errormap.ErrConflict)
			} else if err != nil && err != errormap.ErrNotFound {
				return nil, err
			}
			u.Email = email
		}
	}
	if req.Name != nil {
		u.Name = strings.TrimSpace(*req.Name)
	}
	if req.Phone != nil {
		u.Phone = strings.TrimSpace(*req.Phone)
	}
	if req.Avatar != nil {
		u.Avatar = *req.Avatar
	}
	if req.Department != nil {
		u.Department = strings.TrimSpace(*req.Department)
	}
	if req.Password != nil && *req.Password != "" {
		hash, err := hashPassword(*req.Password)
		if err != nil {
			return nil, err
		}
		u.PasswordHash = hash
	}

	if req.Role != nil && *req.Role != u.Role {
		if err := s.validateRoleChange(ctx, callerRole, u, *req.Role); err != nil {
			return nil, err
		}
		u.Role = *req.Role
	}

	if req.IsActive != nil && *req.IsActive != u.IsActive {
		if err := s.validateStatusChange(ctx, callerID, u, *req.IsActive); err != nil {
			return nil, err
		}
		u.IsActive = *req.IsActive
	}

	if err := s.repo.Update(ctx, u); err != nil {
		return nil, err
	}
	return ToResponse(u), nil
}

func (s *service) UpdateStatus(ctx context.Context, id string, isActive bool) (*UserResponse, error) {
	u, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if u.IsActive == isActive {
		return ToResponse(u), nil
	}
	if err := s.validateStatusChange(ctx, requestctx.UserID(ctx), u, isActive); err != nil {
		return nil, err
	}
	u.IsActive = isActive
	if err := s.repo.Update(ctx, u); err != nil {
		return nil, err
	}
	return ToResponse(u), nil
}

func (s *service) List(ctx context.Context, q ListUsersQuery) (*PaginatedUsersResponse, error) {
	if q.Page < 1 {
		q.Page = 1
	}
	if q.Limit < 1 {
		q.Limit = 10
	}
	users, total, err := s.repo.List(ctx, q)
	if err != nil {
		return nil, err
	}
	return &PaginatedUsersResponse{
		Data:       ToResponseList(users),
		Pagination: BuildPagination(q.Page, q.Limit, total),
	}, nil
}

func (s *service) ListActive(ctx context.Context) ([]*UserResponse, error) {
	active := true
	users, _, err := s.repo.List(ctx, ListUsersQuery{
		Page:      1,
		Limit:     100,
		SortBy:    "name",
		SortOrder: "asc",
		IsActive:  &active,
	})
	if err != nil {
		return nil, err
	}
	return ToResponseList(users), nil
}

func (s *service) FindEntityByEmail(ctx context.Context, email string) (*User, error) {
	return s.repo.FindByEmail(ctx, email)
}

func (s *service) FindEntityByID(ctx context.Context, id string) (*User, error) {
	return s.repo.FindByID(ctx, id)
}

func (s *service) VerifyPassword(u *User, password string) bool {
	if u == nil {
		return false
	}
	return bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(password)) == nil
}

func (s *service) validateRoleChange(ctx context.Context, callerRole string, target *User, newRole string) error {
	if !IsValidRole(newRole) {
		return errormap.ErrValidation
	}
	if newRole == RoleSuperAdmin && callerRole != RoleSuperAdmin {
		return errormap.New(403, "only SUPER_ADMIN can assign SUPER_ADMIN role", errormap.ErrForbidden)
	}
	if target.Role == RoleSuperAdmin && newRole != RoleSuperAdmin {
		count, err := s.repo.CountByRole(ctx, RoleSuperAdmin, true)
		if err != nil {
			return err
		}
		if count <= 1 && target.IsActive {
			return errormap.New(403, "cannot demote the last active SUPER_ADMIN", errormap.ErrForbidden)
		}
	}
	return nil
}

func (s *service) validateStatusChange(ctx context.Context, callerID string, target *User, isActive bool) error {
	if callerID != "" && callerID == target.ID && !isActive {
		return errormap.New(403, "cannot deactivate your own account", errormap.ErrForbidden)
	}
	if target.Role == RoleSuperAdmin && !isActive {
		count, err := s.repo.CountByRole(ctx, RoleSuperAdmin, true)
		if err != nil {
			return err
		}
		if count <= 1 {
			return errormap.New(403, "cannot deactivate the last active SUPER_ADMIN", errormap.ErrForbidden)
		}
	}
	return nil
}

func hashPassword(password string) (string, error) {
	b, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return "", err
	}
	return string(b), nil
}

// HashPassword exposes hashing for seed tooling.
func HashPassword(password string) (string, error) {
	return hashPassword(password)
}
