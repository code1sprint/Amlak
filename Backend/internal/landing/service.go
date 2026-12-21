package landing

import (
	"context"
	"io"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/internal/agency"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/imageproc"
	"github.com/soheil/amlak/backend/pkg/storage"
)

// SearchNotifier pushes public URL changes to search engines (IndexNow).
// Nil / disabled implementations are safe no-ops.
type SearchNotifier interface {
	SubmitAsync(urls []string)
}

type AgencyFinder interface {
	Get(ctx context.Context) (*agency.Agency, error)
}

type Service interface {
	Get(ctx context.Context) (*LandingResponse, error)
	GetRaw(ctx context.Context) (*LandingResponse, error)
	Update(ctx context.Context, req UpdateLandingRequest) (*LandingResponse, error)
	UploadMedia(ctx context.Context, kind, mediaID string, contentType string, r io.Reader) (*MediaUploadResponse, error)
	EnsureIndexes(ctx context.Context) error
	EnsureDefault(ctx context.Context) error
	SetActivityRecorder(r ActivityRecorder)
	SetSearchNotifier(n SearchNotifier)
	SetAgencyFinder(f AgencyFinder)
	SetPublicSiteOrigin(origin string)
	SyncPropertyPublish(ctx context.Context, propertyID string, published bool) error
}

type service struct {
	repo       Repository
	store      storage.Store
	properties PropertyFinder
	users      UserFinder
	agencies   AgencyFinder
	alog       ActivityRecorder
	search     SearchNotifier
	siteOrigin string
}

func NewService(repo Repository, store storage.Store, properties PropertyFinder, users UserFinder) Service {
	return &service{repo: repo, store: store, properties: properties, users: users}
}

func (s *service) SetSearchNotifier(n SearchNotifier) {
	s.search = n
}

func (s *service) SetAgencyFinder(f AgencyFinder) {
	s.agencies = f
}

// SetPublicSiteOrigin sets the marketing host used when building IndexNow URLs.
func (s *service) SetPublicSiteOrigin(origin string) {
	s.siteOrigin = strings.TrimRight(strings.TrimSpace(origin), "/")
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) EnsureDefault(ctx context.Context) error {
	l, err := s.repo.Get(ctx)
	if err == nil {
		if migrateLegacyBranding(l) {
			_ = s.repo.Upsert(ctx, l)
		}
		if s.properties != nil && len(l.Featured.Listings) > 0 {
			f := &l.Featured
			f.Listings = normalizeFeaturedListings(f.Listings, f.PropertyIDs)
			f.PropertyIDs = listingPropertyIDs(f.Listings)
			_ = s.properties.SyncPublishedProperties(ctx, f.PropertyIDs)
		}
		return nil
	}
	if err != errormap.ErrNotFound {
		return err
	}
	return s.repo.Upsert(ctx, DefaultPalizLanding())
}

func (s *service) Get(ctx context.Context) (*LandingResponse, error) {
	l, err := s.getOrDefault(ctx)
	if err != nil {
		return nil, err
	}
	name, shortName := s.resolveAgencyNames(ctx)
	resolveLandingPlaceholders(l, name, shortName)
	s.resolveFeaturedItems(ctx, &l.Featured)
	s.resolveAgentItems(ctx, &l.Agents)
	return ToResponse(l), nil
}

func (s *service) GetRaw(ctx context.Context) (*LandingResponse, error) {
	l, err := s.getOrDefault(ctx)
	if err != nil {
		return nil, err
	}
	s.resolveFeaturedItems(ctx, &l.Featured)
	s.resolveAgentItems(ctx, &l.Agents)
	return ToResponse(l), nil
}

func (s *service) resolveAgencyNames(ctx context.Context) (string, string) {
	if s.agencies != nil {
		if ag, err := s.agencies.Get(ctx); err == nil && ag != nil {
			return ag.Name, ag.ShortName
		}
	}
	def := agency.DefaultPaliz()
	return def.Name, def.ShortName
}

func (s *service) getOrDefault(ctx context.Context) (*Landing, error) {
	l, err := s.repo.Get(ctx)
	if err == nil {
		mergeSectionHeadings(l)
		return l, nil
	}
	def := DefaultPalizLanding()
	if err != errormap.ErrNotFound {
		return def, nil
	}
	if upsertErr := s.repo.Upsert(ctx, def); upsertErr != nil {
		return def, nil
	}
	return def, nil
}

