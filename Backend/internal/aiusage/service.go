package aiusage

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Service interface {
	GetCredit(ctx context.Context, refresh bool) (json.RawMessage, error)
	GetSummary(ctx context.Context, q SummaryQuery) (json.RawMessage, error)
	GetTransactions(ctx context.Context, q TransactionsQuery) (json.RawMessage, error)
	GetSettings(ctx context.Context) (*SettingsResponse, error)
	UpdateSettings(ctx context.Context, req UpdateSettingsRequest) (*SettingsResponse, error)
	ResolveAPIKey(ctx context.Context) string
}

type service struct {
	client    *Client
	repo      SettingsRepository
	envAPIKey string
}

func NewService(client *Client) Service {
	return NewServiceWithSettings(client, nil, "")
}

func NewServiceWithSettings(client *Client, repo SettingsRepository, envAPIKey string) Service {
	return &service{
		client:    client,
		repo:      repo,
		envAPIKey: strings.TrimSpace(envAPIKey),
	}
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

func (s *service) ResolveAPIKey(ctx context.Context) string {
	if s.repo != nil {
		if st, err := s.repo.Get(ctx); err == nil && st != nil {
			if k := strings.TrimSpace(st.APIKey); k != "" {
				return k
			}
		}
	}
	return s.envAPIKey
}

func (s *service) toSettingsResponse(st *Settings) *SettingsResponse {
	panelKey := ""
	if st != nil {
		panelKey = strings.TrimSpace(st.APIKey)
	}
	effective := panelKey
	if effective == "" {
		effective = s.envAPIKey
	}
	return &SettingsResponse{
		APIKeyConfigured: effective != "",
		APIKeyMasked:     MaskAPIKey(effective),
		APIKeyFromPanel:  panelKey != "",
	}
}

func (s *service) GetSettings(ctx context.Context) (*SettingsResponse, error) {
	if err := s.checkAccess(ctx); err != nil {
		return nil, err
	}
	var st *Settings
	if s.repo != nil {
		var err error
		st, err = s.repo.Get(ctx)
		if err != nil {
			return nil, errormap.New(http.StatusInternalServerError, "خطا در خواندن تنظیمات هوش مصنوعی", errormap.ErrInternal)
		}
	}
	return s.toSettingsResponse(st), nil
}

func (s *service) UpdateSettings(ctx context.Context, req UpdateSettingsRequest) (*SettingsResponse, error) {
	if err := s.checkAccess(ctx); err != nil {
		return nil, err
	}
	if s.repo == nil {
		return nil, errormap.New(http.StatusServiceUnavailable, "دیتابیس تنظیمات در دسترس نیست", errormap.ErrInternal)
	}

	st, err := s.repo.Get(ctx)
	if err != nil {
		return nil, errormap.New(http.StatusInternalServerError, "خطا در خواندن تنظیمات هوش مصنوعی", errormap.ErrInternal)
	}
	if st == nil {
		st = &Settings{Key: SettingsKey}
	}

	if req.ClearAPIKey != nil && *req.ClearAPIKey {
		st.APIKey = ""
	} else if req.APIKey != nil {
		if trimmed := strings.TrimSpace(*req.APIKey); trimmed != "" {
			st.APIKey = trimmed
		}
	}

	if err := s.repo.Upsert(ctx, st); err != nil {
		return nil, errormap.New(http.StatusInternalServerError, "خطا در ذخیره تنظیمات هوش مصنوعی", errormap.ErrInternal)
	}
	return s.toSettingsResponse(st), nil
}
