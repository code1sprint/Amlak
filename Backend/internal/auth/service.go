package auth

import "context"

type Service interface {
	Login(ctx context.Context, req LoginRequest) (*TokenResponse, error)
	Register(ctx context.Context, req RegisterRequest) (*TokenResponse, error)
	Refresh(ctx context.Context, req RefreshRequest) (*TokenResponse, error)
	Logout(ctx context.Context, refreshToken string) error
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) Login(ctx context.Context, req LoginRequest) (*TokenResponse, error) {
	_ = ctx
	_ = req
	return &TokenResponse{}, nil
}

func (s *service) Register(ctx context.Context, req RegisterRequest) (*TokenResponse, error) {
	_ = ctx
	_ = req
	return &TokenResponse{}, nil
}

func (s *service) Refresh(ctx context.Context, req RefreshRequest) (*TokenResponse, error) {
	_ = ctx
	_ = req
	return &TokenResponse{}, nil
}

func (s *service) Logout(ctx context.Context, refreshToken string) error {
	_ = ctx
	_ = refreshToken
	return nil
}
