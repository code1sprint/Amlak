package customer

import (
	"context"
	"net/mail"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type UserLookup interface {
	FindEntityByID(ctx context.Context, id string) (*user.User, error)
}

type ActivityRecorder interface {
	Record(ctx context.Context, in activitylog.Input)
}

type Service interface {
	Create(ctx context.Context, req CreateCustomerRequest) (*CustomerResponse, error)
	GetByID(ctx context.Context, id string) (*CustomerResponse, error)
	GetOwnerContact(ctx context.Context, id string) (name, mobile, assignedConsultantID string, err error)
	// ClaimAssignedConsultant sets the assignee after a successful lead mobile proof.
	// It bypasses the Update rule that blocks a consultant from reassigning a customer.
	ClaimAssignedConsultant(ctx context.Context, customerID, userID string) error
	Update(ctx context.Context, id string, req UpdateCustomerRequest) (*CustomerResponse, error)
	UpdateStatus(ctx context.Context, id string, isActive bool) (*CustomerResponse, error)
	SoftDelete(ctx context.Context, id string) error
	List(ctx context.Context, q ListCustomersQuery) (*PaginatedCustomersResponse, error)
	EnsureIndexes(ctx context.Context) error
	EnsureRoles(ctx context.Context, id string, roles []string) error
	SetOwnerLookup(lookup OwnerPropertyLookup)
	SetUserLookup(lookup UserLookup)
	SetActivityRecorder(r ActivityRecorder)
	Repo() Repository
}

type service struct {
	repo        Repository
	ownerLookup OwnerPropertyLookup
	users       UserLookup
	alog        ActivityRecorder
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) SetOwnerLookup(lookup OwnerPropertyLookup) {
	s.ownerLookup = lookup
}

func (s *service) SetUserLookup(lookup UserLookup) {
	s.users = lookup
}

func (s *service) SetActivityRecorder(r ActivityRecorder) {
	s.alog = r
}

func (s *service) record(ctx context.Context, in activitylog.Input) {
	if s.alog == nil {
		return
	}
	s.alog.Record(ctx, in)
}

func customerAuditFields(c *Customer) map[string]any {
	if c == nil {
		return nil
	}
	return map[string]any{
		"name":                 c.Name,
		"phone":                c.Phone,
		"mobile":               c.Mobile,
		"email":                c.Email,
		"nationalCode":         c.NationalCode,
		"roles":                c.Roles,
		"notes":                c.Notes,
		"assignedConsultantId": c.AssignedConsultantID,
		"tags":                 c.Tags,
		"isActive":             c.IsActive,
	}
}

func (s *service) Repo() Repository {
	return s.repo
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	// Assign publicIds before creating the unique index (legacy docs).
	if _, err := s.repo.BackfillPublicIDs(ctx); err != nil {
		return err
	}
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) consultantIDsForOwner(ctx context.Context, customerID string) ([]string, error) {
	if s.ownerLookup == nil {
		return nil, nil
	}
	return s.ownerLookup.ConsultantIDsForOwner(ctx, customerID)
}

func (s *service) toPrivateResponse(ctx context.Context, c *Customer) (*CustomerResponse, error) {
	resp := ToResponse(c)
	ids, err := s.consultantIDsForOwner(ctx, c.ID)
	if err != nil {
		return nil, err
	}
	applyContactPrivacy(resp, requestctx.UserID(ctx), requestctx.UserRole(ctx), ids)
	return resp, nil
}

func (s *service) Create(ctx context.Context, req CreateCustomerRequest) (*CustomerResponse, error) {
	mobile := strings.TrimSpace(req.Mobile)
	if mobile == "" {
		return nil, errormap.New(400, "mobile is required", errormap.ErrValidation)
	}

	if existing, err := s.repo.FindByMobile(ctx, mobile); err == nil && existing != nil {
		return nil, errormap.New(409, "mobile already exists", errormap.ErrConflict)
	} else if err != nil && err != errormap.ErrNotFound {
		return nil, err
	}

	nationalCode := strings.TrimSpace(req.NationalCode)
	if nationalCode != "" {
		if existing, err := s.repo.FindByNationalCode(ctx, nationalCode); err == nil && existing != nil {
			return nil, errormap.New(409, "nationalCode already exists", errormap.ErrConflict)
		} else if err != nil && err != errormap.ErrNotFound {
			return nil, err
		}
	}

	email, err := normalizeOptionalEmail(req.Email)
	if err != nil {
		return nil, err
	}

	roles := NormalizeRoles(req.Roles)
	if len(roles) == 0 {
		return nil, errormap.New(400, "at least one valid role is required", errormap.ErrValidation)
	}

	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	marketingOptOut := false
	if req.MarketingOptOut != nil {
		marketingOptOut = *req.MarketingOptOut
	}

	now := time.Now().UTC()
	tags := req.Tags
	if tags == nil {
		tags = []string{}
	}

	callerID := requestctx.UserID(ctx)
	callerRole := requestctx.UserRole(ctx)
	assignee := strings.TrimSpace(req.AssignedConsultantID)
	switch callerRole {
	case user.RoleSuperAdmin, user.RoleManager:
		// managers may assign freely
	default:
		if assignee == "" {
			assignee = callerID
		} else if assignee != callerID {
			return nil, errormap.New(403, "cannot assign customer to another consultant", errormap.ErrForbidden)
		}
	}

	c := &Customer{
		Name:                 strings.TrimSpace(req.Name),
		Phone:                strings.TrimSpace(req.Phone),
		Mobile:               mobile,
		Email:                email,
		NationalCode:         nationalCode,
		Roles:                roles,
		Notes:                strings.TrimSpace(req.Notes),
		AssignedConsultantID: assignee,
		Tags:                 tags,
		IsActive:             isActive,
		MarketingOptOut:      marketingOptOut,
		CreatedAt:            now,
		UpdatedAt:            now,
	}

	if err := s.repo.Create(ctx, c); err != nil {
		if err == errormap.ErrConflict {
			return nil, errormap.New(409, "customer already exists (mobile or nationalCode)", err)
		}
		return nil, err
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionCreate,
		Module:      activitylog.ModuleCustomers,
		EntityType:  activitylog.EntityCustomer,
		EntityID:    c.ID,
		Route:       "/customers",
		Method:      "POST",
		Description: "مشتری ایجاد شد",
		Changes:     activitylog.SnapshotFields(customerAuditFields(c)),
	})
	return s.toPrivateResponse(ctx, c)
}

