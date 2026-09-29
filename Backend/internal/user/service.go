package user

import (
	"context"
	"io"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/security"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/imageproc"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"github.com/soheil/amlak/backend/pkg/storage"
	"golang.org/x/crypto/bcrypt"
)

type Service interface {
	Create(ctx context.Context, req CreateUserRequest) (*UserResponse, error)
	GetByID(ctx context.Context, id string) (*UserResponse, error)
	GetMe(ctx context.Context) (*UserResponse, error)
	Update(ctx context.Context, id string, req UpdateUserRequest) (*UserResponse, error)
	UpdateMe(ctx context.Context, req UpdateMeRequest) (*UserResponse, error)
	UpdateStatus(ctx context.Context, id string, isActive bool) (*UserResponse, error)
	UploadAvatar(ctx context.Context, userID string, contentType string, r io.Reader) (*UserResponse, error)
	DeleteAvatar(ctx context.Context, userID string) (*UserResponse, error)
	ChangePassword(ctx context.Context, userID, currentPassword, newPassword string) error
	List(ctx context.Context, q ListUsersQuery) (*PaginatedUsersResponse, error)
	ListActive(ctx context.Context) ([]*UserResponse, error)
	ListPublicTeam(ctx context.Context) ([]*PublicTeamMember, error)
	FindEntityByEmail(ctx context.Context, email string) (*User, error)
	FindEntityByID(ctx context.Context, id string) (*User, error)
	// ListActiveEntitiesByRole returns active users for an internal role filter (e.g. SUPER_ADMIN).
	ListActiveEntitiesByRole(ctx context.Context, role string) ([]*User, error)
	// ApplyWebsiteProfileIfEmpty fills public landing fields for an existing user when unset.
	ApplyWebsiteProfileIfEmpty(ctx context.Context, email string, profile *User) error
	VerifyPassword(u *User, password string) bool
	EnsureIndexes(ctx context.Context) error
	SeedIfEmpty(ctx context.Context, users []*User) error
	// EnsureSuperAdminIfMissing creates a SUPER_ADMIN when none exist. No-op if one already exists.
	EnsureSuperAdminIfMissing(ctx context.Context, name, email, password string) (created bool, err error)
	// ScrubPasswordPlain removes recoverable plaintext from SUPER_ADMIN accounts only.
	ScrubPasswordPlain(ctx context.Context) (int, error)
	SetPolicy(policy security.Service)
}

type service struct {
	repo   Repository
	store  storage.Store
	policy security.Service
}

func NewService(repo Repository, store storage.Store) Service {
	return &service{repo: repo, store: store}
}

func (s *service) SetPolicy(policy security.Service) {
	s.policy = policy
}

func (s *service) currentPolicy(ctx context.Context) *security.Policy {
	if s.policy == nil {
		return security.DefaultPolicy()
	}
	p, err := s.policy.GetEntity(ctx)
	if err != nil || p == nil {
		return security.DefaultPolicy()
	}
	return p
}

func (s *service) toResp(ctx context.Context, u *User) *UserResponse {
	return ToResponseForViewer(u, s.currentPolicy(ctx), requestctx.UserRole(ctx))
}

func (s *service) validatePassword(ctx context.Context, password string) error {
	if s.policy != nil {
		return s.policy.ValidatePassword(ctx, password)
	}
	return security.CheckPassword(security.DefaultPolicy(), password)
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	// Assign publicIds before creating the unique index (legacy docs).
	if _, err := s.repo.BackfillPublicIDs(ctx); err != nil {
		return err
	}
	if _, err := s.ScrubPasswordPlain(ctx); err != nil {
		return err
	}
	if _, err := s.repo.BackfillShowOnWebsite(ctx); err != nil {
		return err
	}
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) SeedIfEmpty(ctx context.Context, users []*User) error {
	existing, total, err := s.repo.List(ctx, ListUsersQuery{Page: 1, Limit: 1})
	if err != nil {
		return err
	}
	_ = existing
	if total > 0 {
		return nil
	}
	for _, u := range users {
		u.SecurityEmailAlerts = true
		u.PasswordPlain = RecoverablePassword(u.Role, u.PasswordPlain)
		if err := s.repo.Create(ctx, u); err != nil {
			return err
		}
	}
	return nil
}

