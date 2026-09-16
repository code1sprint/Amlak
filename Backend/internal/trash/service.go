package trash

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/property"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"github.com/soheil/amlak/backend/pkg/storage"
)

type Service interface {
	ListTrash(ctx context.Context, q ListQuery) (*PaginatedItems, error)
	Restore(ctx context.Context, entityType, id string) error
	PurgeFromTrash(ctx context.Context, entityType, id string) error
	ListDeletionLog(ctx context.Context, q ListQuery) (*PaginatedItems, error)
	AdminRecover(ctx context.Context, entityType, id string, req RecoverRequest) error
	AdminHardDelete(ctx context.Context, entityType, id string) error
	RunAutoPurge(ctx context.Context) error
}

type service struct {
	properties property.Service
	deals      deal.Service
	customers  customer.Service
	users      user.Service
	store      storage.Store
}

func NewService(
	properties property.Service,
	deals deal.Service,
	customers customer.Service,
	users user.Service,
	store storage.Store,
) Service {
	return &service{
		properties: properties,
		deals:      deals,
		customers:  customers,
		users:      users,
		store:      store,
	}
}

func (s *service) ListTrash(ctx context.Context, q ListQuery) (*PaginatedItems, error) {
	userID := requestctx.UserID(ctx)
	if userID == "" {
		return nil, errormap.ErrUnauthorized
	}
	page, limit := normalizePage(q.Page, q.Limit)
	entityType := strings.TrimSpace(q.EntityType)

	var items []Item
	var total int64

	switch entityType {
	case EntityProperty, "":
		props, t, err := s.properties.Repo().ListTrash(ctx, userID, page, limit)
		if err != nil {
			return nil, err
		}
		if entityType == EntityProperty {
			items = propertyTrashItems(props)
			total = t
		} else {
			items = append(items, propertyTrashItems(props)...)
			total += t
			deals, td, err := s.deals.Repo().ListTrash(ctx, userID, page, limit)
			if err != nil {
				return nil, err
			}
			items = append(items, dealTrashItems(deals)...)
			total += td
			custs, tc, err := s.customers.Repo().ListTrash(ctx, userID, page, limit)
			if err != nil {
				return nil, err
			}
			items = append(items, customerTrashItems(custs)...)
			total += tc
		}
	case EntityDeal:
		deals, t, err := s.deals.Repo().ListTrash(ctx, userID, page, limit)
		if err != nil {
			return nil, err
		}
		items = dealTrashItems(deals)
		total = t
	case EntityCustomer:
		custs, t, err := s.customers.Repo().ListTrash(ctx, userID, page, limit)
		if err != nil {
			return nil, err
		}
		items = customerTrashItems(custs)
		total = t
	default:
		return nil, errormap.New(400, "invalid entityType", errormap.ErrValidation)
	}

	return paginate(items, total, page, limit), nil
}

func (s *service) Restore(ctx context.Context, entityType, id string) error {
	userID := requestctx.UserID(ctx)
	role := requestctx.UserRole(ctx)
	entityType = strings.TrimSpace(entityType)
	id = strings.TrimSpace(id)

	switch entityType {
	case EntityProperty:
		p, err := s.properties.Repo().FindByIDIncludingDeleted(ctx, id)
		if err != nil {
			return err
		}
		if p.DeletedAt == nil || p.UserPurgedAt != nil {
			return errormap.ErrNotFound
		}
		if p.DeletedBy != userID && role != user.RoleSuperAdmin {
			return errormap.ErrForbidden
		}
		return s.properties.Repo().ClearSoftDelete(ctx, id)
	case EntityDeal:
		d, err := s.deals.Repo().FindByIDIncludingDeleted(ctx, id)
		if err != nil {
			return err
		}
		if d.DeletedAt == nil || d.UserPurgedAt != nil {
			return errormap.ErrNotFound
		}
		if d.DeletedBy != userID && role != user.RoleSuperAdmin {
			return errormap.ErrForbidden
		}
		return s.deals.Repo().ClearSoftDelete(ctx, id)
	case EntityCustomer:
		c, err := s.customers.Repo().FindByIDIncludingDeleted(ctx, id)
		if err != nil {
			return err
		}
		if c.DeletedAt == nil || c.UserPurgedAt != nil {
			return errormap.ErrNotFound
		}
		if c.DeletedBy != userID && role != user.RoleSuperAdmin {
			return errormap.ErrForbidden
		}
		return s.customers.Repo().ClearSoftDelete(ctx, id)
	default:
		return errormap.New(400, "invalid entityType", errormap.ErrValidation)
	}
}

