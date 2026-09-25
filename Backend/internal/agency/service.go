package agency

import (
	"context"
	"io"
	"regexp"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/imageproc"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"github.com/soheil/amlak/backend/pkg/storage"
)

var hexColorRe = regexp.MustCompile(`^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$`)

type Service interface {
	Get(ctx context.Context) (*AgencyResponse, error)
	Update(ctx context.Context, req UpdateAgencyRequest) (*AgencyResponse, error)
	UploadLogo(ctx context.Context, variant string, contentType string, r io.Reader) (*AgencyResponse, error)
	UploadFavicon(ctx context.Context, contentType string, r io.Reader) (*AgencyResponse, error)
	EnsureIndexes(ctx context.Context) error
	EnsureDefault(ctx context.Context) error
	SetActivityRecorder(r ActivityRecorder)
}

type service struct {
	repo  Repository
	store storage.Store
	alog  ActivityRecorder
}

func NewService(repo Repository, store storage.Store) Service {
	return &service{repo: repo, store: store}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) EnsureDefault(ctx context.Context) error {
	_, err := s.repo.Get(ctx)
	if err == nil {
		return nil
	}
	if err != errormap.ErrNotFound {
		return err
	}
	def := DefaultPaliz()
	return s.repo.Upsert(ctx, def)
}

func (s *service) Get(ctx context.Context) (*AgencyResponse, error) {
	a, err := s.getOrDefault(ctx)
	if err != nil {
		return nil, err
	}
	return ToResponse(a), nil
}

func (s *service) getOrDefault(ctx context.Context) (*Agency, error) {
	a, err := s.repo.Get(ctx)
	if err == nil {
		normalizeFavicon(a)
		return a, nil
	}
	def := DefaultPaliz()
	if err != errormap.ErrNotFound {
		// Mongo unavailable — still serve defaults in-memory.
		return def, nil
	}
	if upsertErr := s.repo.Upsert(ctx, def); upsertErr != nil {
		return def, nil
	}
	return def, nil
}

func normalizeFavicon(a *Agency) {
	if a == nil {
		return
	}
	const defaultFavicon = "/favicon-dark-32.ico"
	favicon := strings.TrimSpace(a.FaviconURL)
	switch {
	case favicon == "/favicon.svg",
		favicon == "/favicon-dark-32.png",
		favicon == "/favicon-32.png":
		a.FaviconURL = defaultFavicon
	case favicon == "":
		if logo := strings.TrimSpace(a.LogoDarkURL); logo != "" && logo != "/favicon.svg" {
			a.FaviconURL = logo
		} else {
			a.FaviconURL = defaultFavicon
		}
	case strings.HasPrefix(favicon, "/favicon-") && strings.HasSuffix(favicon, ".png"):
		a.FaviconURL = strings.TrimSuffix(favicon, ".png") + ".ico"
	}
	apple := strings.TrimSpace(a.FaviconAppleURL)
	if apple == "" || apple == "/favicon.svg" {
		a.FaviconAppleURL = "/apple-touch-icon.png"
	}
}