// EnsureSuperAdminIfMissing inserts one SUPER_ADMIN when the role is absent.
// If any SUPER_ADMIN already exists, it returns created=false and does nothing.
func (s *service) EnsureSuperAdminIfMissing(ctx context.Context, name, email, password string) (bool, error) {
	count, err := s.repo.CountByRole(ctx, RoleSuperAdmin, false)
	if err != nil {
		return false, err
	}
	if count > 0 {
		return false, nil
	}

	email = strings.ToLower(strings.TrimSpace(email))
	name = strings.TrimSpace(name)
	password = strings.TrimSpace(password)
	if email == "" || name == "" {
		return false, errormap.New(400, "bootstrap super admin requires name and email", errormap.ErrValidation)
	}
	if password == "" {
		return false, errormap.New(400, "BOOTSTRAP_SUPERADMIN_PASSWORD is required to create the first SUPER_ADMIN", errormap.ErrValidation)
	}
	if err := s.validatePassword(ctx, password); err != nil {
		return false, err
	}

	if _, err := s.repo.FindByEmail(ctx, email); err == nil {
		return false, errormap.New(409, "bootstrap email already exists but no SUPER_ADMIN role is present", errormap.ErrConflict)
	} else if err != errormap.ErrNotFound {
		return false, err
	}

	hash, err := hashPassword(password)
	if err != nil {
		return false, err
	}
	now := time.Now().UTC()
	u := &User{
		Name:                name,
		Email:               email,
		PasswordHash:        hash,
		PasswordPlain:       "",
		Phone:               "",
		Role:                RoleSuperAdmin,
		Department:          "مدیریت",
		IsActive:            true,
		ShowOnWebsite:       false,
		Languages:           []string{},
		SecurityEmailAlerts: true,
		CreatedAt:           now,
		UpdatedAt:           now,
	}
	if err := s.repo.Create(ctx, u); err != nil {
		return false, err
	}
	return true, nil
}

// ScrubPasswordPlain removes recoverable plaintext from SUPER_ADMIN accounts only.
func (s *service) ScrubPasswordPlain(ctx context.Context) (int, error) {
	return s.repo.ScrubPasswordPlain(ctx)
}

func (s *service) Create(ctx context.Context, req CreateUserRequest) (*UserResponse, error) {
	email := strings.ToLower(strings.TrimSpace(req.Email))
	if _, err := s.repo.FindByEmail(ctx, email); err == nil {
		return nil, errormap.New(409, "email already exists", errormap.ErrConflict)
	} else if err != errormap.ErrNotFound {
		return nil, err
	}

	callerRole := requestctx.UserRole(ctx)
	if req.Role == RoleSuperAdmin && callerRole != RoleSuperAdmin {
		return nil, errormap.New(403, "only SUPER_ADMIN can create SUPER_ADMIN users", errormap.ErrForbidden)
	}

	if err := s.validatePassword(ctx, req.Password); err != nil {
		return nil, err
	}

	hash, err := hashPassword(req.Password)
	if err != nil {
		return nil, err
	}

	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}
	showOnWebsite := req.Role == RoleManager || req.Role == RoleConsultant
	if req.ShowOnWebsite != nil {
		showOnWebsite = *req.ShowOnWebsite
	}
	rating := 5.0
	if req.Rating != nil {
		rating = *req.Rating
	}
	deals := 0
	if req.Deals != nil {
		deals = *req.Deals
	}
	langs := req.Languages
	if langs == nil {
		langs = []string{}
	}

	now := time.Now().UTC()
	u := &User{
		Name:                strings.TrimSpace(req.Name),
		Email:               email,
		PasswordHash:        hash,
		PasswordPlain:       RecoverablePassword(req.Role, req.Password),
		Phone:               strings.TrimSpace(req.Phone),
		Role:                req.Role,
		Avatar:              req.Avatar,
		Department:          strings.TrimSpace(req.Department),
		IsActive:            isActive,
		ShowOnWebsite:       showOnWebsite,
		JobTitle:            strings.TrimSpace(req.JobTitle),
		Specialty:           strings.TrimSpace(req.Specialty),
		Experience:          strings.TrimSpace(req.Experience),
		Languages:           langs,
		Accent:              strings.TrimSpace(req.Accent),
		Rating:              rating,
		Deals:               deals,
		TwoFactorEnabled:    false,
		SecurityEmailAlerts: true,
		CreatedAt:           now,
		UpdatedAt:           now,
	}

	if err := s.repo.Create(ctx, u); err != nil {
		if err == errormap.ErrConflict {
			return nil, errormap.New(409, "email already exists", err)
		}
		return nil, err
	}
	return s.toResp(ctx, u), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*UserResponse, error) {
	u, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return s.toResp(ctx, u), nil
}