func (s *service) Update(ctx context.Context, req UpdateLandingRequest) (*LandingResponse, error) {
	l, err := s.getOrDefault(ctx)
	if err != nil {
		return nil, err
	}

	if req.SEO != nil {
		l.SEO = *req.SEO
		l.SEO.Title = strings.TrimSpace(l.SEO.Title)
		l.SEO.Description = strings.TrimSpace(l.SEO.Description)
		l.SEO.OgImage = strings.TrimSpace(l.SEO.OgImage)
	}
	if req.NavLinks != nil {
		l.NavLinks = req.NavLinks
	}
	if req.Visibility != nil {
		l.Visibility = *req.Visibility
	}
	if req.Hero != nil {
		l.Hero = *req.Hero
	}
	if req.TrustedBy != nil {
		l.TrustedBy = *req.TrustedBy
	}
	if req.SmartSearch != nil {
		l.SmartSearch = *req.SmartSearch
	}
	if req.Featured != nil {
		prevListings := l.Featured.Listings
		l.Featured = *req.Featured
		// Persist selection + overlay only; cards are resolved from CRM on read.
		l.Featured.Listings = mergeFeaturedListings(prevListings, l.Featured.Listings, l.Featured.PropertyIDs)
		l.Featured.PropertyIDs = listingPropertyIDs(l.Featured.Listings)
		l.Featured.Items = nil
		if s.properties != nil {
			_ = s.properties.SyncPublishedProperties(ctx, l.Featured.PropertyIDs)
		}
	}
	// Map section retired — ignore client payload and keep cleared.
	l.Map = MapContent{}
	l.Visibility.Map = false
	if req.Categories != nil {
		l.Categories = *req.Categories
	}
	if req.Why != nil {
		l.Why = *req.Why
	}
	if req.Workflow != nil {
		l.Workflow = *req.Workflow
	}
	if req.Analytics != nil {
		l.Analytics = *req.Analytics
	}
	if req.Testimonials != nil {
		l.Testimonials = *req.Testimonials
	}
	if req.Agents != nil {
		l.Agents = *req.Agents
		// Persist selection only; cards are resolved from CRM staff on read.
		ids := make([]string, 0, len(l.Agents.UserIDs))
		seen := map[string]struct{}{}
		for _, id := range l.Agents.UserIDs {
			id = strings.TrimSpace(id)
			if id == "" {
				continue
			}
			if _, ok := seen[id]; ok {
				continue
			}
			seen[id] = struct{}{}
			ids = append(ids, id)
		}
		l.Agents.UserIDs = ids
		l.Agents.Items = nil
	}
	if req.Mobile != nil {
		l.Mobile = *req.Mobile
	}
	if req.Blog != nil {
		l.Blog = *req.Blog
	}
	if req.FAQ != nil {
		l.FAQ = *req.FAQ
	}
	if req.CTA != nil {
		l.CTA = *req.CTA
	}
	if req.Footer != nil {
		l.Footer = *req.Footer
	}

	l.UpdatedAt = time.Now().UTC()
	if l.CreatedAt.IsZero() {
		l.CreatedAt = l.UpdatedAt
	}
	if l.Key == "" {
		l.Key = SingletonKey
	}
	mergeSectionHeadings(l)

	if err := s.repo.Upsert(ctx, l); err != nil {
		return nil, err
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionUpdate,
		Module:      activitylog.ModuleSettings,
		EntityType:  activitylog.EntityLanding,
		Route:       "/settings",
		Method:      "PUT",
		Description: "تنظیمات صفحه فرود به‌روزرسانی شد",
	})
	s.resolveFeaturedItems(ctx, &l.Featured)
	s.resolveAgentItems(ctx, &l.Agents)
	return ToResponse(l), nil
}

func (s *service) UploadMedia(ctx context.Context, kind, mediaID string, contentType string, r io.Reader) (*MediaUploadResponse, error) {
	if s.store == nil {
		return nil, errormap.New(500, "upload storage is not configured", errormap.ErrInternal)
	}
	kind = strings.ToLower(strings.TrimSpace(kind))
	switch kind {
	case "hero", "agent", "blog", "og", "featured", "general":
	case "":
		kind = "general"
	default:
		return nil, errormap.New(400, "kind must be hero, agent, blog, og, featured, or general", errormap.ErrValidation)
	}

	mediaID = strings.TrimSpace(mediaID)
	if mediaID == "" {
		switch kind {
		case "hero":
			mediaID = "background"
		case "og":
			mediaID = "default"
		default:
			mediaID = uuid.NewString()
		}
	}
	if _, err := storage.SanitizeKeySegment(mediaID); err != nil {
		return nil, errormap.New(400, "invalid media id", errormap.ErrValidation)
	}

	_ = contentType // content is validated/sniffed inside storage/imageproc
	publicPath, err := s.store.SaveLandingMedia(kind, mediaID, r)
	if err != nil {
		return nil, imageproc.MapError(err)
	}
	return &MediaUploadResponse{URL: publicPath}, nil
}

func (s *service) SyncPropertyPublish(ctx context.Context, propertyID string, published bool) error {
	propertyID = strings.TrimSpace(propertyID)
	if propertyID == "" {
		return nil
	}
	l, err := s.getOrDefault(ctx)
	if err != nil {
		return err
	}
	f := &l.Featured
	f.Listings = normalizeFeaturedListings(f.Listings, f.PropertyIDs)

	idx := -1
	for i, item := range f.Listings {
		if item.PropertyID == propertyID {
			idx = i
			break
		}
	}

	changed := false
	if published {
		if idx < 0 {
			f.Listings = append(f.Listings, FeaturedListing{
				PropertyID: propertyID,
				PublicID:   publicListingID(propertyID),
			})
			changed = true
		}
	} else {
		if idx >= 0 {
			f.Listings = append(f.Listings[:idx], f.Listings[idx+1:]...)
			changed = true
		}
	}

	if changed {
		f.PropertyIDs = listingPropertyIDs(f.Listings)
		f.Items = nil
		l.UpdatedAt = time.Now().UTC()
		if err := s.repo.Upsert(ctx, l); err != nil {
			return err
		}
		s.notifySearchAfterPublish(propertyID)
		return nil
	}
	return nil
}

func (s *service) notifySearchAfterPublish(propertyID string) {
	if s.search == nil || s.siteOrigin == "" {
		return
	}
	publicID := publicListingID(propertyID)
	base := s.siteOrigin
	s.search.SubmitAsync([]string{
		base + "/listings/" + publicID,
		base + "/listings",
		base + "/sitemap.xml",
	})
}

