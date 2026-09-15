package permission

import (
	"context"
	"slices"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Service interface {
	List(ctx context.Context) ([]*PermissionResponse, error)
	ListByRole(ctx context.Context, role string) ([]*PermissionResponse, error)
	Me(ctx context.Context) ([]*PermissionResponse, error)
	Toggle(ctx context.Context, req TogglePermissionRequest) (*PermissionResponse, error)
	ResetRole(ctx context.Context, role string) ([]*PermissionResponse, error)
	HasPermission(ctx context.Context, role, module, action string) (bool, error)
	EnsureIndexes(ctx context.Context) error
	SeedIfEmpty(ctx context.Context, items []*Permission) error
	// EnsureMissing upserts role×module rows that do not exist yet (does not overwrite).
	EnsureMissing(ctx context.Context, items []*Permission) error
	// EnsureActions adds the given action to role×module rows when missing (additive only).
	EnsureActions(ctx context.Context, role, module, action string) error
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

func (s *service) SeedIfEmpty(ctx context.Context, items []*Permission) error {
	count, err := s.repo.Count(ctx)
	if err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	for _, item := range items {
		if err := s.repo.Upsert(ctx, item); err != nil {
			return err
		}
	}
	return nil
}

func (s *service) EnsureMissing(ctx context.Context, items []*Permission) error {
	for _, item := range items {
		_, err := s.repo.FindByRoleModule(ctx, item.Role, item.Module)
		if err == errormap.ErrNotFound {
			if err := s.repo.Upsert(ctx, item); err != nil {
				return err
			}
			continue
		}
		if err != nil {
			return err
		}
	}
	return nil
}

func (s *service) EnsureActions(ctx context.Context, role, module, action string) error {
	if !IsValidModule(module) || !IsValidAction(action) || !user.IsValidRole(role) {
		return errormap.ErrValidation
	}
	p, err := s.repo.FindByRoleModule(ctx, role, module)
	if err == errormap.ErrNotFound {
		return s.repo.Upsert(ctx, &Permission{
			Role:    role,
			Module:  module,
			Actions: []string{action},
		})
	}
	if err != nil {
		return err
	}
	if slices.Contains(p.Actions, action) {
		return nil
	}
	p.Actions = append(CloneActions(p.Actions), action)
	return s.repo.Upsert(ctx, p)
}

func (s *service) List(ctx context.Context) ([]*PermissionResponse, error) {
	items, err := s.repo.List(ctx)
	if err != nil {
		return nil, err
	}
	return ToResponseList(items), nil
}

func (s *service) ListByRole(ctx context.Context, role string) ([]*PermissionResponse, error) {
	if !user.IsValidRole(role) {
		return nil, errormap.ErrValidation
	}
	items, err := s.repo.ListByRole(ctx, role)
	if err != nil {
		return nil, err
	}
	return ToResponseList(items), nil
}

func (s *service) Me(ctx context.Context) ([]*PermissionResponse, error) {
	role := requestctx.UserRole(ctx)
	if role == "" {
		return nil, errormap.ErrUnauthorized
	}
	return s.ListByRole(ctx, role)
}

func (s *service) Toggle(ctx context.Context, req TogglePermissionRequest) (*PermissionResponse, error) {
	if requestctx.UserRole(ctx) != user.RoleSuperAdmin {
		return nil, errormap.New(403, "only SUPER_ADMIN can modify permissions", errormap.ErrForbidden)
	}
	if req.Role == user.RoleSuperAdmin {
		return nil, errormap.New(403, "SUPER_ADMIN permissions cannot be modified", errormap.ErrForbidden)
	}

	p, err := s.repo.FindByRoleModule(ctx, req.Role, req.Module)
	if err == errormap.ErrNotFound {
		p = &Permission{
			Role:    req.Role,
			Module:  req.Module,
			Actions: []string{},
		}
	} else if err != nil {
		return nil, err
	}

	actions := CloneActions(p.Actions)
	idx := slices.Index(actions, req.Action)
	if req.Enabled {
		if idx < 0 {
			actions = append(actions, req.Action)
		}
	} else if idx >= 0 {
		actions = append(actions[:idx], actions[idx+1:]...)
	}
	p.Actions = actions
	p.UpdatedBy = requestctx.UserID(ctx)

	if err := s.repo.Upsert(ctx, p); err != nil {
		return nil, err
	}
	return ToResponse(p), nil
}

func (s *service) ResetRole(ctx context.Context, role string) ([]*PermissionResponse, error) {
	if requestctx.UserRole(ctx) != user.RoleSuperAdmin {
		return nil, errormap.New(403, "only SUPER_ADMIN can modify permissions", errormap.ErrForbidden)
	}
	if !user.IsValidRole(role) {
		return nil, errormap.ErrValidation
	}
	if role == user.RoleSuperAdmin {
		return nil, errormap.New(403, "SUPER_ADMIN permissions cannot be modified", errormap.ErrForbidden)
	}

	callerID := requestctx.UserID(ctx)
	items := make([]*Permission, 0, len(AllModules))
	for _, mod := range AllModules {
		actions := []string{}
		// Non-SUPER_ADMIN reset clears all actions (matches frontend mock behavior).
		items = append(items, &Permission{
			Role:      role,
			Module:    mod,
			Actions:   actions,
			UpdatedBy: callerID,
		})
	}
	if err := s.repo.ReplaceRole(ctx, role, items); err != nil {
		return nil, err
	}
	return ToResponseList(items), nil
}

func (s *service) HasPermission(ctx context.Context, role, module, action string) (bool, error) {
	if role == user.RoleSuperAdmin {
		return true, nil
	}
	p, err := s.repo.FindByRoleModule(ctx, role, module)
	if err == errormap.ErrNotFound {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return slices.Contains(p.Actions, action), nil
}