func (s *service) PurgeFromTrash(ctx context.Context, entityType, id string) error {
	userID := requestctx.UserID(ctx)
	role := requestctx.UserRole(ctx)
	entityType = strings.TrimSpace(entityType)
	id = strings.TrimSpace(id)
	now := time.Now().UTC()

	switch entityType {
	case EntityProperty:
		p, err := s.properties.Repo().FindByIDIncludingDeleted(ctx, id)
		if err != nil {
			return err
		}
		if p.DeletedAt == nil || p.UserPurgedAt != nil {
			return errormap.ErrNotFound
		}
		if p.DeletedBy != userID && role != user.RoleSuperAdmin {
			return errormap.ErrForbidden
		}
		// SUPER_ADMIN purging own trash = hard delete (no auto timer path).
		if role == user.RoleSuperAdmin && p.DeletedBy == userID {
			return s.hardDeleteProperty(ctx, p)
		}
		return s.properties.Repo().MarkUserPurged(ctx, id, now)
	case EntityDeal:
		d, err := s.deals.Repo().FindByIDIncludingDeleted(ctx, id)
		if err != nil {
			return err
		}
		if d.DeletedAt == nil || d.UserPurgedAt != nil {
			return errormap.ErrNotFound
		}
		if d.DeletedBy != userID && role != user.RoleSuperAdmin {
			return errormap.ErrForbidden
		}
		if role == user.RoleSuperAdmin && d.DeletedBy == userID {
			return s.hardDeleteDeal(ctx, d)
		}
		return s.deals.Repo().MarkUserPurged(ctx, id, now)
	case EntityCustomer:
		c, err := s.customers.Repo().FindByIDIncludingDeleted(ctx, id)
		if err != nil {
			return err
		}
		if c.DeletedAt == nil || c.UserPurgedAt != nil {
			return errormap.ErrNotFound
		}
		if c.DeletedBy != userID && role != user.RoleSuperAdmin {
			return errormap.ErrForbidden
		}
		if role == user.RoleSuperAdmin && c.DeletedBy == userID {
			return s.customers.Repo().Delete(ctx, id)
		}
		return s.customers.Repo().MarkUserPurged(ctx, id, now)
	default:
		return errormap.New(400, "invalid entityType", errormap.ErrValidation)
	}
}

func (s *service) ListDeletionLog(ctx context.Context, q ListQuery) (*PaginatedItems, error) {
	if requestctx.UserRole(ctx) != user.RoleSuperAdmin {
		return nil, errormap.ErrForbidden
	}
	userID := requestctx.UserID(ctx)
	page, limit := normalizePage(q.Page, q.Limit)
	entityType := strings.TrimSpace(q.EntityType)

	var items []Item
	var total int64

	switch entityType {
	case EntityProperty, "":
		props, t, err := s.properties.Repo().ListDeletionLog(ctx, userID, page, limit)
		if err != nil {
			return nil, err
		}
		if entityType == EntityProperty {
			items = propertyTrashItems(props)
			total = t
		} else {
			items = append(items, propertyTrashItems(props)...)
			total += t
			deals, td, err := s.deals.Repo().ListDeletionLog(ctx, userID, page, limit)
			if err != nil {
				return nil, err
			}
			items = append(items, dealTrashItems(deals)...)
			total += td
			custs, tc, err := s.customers.Repo().ListDeletionLog(ctx, userID, page, limit)
			if err != nil {
				return nil, err
			}
			items = append(items, customerTrashItems(custs)...)
			total += tc
		}
	case EntityDeal:
		deals, t, err := s.deals.Repo().ListDeletionLog(ctx, userID, page, limit)
		if err != nil {
			return nil, err
		}
		items = dealTrashItems(deals)
		total = t
	case EntityCustomer:
		custs, t, err := s.customers.Repo().ListDeletionLog(ctx, userID, page, limit)
		if err != nil {
			return nil, err
		}
		items = customerTrashItems(custs)
		total = t
	default:
		return nil, errormap.New(400, "invalid entityType", errormap.ErrValidation)
	}

	// Admin log has no expiry countdown.
	for i := range items {
		items[i].ExpiresAt = nil
	}
	return paginate(items, total, page, limit), nil
}

func (s *service) AdminRecover(ctx context.Context, entityType, id string, req RecoverRequest) error {
	if requestctx.UserRole(ctx) != user.RoleSuperAdmin {
		return errormap.ErrForbidden
	}
	adminID := requestctx.UserID(ctx)
	visibility := strings.TrimSpace(req.Visibility)
	if visibility != VisibilityDraft && visibility != VisibilityPublic {
		return errormap.New(400, "visibility must be draft or public", errormap.ErrValidation)
	}
	entityType = strings.TrimSpace(entityType)
	id = strings.TrimSpace(id)

	switch entityType {
	case EntityProperty:
		return s.recoverProperty(ctx, id, adminID, req.KeepOriginalOwner, visibility)
	case EntityDeal:
		return s.recoverDeal(ctx, id, adminID, req.KeepOriginalOwner, visibility)
	case EntityCustomer:
		return s.recoverCustomer(ctx, id, adminID, req.KeepOriginalOwner, visibility)
	default:
		return errormap.New(400, "invalid entityType", errormap.ErrValidation)
	}
}