func (s *service) GetByID(ctx context.Context, id string) (*CustomerResponse, error) {
	c, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if requestctx.ActivityRead(ctx) {
		s.record(ctx, activitylog.Input{
			Action:      activitylog.ActionRead,
			Module:      activitylog.ModuleCustomers,
			EntityType:  activitylog.EntityCustomer,
			EntityID:    c.ID,
			Route:       "/customers",
			Method:      "GET",
			Description: "مشتری مشاهده شد",
		})
	}
	return s.toPrivateResponse(ctx, c)
}

// GetOwnerContact returns unredacted name, mobile, and assignee for internal
// proof comparison (property link and lead create). Callers use mobile only to
// compare a typed proof; they must not copy it onto a client response.
func (s *service) GetOwnerContact(ctx context.Context, id string) (name, mobile, assignedConsultantID string, err error) {
	c, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return "", "", "", err
	}
	return c.Name, c.Mobile, c.AssignedConsultantID, nil
}

// ClaimAssignedConsultant sets assignedConsultantId to userID. Lead create calls
// this only after the typed mobile matches the stored number. It does not apply
// requireCanManage or the consultant "cannot assign customer to another consultant"
// guard on Update.
func (s *service) ClaimAssignedConsultant(ctx context.Context, customerID, userID string) error {
	customerID = strings.TrimSpace(customerID)
	userID = strings.TrimSpace(userID)
	if userID == "" {
		return errormap.New(400, "user is required", errormap.ErrValidation)
	}
	c, err := s.repo.FindByID(ctx, customerID)
	if err != nil {
		return err
	}
	if strings.TrimSpace(c.AssignedConsultantID) == userID {
		return nil
	}
	c.AssignedConsultantID = userID
	return s.repo.Update(ctx, c)
}

func (s *service) requireCanManage(ctx context.Context, c *Customer) error {
	if c == nil {
		return restrictedErr()
	}
	ids, err := s.consultantIDsForOwner(ctx, c.ID)
	if err != nil {
		return err
	}
	if !canViewFromCtx(ctx, c.AssignedConsultantID, ids) {
		return restrictedErr()
	}
	return nil
}

