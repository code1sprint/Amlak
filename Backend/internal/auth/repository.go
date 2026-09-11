package auth

import "context"

type Repository interface {
	SaveSession(ctx context.Context, session *Session) error
	FindSessionByRefreshToken(ctx context.Context, refreshToken string) (*Session, error)
	DeleteSession(ctx context.Context, id string) error
}

// mongoRepository is a stub — wire Mongo implementation later.
type mongoRepository struct{}

func NewRepository() Repository {
	return &mongoRepository{}
}

func (r *mongoRepository) SaveSession(ctx context.Context, session *Session) error {
	_ = ctx
	_ = session
	return nil
}

func (r *mongoRepository) FindSessionByRefreshToken(ctx context.Context, refreshToken string) (*Session, error) {
	_ = ctx
	_ = refreshToken
	return nil, nil
}

func (r *mongoRepository) DeleteSession(ctx context.Context, id string) error {
	_ = ctx
	_ = id
	return nil
}