func (s *service) AdminHardDelete(ctx context.Context, entityType, id string) error {
	if requestctx.UserRole(ctx) != user.RoleSuperAdmin {
		return errormap.ErrForbidden
	}
	entityType = strings.TrimSpace(entityType)
	id = strings.TrimSpace(id)

	switch entityType {
	case EntityProperty:
		p, err := s.properties.Repo().FindByIDIncludingDeleted(ctx, id)
		if err != nil {
			return err
		}
		if p.DeletedAt == nil {
			return errormap.ErrNotFound
		}
		return s.hardDeleteProperty(ctx, p)
	case EntityDeal:
		d, err := s.deals.Repo().FindByIDIncludingDeleted(ctx, id)
		if err != nil {
			return err
		}
		if d.DeletedAt == nil {
			return errormap.ErrNotFound
		}
		return s.hardDeleteDeal(ctx, d)
	case EntityCustomer:
		c, err := s.customers.Repo().FindByIDIncludingDeleted(ctx, id)
		if err != nil {
			return err
		}
		if c.DeletedAt == nil {
			return errormap.ErrNotFound
		}
		return s.customers.Repo().Delete(ctx, id)
	default:
		return errormap.New(400, "invalid entityType", errormap.ErrValidation)
	}
}

func (s *service) RunAutoPurge(ctx context.Context) error {
	cutoff := time.Now().UTC().AddDate(0, 0, -RetentionDays)
	if _, err := s.properties.Repo().AutoPurgeExpired(ctx, cutoff); err != nil {
		return err
	}
	if _, err := s.deals.Repo().AutoPurgeExpired(ctx, cutoff); err != nil {
		return err
	}
	if _, err := s.customers.Repo().AutoPurgeExpired(ctx, cutoff); err != nil {
		return err
	}
	return nil
}

func (s *service) recoverProperty(ctx context.Context, id, adminID string, keepOwner bool, visibility string) error {
	p, err := s.properties.Repo().FindByIDIncludingDeleted(ctx, id)
	if err != nil {
		return err
	}
	if p.DeletedAt == nil {
		return errormap.ErrNotFound
	}
	statusAt := p.StatusAtDelete
	consultantID := p.ConsultantID
	if err := s.properties.Repo().ClearSoftDelete(ctx, id); err != nil {
		return err
	}
	p, err = s.properties.Repo().FindByID(ctx, id)
	if err != nil {
		return err
	}

	now := time.Now().UTC()
	if visibility == VisibilityDraft {
		p.Status = property.StatusDraft
	} else if statusAt != "" && property.IsValidStatus(statusAt) && statusAt != property.StatusDraft {
		p.Status = statusAt
	} else if p.Status == property.StatusDraft || p.Status == "" {
		p.Status = property.StatusAvailable
	}

	if !keepOwner {
		origName := s.userName(ctx, consultantID)
		p.OriginalConsultantID = consultantID
		p.OriginalConsultantName = origName
		p.OwnershipTransferredAt = &now
		p.OwnershipTransferredBy = adminID
		p.ConsultantID = adminID
	}
	return s.properties.Repo().Update(ctx, p)
}

func (s *service) recoverDeal(ctx context.Context, id, adminID string, keepOwner bool, visibility string) error {
	d, err := s.deals.Repo().FindByIDIncludingDeleted(ctx, id)
	if err != nil {
		return err
	}
	if d.DeletedAt == nil {
		return errormap.ErrNotFound
	}
	statusAt := d.StatusAtDelete
	consultantID := d.PrimaryConsultantID
	if err := s.deals.Repo().ClearSoftDelete(ctx, id); err != nil {
		return err
	}
	d, err = s.deals.Repo().FindByID(ctx, id)
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	if visibility == VisibilityDraft {
		d.Status = deal.StatusDraft
	} else if statusAt != "" && deal.IsValidStatus(statusAt) {
		d.Status = statusAt
	}

	if !keepOwner {
		d.OriginalConsultantID = consultantID
		d.OriginalConsultantName = s.userName(ctx, consultantID)
		d.OwnershipTransferredAt = &now
		d.OwnershipTransferredBy = adminID
		d.PrimaryConsultantID = adminID
	}
	return s.deals.Repo().Update(ctx, d)
}

