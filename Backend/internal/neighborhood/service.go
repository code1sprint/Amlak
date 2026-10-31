package neighborhood

import (
	"context"
	"strings"

	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

type Service interface {
	EnsureIndexes(ctx context.Context) error
	List(ctx context.Context, city string) ([]string, error)
	Add(ctx context.Context, rawName, city, userID string) ([]string, error)
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	if s.repo == nil {
		return nil
	}
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) List(ctx context.Context, city string) ([]string, error) {
	if s.repo == nil {
		return []string{}, nil
	}
	items, err := s.repo.List(ctx, city)
	if err != nil {
		return nil, err
	}
	names := make([]string, 0, len(items))
	for _, item := range items {
		names = append(names, item.Name)
	}
	return names, nil
}

func (s *service) Add(ctx context.Context, rawName, city, userID string) ([]string, error) {
	rawName = strings.TrimSpace(rawName)
	if rawName == "" {
		return nil, errormap.New(400, "نام محله الزامی است", errormap.ErrValidation)
	}
	city = strings.TrimSpace(city)
	if city == "" {
		city = "اردبیل"
	}

	parts := lead.NormalizePreferredAreas([]string{rawName})
	if len(parts) == 0 {
		return nil, errormap.New(400, "نام محله نامعتبر است", errormap.ErrValidation)
	}

	var added []string
	for _, p := range parts {
		if s.repo != nil {
			_, err := s.repo.CreateIfNotExist(ctx, p, city, userID)
			if err != nil {
				return nil, err
			}
		}
		added = append(added, p)
	}
	return added, nil
}