func (s *service) Update(ctx context.Context, id string, req UpdateUserRequest) (*UserResponse, error) {
	u, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	callerID := requestctx.UserID(ctx)
	callerRole := requestctx.UserRole(ctx)

	if req.Email != nil {
		email := strings.ToLower(strings.TrimSpace(*req.Email))
		if email != u.Email {
			if existing, err := s.repo.FindByEmail(ctx, email); err == nil && existing.ID != u.ID {
				return nil, errormap.New(409, "email already exists", errormap.ErrConflict)
			} else if err != nil && err != errormap.ErrNotFound {
				return nil, err
			}
			u.Email = email
		}
	}
	if req.Name != nil {
		u.Name = strings.TrimSpace(*req.Name)
	}
	if req.Phone != nil {
		u.Phone = strings.TrimSpace(*req.Phone)
	}
	if req.Avatar != nil {
		u.Avatar = *req.Avatar
	}
	if req.Department != nil {
		u.Department = strings.TrimSpace(*req.Department)
	}
	if req.ShowOnWebsite != nil {
		u.ShowOnWebsite = *req.ShowOnWebsite
	}
	if req.JobTitle != nil {
		u.JobTitle = strings.TrimSpace(*req.JobTitle)
	}
	if req.Specialty != nil {
		u.Specialty = strings.TrimSpace(*req.Specialty)
	}
	if req.Experience != nil {
		u.Experience = strings.TrimSpace(*req.Experience)
	}
	if req.Languages != nil {
		u.Languages = req.Languages
	}
	if req.Accent != nil {
		u.Accent = strings.TrimSpace(*req.Accent)
	}
	if req.Rating != nil {
		u.Rating = *req.Rating
	}
	if req.Deals != nil {
		u.Deals = *req.Deals
	}

	finalRole := u.Role
	if req.Role != nil && *req.Role != u.Role {
		if err := s.validateRoleChange(ctx, callerRole, u, *req.Role); err != nil {
			return nil, err
		}
		finalRole = *req.Role
	}

	if req.Password != nil && *req.Password != "" {
		if err := s.validatePassword(ctx, *req.Password); err != nil {
			return nil, err
		}
		hash, err := hashPassword(*req.Password)
		if err != nil {
			return nil, err
		}
		u.PasswordHash = hash
		u.PasswordPlain = RecoverablePassword(finalRole, *req.Password)
	} else if !CanStoreRecoverablePassword(finalRole) {
		u.PasswordPlain = ""
	}

	u.Role = finalRole

	if req.IsActive != nil && *req.IsActive != u.IsActive {
		if err := s.validateStatusChange(ctx, callerID, u, *req.IsActive); err != nil {
			return nil, err
		}
		u.IsActive = *req.IsActive
	}

	if err := s.repo.Update(ctx, u); err != nil {
		return nil, err
	}
	return s.toResp(ctx, u), nil
}

func (s *service) UpdateStatus(ctx context.Context, id string, isActive bool) (*UserResponse, error) {
	u, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if u.IsActive == isActive {
		return s.toResp(ctx, u), nil
	}
	if err := s.validateStatusChange(ctx, requestctx.UserID(ctx), u, isActive); err != nil {
		return nil, err
	}
	u.IsActive = isActive
	if err := s.repo.Update(ctx, u); err != nil {
		return nil, err
	}
	return s.toResp(ctx, u), nil
}

func (s *service) List(ctx context.Context, q ListUsersQuery) (*PaginatedUsersResponse, error) {
	if q.Page < 1 {
		q.Page = 1
	}
	if q.Limit < 1 {
		q.Limit = 10
	}
	users, total, err := s.repo.List(ctx, q)
	if err != nil {
		return nil, err
	}
	pol := s.currentPolicy(ctx)
	viewer := requestctx.UserRole(ctx)
	return &PaginatedUsersResponse{
		Data:       ToResponseListForViewer(users, pol, viewer),
		Pagination: BuildPagination(q.Page, q.Limit, total),
	}, nil
}

func (s *service) ListActive(ctx context.Context) ([]*UserResponse, error) {
	active := true
	const pageSize = 100
	var all []*User
	for page := 1; ; page++ {
		users, total, err := s.repo.List(ctx, ListUsersQuery{
			Page:      page,
			Limit:     pageSize,
			SortBy:    "name",
			SortOrder: "asc",
			IsActive:  &active,
		})
		if err != nil {
			return nil, err
		}
		all = append(all, users...)
		if len(users) == 0 || int64(len(all)) >= total {
			break
		}
	}
	// Assignee pickers: SUPER_ADMIN / MANAGER / CONSULTANT across every page.
	// Never include recoverable passwords.
	eligible := make([]*User, 0, len(all))
	for _, u := range all {
		if u == nil {
			continue
		}
		switch u.Role {
		case RoleSuperAdmin, RoleManager, RoleConsultant:
			eligible = append(eligible, u)
		}
	}
	return ToResponseList(eligible, s.currentPolicy(ctx)), nil
}