func (s *service) recoverCustomer(ctx context.Context, id, adminID string, keepOwner bool, visibility string) error {
	c, err := s.customers.Repo().FindByIDIncludingDeleted(ctx, id)
	if err != nil {
		return err
	}
	if c.DeletedAt == nil {
		return errormap.ErrNotFound
	}
	assignedID := c.AssignedConsultantID
	if err := s.customers.Repo().ClearSoftDelete(ctx, id); err != nil {
		return err
	}
	c, err = s.customers.Repo().FindByID(ctx, id)
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	c.IsActive = visibility == VisibilityPublic
	if !keepOwner {
		c.OriginalConsultantID = assignedID
		c.OriginalConsultantName = s.userName(ctx, assignedID)
		c.OwnershipTransferredAt = &now
		c.OwnershipTransferredBy = adminID
		c.AssignedConsultantID = adminID
	}
	return s.customers.Repo().Update(ctx, c)
}

func (s *service) hardDeleteProperty(ctx context.Context, p *property.Property) error {
	if err := s.properties.Repo().Delete(ctx, p.ID); err != nil {
		return err
	}
	if s.store != nil {
		if err := s.store.RemovePropertyFiles(p.ID); err != nil {
			for _, img := range p.Images {
				_ = s.store.RemoveByPublicPath(img)
			}
		}
	}
	return nil
}

func (s *service) hardDeleteDeal(ctx context.Context, d *deal.Deal) error {
	if s.store != nil {
		for _, doc := range d.Documents {
			_ = s.store.RemoveByPublicPath(doc.FileURL)
		}
	}
	return s.deals.Repo().Delete(ctx, d.ID)
}

func (s *service) userName(ctx context.Context, id string) string {
	if id == "" || s.users == nil {
		return id
	}
	u, err := s.users.FindEntityByID(ctx, id)
	if err != nil || u == nil {
		return id
	}
	return u.Name
}

func propertyTrashItems(props []*property.Property) []Item {
	out := make([]Item, 0, len(props))
	for _, p := range props {
		if p == nil || p.DeletedAt == nil {
			continue
		}
		item := Item{
			EntityType:     EntityProperty,
			ID:             p.ID,
			Code:           p.Code,
			Title:          p.Title,
			DeletedAt:      *p.DeletedAt,
			DeletedBy:      p.DeletedBy,
			DeletedByName:  p.DeletedByName,
			DeletedByRole:  p.DeletedByRole,
			UserPurgedAt:   p.UserPurgedAt,
			StatusAtDelete: p.StatusAtDelete,
		}
		if p.DeletedByRole != user.RoleSuperAdmin && p.UserPurgedAt == nil {
			exp := p.DeletedAt.AddDate(0, 0, RetentionDays)
			item.ExpiresAt = &exp
		}
		out = append(out, item)
	}
	return out
}

func dealTrashItems(deals []*deal.Deal) []Item {
	out := make([]Item, 0, len(deals))
	for _, d := range deals {
		if d == nil || d.DeletedAt == nil {
			continue
		}
		title := d.Title
		if title == "" {
			title = d.Code
		}
		item := Item{
			EntityType:     EntityDeal,
			ID:             d.ID,
			Code:           d.Code,
			Title:          title,
			DeletedAt:      *d.DeletedAt,
			DeletedBy:      d.DeletedBy,
			DeletedByName:  d.DeletedByName,
			DeletedByRole:  d.DeletedByRole,
			UserPurgedAt:   d.UserPurgedAt,
			StatusAtDelete: d.StatusAtDelete,
		}
		if d.DeletedByRole != user.RoleSuperAdmin && d.UserPurgedAt == nil {
			exp := d.DeletedAt.AddDate(0, 0, RetentionDays)
			item.ExpiresAt = &exp
		}
		out = append(out, item)
	}
	return out
}

func customerTrashItems(customers []*customer.Customer) []Item {
	out := make([]Item, 0, len(customers))
	for _, c := range customers {
		if c == nil || c.DeletedAt == nil {
			continue
		}
		item := Item{
			EntityType:     EntityCustomer,
			ID:             c.ID,
			Title:          c.Name,
			DeletedAt:      *c.DeletedAt,
			DeletedBy:      c.DeletedBy,
			DeletedByName:  c.DeletedByName,
			DeletedByRole:  c.DeletedByRole,
			UserPurgedAt:   c.UserPurgedAt,
			StatusAtDelete: c.StatusAtDelete,
		}
		if c.DeletedByRole != user.RoleSuperAdmin && c.UserPurgedAt == nil {
			exp := c.DeletedAt.AddDate(0, 0, RetentionDays)
			item.ExpiresAt = &exp
		}
		out = append(out, item)
	}
	return out
}

func normalizePage(page, limit int) (int, int) {
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}
	return page, limit
}

func paginate(items []Item, total int64, page, limit int) *PaginatedItems {
	totalPages := int(total) / limit
	if int(total)%limit != 0 {
		totalPages++
	}
	if items == nil {
		items = []Item{}
	}
	return &PaginatedItems{
		Data:       items,
		Total:      total,
		Page:       page,
		Limit:      limit,
		TotalPages: totalPages,
	}
}