func (s *service) Update(ctx context.Context, id string, req UpdateCustomerRequest) (*CustomerResponse, error) {
	c, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := s.requireCanManage(ctx, c); err != nil {
		return nil, err
	}

	before := customerAuditFields(c)
	prevAssignee := c.AssignedConsultantID

	if req.Name != nil {
		c.Name = strings.TrimSpace(*req.Name)
	}
	if req.Phone != nil {
		c.Phone = strings.TrimSpace(*req.Phone)
	}
	if req.Mobile != nil {
		mobile := strings.TrimSpace(*req.Mobile)
		if mobile == "" {
			return nil, errormap.New(400, "mobile cannot be empty", errormap.ErrValidation)
		}
		if mobile != c.Mobile {
			if existing, err := s.repo.FindByMobile(ctx, mobile); err == nil && existing != nil && existing.ID != id {
				return nil, errormap.New(409, "mobile already exists", errormap.ErrConflict)
			} else if err != nil && err != errormap.ErrNotFound {
				return nil, err
			}
		}
		c.Mobile = mobile
	}
	if req.Email != nil {
		email, err := normalizeOptionalEmail(*req.Email)
		if err != nil {
			return nil, err
		}
		c.Email = email
	}
	if req.NationalCode != nil {
		code := strings.TrimSpace(*req.NationalCode)
		if code != "" && code != c.NationalCode {
			if existing, err := s.repo.FindByNationalCode(ctx, code); err == nil && existing != nil && existing.ID != id {
				return nil, errormap.New(409, "nationalCode already exists", errormap.ErrConflict)
			} else if err != nil && err != errormap.ErrNotFound {
				return nil, err
			}
		}
		c.NationalCode = code
	}
	if req.Roles != nil {
		roles := NormalizeRoles(req.Roles)
		if len(roles) == 0 {
			return nil, errormap.New(400, "at least one valid role is required", errormap.ErrValidation)
		}
		c.Roles = roles
	}
	if req.Notes != nil {
		c.Notes = strings.TrimSpace(*req.Notes)
	}
	if req.AssignedConsultantID != nil {
		next := strings.TrimSpace(*req.AssignedConsultantID)
		callerRole := requestctx.UserRole(ctx)
		callerID := requestctx.UserID(ctx)
		switch callerRole {
		case user.RoleSuperAdmin, user.RoleManager:
			c.AssignedConsultantID = next
		default:
			if next != "" && next != callerID {
				return nil, errormap.New(403, "cannot assign customer to another consultant", errormap.ErrForbidden)
			}
			if next == "" {
				next = callerID
			}
			c.AssignedConsultantID = next
		}
	}
	if req.Tags != nil {
		c.Tags = req.Tags
	}
	if req.IsActive != nil {
		c.IsActive = *req.IsActive
	}
	if req.MarketingOptOut != nil {
		c.MarketingOptOut = *req.MarketingOptOut
	}

	if err := s.repo.Update(ctx, c); err != nil {
		if err == errormap.ErrConflict {
			return nil, errormap.New(409, "customer already exists (mobile or nationalCode)", err)
		}
		return nil, err
	}

	changes := activitylog.DiffMaps(before, customerAuditFields(c))
	action := activitylog.ActionUpdate
	desc := "اطلاعات مشتری به‌روزرسانی شد"
	if prevAssignee != c.AssignedConsultantID {
		if c.AssignedConsultantID == "" {
			action = activitylog.ActionUnassign
			desc = "تخصیص مشتری برداشته شد"
		} else {
			action = activitylog.ActionAssign
			desc = "تخصیص مشتری تغییر کرد"
		}
	} else if req.IsActive != nil && before["isActive"] != c.IsActive {
		action = activitylog.ActionStatusChange
		desc = "وضعیت مشتری به‌روزرسانی شد"
	}
	s.record(ctx, activitylog.Input{
		Action:      action,
		Module:      activitylog.ModuleCustomers,
		EntityType:  activitylog.EntityCustomer,
		EntityID:    c.ID,
		Route:       "/customers",
		Method:      "PUT",
		Description: desc,
		Changes:     changes,
	})
	return s.toPrivateResponse(ctx, c)
}