func (s *service) ListPublicTeam(ctx context.Context) ([]*PublicTeamMember, error) {
	users, err := s.repo.ListPublicTeam(ctx)
	if err != nil {
		return nil, err
	}
	return ToPublicTeamList(users), nil
}

// ApplyWebsiteProfileIfEmpty copies public landing fields onto an existing user
// when JobTitle is still empty (one-time enrichment for seeded staff).
func (s *service) ApplyWebsiteProfileIfEmpty(ctx context.Context, email string, profile *User) error {
	if profile == nil {
		return nil
	}
	existing, err := s.repo.FindByEmail(ctx, email)
	if err != nil {
		if err == errormap.ErrNotFound {
			return nil
		}
		return err
	}
	if strings.TrimSpace(existing.JobTitle) != "" {
		return nil
	}
	existing.ShowOnWebsite = profile.ShowOnWebsite
	existing.JobTitle = profile.JobTitle
	existing.Specialty = profile.Specialty
	existing.Experience = profile.Experience
	existing.Languages = append([]string(nil), profile.Languages...)
	existing.Accent = profile.Accent
	existing.Rating = profile.Rating
	existing.Deals = profile.Deals
	if existing.Avatar == "" && profile.Avatar != "" {
		existing.Avatar = profile.Avatar
	}
	return s.repo.Update(ctx, existing)
}

func (s *service) FindEntityByEmail(ctx context.Context, email string) (*User, error) {
	return s.repo.FindByEmail(ctx, email)
}

func (s *service) FindEntityByID(ctx context.Context, id string) (*User, error) {
	return s.repo.FindByID(ctx, id)
}

func (s *service) ListActiveEntitiesByRole(ctx context.Context, role string) ([]*User, error) {
	active := true
	users, _, err := s.repo.List(ctx, ListUsersQuery{
		Page:      1,
		Limit:     100,
		Role:      role,
		IsActive:  &active,
		SortBy:    "name",
		SortOrder: "asc",
	})
	return users, err
}

func (s *service) VerifyPassword(u *User, password string) bool {
	if u == nil {
		return false
	}
	return bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(password)) == nil
}

// ChangePassword verifies the current password and stores a new bcrypt hash.
func (s *service) ChangePassword(ctx context.Context, userID, currentPassword, newPassword string) error {
	if userID == "" {
		return errormap.New(401, "unauthorized", errormap.ErrUnauthorized)
	}
	currentPassword = strings.TrimSpace(currentPassword)
	newPassword = strings.TrimSpace(newPassword)
	if currentPassword == "" || newPassword == "" {
		return errormap.New(400, "currentPassword and newPassword are required", errormap.ErrValidation)
	}
	if currentPassword == newPassword {
		return errormap.New(400, "رمز جدید باید با رمز فعلی متفاوت باشد", errormap.ErrValidation)
	}
	if err := s.validatePassword(ctx, newPassword); err != nil {
		return err
	}

	u, err := s.repo.FindByID(ctx, userID)
	if err != nil {
		return err
	}
	if !u.IsActive {
		return errormap.New(401, "account is inactive", errormap.ErrUnauthorized)
	}
	if !s.VerifyPassword(u, currentPassword) {
		return errormap.New(401, "current password is incorrect", errormap.ErrUnauthorized)
	}

	hash, err := hashPassword(newPassword)
	if err != nil {
		return err
	}
	u.PasswordHash = hash
	u.PasswordPlain = RecoverablePassword(u.Role, newPassword)
	u.UpdatedAt = time.Now().UTC()
	return s.repo.Update(ctx, u)
}

func (s *service) validateRoleChange(ctx context.Context, callerRole string, target *User, newRole string) error {
	if !IsValidRole(newRole) {
		return errormap.ErrValidation
	}
	if newRole == RoleSuperAdmin && callerRole != RoleSuperAdmin {
		return errormap.New(403, "only SUPER_ADMIN can assign SUPER_ADMIN role", errormap.ErrForbidden)
	}
	if target.Role == RoleSuperAdmin && newRole != RoleSuperAdmin {
		count, err := s.repo.CountByRole(ctx, RoleSuperAdmin, true)
		if err != nil {
			return err
		}
		if count <= 1 && target.IsActive {
			return errormap.New(403, "cannot demote the last active SUPER_ADMIN", errormap.ErrForbidden)
		}
	}
	return nil
}

