package user

import "context"

type Service interface {
	Create(ctx context.Context, req CreateUserRequest) (*UserResponse, error)
	GetByID(ctx context.Context, id string) (*UserResponse, error)
	Update(ctx context.Context, id string, req UpdateUserRequest) (*UserResponse, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, limit, offset int64) ([]*UserResponse, error)
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) Create(ctx context.Context, req CreateUserRequest) (*UserResponse, error) {
	_ = ctx
	_ = req
	return &UserResponse{}, nil
}

func (s *service) GetByID(ctx context.Context, id string) (*UserResponse, error) {
	_ = ctx
	_ = id
	return &UserResponse{}, nil
}

func (s *service) Update(ctx context.Context, id string, req UpdateUserRequest) (*UserResponse, error) {
	_ = ctx
	_ = id
	_ = req
	return &UserResponse{}, nil
}

func (s *service) Delete(ctx context.Context, id string) error {
	_ = ctx
	_ = id
	return nil
}

func (s *service) List(ctx context.Context, limit, offset int64) ([]*UserResponse, error) {
	_ = ctx
	_ = limit
	_ = offset
	return []*UserResponse{}, nil
}