func (s *service) Update(ctx context.Context, req UpdateAgencyRequest) (*AgencyResponse, error) {
	a, err := s.getOrDefault(ctx)
	if err != nil {
		return nil, err
	}

	if req.Name != nil {
		a.Name = strings.TrimSpace(*req.Name)
		if a.Name == "" {
			return nil, errormap.New(400, "name is required", errormap.ErrValidation)
		}
	}
	if req.ShortName != nil {
		a.ShortName = strings.TrimSpace(*req.ShortName)
	}
	if req.EnglishName != nil {
		a.EnglishName = strings.TrimSpace(*req.EnglishName)
	}
	if req.Suffix != nil {
		a.Suffix = strings.TrimSpace(*req.Suffix)
	}
	if req.Tagline != nil {
		a.Tagline = strings.TrimSpace(*req.Tagline)
	}
	if req.LogoLightURL != nil {
		a.LogoLightURL = strings.TrimSpace(*req.LogoLightURL)
	}
	if req.LogoDarkURL != nil {
		a.LogoDarkURL = strings.TrimSpace(*req.LogoDarkURL)
	}
	if req.PrimaryColor != nil {
		color := strings.TrimSpace(*req.PrimaryColor)
		if color != "" && !hexColorRe.MatchString(color) {
			return nil, errormap.New(400, "primaryColor must be a hex color (e.g. #480010)", errormap.ErrValidation)
		}
		a.PrimaryColor = color
	}
	if req.Phone != nil {
		a.Phone = strings.TrimSpace(*req.Phone)
	}
	if req.Mobile != nil {
		a.Mobile = strings.TrimSpace(*req.Mobile)
	}
	if req.WhatsApp != nil {
		a.WhatsApp = strings.TrimSpace(*req.WhatsApp)
	}
	if req.Email != nil {
		a.Email = strings.ToLower(strings.TrimSpace(*req.Email))
	}
	if req.SupportEmail != nil {
		a.SupportEmail = strings.ToLower(strings.TrimSpace(*req.SupportEmail))
	} else if req.Email != nil && a.SupportEmail == "" {
		a.SupportEmail = a.Email
	}
	if req.Address != nil {
		a.Address = strings.TrimSpace(*req.Address)
	}
	if req.Website != nil {
		a.Website = strings.TrimSpace(*req.Website)
	}
	if req.Instagram != nil {
		a.Instagram = strings.TrimSpace(*req.Instagram)
	}
	if req.Telegram != nil {
		a.Telegram = strings.TrimSpace(*req.Telegram)
	}
	if req.LinkedIn != nil {
		a.LinkedIn = strings.TrimSpace(*req.LinkedIn)
	}
	if req.WelcomeMessage != nil {
		a.WelcomeMessage = strings.TrimSpace(*req.WelcomeMessage)
	}

	a.UpdatedAt = time.Now().UTC()
	if a.CreatedAt.IsZero() {
		a.CreatedAt = a.UpdatedAt
	}
	if a.Key == "" {
		a.Key = SingletonKey
	}

	if err := s.repo.Upsert(ctx, a); err != nil {
		return nil, err
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionUpdate,
		Module:      activitylog.ModuleSettings,
		EntityType:  activitylog.EntityAgency,
		Route:       "/settings",
		Method:      "PUT",
		Description: "تنظیمات آژانس به‌روزرسانی شد",
		Changes: activitylog.SnapshotFields(map[string]any{
			"name":         a.Name,
			"primaryColor": a.PrimaryColor,
			"phone":        a.Phone,
			"email":        a.Email,
		}),
	})
	return ToResponse(a), nil
}

func (s *service) UploadLogo(ctx context.Context, variant string, contentType string, r io.Reader) (*AgencyResponse, error) {
	if s.store == nil {
		return nil, errormap.New(500, "upload storage is not configured", errormap.ErrInternal)
	}
	variant = strings.ToLower(strings.TrimSpace(variant))
	if variant != "light" && variant != "dark" {
		return nil, errormap.New(400, "variant must be light or dark", errormap.ErrValidation)
	}

	a, err := s.getOrDefault(ctx)
	if err != nil {
		return nil, err
	}

	_ = contentType // content is validated/sniffed inside storage/imageproc
	publicPath, err := s.store.SaveLogo(variant, r)
	if err != nil {
		return nil, imageproc.MapError(err)
	}

	var old string
	if variant == "light" {
		old = a.LogoLightURL
		a.LogoLightURL = publicPath
	} else {
		old = a.LogoDarkURL
		a.LogoDarkURL = publicPath
	}
	a.UpdatedAt = time.Now().UTC()

	if err := s.repo.Upsert(ctx, a); err != nil {
		_ = s.store.RemoveByPublicPath(publicPath)
		return nil, err
	}
	if old != "" && old != publicPath && strings.HasPrefix(old, s.store.PublicPath()+"/") {
		_ = s.store.RemoveByPublicPath(old)
	}
	return ToResponse(a), nil
}

func (s *service) UploadFavicon(ctx context.Context, contentType string, r io.Reader) (*AgencyResponse, error) {
	if requestctx.UserRole(ctx) != user.RoleSuperAdmin {
		return nil, errormap.ErrForbidden
	}
	if s.store == nil {
		return nil, errormap.New(500, "upload storage is not configured", errormap.ErrInternal)
	}

	a, err := s.getOrDefault(ctx)
	if err != nil {
		return nil, err
	}

	_ = contentType
	url32, url180, err := s.store.SaveFavicon(r)
	if err != nil {
		return nil, imageproc.MapError(err)
	}

	old32, old180 := a.FaviconURL, a.FaviconAppleURL
	a.FaviconURL = url32
	a.FaviconAppleURL = url180
	a.UpdatedAt = time.Now().UTC()

	if err := s.repo.Upsert(ctx, a); err != nil {
		_ = s.store.RemoveByPublicPath(url32)
		_ = s.store.RemoveByPublicPath(url180)
		_ = s.store.RemoveFaviconFiles()
		return nil, err
	}

	prefix := s.store.PublicPath() + "/"
	if old32 != "" && old32 != url32 && strings.HasPrefix(old32, prefix) {
		_ = s.store.RemoveByPublicPath(old32)
	}
	if old180 != "" && old180 != url180 && old180 != old32 && strings.HasPrefix(old180, prefix) {
		_ = s.store.RemoveByPublicPath(old180)
	}
	return ToResponse(a), nil
}
