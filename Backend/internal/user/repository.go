package user

import "context"

type Repository interface {
	Create(ctx context.Context, u *User) error
	FindByID(ctx context.Context, id string) (*User, error)
	FindByEmail(ctx context.Context, email string) (*User, error)
	Update(ctx context.Context, u *User) error
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, limit, offset int64) ([]*User, error)
}

type mongoRepository struct{}

func NewRepository() Repository {
	return &mongoRepository{}
}

func (r *mongoRepository) Create(ctx context.Context, u *User) error {
	_ = ctx
	_ = u
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*User, error) {
	_ = ctx
	_ = id
	return nil, nil
}

func (r *mongoRepository) FindByEmail(ctx context.Context, email string) (*User, error) {
	_ = ctx
	_ = email
	return nil, nil
}

func (r *mongoRepository) Update(ctx context.Context, u *User) error {
	_ = ctx
	_ = u
	return nil
}

func (r *mongoRepository) Delete(ctx context.Context, id string) error {
	_ = ctx
	_ = id
	return nil
}

func (r *mongoRepository) List(ctx context.Context, limit, offset int64) ([]*User, error) {
	_ = ctx
	_ = limit
	_ = offset
	return nil, nil
}
