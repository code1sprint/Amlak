package aiusage

import (
	"context"
	"encoding/json"
	"net/http"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Service interface {
	GetCredit(ctx context.Context, refresh bool) (json.RawMessage, error)
	GetSummary(ctx context.Context, q SummaryQuery) (json.RawMessage, error)
	GetTransactions(ctx context.Context, q TransactionsQuery) (json.RawMessage, error)
}

type service struct {
	client *Client
}

func NewService(client *Client) Service {
	return &service{client: client}
}

func (s *service) checkAccess(ctx context.Context) error {
	role := requestctx.UserRole(ctx)
	if role != user.RoleSuperAdmin {
		return errormap.New(http.StatusForbidden, "تنها سوپرادمین به گزارش مصرف هوش مصنوعی دسترسی دارد", errormap.ErrForbidden)
	}
	return nil
}

func (s *service) GetCredit(ctx context.Context, refresh bool) (json.RawMessage, error) {
	if err := s.checkAccess(ctx); err != nil {
		return nil, err
	}
	if s.client == nil {
		return nil, errormap.New(http.StatusServiceUnavailable, "سرویس هوش مصنوعی پیکربندی نشده است", errormap.ErrInternal)
	}
	res, err := s.client.GetCredit(ctx, refresh)
	if err != nil {
		return nil, errormap.New(http.StatusBadGateway, err.Error(), errormap.ErrInternal)
	}
	return res, nil
}

func (s *service) GetSummary(ctx context.Context, q SummaryQuery) (json.RawMessage, error) {
	if err := s.checkAccess(ctx); err != nil {
		return nil, err
	}
	if s.client == nil {
		return nil, errormap.New(http.StatusServiceUnavailable, "سرویس هوش مصنوعی پیکربندی نشده است", errormap.ErrInternal)
	}
	res, err := s.client.GetSummary(ctx, q)
	if err != nil {
		return nil, errormap.New(http.StatusBadGateway, err.Error(), errormap.ErrInternal)
	}
	return res, nil
}

func (s *service) GetTransactions(ctx context.Context, q TransactionsQuery) (json.RawMessage, error) {
	if err := s.checkAccess(ctx); err != nil {
		return nil, err
	}
	if s.client == nil {
		return nil, errormap.New(http.StatusServiceUnavailable, "سرویس هوش مصنوعی پیکربندی نشده است", errormap.ErrInternal)
	}
	res, err := s.client.GetTransactions(ctx, q)
	if err != nil {
		return nil, errormap.New(http.StatusBadGateway, err.Error(), errormap.ErrInternal)
	}
	return res, nil
}