func (s *service) validateStatusChange(ctx context.Context, callerID string, target *User, isActive bool) error {
	if callerID != "" && callerID == target.ID && !isActive {
		return errormap.New(403, "cannot deactivate your own account", errormap.ErrForbidden)
	}
	if target.Role == RoleSuperAdmin && !isActive {
		count, err := s.repo.CountByRole(ctx, RoleSuperAdmin, true)
		if err != nil {
			return err
		}
		if count <= 1 {
			return errormap.New(403, "cannot deactivate the last active SUPER_ADMIN", errormap.ErrForbidden)
		}
	}
	return nil
}

func (s *service) GetMe(ctx context.Context) (*UserResponse, error) {
	id := requestctx.UserID(ctx)
	if id == "" {
		return nil, errormap.New(401, "unauthorized", errormap.ErrUnauthorized)
	}
	u, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	// Own profile never includes recoverable password.
	return ToResponse(u, s.currentPolicy(ctx)), nil
}

func (s *service) UpdateMe(ctx context.Context, req UpdateMeRequest) (*UserResponse, error) {
	id := requestctx.UserID(ctx)
	if id == "" {
		return nil, errormap.New(401, "unauthorized", errormap.ErrUnauthorized)
	}
	u, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Name != nil {
		name := strings.TrimSpace(*req.Name)
		if name == "" {
			return nil, errormap.New(400, "name is required", errormap.ErrValidation)
		}
		u.Name = name
	}
	if req.Email != nil {
		email := strings.ToLower(strings.TrimSpace(*req.Email))
		if email == "" {
			return nil, errormap.New(400, "email is required", errormap.ErrValidation)
		}
		existing, err := s.repo.FindByEmail(ctx, email)
		if err == nil && existing.ID != u.ID {
			return nil, errormap.New(409, "email already registered", errormap.ErrConflict)
		}
		if err != nil && err != errormap.ErrNotFound {
			return nil, err
		}
		u.Email = email
	}
	if req.Phone != nil {
		u.Phone = strings.TrimSpace(*req.Phone)
	}
	if req.TwoFactorEnabled != nil {
		u.TwoFactorEnabled = *req.TwoFactorEnabled
	}
	if req.SecurityEmailAlerts != nil {
		u.SecurityEmailAlerts = *req.SecurityEmailAlerts
	}

	u.UpdatedAt = time.Now().UTC()
	if err := s.repo.Update(ctx, u); err != nil {
		return nil, err
	}
	return s.toResp(ctx, u), nil
}

func (s *service) UploadAvatar(ctx context.Context, userID string, contentType string, r io.Reader) (*UserResponse, error) {
	if s.store == nil {
		return nil, errormap.New(500, "upload storage is not configured", errormap.ErrInternal)
	}
	u, err := s.repo.FindByID(ctx, userID)
	if err != nil {
		return nil, err
	}

	_ = contentType // content is validated/sniffed inside storage/imageproc
	publicPath, err := s.store.SaveAvatar(userID, r)
	if err != nil {
		return nil, imageproc.MapError(err)
	}

	old := u.Avatar
	u.Avatar = publicPath
	u.UpdatedAt = time.Now().UTC()
	if err := s.repo.Update(ctx, u); err != nil {
		_ = s.store.RemoveByPublicPath(publicPath)
		return nil, err
	}
	if old != "" && old != publicPath {
		_ = s.store.RemoveByPublicPath(old)
	}
	return s.toResp(ctx, u), nil
}

func (s *service) DeleteAvatar(ctx context.Context, userID string) (*UserResponse, error) {
	u, err := s.repo.FindByID(ctx, userID)
	if err != nil {
		return nil, err
	}
	old := u.Avatar
	u.Avatar = ""
	u.UpdatedAt = time.Now().UTC()
	if err := s.repo.Update(ctx, u); err != nil {
		return nil, err
	}
	if old != "" && s.store != nil {
		_ = s.store.RemoveByPublicPath(old)
	}
	return s.toResp(ctx, u), nil
}

func hashPassword(password string) (string, error) {
	b, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return "", err
	}
	return string(b), nil
}

// HashPassword exposes hashing for seed tooling.
func HashPassword(password string) (string, error) {
	return hashPassword(password)
}