func (s *service) UpdateStatus(ctx context.Context, id string, isActive bool) (*CustomerResponse, error) {
	c, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := s.requireCanManage(ctx, c); err != nil {
		return nil, err
	}
	before := c.IsActive
	c.IsActive = isActive
	if err := s.repo.Update(ctx, c); err != nil {
		return nil, err
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionStatusChange,
		Module:      activitylog.ModuleCustomers,
		EntityType:  activitylog.EntityCustomer,
		EntityID:    c.ID,
		Route:       "/customers",
		Method:      "PATCH",
		Description: "وضعیت مشتری به‌روزرسانی شد",
		Changes: []activitylog.FieldChange{{
			Field: "isActive", OldValue: before, NewValue: isActive,
		}},
	})
	return s.toPrivateResponse(ctx, c)
}

func (s *service) SoftDelete(ctx context.Context, id string) error {
	c, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if err := s.requireCanManage(ctx, c); err != nil {
		return err
	}
	deletedBy := requestctx.UserID(ctx)
	deletedByRole := requestctx.UserRole(ctx)
	deletedByName := deletedBy
	if s.users != nil && deletedBy != "" {
		if u, err := s.users.FindEntityByID(ctx, deletedBy); err == nil && u != nil {
			deletedByName = u.Name
		}
	}
	statusAtDelete := "inactive"
	if c.IsActive {
		statusAtDelete = "active"
	}
	if err := s.repo.SoftDelete(ctx, id, deletedBy, deletedByName, deletedByRole, statusAtDelete); err != nil {
		return err
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionDelete,
		Module:      activitylog.ModuleCustomers,
		EntityType:  activitylog.EntityCustomer,
		EntityID:    c.ID,
		Route:       "/customers",
		Method:      "DELETE",
		Description: "مشتری حذف شد",
		Changes: activitylog.SnapshotFields(map[string]any{
			"name":   c.Name,
			"mobile": c.Mobile,
		}),
	})
	return nil
}

// EnsureRoles adds missing roles to a customer without removing existing ones.
func (s *service) EnsureRoles(ctx context.Context, id string, roles []string) error {
	add := NormalizeRoles(roles)
	if len(add) == 0 {
		return nil
	}
	c, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	merged := NormalizeRoles(append(append([]string{}, c.Roles...), add...))
	if len(merged) == len(c.Roles) {
		// Likely already present (same length after normalize).
		same := true
		existing := map[string]struct{}{}
		for _, r := range c.Roles {
			existing[r] = struct{}{}
		}
		for _, r := range merged {
			if _, ok := existing[r]; !ok {
				same = false
				break
			}
		}
		if same {
			return nil
		}
	}
	c.Roles = merged
	return s.repo.Update(ctx, c)
}

func (s *service) List(ctx context.Context, q ListCustomersQuery) (*PaginatedCustomersResponse, error) {
	if q.Role != "" && !IsValidRole(q.Role) {
		return nil, errormap.New(400, "invalid role filter", errormap.ErrValidation)
	}
	items, total, err := s.repo.List(ctx, q)
	if err != nil {
		return nil, err
	}
	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 10
	}

	viewerID := requestctx.UserID(ctx)
	viewerRole := requestctx.UserRole(ctx)
	data := make([]*CustomerResponse, 0, len(items))
	for _, item := range items {
		resp := ToResponse(item)
		ids, err := s.consultantIDsForOwner(ctx, item.ID)
		if err != nil {
			return nil, err
		}
		applyContactPrivacy(resp, viewerID, viewerRole, ids)
		data = append(data, resp)
	}

	return &PaginatedCustomersResponse{
		Data:       data,
		Pagination: BuildPagination(page, limit, total),
	}, nil
}

// normalizeOptionalEmail treats blank as empty (allowed). Non-empty values must be valid.
func normalizeOptionalEmail(raw string) (string, error) {
	email := strings.ToLower(strings.TrimSpace(raw))
	if email == "" {
		return "", nil
	}
	addr, err := mail.ParseAddress(email)
	if err != nil {
		return "", errormap.New(400, "invalid email", errormap.ErrValidation)
	}
	return strings.ToLower(addr.Address), nil
}
